// Keeps the app itself on the phone so it opens with no signal. Records never go through here (/api is always live).
const V = 'sq-ops-v13';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'ui.css', 'files.html', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // saved copy first, so the app opens at once even with weak or no signal; the newest version is fetched in the
  // background and used from the next opening (records never go through here, /api is always live)
  const fresh = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit ? (fresh.catch(() => { }), hit)
    : fresh.catch(() => caches.match('index.html'))));
});
