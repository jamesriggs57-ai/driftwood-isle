/* =====================================================================
   v1.129 PICKING A LINE: tags on a line say when it fits, and a short memory keeps lines from coming round again too soon.
   Pure: no DOM or game state, so tests can run it in node.

   A line may start with one or more tags, each "#word " (voices.js):
     time     #morning (before 10) #day (10 to 5) #evening (5 to 8) #night (8 on)
     weather  #rain #snow #clear
     place    #home (talking indoors at their house) #out (anywhere else)
     bond     #friend (friendship 5+, or a keeper's goodwill 5+) #best (15+)
     season   #spring #summer #fall #winter      month  #december
   Within one group any tag may match (#evening #night = after 5). Every group used must match. Untagged lines always fit.
   ===================================================================== */
import { hashStr } from './util.js';

const GROUP = { morning:'time', day:'time', evening:'time', night:'time', rain:'weather', snow:'weather', clear:'weather',
  home:'place', out:'place', friend:'bond', best:'bond', spring:'season', summer:'season', fall:'season', autumn:'season', winter:'season', december:'month' };
const TAG_RE = /^((?:#[a-z]+\s+)+)/;

export function tagsOf(line){ const m=TAG_RE.exec(String(line)); return m ? m[1].trim().split(/\s+/).map(t=>t.slice(1)) : []; }
export function stripTags(line){ return String(line).replace(TAG_RE, ''); }

/* ctx: { hour, weather:'rain'|'snow'|other, home:bool, bond:0|1|2, season, month }
   #friend fits bond 1 or 2; #best only bond 2. */
export function fits(line, ctx){ const tags=tagsOf(line); if (!tags.length) return true; const by={};
  for (const t of tags){ const g=GROUP[t]; if (!g) continue; (by[g]=by[g]||[]).push(t); }
  const h=ctx.hour|0, time = h<10?'morning':h<17?'day':h<20?'evening':'night';
  const season = ctx.season==='autumn' ? 'fall' : ctx.season;
  const test = { time:t=>t===time, weather:t=>t==='clear' ? !['rain','snow'].includes(ctx.weather) : t===ctx.weather, place:t=>t==='home' ? !!ctx.home : !ctx.home,
    bond:t=>t==='best' ? (ctx.bond|0)>=2 : (ctx.bond|0)>=1, season:t=>(t==='autumn'?'fall':t)===season, month:t=>t==='december' && ctx.month===12 };
  return Object.entries(by).every(([g,ts])=>ts.some(test[g])); }

// a small fingerprint of a line, for the memory of what was said lately (small numbers keep the save small)
export const lineKey = line => hashStr(stripTags(line)) % 9973;

/* Pick a line from those that fit, skipping the ones said lately. recent: an array (changed in place) of lineKey()s,
   newest last. It remembers up to about 60% of the fitting lines, at most `cap`, so a pool runs through most of itself before
   anything comes back. rnd: () => 0..1. Returns the raw line (tags still on) or null when nothing fits. */
export function pickFresh(lines, ctx, recent, rnd=Math.random, cap=16){
  const ok=(lines||[]).filter(l=>fits(l, ctx)); if (!ok.length) return null;
  const mem=Math.min(cap, Math.floor(ok.length*0.6)), fresh=ok.filter(l=>!recent.slice(-mem||recent.length).includes(lineKey(l)));
  const pool = mem && fresh.length ? fresh : ok, l=pool[Math.floor(rnd()*pool.length)];
  const k=lineKey(l), at=recent.indexOf(k); if (at>=0) recent.splice(at,1); recent.push(k);
  while (recent.length>cap) recent.shift();
  return l; }
