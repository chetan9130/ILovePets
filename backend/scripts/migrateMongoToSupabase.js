const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const { getSupabase, isSupabaseConfigured } = require("../config/supabase");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
const BACKUP_DIR = path.resolve(__dirname, "../supabase/mongo-backup");
const USE_BACKUP = process.argv.includes("--from-backup");
const BATCH_SIZE = 100;

const COLLECTION_MAPPINGS = [
  { mongo: "users", table: "users", cols: (d) => ({ email: d.email || null, phone: d.phone || null, first_name: d.firstName || null, last_name: d.lastName || null, role: d.role || "user" }) },
  { mongo: "admins", table: "admins", cols: (d) => ({ email: d.email || null }) },
  { mongo: "vendors", table: "vendors", cols: (d) => ({ email: d.email || null, name: d.name || null, shop_name: d.shopName || null, status: d.status || null }) },
  { mongo: "sellers", table: "sellers", cols: (d) => ({ email: d.email || null }) },
  { mongo: "agents", table: "agents", cols: (d) => ({ email: d.email || null }) },
  { mongo: "deliverypartners", table: "delivery_partners", cols: (d) => ({ email: d.email || null }) },
  { mongo: "vets", table: "vets", cols: (d) => ({ email: d.email || null, name: d.name || null, status: d.status || null }) },
  { mongo: "vetslots", table: "vet_slots", cols: (d) => ({ vet_id: d.vetId || null, date: d.date || null }) },
  { mongo: "products", table: "products", cols: (d) => ({ vendor_id: d.vendorId || null, name: d.name || "Untitled Product", category: d.category || "Accessories", price: Number(d.price || 0), stock: Number(d.stock || 0), is_active: d.isActive !== false, image_url: d.imageUrl || "" }) },
  { mongo: "pets", table: "pets", cols: (d) => ({ owner_id: d.ownerId || null, name: d.name || null, type: d.type || null, breed: d.breed || null, is_for_adoption: Boolean(d.isForAdoption), posted_for_breeding: Boolean(d.postedForBreeding) }) },
  { mongo: "orders", table: "orders", cols: (d) => ({ user_id: d.userId || null, vendor_id: d.vendorId || null, agent_id: d.agentId || null, delivery_partner_id: d.deliveryPartnerId || null, status: d.status || null, payment_status: d.paymentStatus || null, total_amount: Number(d.totalAmount || 0), tracking_number: d.trackingNumber || null }) },
  { mongo: "appointments", table: "appointments", cols: (d) => ({ user_id: d.userId || null, vet_id: d.vetId || null, status: d.status || null, date: d.date || null }) },
  { mongo: "payments", table: "payments", cols: (d) => ({ user_id: d.userId || null, order_id: d.orderId || null, status: d.status || null, currency: d.currency || "USD", amount: Number(d.amount || 0) }) },
  { mongo: "returns", table: "returns", cols: (d) => ({ order_id: d.orderId || null, user_id: d.userId || null, vendor_id: d.vendorId || null, status: d.status || null }) },
  { mongo: "settlements", table: "settlements", cols: (d) => ({ provider_id: d.providerId || null, status: d.status || null, currency: d.currency || "USD", amount: Number(d.amount || 0) }) },
  { mongo: "ledgers", table: "ledgers", cols: (d) => ({ provider_id: d.providerId || null, entry_type: d.entryType || null }) },
  { mongo: "commissionconfigs", table: "commission_configs", cols: (d) => ({ service_type: d.serviceType || null }) },
  { mongo: "providerpaymentaccounts", table: "provider_payment_accounts", cols: (d) => ({ provider_id: d.providerId || null }) },
  { mongo: "notifications", table: "notifications", cols: (d) => ({ recipient_id: d.recipientId || null, recipient_role: d.recipientRole || null, is_read: Boolean(d.isRead) }) },
  { mongo: "pushtokens", table: "push_tokens", cols: (d) => ({ user_id: d.userId || null, token: d.token || null }) },
  { mongo: "contentcategories", table: "content_categories", cols: (d) => ({ slug: d.slug, name: d.name, species: d.species || "general", content_type: d.contentType || "article", display_order: Number(d.displayOrder || 0), article_count: Number(d.articleCount || 0), cover_image: d.coverImage || "" }) },
  { mongo: "articles", table: "articles", cols: (d) => ({ slug: d.slug, title: d.title, category_slug: d.categorySlug, category_name: d.categoryName, species: d.species || "general", content_type: d.contentType || "article", status: d.status || "published", featured: Boolean(d.featured), is_hub_page: Boolean(d.isHubPage), views: Number(d.views || 0), published_at: d.publishedAt || new Date().toISOString() }) },
  { mongo: "mediaassets", table: "media_assets", cols: (d) => ({ sha256: d.sha256, original_url: d.originalUrl, cloudinary_url: d.cloudinaryUrl, cloudinary_public_id: d.cloudinaryPublicId, wp_media_id: d.wpMediaId ? Number(d.wpMediaId) : null }) },
];

