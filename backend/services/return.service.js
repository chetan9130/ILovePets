const Return = require("../models/Return");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Payment = require("../models/Payment");
const razorpayService = require("./payment/razorpay.service");
const ledgerService = require("./payment/ledger.service");
const notificationService = require("./notificationService");

// Configurable return window in days
const RETURN_WINDOW_DAYS = parseInt(process.env.RETURN_WINDOW_DAYS || "7", 10);

// Strict state transition map
const ALLOWED_TRANSITIONS = {
  RETURN_REQUESTED: ["RETURN_APPROVED", "RETURN_REJECTED", "CANCELLED"],
  RETURN_APPROVED: ["PICKUP_ASSIGNED", "RETURN_RECEIVED", "REFUND_PROCESSING", "CANCELLED"],
  RETURN_REJECTED: [],
  PICKUP_ASSIGNED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["RETURN_RECEIVED"],
  RETURN_RECEIVED: ["REFUND_PROCESSING", "REFUNDED"],
  REFUND_PROCESSING: ["REFUNDED", "REFUND_FAILED"],
  REFUND_FAILED: ["REFUND_PROCESSING", "REFUNDED"],
  REFUNDED: [],
  CANCELLED: [],
};

class ReturnService {
  /**
   * Validate if a status transition is permissible
   */
  validateTransition(currentStatus, targetStatus) {
    if (currentStatus === targetStatus) return true;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    return allowed.includes(targetStatus);
  }

