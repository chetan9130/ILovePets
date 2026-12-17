const mongoose = require("mongoose");

const contentCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: "" },
    species: {
      type: String,
      enum: ["dog", "cat", "both", "general"],
      default: "general",
    },
    contentType: {
      type: String,
      enum: ["breed-guide", "article", "page"],
      default: "article",
    },
    icon: { type: String, default: "paw" },
    coverImage: { type: String, default: "" },
    displayOrder: { type: Number, default: 0 },
    articleCount: { type: Number, default: 0 },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      keywords: [{ type: String }],
      canonicalPath: { type: String, default: "" },
    },
    wpCategoryId: { type: Number, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ContentCategory", contentCategorySchema);
