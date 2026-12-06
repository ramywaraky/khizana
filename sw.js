/* خزانة service worker.
   - vendor libs, icons and versioned files (?v=): cache-first (they never change under the same URL)
   - app page: network-first with a short timeout, cached copy when slow/offline
   Firebase traffic is never cached here. */
const C = 'qurush-v8';
const SHELL = ['vendor/firebase-app-compat.js','vendor/firebase-auth-compat.js','vendor/firebase-firestore-compat.js','vendor/firebase-ai.js','./', 'index.html', 'manifest.json', 'qurush.png', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const put = (req, r) => { if (r && r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; };
const net = req => fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => put(req, r));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const immutable = /\/vendor\/|\/icons\/|\.png$/.test(u.pathname) || u.searchParams.has('v');
  if (immutable) { e.respondWith(caches.match(e.request).then(r => r || net(e.request))); return; }
  e.respondWith(new Promise(res => {
    let done = false; const fin = r => { if (!done && r) { done = true; res(r); } };
    const n = net(e.request).then(fin).catch(() => caches.match(e.request).then(r => fin(r || caches.match('index.html').then(x => x || Response.error()))));
    setTimeout(() => caches.match(e.request).then(r => fin(r)), 2500);
    n.finally && n.finally(() => {});
  }));
});
