const mongoose = require("mongoose");

const SettlementSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    providerType: {
      type: String,
      enum: ["vendor", "vet", "agent", "delivery_partner", "service_provider"],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
    },
    status: {
      type: String,
      enum: ["PENDING", "ELIGIBLE", "PROCESSING", "PAID", "FAILED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    eligibleAt: {
      type: Date,
      required: true,
      index: true,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    processedAt: {
      type: Date,
    },
    paymentProvider: {
      type: String,
      default: "razorpay_test",
    },
    providerSettlementId: {
      type: String,
      default: () => "STL-" + Math.floor(10000000 + Math.random() * 90000000),
    },
    referenceIds: [
      {
        type: String,
      },
    ],
    failureReason: {
      type: String,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settlement", SettlementSchema);
