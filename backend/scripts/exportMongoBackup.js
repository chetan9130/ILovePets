const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
const BACKUP_DIR = path.resolve(__dirname, "../supabase/mongo-backup");

function serializeValue(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof Date) return val.toISOString();
  if (val && typeof val === "object" && val._bsontype === "ObjectId") return val.toString();
  if (val && typeof val.toHexString === "function") return val.toHexString();
  if (Array.isArray(val)) return val.map(serializeValue);
  if (typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = serializeValue(v);
    }
    return out;
  }
  return val;
}

async function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const manifest = { exportedAt: new Date().toISOString(), collections: {} };

  let totalDocs = 0;
  for (const col of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    if (col.name === "user") continue; // empty legacy singular collection
    const docs = await db.collection(col.name).find({}).toArray();
    const serialized = docs.map(serializeValue);
    fs.writeFileSync(
      path.join(BACKUP_DIR, `${col.name}.json`),
      JSON.stringify(serialized, null, 2),
      "utf8"
    );
    manifest.collections[col.name] = serialized.length;
    totalDocs += serialized.length;
  }

  manifest.totalDocuments = totalDocs;
  fs.writeFileSync(path.join(BACKUP_DIR, "_manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(`Exported ${totalDocs} documents across ${Object.keys(manifest.collections).length} collections to ${BACKUP_DIR}`);
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
