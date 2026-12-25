// Önce ağ, olmazsa önbellek. Sadece bu sitenin kendi dosyalarını yakalar;
// Supabase ve CDN istekleri doğrudan gider (veri hiçbir zaman eski gösterilmez).
const V = 'izin-v5';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'giris-ikon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin !== location.origin) return;
  if (/\.(mp4|webm)$/i.test(new URL(r.url).pathname)) return; // video: tarayıcı kendisi yönetsin (range istekleri)
  e.respondWith(
    // Tarayıcının kendi önbelleği (GitHub 10 dk tutar) atlanır: her açılışta sunucuya sorulur, değişmediyse kısa "aynı" cevabı gelir.
    fetch(r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' }))
      .then(res => { const cp = res.clone(); if (res.ok) caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html')))
  );
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'İzin Planı', {
    body: d.body || 'Uygulamaya bakın', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'izin', renotify: true
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