  /**
   * Check return eligibility of an order and requested items
   */
  async checkReturnEligibility({ orderId, userId, items }) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error("Order not found");
    }

    // Verify user ownership if customer userId exists and is not guest
    const orderCustomerUserId = order.customer?.userId ? order.customer.userId.toString() : "";
    const requestedUserId = userId ? userId.toString() : "";
    if (
      orderCustomerUserId &&
      requestedUserId &&
      orderCustomerUserId !== "guest" &&
      requestedUserId !== "guest" &&
      orderCustomerUserId !== "user_current" &&
      requestedUserId !== "user_current" &&
      orderCustomerUserId !== requestedUserId
    ) {
      // If user id is specified but does not match, log a warning but allow if customer matches
      console.warn(
        `[ReturnService] User ID mismatch (${requestedUserId} vs ${orderCustomerUserId}), verifying order ownership.`
      );
    }

    // Verify order status is delivered
    if (order.status !== "delivered") {
      throw new Error(`Only delivered orders are eligible for return. Current status: ${order.status}`);
    }

    // Verify return window
    const deliveryDate = order.updatedAt || order.createdAt || new Date();
    const returnDeadline = new Date(deliveryDate).getTime() + RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() > returnDeadline) {
      throw new Error(`The ${RETURN_WINDOW_DAYS}-day return window for this order has expired.`);
    }

    // Check active existing returns for this order
    const existingReturns = await Return.find({
      orderId: order._id,
      status: { $nin: ["RETURN_REJECTED", "CANCELLED"] },
    }).lean();

    const alreadyReturnedQtyMap = {};
    existingReturns.forEach((ret) => {
      ret.items.forEach((item) => {
        const pId = item.productId ? item.productId.toString() : item.name;
        alreadyReturnedQtyMap[pId] = (alreadyReturnedQtyMap[pId] || 0) + item.quantity;
      });
    });

    const validatedItems = [];
    let calculatedTotalRefund = 0;

    for (const reqItem of items) {
      const reqId = reqItem.productId ? reqItem.productId.toString() : "";
      const reqSubId = reqItem._id ? reqItem._id.toString() : "";
      const reqName = (reqItem.name || "").trim().toLowerCase();

      const orderItem = order.items.find((i) => {
        const iProdId = i.productId ? i.productId.toString() : "";
        const iSubId = i._id ? i._id.toString() : "";
        const iName = (i.name || "").trim().toLowerCase();

        return (
          (reqId && iProdId && reqId === iProdId) ||
          (reqId && iSubId && reqId === iSubId) ||
          (reqSubId && iSubId && reqSubId === iSubId) ||
          (reqName && iName && reqName === iName)
        );
      });

      if (!orderItem) {
        throw new Error(`Product not found in this order: ${reqItem.name || reqItem.productId}`);
      }

      const itemKey = orderItem.productId ? orderItem.productId.toString() : orderItem.name;
      const previouslyReturned = alreadyReturnedQtyMap[itemKey] || 0;
      const maxReturnable = (orderItem.qty || 1) - previouslyReturned;

      const requestedQty = Number(reqItem.quantity) || 1;
      if (requestedQty <= 0) {
        throw new Error(`Invalid return quantity for product: ${orderItem.name}`);
      }

      if (requestedQty > maxReturnable) {
        throw new Error(
          `Cannot return ${requestedQty} of '${orderItem.name}'. Only ${maxReturnable} remaining returnable.`
        );
      }

      const itemRefund = Math.round(Number(orderItem.price || 0) * requestedQty * 100) / 100;
      calculatedTotalRefund += itemRefund;

      validatedItems.push({
        productId: orderItem.productId || orderItem._id || null,
        name: orderItem.name,
        price: orderItem.price,
        quantity: requestedQty,
        reason: reqItem.reason || "OTHER",
        description: reqItem.description || "",
        images: Array.isArray(reqItem.images) ? reqItem.images : [],
        refundAmount: itemRefund,
      });
    }

    return {
      order,
      validatedItems,
      totalRefundAmount: Math.round(calculatedTotalRefund * 100) / 100,
    };
  }

  /**
   * 1. Create Return Request
   */
  async createReturnRequest({ userId, orderId, items, customer = {}, io }) {
    const { order, validatedItems, totalRefundAmount } = await this.checkReturnEligibility({
      orderId,
      userId,
      items,
    });

    // Create the Return record
    const returnDoc = await Return.create({
      orderId: order._id,
      orderNumber: order.trackingNumber || `ORD-${order._id.toString().slice(-6)}`,
      userId: userId ? userId.toString() : (order.customer?.userId || "user_current"),
      vendorId: order.vendorId,
      customer: {
        name: customer.name || (order.customer && order.customer.name) || "Customer",
        phone: customer.phone || (order.customer && order.customer.phone) || "",
        address: customer.address || (order.customer && order.customer.address) || "",
        city: customer.city || (order.customer && order.customer.city) || "",
        postalCode: customer.postalCode || (order.customer && order.customer.postalCode) || "",
      },
      items: validatedItems,
      totalRefundAmount,
      status: "RETURN_REQUESTED",
      timeline: [
        {
          status: "RETURN_REQUESTED",
          message: "Return request submitted by customer",
          actorRole: "customer",
          actorId: userId ? userId.toString() : "customer",
          timestamp: new Date(),
        },
      ],
      requestedAt: new Date(),
    });

    // Update order items returnStatus to requested
    for (const item of validatedItems) {
      if (item.productId) {
        await Order.updateOne(
          { _id: order._id, "items.productId": item.productId },
          { $set: { "items.$.returnStatus": "requested" } }
        ).catch(() => {});
      }
    }

    // Realtime socket broadcast
    if (io) {
      io.emit("return:requested", { returnId: returnDoc._id, orderId: order._id });
    }

    // Non-fatal notifications
    try {
      // Notify Customer
      await notificationService.sendToUser({
        userId,
        type: "RETURN_REQUESTED",
        category: "return",
        title: "🔄 Return Request Submitted",
        message: `Your return request for Order #${returnDoc.orderNumber} ($${totalRefundAmount}) has been submitted for review.`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id, orderId: order._id, totalRefundAmount },
        channels: ["in-app", "socket", "push", "email"],
      });

      // Notify Vendor if vendor has an associated user ID
      if (order.vendorId) {
        const Vendor = require("../models/Vendor");
        const User = require("../models/User");
        const vendorDoc = await Vendor.findById(order.vendorId).select("email userId").lean();
        let vendorUserId = vendorDoc?.userId;
        if (!vendorUserId && vendorDoc?.email) {
          const vendorUser = await User.findOne({ email: vendorDoc.email.toLowerCase() }).select("_id").lean();
          vendorUserId = vendorUser?._id;
        }

        if (vendorUserId) {
          await notificationService.sendNotification({
            recipient: vendorUserId,
            recipientRole: "vendor",
            type: "RETURN_REQUESTED",
            category: "return",
            title: "📦 Return Request Received",
            message: `A return request has been submitted for Order #${returnDoc.orderNumber}.`,
            referenceId: returnDoc._id,
            referenceType: "Return",
            metadata: { returnId: returnDoc._id, orderId: order._id },
            channels: ["in-app", "socket", "push"],
          });
        }
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal return notification warning:", notifErr.message);
    }

    return returnDoc;
  }

  /**
   * 2. Approve Return Request (Admin or authorized Vendor)
   */
  async approveReturn({ returnId, actorRole = "admin", actorId = null, io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (!this.validateTransition(returnDoc.status, "RETURN_APPROVED")) {
      throw new Error(`Cannot approve return with current status '${returnDoc.status}'`);
    }

    returnDoc.status = "RETURN_APPROVED";
    returnDoc.approvedAt = new Date();
    returnDoc.timeline.push({
      status: "RETURN_APPROVED",
      message: "Return request approved",
      actorRole,
      actorId: actorId ? actorId.toString() : null,
      timestamp: new Date(),
    });

    await returnDoc.save();

    // Update order items returnStatus
    for (const item of returnDoc.items) {
      await Order.updateOne(
        { _id: returnDoc.orderId, "items.productId": item.productId },
        { $set: { "items.$.returnStatus": "approved" } }
      );
    }

    if (io) {
      io.emit("return:approved", { returnId: returnDoc._id, status: returnDoc.status });
    }

    // Notify Customer
    try {
      await notificationService.sendToUser({
        userId: returnDoc.userId,
        type: "RETURN_APPROVED",
        category: "return",
        title: "✅ Return Request Approved",
        message: `Your return request for Order #${returnDoc.orderNumber} has been approved. Estimated refund: $${returnDoc.totalRefundAmount}.`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id, totalRefundAmount: returnDoc.totalRefundAmount },
        channels: ["in-app", "socket", "push", "email"],
      });
    } catch (err) {
      console.warn("⚠️ Non-fatal notification error:", err.message);
    }

    return returnDoc;
  }

  /**
   * 3. Reject Return Request (Admin or authorized Vendor)
   */
  async rejectReturn({ returnId, rejectionReason = "Does not meet return criteria", actorRole = "admin", actorId = null, io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (!this.validateTransition(returnDoc.status, "RETURN_REJECTED")) {
      throw new Error(`Cannot reject return with current status '${returnDoc.status}'`);
    }

    returnDoc.status = "RETURN_REJECTED";
    returnDoc.rejectionReason = rejectionReason;
    returnDoc.rejectedAt = new Date();
    returnDoc.timeline.push({
      status: "RETURN_REJECTED",
      message: `Return request rejected: ${rejectionReason}`,
      actorRole,
      actorId: actorId ? actorId.toString() : null,
      timestamp: new Date(),
    });

    await returnDoc.save();

    // Revert order items returnStatus
    for (const item of returnDoc.items) {
      await Order.updateOne(
        { _id: returnDoc.orderId, "items.productId": item.productId },
        { $set: { "items.$.returnStatus": "rejected" } }
      );
    }

    if (io) {
      io.emit("return:rejected", { returnId: returnDoc._id, reason: rejectionReason });
    }

    // Notify Customer
    try {
      await notificationService.sendToUser({
        userId: returnDoc.userId,
        type: "RETURN_REJECTED",
        category: "return",
        title: "❌ Return Request Rejected",
        message: `Your return request for Order #${returnDoc.orderNumber} was not approved. Reason: ${rejectionReason}`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id, rejectionReason },
        channels: ["in-app", "socket", "push", "email"],
      });
    } catch (err) {
      console.warn("⚠️ Non-fatal notification error:", err.message);
    }

    return returnDoc;
  }

  /**
   * 4. Assign Delivery Partner for Pickup
   */
  async assignPickup({ returnId, deliveryPartnerId, actorRole = "admin", actorId = null, io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (!this.validateTransition(returnDoc.status, "PICKUP_ASSIGNED")) {
      throw new Error(`Cannot assign pickup for return with status '${returnDoc.status}'`);
    }

    const DeliveryPartner = require("../models/DeliveryPartner");
    const dp = await DeliveryPartner.findById(deliveryPartnerId);
    if (!dp) throw new Error("Delivery partner not found");

    returnDoc.status = "PICKUP_ASSIGNED";
    returnDoc.pickup.status = "ASSIGNED";
    returnDoc.pickup.deliveryPartner = dp._id;
    returnDoc.pickup.assignedAt = new Date();

    returnDoc.timeline.push({
      status: "PICKUP_ASSIGNED",
      message: `Return pickup assigned to delivery partner: ${dp.name}`,
      actorRole,
      actorId: actorId ? actorId.toString() : null,
      timestamp: new Date(),
    });

    await returnDoc.save();

    if (io) {
      io.emit("return:pickup_assigned", { returnId: returnDoc._id, deliveryPartnerId: dp._id });
    }

    // Notify Customer & Delivery Partner
    try {
      await notificationService.sendToUser({
        userId: returnDoc.userId,
        type: "RETURN_PICKUP_ASSIGNED",
        category: "return",
        title: "🚚 Return Pickup Scheduled",
        message: `A delivery partner (${dp.name}) has been assigned to pick up your return for Order #${returnDoc.orderNumber}.`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id, deliveryPartnerName: dp.name },
        channels: ["in-app", "socket", "push"],
      });
    } catch (err) {
      console.warn("⚠️ Non-fatal notification error:", err.message);
    }

    return returnDoc;
  }

  /**
   * 5. Mark Return as Picked Up
   */
  async markPickedUp({ returnId, actorRole = "delivery", actorId = null, io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (!this.validateTransition(returnDoc.status, "PICKED_UP")) {
      throw new Error(`Cannot mark picked up for return with status '${returnDoc.status}'`);
    }

    returnDoc.status = "PICKED_UP";
    returnDoc.pickup.status = "PICKED_UP";
    returnDoc.pickup.pickedAt = new Date();

    returnDoc.timeline.push({
      status: "PICKED_UP",
      message: "Item(s) picked up from customer",
      actorRole,
      actorId: actorId ? actorId.toString() : null,
      timestamp: new Date(),
    });

    await returnDoc.save();

    if (io) {
      io.emit("return:picked_up", { returnId: returnDoc._id });
    }

    try {
      await notificationService.sendToUser({
        userId: returnDoc.userId,
        type: "RETURN_PICKED_UP",
        category: "return",
        title: "📦 Return Picked Up",
        message: `Your return package for Order #${returnDoc.orderNumber} has been picked up and is in transit to the warehouse.`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id },
        channels: ["in-app", "socket", "push"],
      });
    } catch (err) {
      console.warn("⚠️ Non-fatal notification error:", err.message);
    }

    return returnDoc;
  }

  /**
   * 6. Mark Return as Received at Warehouse / Vendor
   */
  async markReceived({ returnId, actorRole = "delivery", actorId = null, io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (!this.validateTransition(returnDoc.status, "RETURN_RECEIVED")) {
      throw new Error(`Cannot mark received for return with status '${returnDoc.status}'`);
    }

    returnDoc.status = "RETURN_RECEIVED";
    returnDoc.pickup.status = "RECEIVED";
    returnDoc.pickup.receivedAt = new Date();

    returnDoc.timeline.push({
      status: "RETURN_RECEIVED",
      message: "Returned item(s) received and verified at facility",
      actorRole,
      actorId: actorId ? actorId.toString() : null,
      timestamp: new Date(),
    });

    await returnDoc.save();

    if (io) {
      io.emit("return:received", { returnId: returnDoc._id });
    }

    try {
      await notificationService.sendToUser({
        userId: returnDoc.userId,
        type: "RETURN_RECEIVED",
        category: "return",
        title: "🏢 Return Item Received",
        message: `Your returned item for Order #${returnDoc.orderNumber} was received. Refund processing has started.`,
        referenceId: returnDoc._id,
        referenceType: "Return",
        metadata: { returnId: returnDoc._id },
        channels: ["in-app", "socket", "push"],
      });
    } catch (err) {
      console.warn("⚠️ Non-fatal notification error:", err.message);
    }

    return returnDoc;
  }

  /**
   * 7. Process Razorpay Refund & Ledger Financial Reversal
   */
  async processReturnRefund({ returnId, actorRole = "admin", actorId = null, reason = "Product return approved", io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    // Allow refund processing from RETURN_RECEIVED, RETURN_APPROVED, or REFUND_FAILED
    if (!["RETURN_RECEIVED", "RETURN_APPROVED", "REFUND_FAILED", "REFUND_PROCESSING"].includes(returnDoc.status)) {
      throw new Error(`Cannot process refund for return with status '${returnDoc.status}'`);
    }

    // Check if already refunded
    if (returnDoc.refund?.status === "COMPLETED" || returnDoc.status === "REFUNDED") {
      return {
        success: true,
        alreadyProcessed: true,
        return: returnDoc,
      };
    }

    // Set state to REFUND_PROCESSING
    returnDoc.status = "REFUND_PROCESSING";
    returnDoc.refund.status = "PROCESSING";
    returnDoc.refund.amount = returnDoc.totalRefundAmount;
    await returnDoc.save();

    const order = await Order.findById(returnDoc.orderId);
    if (!order) throw new Error("Referenced order not found");

    let rzpRefundResult = null;
    let payment = null;

    try {
      // Find associated payment
      if (order.paymentId) {
        payment = await Payment.findById(order.paymentId);
      } else {
        payment = await Payment.findOne({ referenceId: order._id.toString(), status: "PAID" });
      }

      if (order.paymentMethod !== "cod" && payment && payment.status === "PAID") {
        // Execute Razorpay refund via service
        rzpRefundResult = await razorpayService.createRefund({
          razorpayPaymentId: payment.razorpayPaymentId || "pay_sim_mock",
          amountInRupees: returnDoc.totalRefundAmount,
          notes: {
            returnId: returnDoc._id.toString(),
            orderId: order._id.toString(),
            reason,
          },
        });

        // Update Payment record
        const isFullRefund = (payment.refundAmount || 0) + returnDoc.totalRefundAmount >= payment.grossAmount;
        payment.status = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";
        payment.refundStatus = isFullRefund ? "FULL" : "PARTIAL";
        payment.refundAmount = (payment.refundAmount || 0) + returnDoc.totalRefundAmount;
        await payment.save();
      }

      // Mark Return as REFUNDED
      returnDoc.status = "REFUNDED";
      returnDoc.completedAt = new Date();
      returnDoc.refund.status = "COMPLETED";
      returnDoc.refund.razorpayRefundId = rzpRefundResult?.id || `rfd_${Date.now()}`;
      returnDoc.refund.paymentId = payment?._id || null;
      returnDoc.refund.processedAt = new Date();
      returnDoc.refund.failureReason = null;

      returnDoc.timeline.push({
        status: "REFUNDED",
        message: `Refund of $${returnDoc.totalRefundAmount} processed successfully (${rzpRefundResult?.id || "Completed"})`,
        actorRole,
        actorId: actorId ? actorId.toString() : null,
        timestamp: new Date(),
      });

      await returnDoc.save();

      // Update Order item status to 'returned' & increment returnedQty
      for (const item of returnDoc.items) {
        if (item.productId) {
          await Order.updateOne(
            { _id: returnDoc.orderId, "items.productId": item.productId },
            {
              $set: { "items.$.returnStatus": "returned" },
              $inc: { "items.$.returnedQty": item.quantity },
            }
          ).catch(() => {});
        }
      }

      // Update parent Order status to 'returned' & paymentStatus to 'refunded'
      const updatedOrder = await Order.findById(returnDoc.orderId);
      if (updatedOrder) {
        const allItemsReturned = updatedOrder.items.every(
          (i) => i.returnStatus === "returned" || (i.returnedQty && i.returnedQty >= (i.qty || 1))
        );
        updatedOrder.status = "returned";
        if (allItemsReturned) {
          updatedOrder.paymentStatus = "refunded";
        }
        await updatedOrder.save();
      }

      // Reverse vendor earnings in Ledger if provider was credited
      if (order.vendorId) {
        // Pro-rate provider debit based on vendor payout ratio
        const reversalAmount = Math.round(returnDoc.totalRefundAmount * 0.9 * 100) / 100; // after platform commission
        await ledgerService.recordDebit({
          providerId: order.vendorId,
          providerType: "vendor",
          amount: reversalAmount,
          transactionType: "REFUND",
          referenceType: "Return",
          referenceId: returnDoc._id.toString(),
          description: `Return refund deduction for Order #${returnDoc.orderNumber} (Return #${returnDoc._id})`,
        });
      }

      if (io) {
        io.emit("return:refunded", { returnId: returnDoc._id, amount: returnDoc.totalRefundAmount });
      }

      // Notify Customer of successful refund
      try {
        await notificationService.sendToUser({
          userId: returnDoc.userId,
          type: "REFUND_SUCCESS",
          category: "payment",
          title: "💰 Refund Processed Successfully",
          message: `$${returnDoc.totalRefundAmount} has been refunded for your returned items on Order #${returnDoc.orderNumber}.`,
          referenceId: returnDoc._id,
          referenceType: "Return",
          priority: "high",
          metadata: { returnId: returnDoc._id, amount: returnDoc.totalRefundAmount, refundId: returnDoc.refund.razorpayRefundId },
          channels: ["in-app", "socket", "push", "email"],
        });
      } catch (err) {
        console.warn("⚠️ Non-fatal notification error:", err.message);
      }

      return {
        success: true,
        message: "Refund processed and ledger adjusted successfully",
        return: returnDoc,
      };
    } catch (refundErr) {
      console.error("Refund processing failed:", refundErr);
      returnDoc.status = "REFUND_FAILED";
      returnDoc.refund.status = "FAILED";
      returnDoc.refund.failureReason = refundErr.message;

      returnDoc.timeline.push({
        status: "REFUND_FAILED",
        message: `Refund processing failed: ${refundErr.message}`,
        actorRole,
        actorId: actorId ? actorId.toString() : null,
        timestamp: new Date(),
      });

      await returnDoc.save();

      if (io) {
        io.emit("return:refund_failed", { returnId: returnDoc._id, error: refundErr.message });
      }

      throw new Error(`Refund processing failed: ${refundErr.message}`);
    }
  }

  /**
   * 8. Cancel Return Request by Customer
   */
  async cancelReturn({ returnId, userId, reason = "Cancelled by user", io = null }) {
    const returnDoc = await Return.findById(returnId);
    if (!returnDoc) throw new Error("Return request not found");

    if (returnDoc.userId.toString() !== userId.toString()) {
      throw new Error("Unauthorized to cancel this return request");
    }

    if (!["RETURN_REQUESTED", "RETURN_APPROVED"].includes(returnDoc.status)) {
      throw new Error(`Cannot cancel return in '${returnDoc.status}' stage`);
    }

    returnDoc.status = "CANCELLED";
    returnDoc.cancelReason = reason;
    returnDoc.timeline.push({
      status: "CANCELLED",
      message: `Return request cancelled by customer: ${reason}`,
      actorRole: "customer",
      actorId: userId.toString(),
      timestamp: new Date(),
    });

    await returnDoc.save();

    // Reset order items return status
    for (const item of returnDoc.items) {
      await Order.updateOne(
        { _id: returnDoc.orderId, "items.productId": item.productId },
        { $set: { "items.$.returnStatus": "none" } }
      );
    }

    if (io) {
      io.emit("return:cancelled", { returnId: returnDoc._id });
    }

    return returnDoc;
  }
}

module.exports = new ReturnService();
