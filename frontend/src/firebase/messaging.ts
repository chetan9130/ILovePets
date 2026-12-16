import { getToken, onMessage, MessagePayload } from "firebase/messaging";
import { getFirebaseMessaging } from "./config";
import axios from "../lib/axios";
import { toast } from "sonner";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || undefined;

/**
 * Register FCM token with ILovePets backend
 */
export const registerDeviceTokenWithBackend = async (token: string): Promise<boolean> => {
  try {
    const res = await axios.post("/api/notifications/register-device", {
      token,
      platform: "web",
      provider: "fcm",
      deviceId: `web_${navigator.userAgent.slice(0, 40).replace(/[^a-zA-Z0-9]/g, "_")}`,
    });
    console.log("✅ Web FCM Push Token registered with backend:", res.data);
    return true;
  } catch (err: any) {
    console.warn("⚠️ Failed to register Web FCM token with backend:", err.response?.data || err.message);
    return false;
  }
};

/**
 * Unregister FCM token from backend
 */
export const unregisterDeviceTokenFromBackend = async (token?: string): Promise<boolean> => {
  try {
    const res = await axios.delete("/api/notifications/unregister-device", {
      data: { token },
    });
    console.log("✅ Web FCM Push Token unregistered from backend:", res.data);
    return true;
  } catch (err: any) {
    console.warn("⚠️ Failed to unregister Web FCM token:", err.response?.data || err.message);
    return false;
  }
};

/**
 * Initialize Web Push Notifications:
 * 1. Register Service Worker
 * 2. Request Notification Permission
 * 3. Retrieve FCM Token
 * 4. Register Token with Backend
 * 5. Set up Foreground Message Listener
 */
export const initWebPushNotifications = async (): Promise<string | null> => {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    console.log("ℹ️ Web Push Notifications not supported in this browser environment.");
    return null;
  }

  try {
    // 1. Request Permission
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("ℹ️ Notification permission not granted by user:", permission);
      return null;
    }

    // 2. Register Service Worker
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/",
    });
    console.log("✅ Firebase Service Worker registered:", registration.scope);

    // 3. Obtain Firebase Messaging instance
    const messaging = await getFirebaseMessaging();
    if (!messaging) {
      console.warn("Firebase Messaging unavailable.");
      return null;
    }

    // 4. Retrieve Registration Token
    const token = await getToken(messaging, {
      serviceWorkerRegistration: registration,
      vapidKey: VAPID_KEY,
    });

    if (token) {
      console.log("📱 Retrieved Web FCM Token (length: " + token.length + ")");
      await registerDeviceTokenWithBackend(token);
      localStorage.setItem("oscpets_fcm_token", token);

      // 5. Setup Foreground Message Handler
      onMessage(messaging, (payload: MessagePayload) => {
        console.log("🔔 [FCM Foreground Message Received]:", payload);
        const title = payload.notification?.title || payload.data?.title || "ILovePets Notification";
        const body = payload.notification?.body || payload.data?.message || "";
        const route = payload.data?.route || "/myorders";

        // Display rich in-app toast
        toast(title, {
          description: body,
          action: {
            label: "View",
            onClick: () => {
              if (window.location.pathname !== route) {
                window.location.href = route;
              }
            },
          },
        });

        // Trigger local notification refresh
        window.dispatchEvent(new CustomEvent("oscpets_notification_received", { detail: payload }));
      });

      return token;
    } else {
      console.warn("No registration token available.");
      return null;
    }
  } catch (error: any) {
    console.warn("⚠️ Web Push Notification initialization note:", error.message);
    return null;
  }
};
