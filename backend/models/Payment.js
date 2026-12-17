const mongoose = require("mongoose");

const PaymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    module: {
      type: String,
      enum: [
        "STORE",
        "VET_APPOINTMENT",
        "VIDEO_CONSULTATION",
        "HOME_VISIT",
        "ADOPTION",
        "BREEDING",
        "DELIVERY",
        "OTHER",
      ],
      required: true,
    },
    referenceId: {
      type: String,
      required: true,
      index: true,
    },
    referenceType: {
      type: String,
      required: true,
      default: "Order",
    },
    grossAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
    },
    platformCommission: {
      type: Number,
      default: 0,
      min: 0,
    },
    providerAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    providerType: {
      type: String,
      enum: ["vendor", "vet", "agent", "delivery_partner", "service_provider", "none"],
      default: "none",
    },
    razorpayOrderId: {
      type: String,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      index: true,
    },
    razorpaySignature: {
      type: String,
    },
    paymentMethod: {
      type: String,
      default: "razorpay",
    },
    status: {
      type: String,
      enum: [
        "CREATED",
        "PENDING",
        "PAID",
        "FAILED",
        "REFUNDED",
        "PARTIALLY_REFUNDED",
        "CANCELLED",
      ],
      default: "CREATED",
      index: true,
    },
    refundStatus: {
      type: String,
      enum: ["NONE", "PARTIAL", "FULL"],
      default: "NONE",
    },
    refundAmount: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", PaymentSchema);