function serialize(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof Date) return val.toISOString();
  if (val && typeof val === "object" && (val._bsontype === "ObjectId" || typeof val.toHexString === "function")) {
    return val.toString();
  }
  if (Array.isArray(val)) return val.map(serialize);
  if (typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = serialize(v);
    return out;
  }
  return val;
}

async function loadSourceDocs(mongoName, db) {
  if (USE_BACKUP) {
    const file = path.join(BACKUP_DIR, `${mongoName}.json`);
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf8"));
  }
  const raw = await db.collection(mongoName).find({}).toArray();
  return raw.map(serialize);
}

async function main() {
  if (!isSupabaseConfigured()) {
    console.error("ERROR: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env first.");
    process.exit(1);
  }

  const sb = getSupabase();
  let db = null;

  if (!USE_BACKUP) {
    console.log("Connecting to MongoDB source...");
    await mongoose.connect(MONGO_URI);
    db = mongoose.connection.db;
    console.log("MongoDB connected.");
  } else {
    console.log(`Reading from local JSON backup: ${BACKUP_DIR}`);
  }

  const summary = [];
  let totalMigrated = 0;

  for (const map of COLLECTION_MAPPINGS) {
    const docs = await loadSourceDocs(map.mongo, db);
    if (docs.length === 0) {
      summary.push({ mongo: map.mongo, table: map.table, source: 0, migrated: 0 });
      continue;
    }

    const rows = docs.map((d) => {
      const id = String(d._id || d.id);
      const doc = { ...d, _id: id };
      const now = new Date().toISOString();
      return {
        id,
        ...map.cols(doc),
        data: doc,
        created_at: doc.createdAt || now,
        updated_at: doc.updatedAt || now,
      };
    });

    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const chunk = rows.slice(i, i + BATCH_SIZE);
      const { error } = await sb.from(map.table).upsert(chunk, { onConflict: "id" });
      if (error) {
        throw new Error(`Failed migrating ${map.mongo} -> ${map.table} (batch ${i}): ${error.message}`);
      }
    }

    const { count, error: countErr } = await sb
      .from(map.table)
      .select("id", { count: "exact", head: true });

    if (countErr) {
      throw new Error(`Count verification failed on ${map.table}: ${countErr.message}`);
    }

    totalMigrated += rows.length;
    summary.push({ mongo: map.mongo, table: map.table, source: docs.length, migrated: count });
    console.log(`  ✓ ${map.mongo.padEnd(24)} -> ${map.table.padEnd(26)} (${docs.length} source / ${count} in Supabase)`);
  }

  console.log(`\nMigration complete! Total documents upserted into Supabase: ${totalMigrated}`);
  console.table(summary.filter((s) => s.source > 0));

  if (db) await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Fatal migration error:", err.message);
  process.exit(1);
});
