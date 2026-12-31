const CACHE_NAME = 'kamus-pwa-v33';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './tailwindcss.min.js',
  './supabase.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.svg',
  './fonts/noto-emoji-0.woff2',
  './fonts/noto-emoji-1.woff2',
  './fonts/noto-emoji-2.woff2',
  './fonts/noto-emoji-3.woff2',
  './fonts/noto-emoji-4.woff2',
  './fonts/noto-emoji-5.woff2',
  './fonts/noto-emoji-6.woff2',
  './fonts/noto-emoji-7.woff2',
  './fonts/noto-emoji-8.woff2',
  './fonts/noto-emoji-9.woff2',
  './fonts/noto-emoji-10.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('kamus-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Gizlilik ve kullanım koşulları sayfalarını doğrudan ağdan getir (index.html ile ezilmesin)
  if (url.pathname.endsWith('/privacy.html') || url.pathname.endsWith('/terms.html')) {
    return;
  }

  // Gezinme istekleri: önce önbellekten hızlı aç, arka planda güncelle (çevrimdışı tam destek)
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match('./index.html');
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              cache.put('./index.html', res.clone());
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || new Response('Çevrimdışı modda sayfa bulunamadı.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  // Statik dosyalar: önbellek öncelikli
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
