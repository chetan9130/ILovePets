const express = require("express");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const router = express.Router();
const PetContestEntry = require("../models/PetContestEntry");
const User = require("../models/User");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");

const JWT_SECRET = process.env.JWT_SECRET || "supersecretjwtkeyforoscpetsdashboards";

async function requireLoggedInUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to your account to enter the Pet Contest.",
      });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.id || decoded._id || decoded.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Invalid session token. Please sign in again." });
    }
    const user = await User.findById(userId).select("-password").lean();
    req.contestUser = user || { _id: String(userId), email: decoded.email || "" };
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please sign in again to continue.",
    });
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (JPG, PNG, WebP) are allowed."));
    }
  },
});

// GET /api/pet-contest/entries — list approved contest entries (newest + top voted)
router.get("/pet-contest/entries", async (req, res, next) => {
  try {
    const sort = req.query.sort === "votes" ? { votes: -1, createdAt: -1 } : { createdAt: -1 };
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 48));
    const entries = await PetContestEntry.find({ status: { $in: ["approved", "winner"] } })
      .select("-email")
      .sort(sort)
      .limit(limit)
      .lean();
    res.json({ success: true, entries });
  } catch (err) {
    next(err);
  }
});

// GET /api/pet-contest/my-entries — logged-in user's own entries & live contest status
router.get("/pet-contest/my-entries", requireLoggedInUser, async (req, res, next) => {
  try {
    const userId = String(req.contestUser._id);
    const userEmail = (req.contestUser.email || "").toLowerCase();
    const filter = userEmail
      ? { $or: [{ userId }, { email: userEmail }] }
      : { userId };

    const entries = await PetContestEntry.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, entries });
  } catch (err) {
    next(err);
  }
});

// POST /api/pet-contest/entries — submit a new pet entry (logged-in users only)
router.post("/pet-contest/entries", requireLoggedInUser, upload.single("photo"), async (req, res, next) => {
  try {
    const { ownerName, email, petName, cityState, story, agreedToRules } = req.body;

    if (!ownerName?.trim() || !email?.trim() || !petName?.trim() || !cityState?.trim() || !story?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill out all required fields.",
      });
    }

    if (agreedToRules === "false" || agreedToRules === false) {
      return res.status(400).json({
        success: false,
        message: "You must agree to the Official Contest Rules and photo permissions.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your pet's cutest photo.",
      });
    }

    const uploaded = await uploadToCloudinary(req.file.buffer, "ilovepets-contest");

    const entry = await PetContestEntry.create({
      userId: String(req.contestUser._id),
      ownerPhone: req.contestUser.phone || "",
      ownerName: ownerName.trim(),
      email: email.trim().toLowerCase(),
      petName: petName.trim(),
      cityState: cityState.trim(),
      story: story.trim(),
      photoUrl: uploaded.url,
      photoPublicId: uploaded.public_id,
      votes: 0,
      status: "approved",
      agreedToRules: true,
    });

    const publicEntry = { ...entry };
    delete publicEntry.email;

    res.status(201).json({
      success: true,
      message: `${petName.trim()} has been entered into America's Cutest Pet Contest!`,
      entry: publicEntry,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/pet-contest/entries/:id/vote — increment vote count for a pet
router.post("/pet-contest/entries/:id/vote", async (req, res, next) => {
  try {
    const updated = await PetContestEntry.findByIdAndUpdate(
      req.params.id,
      { $inc: { votes: 1 } },
      { new: true }
    )
      .select("-email")
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: "Contest entry not found." });
    }

    res.json({ success: true, entry: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/pet-contest/entries — full list for Admin Dashboard (includes owner email & all statuses)
router.get("/admin/pet-contest/entries", async (req, res, next) => {
  try {
    const entries = await PetContestEntry.find({})
      .sort({ votes: -1, createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ success: true, entries });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/pet-contest/entries/:id/status — update status (approved | winner | hidden)
router.patch("/admin/pet-contest/entries/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!["approved", "winner", "hidden"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value." });
    }
    const updated = await PetContestEntry.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).lean();
    if (!updated) {
      return res.status(404).json({ success: false, message: "Contest entry not found." });
    }
    res.json({ success: true, entry: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/pet-contest/entries/:id — remove entry and Cloudinary photo
router.delete("/admin/pet-contest/entries/:id", async (req, res, next) => {
  try {
    const deleted = await PetContestEntry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Contest entry not found." });
    }
    if (deleted.photoPublicId) {
      await deleteFromCloudinary(deleted.photoPublicId).catch(() => {});
    }
    res.json({ success: true, message: "Contest entry deleted." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
