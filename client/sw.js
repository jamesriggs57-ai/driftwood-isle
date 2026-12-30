// Driftwood Isle offline support. Keeps the game's files on the device so it opens with no connection.
// Online, every file comes from the network first (so updates show up right away) and the copy here is refreshed.
// Offline, or when the network takes too long, the saved copy is used. Server calls (api/) are never cached.
//
// The file list isn't written out by hand: on install this reads index.html and follows every import from js/boot.js,
// so new modules are picked up without editing this file. Bump CACHE only to throw away everything saved.
const CACHE = 'driftwood-v3';   // v1.168 new fonts (Lilita One and Nunito): start the saved copy fresh
const ROOT = new URL('./', location).href;
const EXTRA = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './vendor/three.module.js'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap';

async function crawl(c) {
  const seen = new Set(), todo = [];
  const add = u => { const abs = new URL(u, ROOT).href; if (abs.startsWith(ROOT) && !seen.has(abs)) { seen.add(abs); todo.push(abs); } };
  EXTRA.forEach(add);
  while (todo.length) {
    const batch = todo.splice(0, 12);
    await Promise.all(batch.map(async u => {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error('could not save ' + u);
      if (u === ROOT || u.endsWith('.js')) {
        const text = await r.clone().text();
        const base = u === ROOT ? ROOT : u;
        if (u === ROOT) for (const m of text.matchAll(/<script[^>]+src="([^"]+)"/g)) add(new URL(m[1], base).href);
        else if (!u.endsWith('/three.module.js'))
          for (const m of text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) add(new URL(m[1], base).href);
      }
      await c.put(u, r);
    }));
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await crawl(c);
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
    for (const k of await caches.keys()) if (k.startsWith('driftwood-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {   // same address, same font: saved copy wins
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    })));
    return;
  }
  if (!url.href.startsWith(ROOT)) return;
  const rest = url.pathname.slice(new URL(ROOT).pathname.length);
  if (rest.startsWith('api/') || rest.startsWith('wiki/') || rest.startsWith('blockdrop/')) return;
  e.respondWith(networkFirst(req, e));
});

async function networkFirst(req, e) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(r => {
    if (r.ok && !r.redirected) { const p = c.put(req, r.clone()); try { e.waitUntil(p); } catch {} }
    return r;
  });
  const timeout = new Promise(res => setTimeout(res, 3000));
  try {
    const r = await Promise.race([net, timeout]);
    if (r) return r;
  } catch {}
  const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match(ROOT));
  return hit || net;
}
