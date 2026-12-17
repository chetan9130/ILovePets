// index.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { Server } = require("socket.io");

const { publicLimiter, authenticatedLimiter } = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Trust proxy for Render / reverse proxies (prevents ERR_ERL_UNEXPECTED_X_FORWARDED_FOR)
app.set("trust proxy", 1);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Middleware
app.use(express.json());
app.use(cors());

// Global Rate Limiting Dispatcher (Moderate for Public GETs, Looser for Authenticated Actions)
app.use((req, res, next) => {
  if (req.path.startsWith("/uploads")) return next();
  if (req.headers.authorization || req.user) {
    return authenticatedLimiter(req, res, next);
  }
  if (req.method === "GET") {
    return publicLimiter(req, res, next);
  }
  return authenticatedLimiter(req, res, next);
});

// Ensure uploads folder exists (skip on read-only serverless filesystems like Vercel)
if (!process.env.VERCEL && !fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// Serve uploads folder safely (nosniff, script execution prevented)
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'none';");
    next();
  },
  express.static(path.join(__dirname, "uploads"))
);

// Store Socket.io instance on app to use in routers
app.set("io", io);

// MongoDB Connection (cached for serverless cold starts)
const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
let mongoConnectPromise = null;
const ensureDbConnected = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!mongoConnectPromise) {
    mongoConnectPromise = mongoose.connect(MONGO_URI)
      .then(() => console.log("MongoDB connected successfully"))
      .catch((err) => {
        mongoConnectPromise = null;
        console.error("MongoDB connection error:", err);
        throw err;
      });
  }
  await mongoConnectPromise;
};

ensureDbConnected().catch(() => {});

app.use(async (req, res, next) => {
  if (req.path === "/health" || req.path === "/api/health") return next();
  try {
    await ensureDbConnected();
  } catch (err) {
    console.error("DB connection middleware error:", err.message);
  }
  next();
});

// Socket.io connection listener
io.on("connection", (socket) => {
  console.log("Client connected to socket:", socket.id);

  // Join video consultation room
  socket.on("join-room", ({ appointmentId, role, userId }) => {
    socket.join(appointmentId);
    console.log(`Socket ${socket.id} (${role}) joined room: ${appointmentId}`);
    
    // Notify others in room that a peer joined
    socket.to(appointmentId).emit("peer-joined", { socketId: socket.id, role, userId });
  });

  // Relay WebRTC signals (offer, answer, candidate)
  socket.on("webrtc-signal", ({ appointmentId, signalData }) => {
    socket.to(appointmentId).emit("webrtc-signal", { signalData, senderSocketId: socket.id });
  });

  // Relay chat messages
  socket.on("chat-message", ({ appointmentId, message }) => {
    socket.to(appointmentId).emit("chat-message", message);
  });

  // Live prescription typing updates
  socket.on("prescription-draft", ({ appointmentId, prescription }) => {
    socket.to(appointmentId).emit("prescription-draft", { prescription });
  });

  // End meeting for everyone in the room
  socket.on("end-meeting", ({ appointmentId }) => {
    socket.to(appointmentId).emit("meeting-ended");
    console.log(`Meeting in room ${appointmentId} ended by host`);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Route Imports
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const agentRoutes = require("./routes/agentRoutes");
const vetRoutes = require("./routes/vetRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const petRoutes = require("./routes/petRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const userRoutes = require("./routes/userRoutes");
const deliveryPartnerRoutes = require("./routes/deliveryPartnerRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const adminPaymentRoutes = require("./routes/adminPaymentRoutes");
const returnRoutes = require("./routes/returnRoutes");
const contentRoutes = require("./routes/contentRoutes");
const { initNotificationSocket } = require("./sockets/notificationSocket");
const { startNotificationJobs } = require("./jobs/notificationJobs");

// Initialize Notification Socket Handlers
initNotificationSocket(io);

// Mount Auth Routes (Primary `/api/auth` and root fallback for legacy frontends)
app.use("/api/auth", authRoutes);
app.use(authRoutes); // Fallback for root POST /login, POST /register, etc.

// Health Check endpoint for Mobile & Frontend
app.get(["/health", "/api/health"], (req, res) => {
  res.json({
    status: "ok",
    service: "OSCPETS Backend API",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Feature Routers list
const featureRouters = [
  adminRoutes,
  agentRoutes,
  vetRoutes,
  vendorRoutes,
  productRoutes,
  orderRoutes,
  petRoutes,
  appointmentRoutes,
  userRoutes,
  deliveryPartnerRoutes,
  notificationRoutes,
  paymentRoutes,
  adminPaymentRoutes,
  returnRoutes,
  contentRoutes,
];

// Mount on both `/api` (for modern Mobile & Web apps) and root (for legacy routes)
featureRouters.forEach((router) => {
  app.use("/api", router);
  app.use(router);
});

// Global Error Handler Middleware
app.use(errorHandler);

// Start Server & Background Schedulers (local / traditional host only; Vercel imports `app`)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3001;
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startNotificationJobs();
  });
}

module.exports = app;

