/* =====================================================================
   v1.44 SHOP REWARDS and FISHING TIPS (game side). Items and numbers are in content.js ("v1.44 SHOP REWARDS"); models in shoprare-models.js.
   - Pemberton's back room (stall tier 3 and up): one piece a week from BACKROOM, found nowhere else, and sometimes a rare woodworking plan.
   - Marlo's rare shelf (aquarium tier 3+) and Sprig's rare seeds (garden tier 3+): extra stock each day, see RARE_SHELF.
   - What's biting: Marlo tips for home waters (better with his shop tier), Gill tips for Cay Bay (better with his boat).
     Tips point at named stretches of water and are true that day: a rare fish turns up more there, or the fish there bite fast.
   Saved state: S.shops.general.back (the week's roll) and S.day.tips (today's tips, and who you asked). Both live under keys that already sync.
   ===================================================================== */
import { mulberry32, hashStr, inMonths, inHours } from './util.js';
import { ITEMS, BACKROOM, RARE_SHELF, TIPS, SPRIG_RARE_IDS, rarityLabel } from './content.js';

const SHADOW = { S:'a little shadow', M:'a middling shadow', L:'a big shadow', XL:'a huge shadow' };
const h12 = h => { h=((h%24)+24)%24; return (h%12||12)+(h<12?' AM':' PM'); };
// a rough time of day for an hours range ([start,end), may wrap midnight)
function roughTime(hrs){ if (!hrs) return 'all day'; const [s,e]=hrs, len=(e-s+24)%24||24, mid=(s+len/2)%24;
  if (len>=16) return 'most of the day'; if (mid>=21||mid<4) return 'at night'; if (mid<10) return 'in the morning'; if (mid<16) return 'in the middle of the day'; return 'in the evening'; }
const exactTime = hrs => hrs ? `between ${h12(hrs[0])} and ${h12(hrs[1])}` : 'all day long';

