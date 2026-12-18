const CACHE_NAME = 'daily-bloom-v3'; // 버전을 올려서 강제 갱신 유도
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/main.js',
  '/firebase-config.js',
  '/manifest.json',
  '/assets/logo.svg',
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

// Push Notification Event
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'Daily Bloom';
  const options = {
    body: data.body || 'New notification!',
    icon: '/assets/logo.svg',
    badge: '/assets/logo.svg',
    data: data.url || '/'
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data || '/';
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
