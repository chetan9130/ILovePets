const mongoose = require("mongoose");

const tocItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    level: { type: Number, default: 2 },
  },
  { _id: false }
);

const articleSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    excerpt: { type: String, default: "" },
    contentHtml: { type: String, required: true },
    plainText: { type: String, default: "" },

    // Categorization
    categorySlug: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    secondaryCategories: [{ type: String, index: true }],
    species: {
      type: String,
      enum: ["dog", "cat", "both", "general"],
      default: "general",
      index: true,
    },
    contentType: {
      type: String,
      enum: ["breed-guide", "article", "page"],
      default: "article",
      index: true,
    },
    isHubPage: { type: Boolean, default: false },
    tags: [{ type: String, index: true }],

    // Media
    featuredImage: {
      url: { type: String, default: "" },
      alt: { type: String, default: "" },
      width: { type: Number, default: null },
      height: { type: Number, default: null },
      cloudinaryPublicId: { type: String, default: "" },
    },
    galleryImages: [
      {
        url: { type: String },
        alt: { type: String, default: "" },
      },
    ],

    // Structure & Reading Metrics
    tableOfContents: [tocItemSchema],
    wordCount: { type: Number, default: 0 },
    readingTimeMinutes: { type: Number, default: 1 },

    // Full SEO Metadata
    seo: {
      title: { type: String, required: true },
      description: { type: String, required: true },
      keywords: [{ type: String }],
      canonicalPath: { type: String, required: true },
      ogTitle: { type: String, default: "" },
      ogDescription: { type: String, default: "" },
      ogImage: { type: String, default: "" },
      ogType: { type: String, default: "article" },
      robots: { type: String, default: "index, follow" },
      schemaType: {
        type: String,
        enum: ["Article", "BlogPosting", "WebPage", "CollectionPage"],
        default: "Article",
      },
    },

    // Legacy WordPress Migration Traceability
    wpSource: {
      id: { type: Number, default: null },
      type: { type: String, enum: ["post", "page"], default: "post" },
      originalUrl: { type: String, default: "" },
      originalSlug: { type: String, default: "" },
      publishedAt: { type: Date, default: null },
      modifiedAt: { type: Date, default: null },
    },

    status: {
      type: String,
      enum: ["published", "draft", "archived"],
      default: "published",
      index: true,
    },
    featured: { type: Boolean, default: false, index: true },
    views: { type: Number, default: 0 },
    authorName: { type: String, default: "ILovePets Editorial Team" },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

// Text index for full-text search across titles, excerpts, tags, and body text
articleSchema.index({
  title: "text",
  excerpt: "text",
  tags: "text",
  plainText: "text",
});

module.exports = mongoose.model("Article", articleSchema);
