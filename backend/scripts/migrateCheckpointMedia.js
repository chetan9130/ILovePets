const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const { cloudinary } = require("../config/cloudinary");
const MediaAsset = require("../models/MediaAsset");

const CHECKPOINT_DIR = path.resolve(__dirname, "../../ILovePets-Media-Checkpoint");
const FILES_JSON = path.join(CHECKPOINT_DIR, "exports", "Files.json");
const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

const MAX_BYTES = 9.5 * 1024 * 1024; // Cloudinary standard 10MB image limit
const CONCURRENCY = 8;

function resizeLargeImageWindows(inputPath, maxWidth = 2200, quality = 85) {
  const tmpOut = path.join(os.tmpdir(), `ilp_resized_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`);
  const psScript = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile('${inputPath.replace(/'/g, "''")}')
$ratio = [Math]::Min(1.0, ${maxWidth} / [double]$src.Width)
$newW = [int]([Math]::Round($src.Width * $ratio))
$newH = [int]([Math]::Round($src.Height * $ratio))
$bmp = New-Object System.Drawing.Bitmap($newW, $newH)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($src, 0, 0, $newW, $newH)
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]${quality})
$bmp.Save('${tmpOut.replace(/'/g, "''")}', $codec, $ep)
$g.Dispose()
$bmp.Dispose()
$src.Dispose()
`;
  execFileSync("powershell.exe", ["-NoProfile", "-Command", psScript], { stdio: "pipe" });
  return tmpOut;
}

async function uploadFileToCloudinary(filePath, sha256) {
  let uploadPath = filePath;
  let tmpPath = null;
  const stats = fs.statSync(filePath);

  if (stats.size > MAX_BYTES) {
    tmpPath = resizeLargeImageWindows(filePath, 2200, 84);
    uploadPath = tmpPath;
  }

  try {
    const result = await cloudinary.uploader.upload(uploadPath, {
      folder: "ilovepets-media",
      public_id: sha256.slice(0, 32),
      overwrite: false,
      unique_filename: false,
      resource_type: "image",
      quality: "auto",
      fetch_format: "auto",
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width || null,
      height: result.height || null,
      bytes: result.bytes || stats.size,
    };
  } finally {
    if (tmpPath && fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
  }
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current], current);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.");

  const rawFiles = JSON.parse(fs.readFileSync(FILES_JSON, "utf8"));
  const imageEntries = rawFiles.filter((f) => f.kind === "image" && f.file && f.sha256);

  // Deduplicate by sha256, keeping all alias URLs
  const bySha = new Map();
  for (const entry of imageEntries) {
    const fullPath = path.join(CHECKPOINT_DIR, entry.file);
    if (!fs.existsSync(fullPath)) continue;

    if (!bySha.has(entry.sha256)) {
      bySha.set(entry.sha256, {
        sha256: entry.sha256,
        originalUrl: entry.url,
        aliasUrls: [entry.url],
        wpMediaId: entry.media_id ? Number(entry.media_id) : null,
        alt: (entry.alt || "").trim(),
        caption: (entry.caption || "").trim(),
        mime: entry.mime || "image/jpeg",
        bytes: Number(entry.bytes) || fs.statSync(fullPath).size,
        width: entry.width ? Number(entry.width) : null,
        height: entry.height ? Number(entry.height) : null,
        localArchivePath: entry.file,
        fullPath,
      });
    } else {
      const existing = bySha.get(entry.sha256);
      if (!existing.aliasUrls.includes(entry.url)) {
        existing.aliasUrls.push(entry.url);
      }
      if (!existing.alt && entry.alt) existing.alt = entry.alt.trim();
      if (!existing.wpMediaId && entry.media_id) existing.wpMediaId = Number(entry.media_id);
    }
  }

  const assets = Array.from(bySha.values());
  console.log(`Found ${assets.length} unique image assets to migrate.`);

  // Pre-fetch already migrated assets from MongoDB
  const existingDocs = await MediaAsset.find({}, { sha256: 1 }).lean();
  const existingSet = new Set(existingDocs.map((d) => d.sha256));
  const toMigrate = assets.filter((a) => !existingSet.has(a.sha256));
  console.log(`Already in DB: ${existingSet.size}. Remaining to upload: ${toMigrate.length}.`);

  let uploaded = 0;
  let failed = 0;

  await runPool(toMigrate, CONCURRENCY, async (asset) => {
    try {
      const cloud = await uploadFileToCloudinary(asset.fullPath, asset.sha256);
      await MediaAsset.updateOne(
        { sha256: asset.sha256 },
        {
          $set: {
            originalUrl: asset.originalUrl,
            aliasUrls: asset.aliasUrls,
            cloudinaryUrl: cloud.url,
            cloudinaryPublicId: cloud.publicId,
            wpMediaId: asset.wpMediaId,
            alt: asset.alt,
            caption: asset.caption,
            mime: asset.mime,
            bytes: cloud.bytes || asset.bytes,
            width: asset.width || cloud.width,
            height: asset.height || cloud.height,
            localArchivePath: asset.localArchivePath,
          },
        },
        { upsert: true }
      );
      uploaded++;
      if (uploaded % 25 === 0 || uploaded === toMigrate.length) {
        console.log(`Progress: ${uploaded}/${toMigrate.length} uploaded (${failed} failed)`);
      }
    } catch (err) {
      failed++;
      console.error(`Failed [${asset.localArchivePath}] (${asset.originalUrl}):`, err.message);
    }
  });

  const totalInDb = await MediaAsset.countDocuments();
  console.log(`\nMedia migration finished! Uploaded: ${uploaded}, Failed: ${failed}, Total in MediaAsset DB: ${totalInDb}`);
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Fatal media migration error:", err);
  process.exit(1);
});
