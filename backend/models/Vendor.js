// models/Vendor.js
const mongoose = require("mongoose");

const VendorSchema = new mongoose.Schema({
  name: { type: String, required: true },

  // NOT mandatory for Admin-Added Vendors
  shopName: { type: String, default: "" },

  email: { type: String, required: true, unique: true, lowercase: true },

  // NOT required (vendors do not log in)
  password: { type: String, default: "" },

  mobile: { type: String },
  shopSince: { type: Date },

  // Single file paths (string) — matches your backend
  idProof: { type: String, default: "" },
  license: { type: String, default: "" },
  shopDocs: { type: String, default: "" },
  photo: { type: String, default: "" },


  settings: {
    payoutMethod: { type: String, default: "bank" },
    currency: { type: String, default: "USD" }
  },

  status: { type: String, enum: ["active", "inactive"], default: "active" },
  submitBy:{type:String, enum:["admin","agent"],default:"admin"},
  agentId: { type: mongoose.Schema.Types.ObjectId, ref: "Agent" },

}, { timestamps: true });

module.exports = mongoose.model("Vendor", VendorSchema);
