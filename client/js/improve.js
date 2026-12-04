/* =====================================================================
   v1.132 BUSINESS IMPROVEMENTS (game side). Data and rules are in improve-core.js, props in improve-models.js.
   - "Need a hand?" with Pemberton, Marlo, Sprig, Russet or the farmhand lists what they want to do next (this stage, and
     anything left over from earlier stages). Buy, pick one of two, bring an item, or say go once it's earned.
   - Everything is built overnight, one per business a night. Next morning the keeper says something about it (+1 goodwill).
   - Everything stays: the props are rebuilt on the building after every upgrade or move, and the items you hand over are shown.
   - 3 of the 4 slots in a stage open the next tier, which is bought from the same list.
   - The farmhand (crop farms) is new: a resident (Marigold, or whoever holds the slot) who tends your gardens each morning.
   Saves: shops S.shops[id].imp, Russet incOf('orchard').imp, the farm SY.farm (with .imp). Each imp is
   { [stage]: { [key]: { st:'pending'|'built', d, pick, item, items, told } } }.
   ===================================================================== */
import * as THREE from 'three';
import { BIZ, SHOP_BIZ, slotRec, doneIn, has as hasIn, pendingAny, tierReady, buildDue, asBuilt, stageCount } from './improve-core.js';
import { buildImpProp, buildFarmBase } from './improve-models.js';
import { mulberry32, hashStr } from './util.js';

export const FARM = { tiers:[ { name:'Watering Can', cost:12000, keep:0, squares:30 }, { name:'Wheelbarrow', cost:30000, keep:0.5, squares:30 }, { name:'Farm Stand', cost:55000, keep:0.45, squares:30 } ],
  hookSquares:40, days:3, standShare:0.5, standRate:0.55, cropFor:{ veg:true, herb:true, berry:true } };

