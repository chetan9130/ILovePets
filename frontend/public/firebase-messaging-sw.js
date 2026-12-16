/**
 * ILovePets V2 — Firebase Cloud Messaging Service Worker
 * Handles background push notifications, system notifications, and click deep-linking.
 */

/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js");

// Initialize Firebase in Service Worker
firebase.initializeApp({
  apiKey: "AIzaSyDummyKeyForDevelopmentPlaceholder",
  authDomain: "oscpets-bd8ae.firebaseapp.com",
  projectId: "oscpets-bd8ae",
  storageBucket: "oscpets-bd8ae.appspot.com",
  messagingSenderId: "1032483120194",
  appId: "1:1032483120194:web:e05085d7b56184511ba90f",
});

const messaging = firebase.messaging();

/**
 * Handle background notifications when tab is closed or in background
 */
messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] Received background message:", payload);

  const title = payload.notification?.title || payload.data?.title || "ILovePets Alert 🐾";
  const body = payload.notification?.body || payload.data?.message || payload.data?.body || "You have a new update in ILovePets.";
  const clickAction = payload.data?.route || payload.fcmOptions?.link || "/myorders";

  const notificationOptions = {
    body,
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    data: {
      url: clickAction,
      ...payload.data,
    },
    tag: payload.data?.notificationId || "oscpets_notification",
    renotify: true,
  };

  return self.registration.showNotification(title, notificationOptions);
});

/**
 * Handle notification click event
 */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || "/myorders";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // Focus existing tab if open
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // Otherwise open new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
