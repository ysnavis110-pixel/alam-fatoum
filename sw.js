const CACHE_NAME = "fatoum-pwa-v3";

/* ===== Firebase Cloud Messaging ===== */
const FCM_VERSION = "13.5.1";

// يجب تسجيل هذا المستمع قبل تحميل Firebase حتى يعمل عند الضغط على أي إشعار
self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation();
  event.notification.close();
  const appUrl = self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        const open = windows.find((client) => client.url.startsWith(appUrl));
        return open ? open.focus() : self.clients.openWindow(appUrl);
      })
  );
});

importScripts(
  `https://www.gstatic.com/firebasejs/${FCM_VERSION}/firebase-app-compat.js`,
  `https://www.gstatic.com/firebasejs/${FCM_VERSION}/firebase-messaging-compat.js`
);

// هذه القيم عامة بطبيعتها وليست مفاتيح سرية
firebase.initializeApp({
  apiKey: "AIzaSyAqgBKuAXiQgP-WSde0_Qh4-6JPczGntbw",
  authDomain: "fatie-7b476.firebaseapp.com",
  projectId: "fatie-7b476",
  storageBucket: "fatie-7b476.firebasestorage.app",
  messagingSenderId: "936159943353",
  appId: "1:936159943353:web:b0cd89c712ddf04489d968"
});

firebase.messaging().onBackgroundMessage((payload) => {
  // الرسائل التي تحمل notification يعرضها Firebase تلقائيًا (نمنع التكرار)
  if (payload.notification) return;
  const data = payload.data || {};
  return self.registration.showNotification(data.title || "عالم فطّوم 🌿", {
    body: data.body || "لديكِ تذكير جديد من عالم فطّوم.",
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    dir: "rtl",
    lang: "ar",
    tag: data.tag || undefined
  });
});

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(
        APP_SHELL.map((url) => new Request(url, { cache: "reload" }))
      ))
  );
});

// يُفعَّل الإصدار الجديد عند الضغط على زر التحديث في الصفحة
self.addEventListener("message", (event) => {
  if (event.data === "skip") self.skipWaiting();
  // تتحقق الصفحة من أن العامل النشط يدعم الإشعارات
  if (event.data === "fcm-check") event.ports[0]?.postMessage(FCM_VERSION);
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("fatoum-pwa-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put("./index.html", copy));
          }
          return response;
        })
        .catch(async () => {
          return await caches.match("./index.html") ||
            new Response("أنت غير متصل بالإنترنت.", {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      return cached || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});