const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const ContentCategory = require("../models/ContentCategory");
const Article = require("../models/Article");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
const SITE_ORIGIN = (process.env.FRONTEND_URL || "https://www.ilovepets.com").replace(/\/+$/, "");
const OUTPUT_PATH = path.resolve(__dirname, "../../frontend/public/sitemap.xml");

async function main() {
  await mongoose.connect(MONGO_URI);
  const [categories, articles] = await Promise.all([
    ContentCategory.find().sort({ displayOrder: 1 }).lean(),
    Article.find({ status: "published" }).sort({ categorySlug: 1, slug: 1 }).lean(),
  ]);

  const entries = [];
  const seen = new Set();

  const add = (locPath, lastmod, priority, changefreq) => {
    const normalized = locPath.startsWith("/") ? locPath : `/${locPath}`;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    const dateStr = lastmod ? new Date(lastmod).toISOString().split("T")[0] : new Date().toISOString().split("T")[0];
    entries.push(
      `  <url>\n    <loc>${SITE_ORIGIN}${normalized}</loc>\n    <lastmod>${dateStr}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
    );
  };

  [
    ["/", "1.0", "daily"],
    ["/store", "0.9", "daily"],
    ["/adoption-marketplace", "0.9", "daily"],
    ["/breeding-match", "0.8", "weekly"],
    ["/vets", "0.9", "weekly"],
    ["/grooming-vet", "0.8", "weekly"],
    ["/guides", "0.9", "weekly"],
    ["/breeds/dogs", "0.9", "weekly"],
    ["/breeds/cats", "0.9", "weekly"],
    ["/articles", "0.85", "weekly"],
    ["/about", "0.6", "monthly"],
    ["/contact", "0.6", "monthly"],
    ["/privacy", "0.4", "yearly"],
    ["/terms", "0.4", "yearly"],
    ["/dmca", "0.4", "yearly"],
    ["/scholarship", "0.6", "monthly"],
  ].forEach(([p, prio, freq]) => add(p, new Date(), prio, freq));

  categories.forEach((c) => {
    add(c.seo?.canonicalPath || `/category/${c.slug}`, c.updatedAt, "0.85", "weekly");
  });

  articles.forEach((a) => {
    add(
      a.seo?.canonicalPath || `/articles/${a.slug}`,
      a.wpSource?.modifiedAt || a.updatedAt,
      a.contentType === "breed-guide" ? "0.85" : "0.75",
      "monthly"
    );
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
  fs.writeFileSync(OUTPUT_PATH, xml, "utf8");
  console.log(`Generated ${OUTPUT_PATH} with ${entries.length} SEO URLs.`);
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
