// Block Drop offline support. Keeps the game's files on the device so it opens with no connection.
// Online, every request goes to the network first (so updates show up right away) and the copy here is refreshed.
// Offline, or when the network takes too long, the saved copy is used.
const CACHE = 'blockdrop-v3';   // new fonts (Lilita One and Nunito): start the saved copy fresh
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES);
    // Fonts are a nice-to-have: if they can't be saved, the game falls back to system fonts.
    try {
      const css = await fetch(FONT_CSS, { mode: 'cors' });
      if (css.ok) {
        const text = await css.clone().text();
        await c.put(FONT_CSS, css);
        const urls = [...text.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
        await Promise.all(urls.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
      }
    } catch {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('blockdrop-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (fonts) {   // font files never change at a given address, so the saved copy wins
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    })));
    return;
  }
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(networkFirst(req, e));
});

async function networkFirst(req, e) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(r => {
    if (r.ok) { const p = c.put(req, r.clone()); try { e.waitUntil(p); } catch {} }
    return r;
  });
  const timeout = new Promise(res => setTimeout(res, 3000));
  try {
    const r = await Promise.race([net, timeout]);
    if (r) return r;
  } catch {}
  const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match('./'));
  return hit || net;
}