export function createImprove(C){
  const S=()=>C.S(), SY=()=>C.SY(), ITEMS=C.ITEMS, fmt=C.fmt;
  const off = () => C.VISIT() || C.GUEST() || C.TRIP();
  const pickR = (a, r=Math.random) => a[Math.floor(r()*a.length)];

  /* ---------- state ---------- */
  function recOf(biz){
    if (SHOP_BIZ.includes(biz)){ const st=S().shops && S().shops[biz]; if (!st) return {}; return st.imp || (st.imp={}); }
    if (biz==='orchard'){ const I=C.incOf('orchard'); return I.imp || (I.imp={}); }
    if (biz==='farm'){ const F=SY().farm; if (!F) return {}; return F.imp || (F.imp={}); }
    return {}; }
  const metOf = biz => { const st=S().impMet || (S().impMet={}); return st; };
  function stageOf(biz){
    if (SHOP_BIZ.includes(biz)) return C.shopTier(biz);
    if (biz==='orchard') return Math.max(0, C.incOf('orchard').tier);
    if (biz==='farm') return Math.max(0, (SY().farm||{}).tier ?? 0);
    return 0; }
  const maxTier = biz => BIZ[biz].tierNames.length-1;
  function isOpen(biz){ if (off()) return false;
    if (SHOP_BIZ.includes(biz)){ const st=S().shops[biz]; return !!(S().home && S().home.built) && (st.tier>=1 || st.trade>=C.INVEST.open); }
    if (biz==='orchard') return C.incOf('orchard').tier>=0;
    if (biz==='farm') return !!(SY().farm && SY().farm.tier>=0 && farmHolder());
    return false; }
  const has = (biz, key, pick) => { if (biz==='farm' && !SY().farm) return false; return hasIn(recOf(biz), key, pick); };
  // the built slot (as built, with the pick folded in), for its item and so on
  function builtSlot(biz, key){ const rec=recOf(biz); for (const [st,s] of Object.entries(rec)){ const r=s && s[key]; if (r && r.st==='built'){ const D=BIZ[biz].stages[+st]; const sl=D && D.find(x=>x.key===key); return sl ? { ...asBuilt(sl, r.pick), r, stage:+st } : null; } } return null; }

  /* ---------- who's talking ---------- */
  function keeperOf(biz){
    if (SHOP_BIZ.includes(biz)){ const k=C.KEEPERS[BIZ[biz].who]; return { name:k.name, voice:k.voice, kid:k.id }; }
    if (biz==='orchard') return { name:C.INCOME.orchard.who, voice:C.INCOME.orchard.voice, kid:null };
    const R=C.resident(farmHolder()); return R ? { name:R.name, voice:R.voice, kid:null, res:R.id } : { name:'Marigold', voice:680 };
  }
  const say = (K, lines, done, choices) => C.dialog(K.name, K.voice, lines, done, choices);

  /* ---------- earned milestones (hidden: only hints in the dialog) ---------- */
  function counters(){ return S().impc || (S().impc={}); }
  function earnOk(code){ const c=counters(), sh=S().shops||{};
    switch(code){
      case 'trade60k': return (sh.general && sh.general.trade||0)>=60000;
      case 'rarebuys15': return (c.rareBuys||0)>=15;
      case 'shares10': return (c.shares||0)>=10;
      case 'allshops3': return SHOP_BIZ.every(id=>C.shopTier(id)>=3);
      case 'pb5': return (c.pbs||0)>=5;
      case 'nightfish50': return (c.nightFish||0)>=50;
      case 'reefThriving': return C.reefStage()>=5;
      case 'bugs50': return (c.bugsSold||0)>=50;
      case 'nurse3': return C.nurseLevel()>=2;
      case 'showWon': return C.showWon();
      case 'picked150': return (C.incOf('orchard').picked||0)>=150;
      case 'isles3': return Object.keys(C.incOf('orchard').isles||{}).length>=3;
      case 'fruit1000': return (C.incOf('orchard').fruitN||0)>=1000;
      case 'harvest300': return ((S().stats||{}).harvested||0)>=300;
      case 'mill': return C.millOpen();
      case 'stand30': { const F=SY().farm; return !!(F && F.tier>=2 && C.sday()-(F.standSince??C.sday())>=30); }
    }
    return false; }

  /* ---------- the items a keeper asks for ---------- */
  const rl = id => C.rarityLabel(ITEMS[id].rarity);
  const atLeast = (id, lab) => { const order=['Common','Uncommon','Rare','Very rare','Legendary'], a=order.indexOf(rl(id)); return a>=order.indexOf(lab); };
  const bagIds = test => [...new Set(S().inv.filter(s=>ITEMS[s.id] && test(s.id, ITEMS[s.id])).map(s=>s.id))];
  // each candidate: { label, item, items, take }
  function candidates(code){
    const one = ids => ids.map(id=>({ label:ITEMS[id].name, item:id, take:()=>C.removeItem(id,1) }));
    const many = (pairs, labelText) => pairs.every(([id,n])=>C.countItem(id)>=n) ? [{ label:labelText, items:pairs.map(p=>p[0]), take:()=>{ for (const [id,n] of pairs) C.removeItem(id,n); } }] : [];
    switch(code){
      case 'rarefurn': return one(bagIds((id,it)=>it.kind==='furniture' && it.rarity!==undefined && atLeast(id,'Rare') && !it.legendary));
      case 'legendwork': return one(bagIds((id,it)=>C.RARE_WORK.some(r=>r.id===id)));
      case 'goldsap': return C.countItem('goldsap') ? one(['goldsap']) : [];
      case 'moonpearl': return C.countItem('moonpearl') ? one(['moonpearl']) : [];
      case 'starstone3': return many([['starstone',3]], '3 Starstones');
      case 'rarefish': return one(bagIds((id,it)=>it.kind==='fish' && atLeast(id,'Rare')));
      case 'vrarefish': return one(bagIds((id,it)=>it.kind==='fish' && atLeast(id,'Very rare')));
      case 'legfish': return one(bagIds((id,it)=>it.kind==='fish' && rl(id)==='Legendary'));
      case 'rarebug': return one(bagIds((id,it)=>it.kind==='bug' && atLeast(id,'Rare')));
      case 'vrarebug': return one(bagIds((id,it)=>it.kind==='bug' && atLeast(id,'Very rare')));
      case 'legbug': return one(bagIds((id,it)=>it.kind==='bug' && rl(id)==='Legendary'));
      case 'flowers5': { const ids=bagIds((id,it)=>it.kind==='flower'); return ids.length>=5 ? [{ label:'5 kinds of flower', items:ids.slice(0,5), take:()=>{ for (const id of ids.slice(0,5)) C.removeItem(id,1); } }] : []; }
      case 'foreignfruit': return one(bagIds((id,it)=>it.kind==='fruit' && !it.perfect && id!=='coconut' && id!==S().nativeFruit && C.NATIVE_FRUITS.includes(id)));
      case 'plank15': return many([['plank',15]], '15 planks');
      case 'allfruit': { const all=[...C.NATIVE_FRUITS, 'coconut']; return all.every(id=>C.countItem(id)>=1) ? [{ label:'one of every fruit', items:all, take:()=>{ for (const id of all) C.removeItem(id,1); } }] : []; }
      case 'islandcrops': { const crops=C.islandSeeds().map(s=>s.replace(/_seeds$/,'')).filter(id=>ITEMS[id]); return crops.length && crops.every(id=>C.countItem(id)>=1) ? [{ label:'one of each crop', items:crops, take:()=>{ for (const id of crops) C.removeItem(id,1); } }] : []; }
      case 'honey3': return many([['honey',3]], '3 jars of honey');
      case 'hybrid': return one(bagIds((id,it)=>it.kind==='flower' && it.fk==='hybrid'));
    }
    return []; }

  /* ---------- the list ---------- */
  function slotDone(rec, st, key){ const r=slotRec(rec, st, key); return !!r; }
  function tierCost(biz, t){ if (SHOP_BIZ.includes(biz)) return C.INVEST.cost[t]; if (biz==='orchard') return C.INCOME.orchard.tiers[t].cost; return FARM.tiers[t].cost; }
  function needHand(biz, back){
    if (C.noEdit()) return;
    const K=keeperOf(biz), D=BIZ[biz], rec=recOf(biz), st=stageOf(biz), met=metOf(biz);
    back = back || (()=>{});
    const pend=Object.entries(rec).flatMap(([s,o])=>Object.entries(o||{}).filter(([,r])=>r && r.st==='pending').map(([k,r])=>asBuilt(BIZ[biz].stages[+s].find(x=>x.key===k), r.pick)));
    if (pend.length){ say(K, [`The ${pend[0].name.toLowerCase()} goes up tonight. One thing at a time! Come back tomorrow.`], back); return; }
    const first=!met[biz]; if (first){ met[biz]=1; C.save(); }
    const menu=()=>needHand(biz, back);
    const list=[], ready=[];
    if (st<maxTier(biz) && tierReady(rec, st)){ const nx=D.tierNames[st+1], cost=tierCost(biz, st+1);
      list.push({ label:`${nx} (${fmt(cost)})`, fn:()=>upgrade(biz, menu) }); }
    for (let s=Math.min(st, stageCount(biz)-1); s>=0; s--){ for (const sl of D.stages[s]){ if (slotDone(rec, s, sl.key)) continue;
      const c=slotChoice(biz, s, sl, K, menu); if (!c) continue; (c.ready ? ready : list).push(c); } }
    say(K, first ? D.intro : [pickR(D.short)], null, [...ready, ...list, { label:'Not today', alt:true, fn:back }]);
  }
  function slotChoice(biz, s, sl, K, menu){ const D=BIZ[biz];
    if (sl.type==='buy') return { label:`${sl.name} (${fmt(sl.cost)})`, fn:()=>say(K, [sl.pitch, D.chip], null, [
        { label:`Chip in ${fmt(sl.cost)}`, fn:()=>{ if (S().clams<sl.cost){ say(K, ['Not quite enough clams yet. Next time!'], menu); return; } pay(sl.cost); commit(biz, s, sl, {}, K, menu); } },
        { label:'Not right now', alt:true, fn:()=>say(K, [D.later], menu) } ]) };
    if (sl.type==='pick'){ const [a,b]=sl.opts;
      const confirm = o => say(K, ['That\'s for good, mind. We can\'t swap it later.'], null, [
        { label:`Yes, the ${o.name}`, fn:()=>{ if (S().clams<o.cost){ say(K, ['Not quite enough clams yet. Next time!'], menu); return; } pay(o.cost); commit(biz, s, sl, { pick:o.key }, K, menu); } },
        { label:'Hang on', alt:true, fn:menu } ]);
      return { label:`${a.name} or ${b.name}`, fn:()=>say(K, [a.pitch, b.pitch, 'Only room for one. Which?'], null, [
        { label:`${a.name} (${fmt(a.cost)})`, fn:()=>confirm(a) }, { label:`${b.name} (${fmt(b.cost)})`, fn:()=>confirm(b) }, { label:'Let me think', alt:true, fn:menu } ]) }; }
    if (sl.type==='ask') return { label:`${sl.name} (needs ${sl.needText})`, fn:()=>{ const cs=candidates(sl.need);
        if (!cs.length){ say(K, [sl.ask, 'Bring it by when you find one.'], menu); return; }
        say(K, [sl.ask], null, [ ...cs.slice(0,5).map(c=>({ label:`Hand over ${c.label}`, fn:()=>{ c.take(); commit(biz, s, sl, c.items ? { items:c.items } : { item:c.item }, K, menu); } })),
          { label:'Not right now', alt:true, fn:menu } ]); } };
    if (sl.type==='earn'){ const ok=earnOk(sl.earn);
      if (!ok) return { label:`${sl.name} (not yet)`, fn:()=>say(K, [sl.hint], menu) };
      return { ready:true, label:`${sl.name} (ready)`, fn:()=>say(K, [sl.ready], null, [ { label:'Go for it', fn:()=>commit(biz, s, sl, {}, K, menu) }, { label:'Not yet', alt:true, fn:menu } ]) }; }
    return null; }
  function pay(n){ S().clams-=n; C.track('earned', 0); C.updateHUD(); }
  function commit(biz, s, sl, extra, K, menu){ const rec=recOf(biz); (rec[s]=rec[s]||{})[sl.key]={ st:'pending', d:C.sday(), ...extra }; C.save(); C.Snd.fanfare();
    say(K, [SHOP_BIZ.includes(biz) ? 'The builders will have it up by morning.' : 'I\'ll have it all set up by morning.']); }

  /* ---------- tier upgrades from the list ---------- */
  function upgrade(biz, menu){ const K=keeperOf(biz), st=stageOf(biz), cost=tierCost(biz, st+1), nx=BIZ[biz].tierNames[st+1];
    if (S().clams<cost){ say(K, [`The ${nx} is ${fmt(cost)} clams. Not quite enough yet.`], menu); return; }
    if (SHOP_BIZ.includes(biz)){ C.shopUpgrade(biz); return; }
    if (biz==='orchard'){ C.orchUpgrade(); return; }
    // the farm
    const F=SY().farm; S().clams-=cost; F.tier++; if (F.tier===2) F.standSince=C.sday(); C.updateHUD(); C.save(); C.Snd.fanfare();
    refreshProps('farm'); say(K, [[`A wheelbarrow! I\'ll pick your crops as well as water them now, and plant them again.`, `A farm stand! I\'ll sell some of what I pick, and the clams go in your crate.`][F.tier-1]||'Lovely!']); }
  function tierReadyFor(biz){ return tierReady(recOf(biz), stageOf(biz)); }

  /* ---------- overnight ---------- */
  function newDay(){ if (C.VISIT() || C.TRIP()) return;
    for (const biz of Object.keys(BIZ)){ if (biz==='farm' && !SY().farm) continue; const got=buildDue(recOf(biz), C.sday());
      for (const [st,k] of got) onBuilt(biz, st, k);
      if (got.length) refreshProps(biz); }
    if (has('general','window')) refreshProps('general');   // today's rarest piece in the window
  }
  function onBuilt(biz, st, key){
    if (biz==='orchard' && key==='tree'){ const r=recOf('orchard')[st][key]; if (r && r.item && !r.planted){ r.planted=C.plantRussetTree(r.item); } }
    if (biz==='farm' && key==='kitchen'){} }
  // the first talk after something's built: the keeper's line about it, +1 goodwill
  function doneLine(biz){ if (off()) return null; const rec=recOf(biz);
    for (const [st,s] of Object.entries(rec)) for (const [k,r] of Object.entries(s||{})) if (r && r.st==='built' && r.told===false){ r.told=true;
      const sl=asBuilt(BIZ[biz].stages[+st].find(x=>x.key===k), r.pick); const K=keeperOf(biz); if (K.kid){ const kf=S().kfriend||(S().kfriend={}); kf[K.kid]=(kf[K.kid]||0)+1; }
      C.save(); return sl.done; }
    return null; }

  /* ---------- props ---------- */
  const groups={}, things={};
  function clearProps(biz){ taken[biz]=[]; if (groups[biz]){ C.OUT.remove(groups[biz]); groups[biz]=null; } for (const t of things[biz]||[]) if (!t.removed) t.remove(); things[biz]=[]; }
  const INTERACT = { bargainbin:'bin', orderboard:'board', tipboard:'tips', livewell:'well', recordboard:'records', compostbin:'compost' };
  // ground spots: around the building (or round the keeper's spot), closest first, never on the plaza, a path, a tree, a
  // building, something you placed or another business's props; wall spots on the front wall; roof spots on top
  const taken={}, lastMissed={};
  function anchorsFor(P, biz){
    const others=Object.entries(taken).filter(([b])=>b!==biz).flatMap(([,L])=>L), free=(x,z)=>!others.some(([a,c])=>Math.hypot(a-x,c-z)<1.4);
    const pick=cands=>{ const strict=cands.filter(([x,z])=>free(x,z) && C.anchorOk(x,z,true)), loose=cands.filter(q=>!strict.includes(q) && free(q[0],q[1]) && C.anchorOk(q[0],q[1],false));
      const out=[]; for (const q of [...strict, ...loose]) if (!out.some(o=>Math.hypot(o[0]-q[0],o[1]-q[1])<1.25)) out.push(q); return out; };
    if (P.ring){ const c=[]; for (const r of [2.4,3.4,4.4,5.4]) for (let k=0;k<12;k++){ const a=k/12*Math.PI*2+r*0.3; c.push([P.x+Math.cos(a)*r, P.z+Math.sin(a)*r, a]); } return { ground:pick(c), wall:[], roof:[] }; }
    const [x0,z0,x1,z1]=P.b, cx=P.x, cz=P.z, mid=(z0+z1)/2, w=x1-x0, c=[];
    for (const d of [1.0,2.3,3.6,4.9,6.2]){ for (const z of [z1+0.4, mid, z0+0.5]) c.push([cx+x0-d, cz+z, 0], [cx+x1+d, cz+z, 0]); for (const x of [x0+0.9, (x0+x1)/2, x1-0.9]) c.push([cx+x, cz+z0-d, 0]); }
    return { ground:pick(c), wall:[[cx+x0+w*0.2, cz+z1+0.06, 2.0],[cx+x1-w*0.2, cz+z1+0.06, 2.0],[cx+(x0+x1)/2, cz+z1+0.06, Math.min(P.h-0.4, 2.9)],[cx+(x0+x1)/2+0.95, cz+z1+0.08, 1.45]], roof:[[cx, cz, P.h],[cx+(x0+x1)/4, cz, P.h-0.3]] }; }
  function propOpts(biz, sl){ const r=sl.r||{}; return { item:r.item, flowers:sl.key==='windowbox'?r.items:undefined, fruits:sl.key==='sampler'?r.items:undefined, crops:sl.key==='kitchen'?r.items:undefined,
    player:S().player, island:S().island, records:sl.key==='records'?recordList():undefined, ...(sl.key==='window'?{ item:C.windowPiece() }:{}) }; }
  function refreshProps(biz){ clearProps(biz); if (C.TRIP()) return; const P=C.placeOf(biz); if (!P) return;
    const g=new THREE.Group(); groups[biz]=g; C.OUT.add(g); things[biz]=[];
    if (biz==='farm' && SY().farm && SY().farm.tier>=0){ const base=buildFarmBase(SY().farm.tier); base.position.set(P.x, C.groundY(P.x,P.z), P.z); base.rotation.y=P.rot||0; g.add(base);
      if (!C.VISIT()) things.farm.push(C.thing('farmcrate', P.x, P.z, 0.7, new THREE.Group(), ()=>'Collect', ()=>farmCrateTalk())); }
    const A=anchorsFor(P, biz), used={ ground:0, wall:0, roof:0 }, rec=recOf(biz), missed=[]; taken[biz]=[]; lastMissed[biz]=missed;
    for (let s=0;s<stageCount(biz);s++) for (const sl0 of BIZ[biz].stages[s]){ const r=slotRec(rec, s, sl0.key); if (!r || r.st!=='built') continue;
      const sl={ ...asBuilt(sl0, r.pick), r }; if (!sl.prop) continue; let at=sl.at||'ground'; if (!A[at].length) at='ground';
      const spot=A[at][used[at]++]; if (!spot){ missed.push(sl.key); continue; }
      const obj=buildImpProp(sl.prop, propOpts(biz, sl)); const [x,z,third]=spot;
      if (at==='ground'){ obj.position.set(x, C.groundY(x,z), z); taken[biz].push([x,z]); if (P.ring) obj.rotation.y=-third+Math.PI/2; else if (Math.abs(x-P.x)>Math.abs(z-P.z)+0.5) obj.rotation.y=x<P.x ? -Math.PI/2 : Math.PI/2; }
      else if (at==='wall'){ obj.position.set(x, C.groundY(P.x,P.z)+third, z); }
      else obj.position.set(x, C.groundY(P.x,P.z)+third-0.15, z);
      const kind=INTERACT[sl.prop];
      if (kind && !C.VISIT()){ const wrap=new THREE.Group(); obj.position.sub(new THREE.Vector3(x, obj.position.y, z)); wrap.add(obj);
        const t=C.thing('imp_'+kind, x, z, 0.55, wrap, ()=>LABELS[kind], ()=>interact(kind)); t.solid=false; things[biz].push(t); }
      else g.add(obj); }
    // Quill at his desk
    if (biz==='general' && has('general','quill')){ const q=things.general; const P2=A.ground; const i=Math.min(P2.length-1, used.ground); const [x,z]=P2[i]||[P.x+3,P.z+3];
      const kp=C.quill(x, z); if (kp) q.push(kp); }
    collectAnim();
  }
  const LABELS = { bin:'Rummage', board:'Read', tips:'Read', well:'Live well', records:'Read', compost:'Compost' };
  function refreshAll(){ for (const b of Object.keys(BIZ)) refreshProps(b); }
  let anim=[];
  function collectAnim(){ anim=[]; for (const g of Object.values(groups)) if (g) g.traverse(o=>{ const u=o.userData; if (u.spin || u.vane || u.beam) anim.push(o); }); }
  function update(t){ for (const o of anim){ const u=o.userData; if (u.spin) u.spin.rotation.z=-t*0.3; if (u.vane) u.vane.rotation.y=Math.sin(t*0.2)*1.5; if (u.beam) o.rotation.y=t*0.6; } }

  /* ---------- the interactive props ---------- */
  function interact(kind){ if (C.noEdit()) return; const PK=keeperOf('general'), MK=keeperOf('aquarium'), D=S().day;
    if (kind==='bin'){ const id=binPiece(); if (!id){ C.toast('The bargain bin is empty today.'); return; } const it=ITEMS[id], price=Math.round(it.buy/2);
      if ((D.impBin||0)>0){ say(PK, ['That\'s today\'s bargain gone. New one in the morning!']); return; }
      say(PK, [`From the bargain bin: the ${it.name}, half price. ${fmt(price)} clams.`], null, [
        { label:`Buy it (${fmt(price)})`, fn:()=>{ if (S().clams<price){ C.toast('Not enough clams.'); C.Snd.fail(); return; } if (!C.canAdd(id)){ C.toast('Your bag is full.'); return; } S().clams-=price; C.addTrade('stall', price); D.impBin=1; const r=C.addItem(id); C.itemToast(id, r==='new', 'Bought'); C.Snd.coin(); C.updateHUD(); C.save(); } },
        { label:'Leave it', alt:true, fn:()=>{} } ]); return; }
    if (kind==='board'){ const o=orderToday(); if (!o){ C.toast('No order today.'); return; } const it=ITEMS[o.id];
      if (D.impOrder){ say(PK, ['Order filled for today. Thanks, friend! New one tomorrow.']); return; }
      if (!C.countItem(o.id)){ say(PK, [`Today's order: one ${it.name}. I'll pay ${fmt(o.pay)} clams for it.`]); return; }
      say(PK, [`Today's order: one ${it.name}. I'll pay ${fmt(o.pay)} clams for it.`], null, [
        { label:`Hand over the ${it.name} (${fmt(o.pay)})`, fn:()=>{ C.removeItem(o.id,1); C.addClams(o.pay); C.addTrade('stall', o.pay); D.impOrder=1; C.Snd.coin(); C.updateHUD(); C.save(); say(PK, ['Just what I was after. Pleasure doing business!']); } },
        { label:'Not today', alt:true, fn:()=>{} } ]); return; }
    if (kind==='tips'){ const L=C.SR.dev.tell('marlo'); say(MK, L && L.length ? L : ['Nothing worth telling today, mate. Just the usual tiddlers.']); return; }
    if (kind==='records'){ const L=recordList(); say(MK, L.length ? ['Your latest records:', ...L.map(r=>`${r.n}, ${r.l}.`)] : ['No records up yet. Go catch a whopper!']); return; }
    if (kind==='well') return liveWell(MK);
    if (kind==='compost') return compostTalk(); }
  // today's bargain: a common piece from Pemberton's pool, the same all day
  function binPiece(){ const pool=C.generalPool().filter(i=>C.rarityLabel(i.rarity)==='Common' && i.buy>0); if (!pool.length) return null; const r=mulberry32(hashStr(C.today()+':impbin:'+S().seed)); return pickR(pool, r).id; }
  function orderToday(){ const r=mulberry32(hashStr(C.today()+':imporder:'+S().seed)), m=C.month();
    const pool=Object.values(ITEMS).filter(i=>!i.story && i.price>0 && (['material','veg','herb','berry'].includes(i.kind) || (i.kind==='fruit' && !i.perfect) || ((i.kind==='fish'||i.kind==='bug') && C.rarityLabel(i.rarity)==='Common' && C.inMonths(m, i.months))) && !/plank|fitting|iron|clay|flour|honey|sailcloth/.test(i.id));
    if (!pool.length) return null; const it=pickR(pool, r); return { id:it.id, pay:Math.round(C.entryPrice({ id:it.id })*1.5) }; }
  function liveWell(K){ const st=S().shops.aquarium, W=st.well||(st.well=[]), room=10-W.length, fish=S().inv.filter(s=>ITEMS[s.id].kind==='fish');
    const tot=W.reduce((a,s)=>a+(C.sellPrice(s,'aquarium')||0),0), ch=[];
    if (room>0 && fish.length) ch.push({ label:`Put fish in (room for ${room})`, fn:()=>{ let n=0; for (let i=S().inv.length-1;i>=0 && W.length<10;i--){ const s=S().inv[i]; if (ITEMS[s.id].kind!=='fish') continue; while (s.n>0 && W.length<10){ W.push({ id:s.id, m:s.m }); s.n--; n++; } if (s.n<=0) S().inv.splice(i,1); } C.save(); C.updateHUD(); say(K, [`${n} fish in the well. They'll keep.`]); } });
    if (W.length) ch.push({ label:`Sell them all (${fmt(tot)})`, fn:()=>{ for (const s of W) sold('aquarium', s.id, 1); C.addClams(tot); C.addTrade('aquarium', tot); C.track('sold', W.length); C.track('earned', tot); st.well=[]; C.Snd.coin(); C.updateHUD(); C.save(); say(K, [`${fmt(tot)} clams for the lot. Cheers, mate!`]); } });
    if (W.length && S().inv.length<C.slotsMax()) ch.push({ label:'Take them back', fn:()=>{ let n=0; while (W.length && C.canAdd(W[0].id)){ const s=W.shift(); C.addItem(s.id, s.m); n++; } C.save(); say(K, [n ? `${n} back in your bag.` : 'Your bag\'s full, mate.']); } });
    ch.push({ label:'Bye!', alt:true, fn:()=>{} });
    say(K, [W.length ? `${W.length} fish in the live well, worth ${fmt(tot)} at today's price. Room for ${room}.` : `The live well's empty. Room for ten.`], null, ch); }

  /* ---------- records (Marlo's board) ---------- */
  function recordList(){ return ((S().shops.aquarium||{}).recs||[]).slice(0,5); }
  // a new personal best: log it (the board keeps the last 5), pay the bounty if the board is up
  function onRecord(id, m){ if (off()) return; const c=counters(); c.pbs=(c.pbs||0)+1; const st=S().shops.aquarium; if (!st) return;
    const L=st.recs||(st.recs=[]); L.unshift({ id, n:ITEMS[id].name, l:(m && m.l ? (m.l>=100 ? (m.l/100).toFixed(2)+' m' : Math.round(m.l)+' cm') : '?') }); st.recs=L.slice(0,5);
    if (has('aquarium','records')){ const b=Math.max(10, Math.round(C.entryPrice({ id, m })*0.1)); C.addClams(b); setTimeout(()=>C.toast(`A new record! Marlo's bounty: ${fmt(b)} clams.`, null, 'new'), 900); refreshProps('aquarium'); } C.save(); }

  /* ---------- counters ---------- */
  function sold(which, id, n=1){ if (off()) return; const c=counters(), it=ITEMS[id]; if (!it) return;
    if (which==='aquarium' && it.kind==='fish'){ const h=C.hour(); if (h>=20 || h<5) c.nightFish=(c.nightFish||0)+n; }
    if (which==='garden' && it.kind==='bug') c.bugsSold=(c.bugsSold||0)+n; }
  function onRareBuy(id){ if (off() || !ITEMS[id]) return; if (ITEMS[id].kind==='furniture' && ITEMS[id].rarity!==undefined && atLeast(id,'Rare')){ const c=counters(); c.rareBuys=(c.rareBuys||0)+1; } }
  function onShareCollect(){ const c=counters(); c.shares=(c.shares||0)+1; }

  /* ---------- effects the rest of the game asks about ---------- */
  function sellMult(shop, id){ const it=ITEMS[id]; if (!it || off()) return 1; let m=1, lab=it.rarity!==undefined ? C.rarityLabel(it.rarity) : '';
    const rare = ['Rare','Very rare','Legendary'].includes(lab);
    if (shop==='general'){ if (has('general','regulars')) m*=1.02; if (has('general','masterpiece')) m*=1.03; }
    if (shop==='aquarium' && it.kind==='fish'){ if (has('aquarium','pearllamp')) m*=1.03; if (has('aquarium','showroom','crate') && C.SR.dev.todays('marlo').some(t=>t.k==='fish' && t.f===id)) m*=1.05;
      if (has('aquarium','centerpiece') && rare) m*=1.05; if (has('aquarium','bay') && C.bayIds().includes(id)) m*=1.05; }
    if (shop==='garden'){ if (it.kind==='flower'){ if (has('garden','windowbox')) m*=1.05; if (has('garden','rosette')) m*=1.05; }
      if (it.kind==='bug'){ if (has('garden','terrarium')) m*=1.03; if (has('garden','dome') && rare) m*=1.05; } }
    return m; }
  function slotsPlus(shop){ if (off()) return 0; if (shop==='general') return has('general','counter')?1:0;
    if (shop==='aquarium') return (has('aquarium','windowtank')?1:0)+(has('aquarium','showroom','showroom')?1:0);
    if (shop==='garden') return has('garden','jars','jars')?1:0; return 0; }
  const stockMult = lab => off() ? 1 : lab==='Rare' && has('general','showpiece') ? 1.15 : lab==='Very rare' && has('general','saplamp') ? 1.2 : 1;
  const clothesPlus = () => has('general','corner','clothes') ? 2 : 0, homePlus = () => has('general','corner','home') ? 2 : 0;
  const backOpen = () => has('general','backdoor');
  const planMult = () => has('general','cabinet','cabinet') ? 2 : 1, backPieces = () => has('general','cabinet','collector') ? 2 : 1;
  const tipBonus = () => has('aquarium','spyglass') ? 1 : 0, tipExact = () => has('aquarium','deeptank','tide');
  const barrel = () => has('aquarium','well','barrel');
  function rarePlus(shop){ if (shop==='aquarium') return (has('aquarium','rareshelf')?1:0)+(has('aquarium','deeptank','deep')?1:0); if (shop==='garden') return (has('garden','bench')?1:0)+(has('garden','seedtable')?1:0); return 0; }
  const sprigTier = t => has('garden','bench') ? Math.max(t, 2) : t;
  const hybridX = () => has('garden','lab','lab') ? 2 : 1, nightOk = () => has('garden','bed','night');
  const lateClose = () => has('aquarium','lantern') ? 24 : null;
  function seedRack(){ if (!has('garden','seedrack')) return null; const own=new Set(C.islandSeeds()), pool=Object.values(ITEMS).filter(i=>i.kind==='seed' && !i.story && /_seeds$/.test(i.id) && C.CROPS[i.id.replace(/_seeds$/,'')] && !own.has(i.id));
    if (!pool.length) return null; return pickR(pool, mulberry32(hashStr(C.today()+':imprack:'+S().seed))).id; }
  function bucketSeed(){ if (!has('garden','jars','bucket')) return null; const pool=Object.values(ITEMS).filter(i=>i.kind==='seed' && !i.story && C.PLANTS[i.plant] && C.PLANTS[i.plant].ptype==='flower' && i.buy>0);
    if (!pool.length) return null; return pickR(pool, mulberry32(hashStr(C.today()+':impbucket:'+S().seed))).id; }
  const glowStock = () => has('garden','lab','glow') && ITEMS.moonflower_seeds ? ['moonflower_seeds'] : [];
  const bugBoost = (x,z) => { if (!has('garden','feeder')) return false; const P=C.placeOf('garden'); return !!P && Math.hypot(x-P.x, z-P.z)<22; };
  const honeyPlus = () => has('garden','bed','bee') ? 1 : 0, nursePlus = () => has('garden','nursery') ? 1 : 0;
  const quillOn = () => has('general','quill');
  // Russet
  const orch = { trees:()=>(has('orchard','pole')?2:0)+(has('orchard','sampler')?2:0)+(has('orchard','apprentice')?6:0), keep:()=>has('orchard','gloves','gloves')?0.05:0,
    walk:()=>has('orchard','map')?75:60, isle:()=>has('orchard','saddle')?0.5:1, coconut:()=>has('orchard','gloves','hook'), perfect:()=>has('orchard','graft','sort'), graft:()=>has('orchard','graft','graft'),
    stall:()=>has('orchard','stall'), hopper:()=>has('orchard','hopper'), press:()=>has('orchard','press'), barrels:()=>has('orchard','barrel','barrels'), cart:()=>has('orchard','barrel','cart') };
  // Russet's cut of each piece he picks, for the fruit stall (a tenth of what he takes in), and his tallies for the earned slots
  function orchPicked(t, pieces, keep){ const I=C.incOf('orchard'); I.fruitN=(I.fruitN||0)+pieces*(1-keep);
    if (orch.stall() && pieces>0){ const v=C.entryPrice({ id:t.f })*pieces*keep*0.1; I.clams=(I.clams||0)+v; } }
  function orchTree(t){ const I=C.incOf('orchard'); I.picked=(I.picked||0)+1; if (t.r>=0){ (I.isles=I.isles||{})[t.r]=1; } }
  // overnight at the cider shed: press, rest in the barrels, or sell from the cart
  function orchNight(I, day){ if (!orch.press()) return; const mode=I.press||'none'; I.barrel=I.barrel||[];
    if (orch.barrels()){ const ready=I.barrel.filter(b=>day-b.d>=7); I.barrel=I.barrel.filter(b=>day-b.d<7); for (const b of ready) I.bask.agedcider=(I.bask.agedcider||0)+b.n; }
    if (mode==='none') return; const fr=Object.entries(I.bask||{}).filter(([id])=>ITEMS[id] && ITEMS[id].kind==='fruit' && !ITEMS[id].perfect);
    const total=fr.reduce((a,[,n])=>a+n,0), want=Math.floor((mode==='all'?total:total/2)/3); if (want<=0) return; let need=want*3;
    for (const [id] of fr.sort((a,b)=>b[1]-a[1])){ const k=Math.min(need, I.bask[id]); I.bask[id]-=k; if (!I.bask[id]) delete I.bask[id]; need-=k; if (need<=0) break; }
    if (orch.barrels()) I.barrel.push({ d:day, n:want });
    else if (orch.cart()) I.clams=(I.clams||0)+want*ITEMS.cider.price;
    else I.bask.cider=(I.bask.cider||0)+want;
    I.acc=Object.values(I.bask).reduce((a,b)=>a+b,0); }
  function orchChoices(back){ if (off()) return []; const I=C.incOf('orchard'), K=keeperOf('orchard'), out=[];
    if (isOpen('orchard')) out.push({ label:'Need a hand?', fn:()=>needHand('orchard', back) });
    if (orch.press()) out.push({ label:'About the cider', fn:()=>{ const m=I.press||'none', L={ none:'none of it', half:'half of it', all:'all of it' };
      say(K, [`Right now I press ${L[m]}. Three pieces of your fruit make a bottle${orch.barrels()?', and it rests a week in the barrels':orch.cart()?', and I sell it from the cart':''}. How much should I press?`], null, [
        ...['none','half','all'].map(k=>({ label:k==='none'?'None of it':k==='half'?'Half of it':'All of it', fn:()=>{ I.press=k; C.save(); say(K, ['Right you are.'], back); } })), { label:'Leave it', alt:true, fn:back } ]); } });
    if (orch.graft()) out.push({ label:'Graft a tree', fn:()=>graftTalk(back) });
    return out; }
  function graftTalk(back){ const K=keeperOf('orchard'), I=C.incOf('orchard'), wk=Math.floor(C.sday()/7);
    if (I.graftWk===wk){ say(K, ['One graft a week, or the trees get cross. Next week!'], back); return; }
    const cs=candidates('foreignfruit'); if (!cs.length){ say(K, ['Bring me a fruit that doesn\'t grow here and I\'ll graft it onto one of your trees.'], back); return; }
    say(K, ['Which fruit shall I graft? It goes on your nearest tree of the island\'s own fruit, and it stays.'], null, [...cs.slice(0,5).map(c=>({ label:c.label, fn:()=>{ const ok=C.graftTree(c.item); if (!ok){ say(K, ['Hmm, I can\'t find one of your own fruit trees near me to graft onto.'], back); return; } c.take(); I.graftWk=wk; C.save(); C.Snd.fanfare(); say(K, [`Done! That tree bears ${ITEMS[c.item].name.toLowerCase()} from now on.`], back); } })), { label:'Not now', alt:true, fn:back }]); }

  /* =====================================================================
     THE FARMHAND. A resident (Marigold, or whoever holds the slot) offers to help once the town hall is built and your
     gardens add up to 40 squares or more. Fund her watering can and she tends your gardens every morning: waters what's
     growing, then (Wheelbarrow) picks what's ripe, plants it again from its own seeds and keeps a cut, then (Farm Stand)
     sells some at a stand. Your share waits in her crate by the biggest garden; like the other passive income, the crate
     fills for 3 days, then she leaves ripe crops on the plants until you collect.
     ===================================================================== */
  function farmHolder(){ return SY().farm ? C.dreamHolder('farm') : null; }
  function gardenSquares(){ return (S().gardens||[]).reduce((a,g)=>a+g.cells.length,0); }
  function farmCheck(){ if (off() || SY().farm) return; if ((S().town.hall||0)<1 || gardenSquares()<FARM.hookSquares) return; SY().farm={ tier:-1, at:null }; C.save(); }
  const farmBig = () => (S().gardens||[]).slice().sort((a,b)=>b.cells.length-a.cells.length)[0] || null;
  function farmSpot(){ const g=farmBig(); if (!g) return null; let a=1e9,b=-1e9,c=1e9,d=-1e9; for (const k of g.cells){ const [i,j]=k.split(',').map(Number); a=Math.min(a,i); b=Math.max(b,i); c=Math.min(c,j); d=Math.max(d,j); }
    const CL=C.CELL, cx=(a+b)/2*CL, cz=(c+d)/2*CL, hw=(b-a)/2*CL+0.5, hd=(d-c)/2*CL+0.5;
    for (const pad of [2.0, 3.0, 4.2, 5.5]) for (const [sx,sz] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){ const x=cx+sx*(hw+pad), z=cz+sz*(hd+pad); if (C.spotFree(x,z,1.2)) return [+x.toFixed(1), +z.toFixed(1)]; }
    return null; }
  function residentChoices(res, back){ if (off() || !SY().farm || farmHolder()!==res.spec.id) return []; const F=SY().farm, K=keeperOf('farm');
    if (F.tier<0) return [{ label:'Your gardens', fn:()=>{ const t=FARM.tiers[0];
      say(K, F.met ? [`Still thinking about a watering can? It's ${fmt(t.cost)} clams.`] : ['Your rows are lovely. A garden like that needs two pairs of hands.','Buy me a good watering can and I\'ll water your gardens every morning.',`It'd cost ${fmt(t.cost)} clams.`], null, [
        { label:`Fund it (${fmt(t.cost)})`, fn:()=>{ if (C.noEdit()) return; if (S().clams<t.cost){ say(K, ['Not quite enough yet, dear. No rush.'], back); return; }
            const at=farmSpot(); if (!at){ say(K, ['I can\'t find a spot for my things by your gardens. Clear a little room beside your biggest one?'], back); return; }
            S().clams-=t.cost; F.tier=0; F.met=true; F.at=at; F.since=C.sday(); F.last=C.sday(); F.crate={}; C.updateHUD(); C.save(); C.Snd.fanfare(); refreshProps('farm');
            say(K, ['Lovely! I\'ll water your gardens every morning from tomorrow.','My things are by your biggest garden. Come and see me there.'], back); } },
        { label:'Not right now', alt:true, fn:()=>{ F.met=true; C.save(); say(K, ['Whenever you like, dear.'], back); } } ]); } }];
    return [{ label:'The gardens', fn:()=>farmTalk(back) }]; }
  function farmTalk(back){ const F=SY().farm, K=keeperOf('farm'), dl=doneLine('farm'), t=FARM.tiers[F.tier], n=crateCount();
    const line = F.tier===0 ? 'I water your gardens every morning.' : `I water and pick your gardens every morning, and plant them again. I keep ${Math.round(farmKeep()*100)}% for my trouble.`;
    const ch=[ ...(n.items || n.clams ? [{ label:'Collect', fn:()=>{ farmCollect(); say(K, ['There you are, dear.'], ()=>farmTalk(back)); } }] : []),
      { label:'Need a hand?', fn:()=>needHand('farm', ()=>farmTalk(back)) }, { label:'Bye!', alt:true, fn:back||(()=>{}) } ];
    say(K, [ ...(dl?[dl]:[]), `${line} ${crateLine(n)}` ], null, ch); }
  function farmCrateTalk(){ const F=SY().farm; if (!F || F.tier<0) return; const n=crateCount(); if (!n.items && !n.clams){ C.toast('The crate is empty. She fills it each morning.'); return; }
    const got=farmCollect(); C.toast(got ? `Collected ${got.items} thing${got.items===1?'':'s'}${got.clams?` and ${fmt(got.clams)} clams`:''} from the farm crate.` : 'Your bag is full.'); }
  function crateCount(){ const F=SY().farm||{}, c=F.crate||{}; return { items:Object.entries(c).filter(([k])=>k!=='$').reduce((a,[,v])=>a+Math.floor(v),0), clams:Math.floor(c.$||0) }; }
  const crateLine = n => n.items || n.clams ? `Your crate has ${n.items} thing${n.items===1?'':'s'}${n.clams?` and ${fmt(n.clams)} clams`:''} in it.` : 'Your crate\'s empty just now.';
  function farmCollect(){ const F=SY().farm, c=F.crate||(F.crate={}); let items=0, clams=Math.floor(c.$||0);
    if (clams){ C.addClams(clams); C.track('earned', clams); c.$-=clams; if (c.$<1e-6) delete c.$; }
    for (const id of Object.keys(c)){ if (id==='$') continue; while (c[id]>=1){ const r=C.addItem(id); if (!r) break; c[id]--; items++; if (r==='new') C.itemToast(id, true, 'Received'); } if (c[id]<1e-6) delete c[id]; }
    F.last=C.sday(); C.Snd.coin(); C.updateHUD(); C.save(); return items||clams ? { items, clams } : null; }
  const farmKeep = () => { const F=SY().farm; return F && F.tier>=0 ? FARM.tiers[F.tier].keep : 0; };
  const farmBudget = () => 30 + (has('farm','shed')?15:0) + (has('farm','markers')?15:0) + (has('farm','barrow')?30:0);
  const hiveAt = () => { const P=C.placeOf('farm'); return P && has('farm','hive') ? P : null; };
  function hiveBonus(rec){ const P=hiveAt(); return P && Math.hypot(rec.x-P.x, rec.z-P.z)<20 && Math.random()<0.2 ? 1 : 0; }
  // her morning, run once a day after the plants grow
  function farmDay(key){ const F=SY().farm; if (off() || !F || F.tier<0 || !F.at) return; const now=C.dayNum(key), today=key; if (F.day===now) return; F.day=now;
    const mine=S().plants.filter(p=>!p.wild && C.gardenAtXZ(p.x,p.z)), crate=F.crate||(F.crate={});
    let left=farmBudget();
    // the sprinkler waters your biggest garden for free
    if (has('farm','compost','sprinkler')){ const g=farmBig(); for (const p of mine) if (p.stage<3 && C.gardenAtXZ(p.x,p.z)===g) p.watered=today; }
    // compost: one batch a morning on the garden with the most growing
    if (has('farm','compost','compost') && (F.compost||0)>=10){ const by=new Map(); for (const p of mine) if (p.stage<3){ const g=C.gardenAtXZ(p.x,p.z); by.set(g,(by.get(g)||[]).concat([p])); }
      const best=[...by.values()].sort((a,b)=>b.length-a.length)[0]; if (best){ F.compost-=10; for (const p of best){ p.stage=Math.min(3,p.stage+1); if (p.stage>=3){ p.grown=1; delete p.gp; } const e=C.plantEntOf(p); if (e) e.rebuild(); } } }
    for (const p of mine){ if (left<=0) break; if (p.stage<3 && p.watered!==today){ p.watered=today; left--; } }
    if (F.tier>=1){ const full = now-(F.last??now) >= FARM.days, keep=farmKeep(), stand=F.tier>=2, day={};
      if (!full) for (const p of mine){ if (left<=0) break; const P=C.PLANTS[p.sp]; if (!P || P.ptype!=='crop' || p.stage<3) continue; const Cr=C.CROPS[P.crop]; if (!Cr) continue;
        const r=mulberry32(hashStr(today+':farm:'+p.id)); let n=Cr.n[0]+Math.floor(r()*(Cr.n[1]-Cr.n[0]+1))+hiveBonus(p); const seeds=1+Math.floor(r()*4);
        day[P.crop]=(day[P.crop]||0)+n*(1-keep); if (has('farm','saver','saver') && seeds>1) crate[P.crop+'_seeds']=(crate[P.crop+'_seeds']||0)+seeds-1;
        if (Cr.regrow){ p.stage=Cr.regrowTo||1; } else { p.stage=0; p.gp=0; p.grown=0; } p.lastGrow=today; p.watered=today; const e=C.plantEntOf(p); if (e) e.rebuild(); left--; (S().stats.farmHarvest=(S().stats.farmHarvest||0)+n); }
      if (!full){
        if (has('farm','kitchen') && mulberry32(hashStr(today+':kitchen:'+S().seed))()<0.25){ const own=new Set(C.islandSeeds().map(s=>s.replace(/_seeds$/,''))), pool=Object.keys(C.CROPS).filter(k=>!own.has(k) && !C.CROPS[k].story && ITEMS[k]); if (pool.length){ const k=pickR(pool); day[k]=(day[k]||0)+1; } }
        if (has('farm','mill') && C.millOpen()) crate.flour=(crate.flour||0)+2;
        if (has('farm','saver','crock')){ const veg=Object.keys(day).filter(k=>ITEMS[k] && ITEMS[k].kind==='veg'); let v=veg.reduce((a,k)=>a+day[k],0); let jars=Math.floor(v/4/3); while (jars>0){ let need=3; for (const k of veg){ const t=Math.min(need, day[k]); day[k]-=t; need-=t; if (need<=0) break; } crate.pickles=(crate.pickles||0)+1; jars--; } }
        if (stand && has('farm','boxes','oven')){ for (let pie=0; pie<2; pie++){ const tot=Object.values(day).reduce((a,b)=>a+b,0); if (tot<6) break; let need=6; for (const k of Object.keys(day).sort((a,b)=>day[b]-day[a])){ const t=Math.min(need, day[k]); day[k]-=t; need-=t; if (need<=0) break; } crate.farmpie=(crate.farmpie||0)+1; } }
        if (stand){ let rate=has('farm','boxes','boxes')?1:FARM.standRate; if (has('farm','umbrella')) rate*=1.25; if (has('farm','ribbon')) rate*=1.1; let money=0;
          for (const k of Object.keys(day)){ const s=day[k]*FARM.standShare; money+=s*C.entryPrice({ id:k })*rate; day[k]-=s; } crate.$=(crate.$||0)+money; }
        for (const [k,v] of Object.entries(day)) if (v>0) crate[k]=(crate[k]||0)+v; }
    }
    C.save(); }
  function compostTalk(){ const F=SY().farm, K=keeperOf('farm'), w=C.countItem('weed'), n=F.compost||0;
    say(K, [`The compost bin has ${n} weed${n===1?'':'s'} in it. Every 10 make a batch, and I spread one on a garden each morning.`], null, [
      ...(w ? [{ label:`Drop in your weeds (${w})`, fn:()=>{ C.removeItem('weed', w); F.compost=n+w; C.save(); say(K, ['Lovely and rotten. Thank you, dear.']); } }] : []), { label:'Bye!', alt:true, fn:()=>{} } ]); }

  /* ---------- old saves ---------- */
  // perks that came with a tier before and are improvements now are given to anyone who already had them, built and on show
  function migrate(){ if (off()) return; const sh=S().shops||{}, give=(biz, st, key)=>{ const rec=recOf(biz); if (slotRec(rec, st, key)) return; (rec[st]=rec[st]||{})[key]={ st:'built', d:C.sday()-1, told:true, given:true }; };
    if ((sh.general&&sh.general.tier||0)>=2) give('general', 1, 'backdoor');
    if ((sh.aquarium&&sh.aquarium.tier||0)>=2) give('aquarium', 2, 'rareshelf');
    if ((sh.garden&&sh.garden.tier||0)>=2) give('garden', 1, 'bench'); }

  function load(){ migrate(); farmCheck(); newDay(); refreshAll(); }

  return { BIZ, FARM, recOf, stageOf, isOpen, has, needHand, doneLine, newDay, load, refreshProps, refreshAll, update, tierReadyFor,
    lastMissed, sellMult, slotsPlus, stockMult, clothesPlus, homePlus, backOpen, planMult, backPieces, tipBonus, tipExact, barrel, rarePlus, sprigTier, hybridX, nightOk, lateClose,
    seedRack, bucketSeed, glowStock, bugBoost, honeyPlus, nursePlus, quillOn, orch, orchPicked, orchTree, orchNight, orchChoices,
    onRecord, sold, onRareBuy, onShareCollect, residentChoices, farmCheck, farmDay, hiveBonus, farmHolder, keeperOf, earnOk, candidates, builtSlot };
}
