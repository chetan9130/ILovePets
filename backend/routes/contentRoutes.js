const express = require("express");
const router = express.Router();
const ContentCategory = require("../models/ContentCategory");
const Article = require("../models/Article");
const MediaAsset = require("../models/MediaAsset");

const SITE_ORIGIN = (process.env.FRONTEND_URL || "https://www.ilovepets.com").replace(/\/+$/, "");

// GET /api/content/categories
router.get("/content/categories", async (req, res, next) => {
  try {
    const categories = await ContentCategory.find()
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/categories/:slug
router.get("/content/categories/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const category = await ContentCategory.findOne({ slug }).lean();
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const filter = {
      status: "published",
      $or: [{ categorySlug: slug }, { secondaryCategories: slug }],
    };

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .select("-contentHtml -plainText")
        .sort({ isHubPage: -1, featured: -1, publishedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Article.countDocuments(filter),
    ]);

    res.json({
      success: true,
      category,
      articles,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/articles
router.get("/content/articles", async (req, res, next) => {
  try {
    const {
      category,
      species,
      contentType,
      tag,
      featured,
      q,
      includeHub = "true",
    } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));

    const filter = { status: "published" };

    if (category && category !== "all") {
      const catSlug = String(category).toLowerCase().trim();
      filter.$or = [{ categorySlug: catSlug }, { secondaryCategories: catSlug }];
    }
    if (species && species !== "all") {
      filter.species = String(species).toLowerCase().trim();
    }
    if (contentType && contentType !== "all") {
      filter.contentType = String(contentType).toLowerCase().trim();
    }
    if (tag) {
      filter.tags = String(tag).toLowerCase().trim();
    }
    if (featured === "true") {
      filter.featured = true;
    }
    if (includeHub === "false") {
      filter.isHubPage = false;
    }

    if (q && String(q).trim()) {
      const safe = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safe, "i");
      const searchCond = {
        $or: [
          { title: regex },
          { excerpt: regex },
          { tags: regex },
          { categoryName: regex },
          { "seo.keywords": regex },
        ],
      };
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, searchCond];
        delete filter.$or;
      } else {
        Object.assign(filter, searchCond);
      }
    }

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .select("-contentHtml -plainText")
        .sort({ isHubPage: -1, featured: -1, publishedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Article.countDocuments(filter),
    ]);

    res.json({
      success: true,
      articles,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/articles/:slug
router.get("/content/articles/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const article = await Article.findOne({
      status: "published",
      $or: [{ slug }, { "wpSource.originalSlug": slug }],
    }).lean();

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    // Non-blocking view counter increment
    Article.updateOne({ _id: article._id }, { $inc: { views: 1 } }).catch(() => {});

    const related = await Article.find({
      status: "published",
      _id: { $ne: article._id },
      categorySlug: article.categorySlug,
    })
      .select("slug title excerpt categorySlug categoryName species contentType featuredImage readingTimeMinutes seo.canonicalPath publishedAt")
      .sort({ featured: -1, publishedAt: -1 })
      .limit(4)
      .lean();

    res.json({ success: true, article, related });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/media
router.get("/content/media", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));

    const [media, total] = await Promise.all([
      MediaAsset.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MediaAsset.countDocuments(),
    ]);

    res.json({
      success: true,
      media,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/sitemap.xml
router.get("/content/sitemap.xml", async (req, res, next) => {
  try {
    const [categories, articles] = await Promise.all([
      ContentCategory.find().select("slug seo.canonicalPath updatedAt").lean(),
      Article.find({ status: "published" })
        .select("slug seo.canonicalPath updatedAt wpSource.modifiedAt")
        .lean(),
    ]);

    const staticUrls = [
      { loc: "/", priority: "1.0", changefreq: "daily" },
      { loc: "/store", priority: "0.9", changefreq: "daily" },
      { loc: "/adoption-marketplace", priority: "0.9", changefreq: "daily" },
      { loc: "/breeding-match", priority: "0.8", changefreq: "weekly" },
      { loc: "/vets", priority: "0.9", changefreq: "weekly" },
      { loc: "/grooming-vet", priority: "0.8", changefreq: "weekly" },
      { loc: "/guides", priority: "0.9", changefreq: "weekly" },
      { loc: "/breeds/dogs", priority: "0.9", changefreq: "weekly" },
      { loc: "/breeds/cats", priority: "0.9", changefreq: "weekly" },
      { loc: "/articles", priority: "0.8", changefreq: "weekly" },
      { loc: "/about", priority: "0.6", changefreq: "monthly" },
      { loc: "/contact", priority: "0.6", changefreq: "monthly" },
      { loc: "/privacy", priority: "0.4", changefreq: "yearly" },
      { loc: "/terms", priority: "0.4", changefreq: "yearly" },
    ];

    const urlEntries = [];
    const seen = new Set();

    const addUrl = (locPath, lastmod, priority, changefreq) => {
      const normalized = locPath.startsWith("/") ? locPath : `/${locPath}`;
      if (seen.has(normalized)) return;
      seen.add(normalized);
      const lastmodTag = lastmod
        ? `<lastmod>${new Date(lastmod).toISOString().split("T")[0]}</lastmod>`
        : "";
      urlEntries.push(
        `  <url>\n    <loc>${SITE_ORIGIN}${normalized}</loc>\n    ${lastmodTag}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
      );
    };

    staticUrls.forEach((u) => addUrl(u.loc, new Date(), u.priority, u.changefreq));
    categories.forEach((c) => {
      addUrl(c.seo?.canonicalPath || `/category/${c.slug}`, c.updatedAt, "0.8", "weekly");
    });
    articles.forEach((a) => {
      addUrl(
        a.seo?.canonicalPath || `/articles/${a.slug}`,
        a.wpSource?.modifiedAt || a.updatedAt,
        a.contentType === "breed-guide" ? "0.85" : "0.75",
        "monthly"
      );
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join("\n")}\n</urlset>`;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
