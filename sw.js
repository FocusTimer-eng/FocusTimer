const CACHE = 'focus-timer-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.svg',
  './icon-512.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && e.request.url.startsWith(self.location.origin)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || caches.match('./index.html'));
    })
  );
});

self.addEventListener('message', (e) => {
  const d = e.data || {};
  const title = d.title || "Time's Up!";
  const body = d.body || 'Session complete.';
  const tag = d.tag || 'focus-timer';

  if (d.type === 'SCHEDULE_NOTIFY') {
    const delay = Math.max(0, Number(d.delay) || 0);
    e.waitUntil(
      new Promise((resolve) => {
        setTimeout(() => {
          self.registration.showNotification(title, {
            body,
            tag,
            requireInteraction: true,
            icon: './icon-192.svg',
            badge: './icon-192.svg'
          }).then(resolve, resolve);
        }, delay);
      })
    );
  }

  if (d.type === 'SHOW_NOTIFY') {
    e.waitUntil(
      self.registration.showNotification(title, {
        body,
        tag,
        requireInteraction: true,
        icon: './icon-192.svg',
        badge: './icon-192.svg'
      })
    );
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
      return undefined;
    })
  );
});
