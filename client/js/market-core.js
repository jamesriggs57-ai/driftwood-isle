/* v1.162 The fruit market. Selling a lot of one fruit floods the market and its price slides; it recovers over real time.
   Pure: no DOM, no save, no game state. main.js keeps the state in S.mkt and calls these.
   State M = { t: ms of the last decay, g: { fruitId: units sold lately }, said: { fruitId: { b: band, d: dayKey } } } */

export const MARKET = {
  halfLifeH: 24,   // the glut halves every 24 real hours (fruit regrows in 3 days, so about 88% has faded by then)
  free: 30,        // the first 30 units of glut cost nothing
  soft: 50,        // how fast the price falls after that
  floor: 0.30,     // never below 30% of the usual price
  share: 0.5,      // other fruit count half toward a fruit's glut, so planting many kinds only partly gets round it
};

// Which fruit an item counts as, and how many units one piece is. Perfect fruit counts double toward its own fruit.
export function unitOf(it){
  if (!it || it.kind !== 'fruit') return null;
  if (it.perfect) return { f: it.of, u: 2 };
  return { f: it.id, u: 1 };
}

export function fresh(){ return { t: 0, g: {}, said: {} }; }

// Fade the glut for the time since the last call. A clock that went backwards fades nothing.
export function decay(M, now){
  if (!M.t){ M.t = now; return M; }
  const dt = Math.max(0, now - M.t), k = Math.pow(0.5, dt / (MARKET.halfLifeH * 3600e3));
  for (const f of Object.keys(M.g)){ M.g[f] *= k; if (M.g[f] < 0.5) delete M.g[f]; }
  M.t = now; return M;
}

function glutIn(g, f){ let all = 0; for (const k in g) all += g[k]; const own = g[f] || 0; return own + MARKET.share * (all - own); }
export const glut = (M, f) => glutIn(M.g, f);

export function mult(E){
  if (E <= MARKET.free) return 1;
  return MARKET.floor + (1 - MARKET.floor) / (1 + (E - MARKET.free) / MARKET.soft);
}

// What the next piece of fruit f pays, as a share of its usual price (u units: 2 for a Perfect fruit)
export function multNext(M, f, u = 1){ return mult(glutIn(M.g, f) + u / 2); }

/* Price a sale piece by piece. lines: [{ f, u, n, p }] (p = usual price of one piece at this shop, already with the shop's %).
   Lines with f null aren't fruit and pay p*n. Returns the total in clams (rounded once at the end) and, with commit, adds the
   glut to M. Without commit M is unchanged. */
export function price(M, lines, commit){
  const g = commit ? M.g : { ...M.g }; let tot = 0;
  for (const L of lines){
    if (!L.f){ tot += L.p * L.n; continue; }
    for (let i = 0; i < L.n; i++){ tot += L.p * mult(glutIn(g, L.f) + L.u / 2); g[L.f] = (g[L.f] || 0) + L.u; }
  }
  return Math.round(tot);
}

// Bands for the keepers' lines: 0 full price, 1 dipping, 2 low, 3 glutted
export const band = m => m >= 0.9 ? 0 : m >= 0.75 ? 1 : m >= 0.55 ? 2 : 3;

/* Whether a keeper should say something about fruit f now, and what kind of line.
   Speaks when the band got worse than the last line for it, or on a new day while it still isn't full price.
   Says once when it's back to full after being low or worse. A band that only improved is noted quietly. */
export function lineFor(M, f, day){
  const b = band(multNext(M, f)), s = M.said[f];   // s.lo: the worst band since it was last at full price
  if (b === 0){
    if (s && (s.lo || s.b) >= 2){ M.said[f] = { b: 0, d: day, lo: 0 }; return 'back'; }
    if (s) M.said[f] = { b: 0, d: s.d, lo: 0 };
    return null;
  }
  const lo = Math.max(b, (s && s.lo) || 0);
  if (!s || b > s.b || s.d !== day){ M.said[f] = { b, d: day, lo }; return b; }
  M.said[f] = { b: Math.min(b, s.b), d: s.d, lo };
  return null;
}

// Plural fruit name for a line: Pear -> pears, Peach -> peaches, Cherries stays
export function plural(name){ const n = name.toLowerCase(); return n.endsWith('s') ? n : /(ch|sh)$/.test(n) ? n + 'es' : n + 's'; }

// The number said out loud: the next piece's price, the same number the Sell tab shows
export const sayPrice = p => Math.round(p);

const LINES = {
  shop: {
    1: ['Been getting a lot more {f} lately. I can only offer {p} each right now.', 'Folks keep bringing me {f}. Best I can do today is {p} each.'],
    2: ['{F} again? Folks are swimming in them. Best I can do is {p} each.', 'I\'ve got {f} coming out of my ears. {p} each, that\'s the going rate.'],
    3: ['I\'ve got {f} stacked to the rafters. {p} each, and that\'s me being kind.', 'Nobody on this island needs another one of my {f}. {p} each, sorry.'],
    back: ['{F} are moving again. Full price today.'],
  },
  tea: {
    1: ['Everyone\'s been bringing me {f} lately. I can only offer {p} each right now.', 'So many {f} this week! I can manage {p} each today.'],
    2: ['More {f}? My jam jars are full of them. {p} each is all I can manage.', 'I\'ve baked {f} into everything twice over. {p} each, if that\'s all right.'],
    3: ['There isn\'t a shelf in here without {f} on it. {p} each, I\'m afraid.', 'I couldn\'t use another one of your {f} this week if I tried. {p} each.'],
    back: ['I\'ve run short of {f}! Full price for them again.'],
  },
};
// who: 'shop' or 'tea'; kind: band 1-3 or 'back'; name: the fruit's name; p: the price to say; r: 0..1 to pick a line
export function lineText(who, kind, name, p, r = 0){
  const L = LINES[who][kind], s = L[Math.floor(r * L.length) % L.length], f = plural(name);
  return s.replace(/\{F\}/g, f[0].toUpperCase() + f.slice(1)).replace(/\{f\}/g, f).replace(/\{p\}/g, p.toLocaleString('en-US'));
}
