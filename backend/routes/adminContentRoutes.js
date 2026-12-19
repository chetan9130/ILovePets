const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const router = express.Router();

const Product = require("../models/Product");
const Article = require("../models/Article");
const ContentCategory = require("../models/ContentCategory");
const MediaAsset = require("../models/MediaAsset");
const PetContestEntry = require("../models/PetContestEntry");
const User = require("../models/User");
const Vendor = require("../models/Vendor");
const Vet = require("../models/Vet");
const Agent = require("../models/Agent");
const DeliveryPartner = require("../models/DeliveryPartner");
const Order = require("../models/Order");
const Pet = require("../models/Pets");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// 1. Executive Overview Summary (auto-refreshed every 20s)
router.get("/admin/overview-summary", async (req, res, next) => {
  try {
    const [
      productsCount,
      articlesCount,
      categoriesCount,
      mediaCount,
      contestCount,
      customersCount,
      petsCount,
      ordersCount,
      vetsCount,
      vendorsCount,
      agentsCount,
      deliveryCount,
    ] = await Promise.all([
      Product.countDocuments(),
      Article.countDocuments(),
      ContentCategory.countDocuments(),
      MediaAsset.countDocuments(),
      PetContestEntry.countDocuments(),
      User.countDocuments(),
      Pet.countDocuments(),
      Order.countDocuments(),
      Vet.countDocuments(),
      Vendor.countDocuments(),
      Agent.countDocuments(),
      DeliveryPartner.countDocuments(),
    ]);

    res.json({
      success: true,
      summary: {
        productsCount,
        articlesCount,
        categoriesCount,
        mediaCount,
        contestCount,
        customersCount,
        petsCount,
        ordersCount,
        vetsCount,
        vendorsCount,
        agentsCount,
        deliveryCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// 2. Customers CRM — Full CRUD
router.get("/admin/customers", async (req, res, next) => {
  try {
    const customers = await User.find({})
      .select("-password -otp -resetPasswordOTP -resetPasswordExpires")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ success: true, customers });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/customers", async (req, res, next) => {
  try {
    const { firstName, lastName = "", email = "", phone, password = "ChangeMe123!" } = req.body || {};
    if (!firstName || !phone) {
      return res.status(400).json({ success: false, message: "First name and phone number are required." });
    }
    const hashedPassword = await bcrypt.hash(String(password), 10);
    const created = await User.create({
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      password: hashedPassword,
      role: "user",
      isVerified: true,
    });
    const safe = { ...created };
    delete safe.password;
    res.status(201).json({ success: true, customer: safe });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/customers/:id", async (req, res, next) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body || {};
    const updates = {};
    if (firstName !== undefined) updates.firstName = String(firstName).trim();
    if (lastName !== undefined) updates.lastName = String(lastName).trim();
    if (email !== undefined) updates.email = String(email).trim().toLowerCase();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (password && String(password).trim()) {
      updates.password = await bcrypt.hash(String(password).trim(), 10);
    }
    const customer = await User.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true })
      .select("-password")
      .lean();
    if (!customer) return res.status(404).json({ success: false, message: "Customer not found." });
    res.json({ success: true, customer });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/customers/:id", async (req, res, next) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Customer not found." });
    res.json({ success: true, message: "Customer deleted." });
  } catch (err) {
    next(err);
  }
});

// 3. Admin Products CRUD (USD Store Catalog)
router.get("/admin/products", async (req, res, next) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/products", async (req, res, next) => {
  try {
    const { name, category, price, stock, description, imageUrl, isActive = true } = req.body || {};
    if (!name || !category || price === undefined) {
      return res.status(400).json({ success: false, message: "Name, category, and price are required." });
    }
    const vendor = await Vendor.findOne({}).lean();
    const product = await Product.create({
      vendorId: vendor ? vendor._id : "admin",
      name: String(name).trim(),
      category: String(category).trim(),
      price: Number(price),
      stock: Number(stock ?? 20),
      description: String(description || "").trim(),
      imageUrl: String(imageUrl || "").trim(),
      images: imageUrl ? [{ url: String(imageUrl).trim(), public_id: "external" }] : [],
      isActive: Boolean(isActive),
    });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/products/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "category", "price", "stock", "description", "imageUrl", "isActive"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        updates[k] = k === "price" || k === "stock" ? Number(req.body[k]) : req.body[k];
      }
    }
    if (updates.imageUrl) {
      updates.images = [{ url: updates.imageUrl, public_id: "external" }];
    }
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/products/:id", async (req, res, next) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Product not found." });
    res.json({ success: true, message: "Product deleted." });
  } catch (err) {
    next(err);
  }
});

