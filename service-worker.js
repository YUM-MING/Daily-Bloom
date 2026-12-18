// --- Firebase Cloud Messaging (background push) ---
// The worker cannot import ES modules, so the config is duplicated from firebase-config.js.
try {
  importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');
  firebase.initializeApp({
    projectId: "dailybloomyourday",
    appId: "1:88048485399:web:b05b9d076e32cf0ffc8852",
    storageBucket: "dailybloomyourday.firebasestorage.app",
    apiKey: "AIzaSyBUWYtvTKiqpKWY9VtuvgdHILew9qydLfU",
    authDomain: "dailybloomyourday.firebaseapp.com",
    messagingSenderId: "88048485399"
  });
  // Data-only messages from functions/index.js -> we decide how to show them
  firebase.messaging().onBackgroundMessage((payload) => {
    const data = payload.data || {};
    return self.registration.showNotification(data.title || 'Daily Bloom', {
      body: data.body || '',
      icon: '/assets/icon-192.png',
      badge: '/assets/icon-192.png',
      tag: data.notiId || undefined,
      data: data.url || '/'
    });
  });
} catch (e) {
  // Messaging unsupported here (e.g. iOS Safari outside the installed PWA) - app still works
}

const CACHE_NAME = 'daily-bloom-v4'; // 버전을 올려서 강제 갱신 유도
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/main.js',
  '/firebase-config.js',
  '/manifest.json',
  '/assets/logo.svg',
  '/assets/icon-192.png',
  '/assets/bell.svg',
  '/assets/camera.svg',
  '/assets/header-bg.svg',
  '/assets/moon.svg',
  '/assets/search.svg',
  '/assets/lock.svg'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting(); // 새 서비스 워커가 즉시 활성화되도록 강제
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) =>
      Promise.all(keyList.map((key) => (key !== CACHE_NAME ? caches.delete(key) : null)))
    )
  );
  self.clients.claim(); // 즉시 제어권 획득
});

// Fetch Event (Network First strategy for same-origin GET requests)
self.addEventListener('fetch', (event) => {
  // 캐싱은 같은 도메인의 GET 요청만 (Firebase/Firestore/폰트 등 외부 요청은 제외)
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // 성공한 응답은 캐시에 저장해 두었다가 오프라인에서 사용
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        // 오프라인일 때만 캐시 사용 (페이지 이동은 index.html로 대체)
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') return caches.match('/index.html');
        return Response.error();
      })
  );
});

// Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (typeof event.notification.data === 'string' && event.notification.data) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      const existing = windowClients.find((c) => 'focus' in c);
      if (existing) {
        existing.navigate(url).catch(() => {});
        return existing.focus();
      }
      return clients.openWindow(url);
    })
  );
});
