const crypto = require("crypto");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const { cloudinary } = require("../config/cloudinary");
const Article = require("../models/Article");
const MediaAsset = require("../models/MediaAsset");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
const CONCURRENCY = 6;

function normalizeUrl(url) {
  return (url || "")
    .trim()
    .replace(/^http:\/\//i, "https://")
    .replace(/^https:\/\/ilovepets\.com/i, "https://www.ilovepets.com")
    .split("?")[0];
}

function stripSizeSuffix(url) {
  return normalizeUrl(url)
    .replace(/-\d+x\d+(\.[a-zA-Z0-9]+)$/, "$1")
    .replace(/-scaled(\.[a-zA-Z0-9]+)$/, "$1");
}

async function fetchImageBuffer(url) {
  const candidates = [url];
  const base = stripSizeSuffix(url);
  if (base !== normalizeUrl(url)) candidates.push(base);

  for (const candidate of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(candidate, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ILovePetsMigrator/1.0)",
          Accept: "image/*,*/*;q=0.8",
        },
        redirect: "follow",
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (!contentType.startsWith("image/")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 100) continue;
      return { buffer: buf, mime: contentType.split(";")[0], fetchedUrl: candidate };
    } catch {
      // try next candidate
    }
  }
  return null;
}

function uploadBufferToCloudinary(buffer, sha256) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "ilovepets-media",
        public_id: sha256.slice(0, 32),
        overwrite: false,
        unique_filename: false,
        resource_type: "image",
        quality: "auto",
        fetch_format: "auto",
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width || null,
          height: result.height || null,
          bytes: result.bytes || buffer.length,
        });
      }
    );
    stream.end(buffer);
  });
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const current = idx++;
      await worker(items[current], current);
    }
  });
  await Promise.all(runners);
}

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.");

  // Load existing MediaAssets for quick URL/SHA lookup
  const existingAssets = await MediaAsset.find().lean();
  const shaToAsset = new Map(existingAssets.map((a) => [a.sha256, a]));
  const urlToCloud = new Map();
  for (const a of existingAssets) {
    for (const u of [a.originalUrl, ...(a.aliasUrls || [])]) {
      if (u) {
        urlToCloud.set(normalizeUrl(u), a);
        urlToCloud.set(stripSizeSuffix(u), a);
      }
    }
  }

  // Collect all remaining ilovepets.com/wp-content/uploads URLs across all articles
  const articles = await Article.find().lean();
  const remainingUrls = new Set();

  for (const doc of articles) {
    if (doc.featuredImage?.url && /ilovepets\.com\/wp-content\/uploads/i.test(doc.featuredImage.url)) {
      remainingUrls.add(doc.featuredImage.url);
    }
    if (doc.seo?.ogImage && /ilovepets\.com\/wp-content\/uploads/i.test(doc.seo.ogImage)) {
      remainingUrls.add(doc.seo.ogImage);
    }
    for (const g of doc.galleryImages || []) {
      if (g.url && /ilovepets\.com\/wp-content\/uploads/i.test(g.url)) {
        remainingUrls.add(g.url);
      }
    }
    const re = /src="(https?:\/\/[^"]*ilovepets\.com\/wp-content\/uploads\/[^"]+)"/gi;
    let m;
    while ((m = re.exec(doc.contentHtml || "")) !== null) {
      remainingUrls.add(m[1]);
    }
  }

  const urls = Array.from(remainingUrls);
  console.log(`Found ${urls.length} unique remaining ilovepets.com image URLs to migrate.`);

  let uploaded = 0;
  let reused = 0;
  let failed = 0;
  const resolvedMap = new Map(); // rawUrl -> { url, publicId, width, height }

  await runPool(urls, CONCURRENCY, async (rawUrl) => {
    const norm = normalizeUrl(rawUrl);
    const base = stripSizeSuffix(rawUrl);

    if (urlToCloud.has(norm) || urlToCloud.has(base)) {
      const existing = urlToCloud.get(norm) || urlToCloud.get(base);
      resolvedMap.set(rawUrl, {
        url: existing.cloudinaryUrl,
        publicId: existing.cloudinaryPublicId,
        width: existing.width,
        height: existing.height,
      });
      reused++;
      return;
    }

    const fetched = await fetchImageBuffer(rawUrl);
    if (!fetched) {
      failed++;
      return;
    }

    const sha256 = crypto.createHash("sha256").update(fetched.buffer).digest("hex");

    if (shaToAsset.has(sha256)) {
      const existing = shaToAsset.get(sha256);
      resolvedMap.set(rawUrl, {
        url: existing.cloudinaryUrl,
        publicId: existing.cloudinaryPublicId,
        width: existing.width,
        height: existing.height,
      });
      await MediaAsset.updateOne(
        { sha256 },
        { $addToSet: { aliasUrls: rawUrl } }
      );
      reused++;
      return;
    }

    try {
      const cloud = await uploadBufferToCloudinary(fetched.buffer, sha256);
      const doc = {
        sha256,
        originalUrl: rawUrl,
        aliasUrls: [rawUrl],
        cloudinaryUrl: cloud.url,
        cloudinaryPublicId: cloud.publicId,
        mime: fetched.mime,
        bytes: cloud.bytes,
        width: cloud.width,
        height: cloud.height,
        localArchivePath: "",
      };
      await MediaAsset.updateOne({ sha256 }, { $set: doc }, { upsert: true });
      shaToAsset.set(sha256, doc);
      urlToCloud.set(norm, doc);
      urlToCloud.set(base, doc);
      resolvedMap.set(rawUrl, {
        url: cloud.url,
        publicId: cloud.publicId,
        width: cloud.width,
        height: cloud.height,
      });
      uploaded++;
      if ((uploaded + reused + failed) % 25 === 0) {
        console.log(`Progress: ${uploaded + reused + failed}/${urls.length} (uploaded: ${uploaded}, reused: ${reused}, failed: ${failed})`);
      }
    } catch (err) {
      failed++;
      console.error(`Upload error for ${rawUrl}:`, err.message);
    }
  });

  console.log(`\nDownload/Upload complete -> uploaded: ${uploaded}, reused: ${reused}, failed: ${failed}`);

  // Update all Articles in MongoDB with the newly migrated Cloudinary URLs
  let updatedArticles = 0;
  for (const doc of articles) {
    let changed = false;
    const updates = {};

    if (doc.featuredImage?.url && resolvedMap.has(doc.featuredImage.url)) {
      const m = resolvedMap.get(doc.featuredImage.url);
      updates["featuredImage.url"] = m.url;
      updates["featuredImage.cloudinaryPublicId"] = m.publicId || "";
      if (m.width) updates["featuredImage.width"] = m.width;
      if (m.height) updates["featuredImage.height"] = m.height;
      updates["seo.ogImage"] = m.url;
      changed = true;
    } else if (doc.seo?.ogImage && resolvedMap.has(doc.seo.ogImage)) {
      updates["seo.ogImage"] = resolvedMap.get(doc.seo.ogImage).url;
      changed = true;
    }

    if (Array.isArray(doc.galleryImages) && doc.galleryImages.length > 0) {
      let galChanged = false;
      const newGal = doc.galleryImages.map((g) => {
        if (g.url && resolvedMap.has(g.url)) {
          galChanged = true;
          return { ...g, url: resolvedMap.get(g.url).url };
        }
        return g;
      });
      if (galChanged) {
        updates.galleryImages = newGal;
        changed = true;
      }
    }

    if (doc.contentHtml && /ilovepets\.com\/wp-content\/uploads/i.test(doc.contentHtml)) {
      let htmlChanged = false;
      const newHtml = doc.contentHtml.replace(
        /src="(https?:\/\/[^"]*ilovepets\.com\/wp-content\/uploads\/[^"]+)"/gi,
        (match, foundUrl) => {
          if (resolvedMap.has(foundUrl)) {
            htmlChanged = true;
            return `src="${resolvedMap.get(foundUrl).url}"`;
          }
          return match;
        }
      );
      if (htmlChanged) {
        updates.contentHtml = newHtml;
        changed = true;
      }
    }

    if (changed) {
      await Article.updateOne({ _id: doc._id }, { $set: updates });
      updatedArticles++;
    }
  }

  const totalMedia = await MediaAsset.countDocuments();
  const cloudFeat = await Article.countDocuments({ "featuredImage.url": /cloudinary/ });
  const wpFeatLeft = await Article.countDocuments({ "featuredImage.url": /ilovepets\.com/ });

  console.log(`\n=== FINAL MEDIA COVERAGE ===`);
  console.log(`Articles updated: ${updatedArticles}`);
  console.log(`Total MediaAsset docs in MongoDB: ${totalMedia}`);
  console.log(`Articles with Cloudinary featured image: ${cloudFeat}`);
  console.log(`Articles still referencing ilovepets.com featured image: ${wpFeatLeft}`);

  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
