const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Create Order (Checkout)
router.post("/orders/checkout", async (req, res) => {
  try {
    const { cart, customer, userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    if (!cart || cart.length === 0) {
      return res.status(400).json({ error: "Cart empty" });
    }

    // Split orders by vendor ID
    const vendorMap = {};
    for (const item of cart) {
      let vId = item.vendorId;
      
      // Self-healing: if vendorId is missing or "undefined" string, look it up in the database
      if (!vId || vId === "undefined" || vId === "null") {
        const prod = await Product.findById(item._id || item.productId).select("vendorId").lean();
        if (prod && prod.vendorId) {
          vId = prod.vendorId.toString();
        }
      }

      if (!vId || vId === "undefined" || vId === "null") {
        return res.status(400).json({ error: `Could not resolve vendor for product: ${item.name}` });
      }

      if (!vendorMap[vId]) vendorMap[vId] = [];
      vendorMap[vId].push(item);
    }

    const orders = [];

    for (const vendorId in vendorMap) {
      const rawItems = vendorMap[vendorId];
      const items = [];

      for (const i of rawItems) {
        let itemImg = i.image || i.imageUrl || "";
        let itemCategory = i.category || "Pet Product";
        
        if (!itemImg) {
          const prod = await Product.findById(i._id || i.productId).select("images imageUrl category").lean();
          if (prod) {
            itemImg = prod.imageUrl || (prod.images && prod.images[0]?.url) || "";
            if (prod.category) itemCategory = prod.category;
          }
        }

        items.push({
          productId: i._id || i.productId,
          name: i.name,
          price: Number(i.price),
          qty: Number(i.qty || i.quantity || 1),
          image: itemImg,
          category: itemCategory,
        });
      }

      const totalAmount = items.reduce((sum, i) => sum + i.price * i.qty, 0);

      const order = await Order.create({
        vendorId,
        customer: {
          userId,
          name: customer.name,
          phone: customer.phone,
          address: customer.address,
        },
        items,
        totalAmount,
        paymentMethod: req.body.paymentMethod || "cod",
        paymentStatus: req.body.paymentMethod === "online" ? "paid" : "pending",
        status: "confirmed",
      });

      orders.push(order);

      // Trigger Order Notifications safely
      try {
        const notificationService = require("../services/notificationService");
        const customerUserId = customer?.userId || userId || req.user?._id || req.user?.id;
        
        // Notify Customer
        if (customerUserId) {
          await notificationService.sendToUser({
            userId: customerUserId,
            type: "ORDER_PLACED",
            category: "order",
            title: "🛒 Order Placed Successfully",
            message: `Your order #${order.trackingNumber} for ${items.length} item(s) ($${totalAmount}) has been placed.`,
            referenceId: order._id,
            referenceType: "Order",
            metadata: {
              orderId: order._id,
              orderNumber: order.trackingNumber,
              trackingNumber: order.trackingNumber,
              totalAmount,
              amount: totalAmount,
              items: items.map((itm) => ({
                name: itm.name || itm.title || "Pet Product",
                image: itm.image || itm.img || (itm.product && itm.product.image) || "https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=150",
                price: itm.price || 0,
                quantity: itm.quantity || itm.qty || 1,
              })),
              shippingAddress: order.shippingAddress || customer?.address,
              paymentMethod: order.paymentMethod,
              itemsCount: items.length,
            },
            channels: ["in-app", "socket", "push", "email"],
          });
        }

        // Notify Vendor
        if (vendorId) {
          const Vendor = require("../models/Vendor");
          const User = require("../models/User");
          const vendorDoc = await Vendor.findById(vendorId).select("email userId").lean();
          let vendorUserId = vendorDoc?.userId;
          if (!vendorUserId && vendorDoc?.email) {
            const vendorUser = await User.findOne({ email: vendorDoc.email.toLowerCase() }).select("_id").lean();
            vendorUserId = vendorUser?._id;
          }
          if (vendorUserId) {
            await notificationService.sendNotification({
              recipient: vendorUserId,
              recipientRole: "vendor",
              type: "ORDER_PLACED",
              category: "order",
              title: "📦 New Order Received",
              message: `New order #${order.trackingNumber} received from ${customer?.name || "a customer"}.`,
              referenceId: order._id,
              referenceType: "Order",
              metadata: { orderId: order._id, trackingNumber: order.trackingNumber },
              channels: ["in-app", "socket", "push"],
            });
          }
        }
      } catch (notifErr) {
        console.warn("⚠️ Non-fatal order notification error:", notifErr.message);
      }
    }

    res.status(201).json({ success: true, orders });
  } catch (err) {
    console.error("Order checkout error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get all orders (Admin / Overview)
router.get("/orders", async (req, res) => {
  try {
    const { status, limit = 200 } = req.query;
    const query = {};
    if (status && status !== "all") query.status = status;

    const orders = await Order.find(query)
      .populate("vendorId", "name shopName email mobile")
      .populate("agentId", "name email phone")
      .populate("deliveryPartnerId", "name email phone")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get orders by Vendor
router.get("/orders/vendor/:vendorId", async (req, res) => {
  try {
    const orders = await Order.find({ vendorId: req.params.vendorId })
      .populate("agentId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get orders by User
router.get("/orders/user/:userId", async (req, res) => {
  try {
    const orders = await Order.find({ "customer.userId": req.params.userId })
      .populate("agentId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all orders available for delivery (orders ready to pick or confirmed and unassigned)
router.get("/orders/available-delivery", async (req, res) => {
  try {
    const orders = await Order.find({
      status: { $in: ["ready_to_pick", "confirmed", "processing"] },
      $or: [{ agentId: null }, { agentId: { $exists: false } }],
    })
      .populate("vendorId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error("Available Delivery Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get orders assigned to a specific delivery partner (agent)
router.get("/orders/agent/:agentId", async (req, res) => {
  try {
    const orders = await Order.find({ agentId: req.params.agentId })
      .populate("vendorId")
      .sort({ updatedAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error("Agent Orders Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get Single Order by ID
const mongoose = require("mongoose");
router.get("/orders/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: "Invalid order ID" });
    }

    const order = await Order.findById(req.params.id)
      .populate("vendorId")
      .populate("agentId");
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Order Status
router.put("/orders/:id", validate(schemas.order.updateStatus), async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: "Status is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: "Invalid order ID" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Trigger Order Status Notifications safely
    try {
      const notificationService = require("../services/notificationService");
      const statusMeta = {
        confirmed: { title: "✅ Order Confirmed", message: `Your order #${order.trackingNumber} has been confirmed.`, type: "ORDER_CONFIRMED" },
        processing: { title: "📦 Order Processing", message: `Your order #${order.trackingNumber} is being prepared.`, type: "ORDER_PROCESSING" },
        ready_to_pick: { title: "📦 Ready for Pickup", message: `Order #${order.trackingNumber} is packed and ready for delivery.`, type: "ORDER_READY_TO_PICK" },
        shipped: { title: "🚚 Order Shipped", message: `Your order #${order.trackingNumber} has been shipped!`, type: "ORDER_SHIPPED" },
        out_for_delivery: { title: "🏠 Out for Delivery", message: `Your order #${order.trackingNumber} is out for delivery today.`, type: "ORDER_OUT_FOR_DELIVERY" },
        delivered: { title: "🎉 Order Delivered", message: `Your order #${order.trackingNumber} has been delivered successfully!`, type: "ORDER_DELIVERED" },
        cancelled: { title: "❌ Order Cancelled", message: `Your order #${order.trackingNumber} has been cancelled.`, type: "ORDER_CANCELLED" },
      };

      const meta = statusMeta[status];
      if (meta && order.customer?.userId) {
        await notificationService.sendToUser({
          userId: order.customer.userId,
          type: meta.type,
          category: "order",
          title: meta.title,
          message: meta.message,
          referenceId: order._id,
          referenceType: "Order",
          priority: status === "cancelled" || status === "delivered" ? "high" : "normal",
          metadata: { orderId: order._id, trackingNumber: order.trackingNumber, status },
          channels: ["in-app", "socket", "push", "email"],
        });
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal order status notification error:", notifErr.message);
    }

    res.json(order);
  } catch (err) {
    console.error("Update Order Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Accept delivery of an order by agent
router.put("/orders/:id/accept-delivery", async (req, res) => {
  try {
    const { agentId } = req.body;
    if (!agentId) {
      return res.status(400).json({ error: "Agent ID is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: "Invalid order ID" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { agentId, status: "confirmed" },
      { new: true }
    ).populate("vendorId").populate("agentId");

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json({ success: true, message: "Delivery accepted", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
