// MoveOn Delivery Rush : offline support.
// VERSION and ASSETS are filled in by build_netlify.py on every build,
// so each new upload replaces the old cached copy.
const VERSION = '__VERSION__';
const ASSETS = __ASSETS__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/config.js') || url.pathname.endsWith('/index.html');
  if (fresh) {
    // page + coupon settings: try the network first so edits show up, fall back to cache offline
    e.respondWith(
      fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; })
        .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html')))
    );
  } else {
    // everything else (3D library, fonts, voice, icons): cache first
    e.respondWith(
      caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req).then(n => {
        const copy = n.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return n;
      }))
    );
  }
});