// 4. Admin Blogs, Breed Guides & SEO CRUD
router.get("/admin/articles", async (req, res, next) => {
  try {
    const articles = await Article.find({})
      .select("-plainText")
      .sort({ publishedAt: -1 })
      .limit(500)
      .lean();
    res.json({ success: true, articles });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/articles", async (req, res, next) => {
  try {
    const {
      title,
      slug,
      categorySlug = "dogs",
      categoryName = "Dogs",
      species = "dog",
      contentType = "article",
      excerpt = "",
      contentHtml = "",
      featuredImageUrl = "",
      seoTitle,
      seoDescription,
      status = "published",
    } = req.body || {};

    if (!title || !contentHtml) {
      return res.status(400).json({ success: false, message: "Title and content are required." });
    }

    const cleanSlug = (slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const canonicalPath =
      categorySlug === "dog-breeds"
        ? `/breeds/dogs/${cleanSlug}`
        : categorySlug === "cat-breeds"
          ? `/breeds/cats/${cleanSlug}`
          : `/articles/${cleanSlug}`;

    const plainText = String(contentHtml).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;

    const article = await Article.create({
      slug: cleanSlug,
      title: String(title).trim(),
      excerpt: String(excerpt || plainText.slice(0, 180)).trim(),
      contentHtml,
      plainText,
      categorySlug,
      categoryName,
      species,
      contentType,
      wordCount,
      readingTimeMinutes: Math.max(1, Math.round(wordCount / 220)),
      featuredImage: { url: featuredImageUrl, alt: title },
      seo: {
        title: seoTitle || `${title} | ILovePets`,
        description: seoDescription || excerpt || plainText.slice(0, 155),
        canonicalPath,
        ogImage: featuredImageUrl || "/brand/hero.webp",
        ogType: "article",
        robots: "index, follow",
        schemaType: "Article",
      },
      status,
      publishedAt: new Date().toISOString(),
    });

    res.status(201).json({ success: true, article });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/articles/:id", async (req, res, next) => {
  try {
    const { title, excerpt, categorySlug, categoryName, status, featured, seoTitle, seoDescription, contentHtml, featuredImageUrl } =
      req.body || {};
    const updates = {};
    if (title !== undefined) updates.title = String(title).trim();
    if (excerpt !== undefined) updates.excerpt = String(excerpt).trim();
    if (categorySlug !== undefined) updates.categorySlug = categorySlug;
    if (categoryName !== undefined) updates.categoryName = categoryName;
    if (status !== undefined) updates.status = status;
    if (featured !== undefined) updates.featured = Boolean(featured);
    if (seoTitle !== undefined) updates["seo.title"] = String(seoTitle).trim();
    if (seoDescription !== undefined) updates["seo.description"] = String(seoDescription).trim();
    if (featuredImageUrl !== undefined) {
      updates["featuredImage.url"] = String(featuredImageUrl).trim();
      updates["seo.ogImage"] = String(featuredImageUrl).trim();
    }
    if (contentHtml !== undefined) {
      updates.contentHtml = contentHtml;
      const plain = String(contentHtml).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      updates.plainText = plain;
      updates.wordCount = plain ? plain.split(/\s+/).length : 0;
      updates.readingTimeMinutes = Math.max(1, Math.round(updates.wordCount / 220));
    }

    const article = await Article.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!article) return res.status(404).json({ success: false, message: "Article not found." });
    res.json({ success: true, article });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/articles/:id", async (req, res, next) => {
  try {
    const deleted = await Article.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Article not found." });
    res.json({ success: true, message: "Article deleted." });
  } catch (err) {
    next(err);
  }
});

// 5. Admin Media Library (637+ Cloudinary Assets)
router.get("/admin/media", async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 60));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const q = String(req.query.q || "").trim();

    const filter = q
      ? {
          $or: [
            { originalUrl: { $regex: q, $options: "i" } },
            { alt: { $regex: q, $options: "i" } },
            { cloudinaryPublicId: { $regex: q, $options: "i" } },
          ],
        }
      : {};

    const [media, total] = await Promise.all([
      MediaAsset.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MediaAsset.countDocuments(filter),
    ]);

    res.json({ success: true, media, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/media/upload", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image file provided." });
    }
    const sha256 = crypto.createHash("sha256").update(req.file.buffer).digest("hex");
    const uploaded = await uploadToCloudinary(req.file.buffer, "ilovepets-media");
    const asset = await MediaAsset.create({
      sha256,
      originalUrl: uploaded.url,
      aliasUrls: [uploaded.url],
      cloudinaryUrl: uploaded.url,
      cloudinaryPublicId: uploaded.public_id,
      alt: req.body?.alt || req.file.originalname || "Uploaded media",
      mime: req.file.mimetype || "image/jpeg",
      bytes: req.file.size || 0,
    });
    res.status(201).json({ success: true, asset });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/media/:id", async (req, res, next) => {
  try {
    const { alt, caption } = req.body || {};
    const updates = {};
    if (alt !== undefined) updates.alt = String(alt).trim();
    if (caption !== undefined) updates.caption = String(caption).trim();
    const asset = await MediaAsset.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!asset) return res.status(404).json({ success: false, message: "Media asset not found." });
    res.json({ success: true, asset });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/media/:id", async (req, res, next) => {
  try {
    const deleted = await MediaAsset.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Media asset not found." });
    if (deleted.cloudinaryPublicId) {
      await deleteFromCloudinary(deleted.cloudinaryPublicId).catch(() => {});
    }
    res.json({ success: true, message: "Media asset deleted." });
  } catch (err) {
    next(err);
  }
});

