const mongoose = require("mongoose");

const mediaAssetSchema = new mongoose.Schema(
  {
    sha256: { type: String, required: true, unique: true, index: true },
    originalUrl: { type: String, required: true, index: true },
    aliasUrls: [{ type: String }],
    cloudinaryUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
    wpMediaId: { type: Number, default: null, index: true },
    alt: { type: String, default: "" },
    caption: { type: String, default: "" },
    mime: { type: String, default: "image/jpeg" },
    bytes: { type: Number, default: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    localArchivePath: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MediaAsset", mediaAssetSchema);