export function createShopRare(C){
  const S=()=>C.S(); let devWeek=0;

  /* ---------- extra daily stock: Marlo's rare shelf, Sprig's rare seeds ---------- */
  function extraStock(id){ if (C.TRIP() || C.VISIT() || C.GUEST()) return []; const t=C.shopTier(id), n=((RARE_SHELF[id]||[])[t]||0)+C.rarePlus(id); if (!n) return [];   // v1.131 plus the shelf improvements
    const ta=Math.max(t, C.rarePlus('aquarium')?2:t), tg=C.sprigTier(t);
    const pool = id==='aquarium' ? Object.values(ITEMS).filter(i=>i.special && i.shop==='aquarium' && (i.tier||0)<=ta).map(i=>i.id)
      : id==='garden' ? SPRIG_RARE_IDS.filter(p=>ITEMS[p].sprig<=tg || (p==='lanternbloom' && C.nightOk())).flatMap(p=>ITEMS[p].fk==='hybrid' ? Array(C.hybridX()).fill(p+'_seeds') : [p+'_seeds']) : [];
    const r=mulberry32(hashStr(C.today()+':rareshelf:'+id+':'+(S().seed||0))), a=pool.slice(), out=[];
    while (out.length<n && a.length){ const x=a.splice(Math.floor(r()*a.length),1)[0]; if (!out.includes(x)) out.push(x); } return out; }
  const onRareShelf = id => !!(ITEMS[id] && (ITEMS[id].special || ITEMS[id].sprig));

  /* ---------- Pemberton's back room ---------- */
  const backOpen = () => !C.VISIT() && !C.GUEST() && !C.TRIP() && (C.shopTier('general')>=BACKROOM.minTier || C.impBack());   // v1.131 the Back Room Door improvement
  const week = () => Math.floor(C.sday()/7)+devWeek;
  function back(){ const st=S().shops.general, wk=week();
    if (!st.back || st.back.wk!==wk){ const got=(st.back&&st.back.got)||[], r=mulberry32(hashStr('back:'+wk+':'+(S().seed||0)));
      let pool=BACKROOM.ids.filter(id=>!got.includes(id)); if (!pool.length) pool=BACKROOM.ids.slice();
      const piece=pool[Math.floor(r()*pool.length)], plans=C.unfoundPlans(), pr=r(), plan=plans.length ? plans[Math.floor(r()*plans.length)].plan : null;
      let pool2=pool.filter(x=>x!==piece); if (!pool2.length) pool2=BACKROOM.ids.filter(x=>x!==piece); const piece2=pool2[Math.floor(r()*pool2.length)];   // v1.131 the Collector's Shelf shows a second piece
      st.back={ wk, piece, piece2, sold:false, sold2:false, plan, planRoll:pr, got }; C.save(); }
    return st.back; }
  // the plan shows when this week's roll beats the odds for the shop's tier now (so investing mid-week can open it up)
  const backPlan = b => b.plan && ITEMS[b.plan] && b.planRoll < Math.min(1, (BACKROOM.planOdds[C.shopTier('general')]||0)*C.planMult()) && !C.knowsPlan(ITEMS[b.plan].learns) ? b.plan : null;   // v1.131 the Plan Cabinet doubles it
  const daysLeft = () => 7 - (((C.sday()%7)+7)%7);
  function backHTML(){ const b=back(), id=b.piece, it=ITEMS[id], price=C.buyPrice('stall', it), pl=backPlan(b), seen=b.got.length;
    const two=C.backPieces()>1 && b.piece2 && ITEMS[b.piece2];
    let h=`<div class="muted" style="margin-bottom:8px">Pemberton's back room. ${two?'Two pieces':'One piece'} a week, things he picks up on his travels. You won't find them anywhere else. New ${two?'pieces':'piece'} in ${daysLeft()} day${daysLeft()>1?'s':''}.</div>`;
    const row=(pid, key, done)=>{ const pi=ITEMS[pid], pp=C.buyPrice('stall', pi); return `<div class="row"><img src="${C.thumb(pid)}"><div class="grow"><div class="nm">${pi.name} ${C.rarityTag(pi)}</div><div class="sub">${C.fmt(pp)} clams${pp!==pi.buy?` <s>${C.fmt(pi.buy)}</s>`:''} · <span style="white-space:nowrap">back room only</span></div></div><button class="btn" data-bk="${key}" ${done||S().clams<pp?'disabled':''}>${done?'Sold':'Buy'}</button></div>`; };
    h+=row(id, 'piece', b.sold); if (two) h+=row(b.piece2, 'piece2', b.sold2);
    if (pl){ const fid=ITEMS[pl].learns; h+=`<div style="margin:12px 0 6px"><b>Under a dust sheet</b> <span class="muted">· a rare plan</span></div><div class="row"><img src="${C.thumb(fid)}"><div class="grow"><div class="nm">${ITEMS[pl].name} ${C.rarityTag(ITEMS[pl])}</div><div class="sub">${C.fmt(C.PLAN_PRICE)} clams · teaches you to make it</div></div><button class="btn" data-bk="plan" ${S().clams<C.PLAN_PRICE?'disabled':''}>Buy</button></div><div class="muted" style="font-size:.9em">You still need the rare ingredients to make it.</div>`; }
    h+=`<div class="muted" style="margin-top:10px">You've found ${seen} of ${BACKROOM.ids.length} back room pieces.</div>`;
    return h; }
  function buyBack(kind){ if (C.noEdit()) return false; const b=back();
    if (kind==='piece' || (kind==='piece2' && C.backPieces()>1 && b.piece2)){ const two=kind==='piece2', id=two?b.piece2:b.piece, price=C.buyPrice('stall', ITEMS[id]); if ((two?b.sold2:b.sold) || S().clams<price) return false;
      if (!C.canAdd(id) && !C.cartRoom(id)){ C.toast('Your bag is full.'); return false; }
      S().clams-=price; C.addTrade('stall', price); if (two) b.sold2=true; else b.sold=true; if (!b.got.includes(id)) b.got.push(id); C.onRareBuy(id); const r=C.addOrCart(id); C.Snd.coin(); C.updateHUD(); if (r) C.itemToast(id, r==='new', 'Bought'); C.save(); return true; }
    if (kind==='plan'){ const pl=backPlan(b); if (!pl || S().clams<C.PLAN_PRICE) return false; S().clams-=C.PLAN_PRICE; C.addTrade('stall', C.PLAN_PRICE); C.updateHUD(); C.Snd.coin(); C.learnPlan(pl); C.save(); return true; }
    return false; }
  const bindBack = (root, rerender) => root.querySelectorAll('[data-bk]').forEach(el=>el.onclick=()=>{ if (buyBack(el.dataset.bk)) rerender(); });

  /* ---------- What's biting ----------
     Each teller has two tips a day, picked once and kept, so asking twice gives the same answer:
     - a fish tip: one uncommon to very rare fish has a much better chance (TIPS.swap) to be the next shadow in one named
       stretch of water, while it's biting there (its months and hours still count);
     - a fast tip: in another stretch the fish come straight for the bait, nibble less, and more of them turn up (TIPS.fast).
     Both are true all day, asked or not. Asking tells you where to go, more exactly the better the teller's shop or boat.
     The stretches come from main.js: C.zones(who) -> [{ id, at, vague, waters, isles, has(x,z,margin) }]
     (at: "near the waterfall", vague: "up the river"; waters: the fish waters there; isles: isle kinds whose fish swim there). */
  // tip level 0-3: Marlo by his shop tier, Gill by his boat (none, rowboat... up to his best)
  const tipLevel = who => who==='marlo' ? Math.min(3, C.shopTier('aquarium')+C.tipBonus()) : Math.max(0, Math.min(3, C.boatTier()+1));   // v1.131 Marlo's spyglass
  function tipPool(who){ const m=C.month(), ok=i=>i && i.kind==='fish' && (i.rarity??5)>=TIPS.minRarity && (i.rarity??5)<=TIPS.maxRarity && inMonths(m,i.months) && C.allowedFind(i);
    if (who==='gill') return [...new Set(C.bayIds())].map(id=>ITEMS[id]).filter(ok);
    const W=C.homeWaters(), K=C.isleKinds(); return Object.values(ITEMS).filter(i=>ok(i) && (W.includes(i.where) || (i.where==='isle' && K.includes(i.isle)))); }
  const zoneList = who => C.zones(who) || [];
  const zoneOf = (who, id) => zoneList(who).find(z=>z.id===id) || null;
  const fits = (z, it) => z.waters.includes(it.where) || (it.where==='isle' && (z.isles||[]).includes(it.isle));
  function rollTips(who){ const Z=zoneList(who); if (!Z.length) return [];
    const r=mulberry32(hashStr(C.today()+':tips2:'+who+':'+(S().seed||0))), a=tipPool(who).sort((x,y)=>x.id<y.id?-1:1); let fish=null;
    while (a.length && !fish){ const it=a.splice(Math.floor(r()*a.length),1)[0], ok=Z.filter(z=>fits(z,it)); if (ok.length) fish={ k:'fish', f:it.id, z:ok[Math.floor(r()*ok.length)].id }; }
    const other=Z.filter(z=>!fish || z.id!==fish.z), fz=other.length ? other : Z, fast={ k:'fast', z:fz[Math.floor(r()*fz.length)].id };
    const folk=C.folk().slice(); for (const t of [fish, fast]) if (t && folk.length && r()<TIPS.quote) t.q=folk.splice(Math.floor(r()*folk.length),1)[0];   // who saw it (said at the top level), a different islander each
    const out = !fish ? [fast] : r()<0.5 ? [fish, fast] : [fast, fish];
    // v1.131 Marlo's bait barrel: the water nearest his shop bites fast every day too
    if (who==='marlo' && C.barrel()){ const P=C.marloAt(); if (P) for (const m of [8,15,25,40,60,90,140]){ const z=Z.find(q=>q.has(P[0],P[1],m)); if (z){ if (!out.some(t=>t.k==='fast' && t.z===z.id)) out.push({ k:'fast', z:z.id, barrel:true }); break; } } }
    return out; }
  function tips(who){ const D=S().day, T=(D.tips=D.tips||{}), cur=T[who];
    if (Array.isArray(cur) && cur.length && cur.every(t=>t && typeof t==='object' && zoneOf(who,t.z) && (t.k!=='fish' || ITEMS[t.f]))) return cur;
    T[who]=rollTips(who); C.save(); return T[who]; }
  // today's tips that hold where you are (not on trips or someone else's island)
  const live = () => !C.TRIP() && !C.VISIT() && !C.GUEST();
  const biting = id => { const it=ITEMS[id]; return !!it && inMonths(C.month(), it.months) && inHours(C.hour(), it.hours); };
  const todays = who => live() ? tips(who).map(t=>({ ...t, Z:zoneOf(who,t.z) })).filter(t=>t.Z) : [];
  // is (x,z) in today's fast water?
  const fastAt = (who, x, z) => todays(who).some(t=>t.k==='fast' && t.Z.has(x,z));
  // a tip whose water is within m of (x,z): the fast one first, then the fish one while its fish is biting. kind limits it to one sort.
  function hotNear(who, x, z, m=TIPS.near, kind){ const L=todays(who);
    return L.find(t=>t.k==='fast' && (!kind || kind==='fast') && t.Z.has(x,z,m)) || L.find(t=>t.k==='fish' && (!kind || kind==='fish') && biting(t.f) && t.Z.has(x,z,m)) || null; }
  // a new shadow at (x,z) may become the tipped fish, if it's in today's fish water and in this spawn's pool (so only where and when it's really biting)
  function tipSwap(sp, pool, who, x, z, rnd=Math.random){ for (const t of todays(who)){ if (t.k!=='fish' || !t.Z.has(x,z)) continue; if (t.f===sp.id) return sp;
      const f=pool.find(i=>i.id===t.f); if (f && rnd()<(TIPS.swap[rarityLabel(f.rarity)]||0)) return f; } return sp; }
  const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ')+s;
  function tipLine(who, t, L, second){ const Z=zoneOf(who, t.z); if (!Z) return null; const q=t.q && !Z.at.includes(t.q) ? t.q : null;   // no "Pippa says ... near Pippa's house"
    if (t.k==='fast'){ const plain=`${second?'And the':'The'} fish ${Z.at} are biting fast today. More of them about than usual, and they come straight for the bait.`;
      if (L<=0) return `I hear the fish are biting fast ${Z.vague} today.`;
      if (L===1) return `${second?'And I':'I'} hear the fish ${Z.at} are biting fast today.`;
      if (L===2 || !q) return plain;
      return `${second?'And ':''}${q} says the fish ${Z.at} are practically jumping onto the hook today. There are more of them about, and they bite quick.`; }
    const it=ITEMS[t.f], sh=SHADOW[it.size]||'a shadow';
    if (L<=0) return `Something's biting ${Z.vague} today. That's all I know.`;
    if (L===1) return `${second?'And there\'s':'There\'s'} something ${rarityLabel(it.rarity).toLowerCase()} biting ${Z.at} today.`;
    if (L===2) return `${second?'And keep':'Keep'} an eye out for the ${it.name} ${Z.at} today, ${C.tipExact() && who==='marlo' ? exactTime(it.hours) : !it.hours ? 'any time of day' : /^most/.test(roughTime(it.hours)) ? roughTime(it.hours) : 'mostly '+roughTime(it.hours)}.`;   // v1.131 the tide clock
    if (q) return `${second?'And ':''}${q} spotted ${an(it.name)} ${Z.at} today. Where there's one there's usually more. They're about ${exactTime(it.hours)}, and show as ${sh}.`;
    return `${second?'And keep':'Keep'} an eye out for the ${it.name} ${Z.at} today, ${exactTime(it.hours)}. It shows as ${sh}.`; }
  function tell(who){ const L=tipLevel(who), all=live() ? tips(who) : [], list=all.filter(t=>!t.barrel).concat(all.filter(t=>t.barrel)); if (!list.length) return null;
    const D=S().day; ((D.tips=D.tips||{}).told=D.tips.told||{})[who]=true; C.save();
    const lines=[tipLine(who, list[0], L)]; if (L>=3 && list[1] && !list[1].barrel) lines.push(tipLine(who, list[1], L, true));
    const bar=list.find(t=>t.barrel); if (bar){ const Z=zoneOf(who, bar.z); if (Z) lines.push(`And my bait barrel's got the fish ${Z.at} biting fast, like always.`); }
    return lines.filter(Boolean); }
  const OUTRO = { marlo:['That\'s what my regulars are saying, anyway.','Better gear in the shop, better gossip at the counter. Funny how that works.'],
    gill:['Take it or leave it. Fish don\'t read the paper.','A bigger boat sees more water. I\'d know more with a bigger boat. Just saying.'] };
  const NONE = { marlo:'Nothing worth telling today, mate. Just the usual tiddlers.', gill:'Quiet out there today. Just the regulars.' };
  function tipDialog(who, k, back){ const lines=tell(who), L=tipLevel(who);
    if (!lines || !lines.length) { C.dialog(k.name, k.voice, [NONE[who]], back); return; }
    C.dialog(k.name, k.voice, [...lines, L<3 ? OUTRO[who][1] : OUTRO[who][0]], back); }

  /* ---------- dialog choices ---------- */
  function keeperChoices(id, k, menu){ if (C.VISIT() || C.GUEST() || C.TRIP()) return [];
    if (id==='general' && backOpen()) return [{ label:'The back room', fn:()=>{ const first=!S().shops.general.back; back();
      C.dialog(k.name, k.voice, first ? ['Ah, you\'ve earned a look. Come on through, mind the boxes.','One piece a week back here. Things I pick up on my travels. You won\'t find them anywhere else.'] : ['Back room\'s open. Mind the boxes.'], ()=>C.openShop('stall','back')); } }];
    if (id==='aquarium') return [{ label:'What\'s biting?', fn:()=>tipDialog('marlo', k, menu) }];
    return []; }
  const gillChoices = (k, back) => C.gillTips() ? [{ label:'What\'s biting?', fn:()=>tipDialog('gill', k, back) }] : [];

  const dev = { nextWeek(){ devWeek++; return back(); }, back, tips, rollTips, todays, tipLevel, tell, tipLine, extraStock, tipSwap, tipPool, fastAt, hotNear, zoneOf };
  return { extraStock, onRareShelf, backOpen, backHTML, bindBack, buyBack, keeperChoices, gillChoices, tipSwap, fastAt, hotNear, dev };
}