// 6. Admin Pets CRUD
router.get("/admin/pets", async (req, res, next) => {
  try {
    const pets = await Pet.find({}).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ success: true, pets });
  } catch (err) {
    next(err);
  }
});

router.post("/admin/pets", async (req, res, next) => {
  try {
    const { name, type = "Dog", breed = "", age = "", gender = "Male", location = "", photo = "", description = "", isForAdoption = false, postedForBreeding = false } = req.body || {};
    if (!name) return res.status(400).json({ success: false, message: "Pet name is required." });
    const pet = await Pet.create({
      name: String(name).trim(),
      type: String(type).trim(),
      breed: String(breed).trim(),
      age: String(age).trim(),
      gender: String(gender).trim(),
      location: String(location).trim(),
      photo: String(photo).trim(),
      description: String(description).trim(),
      isForAdoption: Boolean(isForAdoption),
      postedForBreeding: Boolean(postedForBreeding),
    });
    res.status(201).json({ success: true, pet });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/pets/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "type", "breed", "age", "gender", "location", "photo", "description", "isForAdoption", "postedForBreeding"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        updates[k] = k === "isForAdoption" || k === "postedForBreeding" ? Boolean(req.body[k]) : req.body[k];
      }
    }
    const pet = await Pet.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!pet) return res.status(404).json({ success: false, message: "Pet not found." });
    res.json({ success: true, pet });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/pets/:id", async (req, res, next) => {
  try {
    const deleted = await Pet.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Pet not found." });
    res.json({ success: true, message: "Pet deleted." });
  } catch (err) {
    next(err);
  }
});

// 7. Admin Orders Update & Delete
router.patch("/admin/orders/:id", async (req, res, next) => {
  try {
    const allowed = ["status", "paymentStatus", "trackingNumber", "totalAmount"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        updates[k] = k === "totalAmount" ? Number(req.body[k]) : req.body[k];
      }
    }
    const order = await Order.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

router.delete("/admin/orders/:id", async (req, res, next) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Order not found." });
    res.json({ success: true, message: "Order deleted." });
  } catch (err) {
    next(err);
  }
});

// 8. Admin Pet Contest Create & Full Update
router.post("/admin/pet-contest/entries", async (req, res, next) => {
  try {
    const { ownerName, email, petName, cityState, story, photoUrl = "", votes = 0, status = "approved" } = req.body || {};
    if (!ownerName || !email || !petName || !cityState || !story) {
      return res.status(400).json({ success: false, message: "All required contest fields must be filled." });
    }
    const entry = await PetContestEntry.create({
      ownerName: String(ownerName).trim(),
      email: String(email).trim().toLowerCase(),
      petName: String(petName).trim(),
      cityState: String(cityState).trim(),
      story: String(story).trim(),
      photoUrl: String(photoUrl).trim(),
      votes: Number(votes || 0),
      status,
      agreedToRules: true,
    });
    res.status(201).json({ success: true, entry });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/pet-contest/entries/:id", async (req, res, next) => {
  try {
    const allowed = ["ownerName", "email", "petName", "cityState", "story", "photoUrl", "votes", "status"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        updates[k] = k === "votes" ? Number(req.body[k]) : req.body[k];
      }
    }
    const entry = await PetContestEntry.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!entry) return res.status(404).json({ success: false, message: "Contest entry not found." });
    res.json({ success: true, entry });
  } catch (err) {
    next(err);
  }
});

// 9. Admin Partner Updates (Vets, Vendors, Agents, Delivery Partners)
router.patch("/admin/vets/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "email", "mobile", "experience", "fee", "status"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = k === "experience" || k === "fee" ? Number(req.body[k]) : req.body[k];
    }
    const vet = await Vet.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!vet) return res.status(404).json({ success: false, message: "Vet not found." });
    res.json({ success: true, vet });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/vendors/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "shopName", "email", "mobile", "status"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found." });
    res.json({ success: true, vendor });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/agents/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "email", "phone", "status"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const agent = await Agent.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!agent) return res.status(404).json({ success: false, message: "Agent not found." });
    res.json({ success: true, agent });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/delivery-partners/:id", async (req, res, next) => {
  try {
    const allowed = ["name", "email", "phone", "status"];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const deliveryPartner = await DeliveryPartner.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!deliveryPartner) return res.status(404).json({ success: false, message: "Delivery partner not found." });
    res.json({ success: true, deliveryPartner });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
