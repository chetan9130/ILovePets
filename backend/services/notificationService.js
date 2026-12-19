const mongoose = require("mongoose");
const axios = require("axios");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const User = require("../models/User");
const { messaging, admin } = require("../config/firebase");
const { createTransporter } = require("../config/mail");
const emailService = require("./notification/email.service");

// Reference to Socket.io instance
let socketIo = null;

const setSocketIo = (io) => {
  socketIo = io;
};

const getSocketIo = () => socketIo;

/**
 * Mask token for privacy in logs
 */
const maskToken = (token) => {
  if (!token || typeof token !== "string") return "[invalid]";
  if (token.length <= 16) return token.slice(0, 4) + "..." + token.slice(-4);
  return token.slice(0, 8) + "..." + token.slice(-8);
};

/**
 * Mapping of notification categories to user preference keys
 */
const CATEGORY_PREFERENCE_MAP = {
  order: "orderNotifications",
  appointment: "appointmentNotifications",
  meeting: "meetingReminders",
  consultation: "meetingReminders",
  message: "messageNotifications",
  adoption: "adoptionNotifications",
  breeding: "breedingNotifications",
  system: null, // System notifications cannot be muted
};

/**
 * Safely resolves any recipient identifier to a valid User record and ObjectId
 */
const resolveRecipientUser = async (rawRecipient) => {
  if (!rawRecipient) return null;

  // Extract ID or string
  let targetId = rawRecipient._id || rawRecipient.userId || rawRecipient.id || rawRecipient;

  // If already an ObjectId or valid hex string
  if (typeof targetId === "string" || targetId instanceof mongoose.Types.ObjectId) {
    const idStr = targetId.toString().trim();

    // 1. Direct User lookup by _id if valid ObjectId
    if (mongoose.Types.ObjectId.isValid(idStr)) {
      const user = await User.findById(idStr).select("email firstName lastName notificationPreferences pushToken role").lean();
      if (user) {
        return { user, userId: user._id };
      }

      // 2. If not found in User, check if it's a Vet ID whose email matches a User
      try {
        const Vet = require("../models/Vet");
        const vet = await Vet.findById(idStr).select("email").lean();
        if (vet && vet.email) {
          const vetUser = await User.findOne({ email: vet.email.toLowerCase() })
            .select("email firstName lastName notificationPreferences pushToken role")
            .lean();
          if (vetUser) {
            return { user: vetUser, userId: vetUser._id };
          }
        }
      } catch (e) {
        // Vet model may not be loaded
      }

      // 3. Check if it's a Vendor ID
      try {
        const Vendor = require("../models/Vendor");
        const vendor = await Vendor.findById(idStr).select("email userId").lean();
        if (vendor) {
          if (vendor.userId) {
            const vendorUser = await User.findById(vendor.userId)
              .select("email firstName lastName notificationPreferences pushToken role")
              .lean();
            if (vendorUser) return { user: vendorUser, userId: vendorUser._id };
          }
          if (vendor.email) {
            const vendorUser = await User.findOne({ email: vendor.email.toLowerCase() })
              .select("email firstName lastName notificationPreferences pushToken role")
              .lean();
            if (vendorUser) return { user: vendorUser, userId: vendorUser._id };
          }
        }
      } catch (e) {
        // Vendor model may not be loaded
      }
    }

    // 4. Lookup by email address if string is an email
    if (typeof idStr === "string" && idStr.includes("@")) {
      const userByEmail = await User.findOne({ email: idStr.toLowerCase() })
        .select("email firstName lastName notificationPreferences pushToken role")
        .lean();
      if (userByEmail) {
        return { user: userByEmail, userId: userByEmail._id };
      }
    }
  }

  // 5. Object with email
  if (typeof targetId === "object" && targetId.email) {
    const userByObjEmail = await User.findOne({ email: targetId.email.toLowerCase() })
      .select("email firstName lastName notificationPreferences pushToken role")
      .lean();
    if (userByObjEmail) {
      return { user: userByObjEmail, userId: userByObjEmail._id };
    }
  }

  return null;
};

/**
 * Sends an Expo Push Notification to a list of Expo push tokens
 */
const sendExpoPushNotification = async (expoTokens, { title, message, data }) => {
  if (!expoTokens || expoTokens.length === 0) return { success: false, count: 0, tickets: [] };

  const validTokens = expoTokens.filter(
    (token) =>
      typeof token === "string" &&
      (token.startsWith("ExponentPushToken") || token.startsWith("ExpoPushToken"))
  );

  if (validTokens.length === 0) return { success: false, count: 0, tickets: [] };

  const messages = validTokens.map((to) => ({
    to,
    sound: "default",
    title,
    body: message,
    data: data || {},
    priority: "high",
    channelId: "default",
  }));

  console.log(`📱 Sending Expo Push notification to ${validTokens.length} token(s)`);
  validTokens.forEach((t) => console.log(`   Token [Expo]: ${maskToken(t)}`));

  try {
    const response = await axios.post("https://exp.host/--/api/v2/push/send", messages, {
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      timeout: 6000,
    });

    const tickets = response.data?.data || [];
    const invalidTokens = [];

    tickets.forEach((ticket, idx) => {
      if (ticket.status === "ok") {
        console.log(`✅ Expo Push sent successfully: Ticket ID: ${ticket.id}`);
      } else if (ticket.status === "error") {
        console.warn(`❌ Expo Push failed for ${maskToken(validTokens[idx])}:`, ticket.message, ticket.details);
        if (ticket.details && ticket.details.error === "DeviceNotRegistered") {
          invalidTokens.push(validTokens[idx]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      console.log(` Deactivating ${invalidTokens.length} unregistered Expo token(s).`);
      await PushToken.updateMany({ token: { $in: invalidTokens } }, { isActive: false });
    }

    return { success: true, count: validTokens.length, tickets };
  } catch (error) {
    console.warn("❌ Expo Push Notification request error (non-fatal):", error.message);
    return { success: false, count: 0, error: error.message };
  }
};

/**
 * Sends Firebase Cloud Messaging (FCM) push notifications using Firebase Admin SDK
 */
const sendFcmPushNotification = async (fcmTokens, { title, message, data }) => {
  if (!fcmTokens || fcmTokens.length === 0) return { success: false, count: 0, results: [] };

  if (!messaging) {
    console.warn("⚠️ FCM messaging instance is not initialized. Skipping native FCM delivery.");
    return { success: false, count: 0, error: "Firebase messaging not initialized" };
  }

  // Ensure all data values are strings for FCM
  const stringifiedData = {};
  if (data && typeof data === "object") {
    Object.keys(data).forEach((key) => {
      stringifiedData[key] = data[key] !== null && data[key] !== undefined ? String(data[key]) : "";
    });
  }

  console.log(`📱 Sending FCM push notification to ${fcmTokens.length} token(s)`);
  fcmTokens.forEach((t) => console.log(`   Token [FCM]: ${maskToken(t)}`));

  const results = [];
  const invalidTokens = [];

  // Deliver each FCM token individually for granular tracking & message ID reporting
  for (const token of fcmTokens) {
    const fcmMessage = {
      token,
      notification: {
        title: title || "OSCPETS Notification",
        body: message || "",
      },
      data: stringifiedData,
      android: {
        priority: "high",
        notification: {
          sound: "default",
          channelId: "default",
          clickAction: "OPEN_APP",
        },
      },
      apns: {
        payload: {
          aps: {
            sound: "default",
            badge: 1,
          },
        },
      },
    };

    try {
      const messageId = await messaging.send(fcmMessage);
      console.log(`✅ FCM sent successfully`);
      console.log(`   Message ID: ${messageId}`);
      results.push({ token: maskToken(token), success: true, messageId });
    } catch (err) {
      console.warn(`❌ FCM delivery failed for ${maskToken(token)}`);
      console.warn(`   Code: ${err.code || "UNKNOWN"}`);
      console.warn(`   Message: ${err.message}`);
      results.push({ token: maskToken(token), success: false, error: err.message, code: err.code });

      const permanentErrors = [
        "messaging/registration-token-not-registered",
        "messaging/invalid-registration-token",
        "messaging/invalid-argument",
        "messaging/mismatched-credential",
        "messaging/sender-id-mismatch",
      ];

      if (permanentErrors.includes(err.code)) {
        invalidTokens.push(token);
      }
    }
  }

  if (invalidTokens.length > 0) {
    console.log(` Deactivating ${invalidTokens.length} invalid/unregistered FCM token(s).`);
    await PushToken.updateMany({ token: { $in: invalidTokens } }, { isActive: false });
  }

  return { success: true, count: fcmTokens.length, results };
};

/**
 * Sends an Email Notification using the pluggable email service safely
 */
const sendEmailNotification = async (recipientEmail, { title, message, metadata, type }) => {
  if (!recipientEmail) return { success: false, emailStatus: "SKIPPED", error: "NO_EMAIL" };

  try {
    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px; border: 1px solid #E2E8F0; border-radius: 16px; background-color: #FFFFFF; color: #1E293B;">
        <div style="text-align: center; margin-bottom: 24px; border-bottom: 1px solid #F1F5F9; padding-bottom: 20px;">
          <h1 style="color: #0066FF; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">OSCPETS</h1>
          <p style="color: #64748B; font-size: 13px; margin-top: 4px; font-weight: 500;">One Step Care For Pets</p>
        </div>
        <div style="background-color: #F8FAFC; border-radius: 12px; padding: 24px; margin-bottom: 24px; border: 1px solid #EDF2F7;">
          <h2 style="color: #0F172A; font-size: 18px; margin-top: 0; font-weight: 700;">${title}</h2>
          <p style="color: #334155; font-size: 15px; line-height: 1.6; margin: 12px 0 0 0;">${message}</p>
        </div>
        <div style="text-align: center; color: #94A3B8; font-size: 12px; border-top: 1px solid #F1F5F9; padding-top: 20px;">
          <p style="margin: 0;">You received this transactional alert from OSCPETS.</p>
          <p style="margin: 4px 0 0 0;">© ${new Date().getFullYear()} OSCPETS Inc. All rights reserved.</p>
        </div>
      </div>
    `;

    const result = await emailService.send({
      to: recipientEmail,
      subject: `[OSCPETS] ${title}`,
      html: htmlContent,
      text: `${title}\n\n${message}\n\n— OSCPETS Team`,
    });

    return result;
  } catch (error) {
    console.warn("⚠️ Email Notification dispatch failed (non-fatal):", error.message);
    return { success: false, emailStatus: "FAILED", error: error.message };
  }
};

/**
 * Central Notification Service
 */
const notificationService = {
  setSocketIo,
  getSocketIo,

  /**
   * Internal worker to dispatch a notification across DB, Socket.io, FCM/Expo Push, and Email
   */
  async sendNotification({
    recipient,
    recipientRole = "user",
    type,
    category = "system",
    title,
    message,
    referenceId = null,
    referenceType = null,
    metadata = {},
    priority = "normal",
    channels = ["in-app", "socket", "push"],
    scheduledFor = null,
  }) {
    try {
      if (!recipient) {
        return null;
      }

      // Safely resolve recipient to a valid User record
      const resolved = await resolveRecipientUser(recipient);
      if (!resolved || !resolved.user || !resolved.userId) {
        return null;
      }

      const { user, userId } = resolved;
      const prefs = user.notificationPreferences || {};
      const prefKey = CATEGORY_PREFERENCE_MAP[category];

      // If user turned off this specific category, skip delivery
      if (prefKey && prefs[prefKey] === false) {
        return null;
      }

      // Check for rapid duplicate dispatch (idempotency within 5 seconds for same event and resource)
      if (referenceId && type) {
        const recentDuplicate = await Notification.findOne({
          recipient: userId,
          type,
          referenceId,
          createdAt: { $gte: new Date(Date.now() - 5000) },
        }).lean();

        if (recentDuplicate) {
          console.log(`ℹ️ Duplicate notification prevented: ${type} for reference ${referenceId} already dispatched.`);
          return recentDuplicate;
        }
      }

      // Find active push tokens
      const targetObjId = mongoose.Types.ObjectId.isValid(userId)
        ? new mongoose.Types.ObjectId(userId)
        : userId;

      const tokenDocs = await PushToken.find({
        $or: [{ userId: targetObjId }, { userId: userId.toString() }],
        isActive: true,
      }).select("token platform provider").lean();

      // Diagnostic Logging formatted cleanly
      console.log(`🔔 Notification request:`);
      console.log(`👤 Recipient: ${userId} (${user.email || "No Email"})`);
      console.log(`📋 Type: ${type} | 🏷️ Category: ${category}`);
      console.log(`📝 Title: ${title}`);
      console.log(`💬 Message: ${message}`);
      console.log(`📱 Registered active push tokens: ${tokenDocs.length}`);

      // 1. Save MongoDB Notification record first
      const notification = await Notification.create({
        recipient: userId,
        recipientRole: recipientRole || user.role || "user",
        type,
        category,
        title,
        message,
        referenceId,
        referenceType,
        metadata,
        priority,
        channels,
        scheduledFor,
        sentAt: new Date(),
        emailStatus: "PENDING",
        deliveryStatus: {
          push: tokenDocs.length > 0 ? "PENDING" : "SKIPPED",
          web: tokenDocs.some((t) => t.platform === "web") ? "PENDING" : "SKIPPED",
          email: "PENDING",
          socket: channels.includes("socket") ? "SENT" : "SKIPPED",
        },
      });

      // 2. Realtime Dispatch via Socket.io to room `user:{recipientId}`
      const io = socketIo;
      const socketPayload = {
        id: notification._id.toString(),
        type: notification.type,
        category: notification.category,
        title: notification.title,
        message: notification.message,
        referenceId: notification.referenceId ? notification.referenceId.toString() : null,
        referenceType: notification.referenceType,
        metadata: notification.metadata,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      };

      if (io && channels.includes("socket")) {
        io.to(`user:${userId.toString()}`).emit("notification:new", socketPayload);
        if (recipientRole) {
          io.to(`role:${recipientRole}`).emit("notification:role", socketPayload);
        }
      }

      // 3. Firebase FCM & Expo Push Dispatch
      let pushResults = { expo: null, fcm: null };
      if (channels.includes("push") && prefs.pushNotifications !== false && tokenDocs.length > 0) {
        const expoTokens = tokenDocs
          .filter((t) => t.provider === "expo" || t.token.startsWith("ExponentPushToken") || t.token.startsWith("ExpoPushToken"))
          .map((t) => t.token);

        const fcmTokens = tokenDocs
          .filter((t) => (t.provider === "fcm" || !t.provider) && !t.token.startsWith("ExponentPushToken") && !t.token.startsWith("ExpoPushToken"))
          .map((t) => t.token);

        const pushData = {
          notificationId: notification._id.toString(),
          type: type || "",
          category: category || "",
          referenceId: referenceId ? referenceId.toString() : "",
          referenceType: referenceType || "",
        };

        const promises = [];
        if (expoTokens.length > 0) {
          promises.push(sendExpoPushNotification(expoTokens, { title, message, data: pushData }));
        }
        if (fcmTokens.length > 0) {
          promises.push(sendFcmPushNotification(fcmTokens, { title, message, data: pushData }));
        }

        const results = await Promise.allSettled(promises);
        pushResults.expo = results[0]?.status === "fulfilled" ? results[0].value : null;
        pushResults.fcm = results[1]?.status === "fulfilled" ? results[1].value : null;

        const anyPushSuccess = (pushResults.expo && pushResults.expo.success) || (pushResults.fcm && pushResults.fcm.success);
        await Notification.findByIdAndUpdate(notification._id, {
          "deliveryStatus.push": anyPushSuccess ? "SENT" : "FAILED",
        }).catch(() => {});
      }

      // 4. Email Notification Dispatch (For designated events or channels opting in)
      const emailEvents = [
        "ORDER_PLACED",
        "ORDER_DELIVERED",
        "ORDER_CANCELLED",
        "APPOINTMENT_BOOKED",
        "APPOINTMENT_CANCELLED",
        "APPOINTMENT_CONFIRMED",
        "APPOINTMENT_RESCHEDULED",
        "PRESCRIPTION_READY",
        "PAYMENT_SUCCESS",
        "DELIVERY_ASSIGNED",
        "REFUND_COMPLETED",
      ];

      if (
        (channels.includes("email") || (emailEvents.includes(type) && prefs.emailNotifications !== false)) &&
        user.email
      ) {
        sendEmailNotification(user.email, { title, message, metadata, type })
          .then(async (emailRes) => {
            const finalEmailStatus = emailRes?.emailStatus || (emailRes?.success ? "SENT" : "FAILED");
            await Notification.findByIdAndUpdate(notification._id, {
              emailStatus: finalEmailStatus,
              emailError: emailRes?.error || null,
              "deliveryStatus.email": finalEmailStatus,
            }).catch(() => {});
          })
          .catch(async (err) => {
            console.error("⚠️ Email dispatch error:", err.message);
            await Notification.findByIdAndUpdate(notification._id, {
              emailStatus: "FAILED",
              emailError: err.message,
              "deliveryStatus.email": "FAILED",
            }).catch(() => {});
          });
      } else {
        await Notification.findByIdAndUpdate(notification._id, {
          emailStatus: "SKIPPED",
          "deliveryStatus.email": "SKIPPED",
        }).catch(() => {});
      }

      return Object.assign(notification, { _pushResults: pushResults });
    } catch (err) {
      console.error("⚠️ Notification creation failed safely (non-fatal):", err.message);
      return null;
    }
  },

  /**
   * Convenience helper to send notification to a single user
   */
  async sendToUser(params) {
    const recipient = params.userId || params.recipient;
    if (!recipient) return null;
    return this.sendNotification({
      ...params,
      recipient,
    });
  },

  /**
   * Convenience helper to send notifications to multiple users
   */
  async sendToUsers({ userIds = [], ...params }) {
    if (!Array.isArray(userIds) || userIds.length === 0) return [];
    const promises = userIds.map((uId) =>
      this.sendNotification({
        ...params,
        recipient: uId,
      })
    );
    const results = await Promise.allSettled(promises);
    return results
      .filter((r) => r.status === "fulfilled" && r.value)
      .map((r) => r.value);
  },

  /**
   * Send notification to all users having a specific role
   */
  async sendToRole({ role, ...params }) {
    try {
      const users = await User.find({ role }).select("_id").lean();
      if (!users || users.length === 0) return [];

      const promises = users.map((u) =>
        this.sendNotification({
          ...params,
          recipient: u._id,
          recipientRole: role,
        })
      );
      const results = await Promise.allSettled(promises);
      return results
        .filter((r) => r.status === "fulfilled" && r.value)
        .map((r) => r.value);
    } catch (error) {
      console.error(`⚠️ Error sending notification to role ${role}:`, error.message);
      return [];
    }
  },

  /**
   * Get unread notification count for a user
   */
  async getUnreadCount(userId) {
    if (!userId) return 0;
    return await Notification.countDocuments({
      recipient: userId,
      isRead: false,
    });
  },

  /**
   * Fetch paginated notifications with filters
   */
  async getUserNotifications(userId, { page = 1, limit = 20, category = null, unreadOnly = false } = {}) {
    if (!userId) {
      return {
        notifications: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
        unreadCount: 0,
      };
    }

    const query = { recipient: userId };
    if (category && category !== "all") {
      query.category = category;
    }
    if (unreadOnly === true || unreadOnly === "true") {
      query.isRead = false;
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (parsedPage - 1) * parsedLimit;

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Notification.countDocuments(query),
      this.getUnreadCount(userId),
    ]);

    return {
      notifications: items,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit) || 1,
      },
      unreadCount,
    };
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId, userId) {
    if (!notificationId || !userId) return null;
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true },
      { new: true }
    );

    if (notification && socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:read", {
        notificationId: notification._id.toString(),
      });
    }

    return notification;
  },

  /**
   * Mark all user notifications as read
   */
  async markAllAsRead(userId) {
    if (!userId) return null;
    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true }
    );

    if (socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:read-all", {
        userId: userId.toString(),
      });
    }

    return result;
  },

  /**
   * Delete a single notification
   */
  async deleteNotification(notificationId, userId) {
    if (!notificationId || !userId) return null;
    const result = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: userId,
    });

    if (result && socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:deleted", {
        notificationId: result._id.toString(),
      });
    }

    return result;
  },

  /**
   * Delete all notifications for a user
   */
  async clearAllNotifications(userId) {
    if (!userId) return null;
    return await Notification.deleteMany({ recipient: userId });
  },

  /**
   * Register or update a push token
   */
  async registerPushToken(userId, token, platform = "android", deviceId = "", provider = null) {
    if (!userId || !token) return null;

    const normalizedPlatform = ["android", "ios", "web", "expo"].includes(platform)
      ? platform
      : "android";

    const resolvedProvider = provider || (
      token.startsWith("ExponentPushToken") || token.startsWith("ExpoPushToken") ? "expo" : "fcm"
    );

    const pushToken = await PushToken.findOneAndUpdate(
      { token },
      {
        userId,
        provider: resolvedProvider,
        platform: normalizedPlatform,
        deviceId: deviceId || "",
        isActive: true,
        lastUsedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // Also sync to User document for fast lookup
    await User.findByIdAndUpdate(userId, { pushToken: token }).catch(() => {});

    console.log(`📱 Push token registered for User ${userId}: ${maskToken(token)} (${resolvedProvider} / ${normalizedPlatform})`);
    return pushToken;
  },


  /**
   * Deactivate a push token
   */
  async unregisterPushToken(userId, token) {
    if (!userId || !token) return null;

    console.log(`📱 Push token deactivated for User ${userId}: ${maskToken(token)}`);
    return await PushToken.findOneAndUpdate(
      { token, userId },
      { isActive: false, lastUsedAt: new Date() },
      { new: true }
    );
  },

  /**
   * Update user notification preferences
   */
  async updatePreferences(userId, preferences) {
    if (!userId) return null;
    return await User.findByIdAndUpdate(
      userId,
      { $set: { notificationPreferences: preferences } },
      { new: true }
    ).select("notificationPreferences");
  },

  /**
   * Get user notification preferences
   */
  async getPreferences(userId) {
    if (!userId) return {};
    const user = await User.findById(userId).select("notificationPreferences").lean();
    return user ? user.notificationPreferences || {} : {};
  },
};

module.exports = notificationService;
