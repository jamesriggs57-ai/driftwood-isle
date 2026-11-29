/* =====================================================================
   CATCH CONTESTS: party games played with the rod and the net, anywhere on the island.
   - Fishing tournament / Bug catching tournament (4 minutes, up to 4 players). Each round is scored one way:
     Total size (add up the length of everything you catch), Biggest catch (your single longest one) or
     Most kinds (different species). The host picks, or lets it pick for them.
   - Co-op fishing / Co-op bug hunt (5 minutes). The team works toward one shared goal: a number of catches,
     a number of big ones (the top half of their kind's size range) or a number of different kinds.
     The goal grows with the size of the team.
   Spawns are the island's normal ones: nothing extra turns up for a contest, and the usual odds hold.
   Everything you catch goes in your bag as usual. Prizes on top only with 2 or more real players:
   tournament winner gets a cup and 500 clams, everyone else 200; a co-op team that makes it gets 400 each, 100 if not.
   Practice: islanders join in. They aren't really out there with a rod; their catches are rolled from the same
   pools and odds at a steady pace a little slower than a keen player.
   One player hosts and keeps the scoreboard; every device reports its own catches through the live room (`game`
   messages marked cc:1, sent to everyone, so the others see a ticker).
   ===================================================================== */

const MAXP = 4, COUNT = 3, END_T = 10, LOBBY_MAX = 300, BIG_F = 0.5;
export const CATCH_GAMES = {
  fishT: { name: 'Fishing tournament', kind: 'fish', mode: 'vs',   time: 240, prize: 'fishcup', tool: 'rod' },
  bugT:  { name: 'Bug catching tournament', kind: 'bug', mode: 'vs', time: 240, prize: 'bugcup', tool: 'net' },
  fishC: { name: 'Co-op fishing', kind: 'fish', mode: 'coop', time: 300, tool: 'rod' },
  bugC:  { name: 'Co-op bug hunt', kind: 'bug', mode: 'coop', time: 300, tool: 'net' },
};
// tournament scoring, one per round
export const SCORING = {
  total: { name: 'Total size', how: k => `Add up the length of every ${k} you catch. Most in all wins.` },
  big:   { name: 'Biggest catch', how: k => `Only your single longest ${k} counts. Biggest one wins.` },
  kinds: { name: 'Most kinds', how: k => `Catch as many different kinds of ${k} as you can. Ties go to the bigger total size.` },
};
// co-op goals: base targets for a team of 1, 2, 3 or 4 (islander buddies count as teammates)
export const GOALS = {
  count: { name: 'Catch a lot', fish: [6, 13, 18, 23], bug: [5, 11, 15, 19] },
  big:   { name: 'Big ones', fish: [2, 4, 6, 8], bug: [2, 4, 5, 7] },
  kinds: { name: 'Different kinds', fish: [4, 6, 8, 9], bug: [4, 6, 7, 8] },
};
// practice buddies: seconds between their catches (tournament buddies are rivals, co-op buddies are teammates and slower,
// so the player still carries the team)
export const BOT_GAP = { vs: { fish: [24, 40], bug: [26, 44] }, coop: { fish: [38, 56], bug: [42, 60] } };
export const PRIZE = { win: 500, play: 200, coopWin: 400, coopTry: 100 };

const COLS = ['#ef7a5a', '#4fb8c8', '#e9b632', '#a98ad8'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// the lobby line while Start is waiting on people still reading the rules popup
const readWait = (list, me) => { const n = list.map(p => p.id === me ? 'you' : esc(p.name)); if (!n.length) return 'Starting...';
  return `Starts once ${n.join(' and ')} ${n.length === 1 && n[0] !== 'you' ? 'clicks' : 'click'} through the rules`; };
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const rnd = (a, b) => a + Math.random() * (b - a);
const unit = kind => kind === 'fish' ? 'cm' : 'mm';
const fmtL = (v, kind) => `${Math.round(v * 10) / 10} ${unit(kind)}`;
const an = n => /^[aeiou]/i.test(n) ? 'an' : 'a';
export const emptyTally = () => ({ n: 0, tot: 0, best: 0, bestId: '', big: 0, ids: [] });
const tallyArr = T => [T.n, +T.tot.toFixed(1), T.best, T.bestId, T.big, T.ids.slice(0, 50)];
const tallyOf = a => Array.isArray(a) ? { n: num(a[0]) | 0, tot: num(a[1]), best: num(a[2]), bestId: String(a[3] || '').slice(0, 30), big: num(a[4]) | 0, ids: Array.isArray(a[5]) ? a[5].slice(0, 80).map(String) : [] } : emptyTally();
// a player's number for this round
export function scoreOf(T, scoring) { return scoring === 'big' ? T.best : scoring === 'kinds' ? T.ids.length : +T.tot.toFixed(1); }
export function tieOf(T, scoring) { return scoring === 'total' ? T.n : T.tot; }
export function winnersOf(players, scoring) {
  let best = null; for (const p of players) { const s = scoreOf(p.t, scoring), t = tieOf(p.t, scoring); if (s <= 0) continue; if (!best || s > best[0] || (s === best[0] && t > best[1])) best = [s, t]; }
  return best ? players.filter(p => scoreOf(p.t, scoring) === best[0] && tieOf(p.t, scoring) === best[1]).map(p => p.id) : [];
}
// the team's progress toward a co-op goal
export function teamProgress(players, goal) {
  if (goal === 'big') return players.reduce((a, p) => a + p.t.big, 0);
  if (goal === 'kinds') { const s = new Set(); for (const p of players) for (const i of p.t.ids) s.add(i); return s.size; }
  return players.reduce((a, p) => a + p.t.n, 0);
}
// the goal's number for a team of n, never more kinds than can be caught right now
export function goalTarget(goal, kind, n, poolSize) {
  const base = GOALS[goal][kind][Math.max(1, Math.min(4, n)) - 1];
  if (goal !== 'kinds') return base;
  return Math.max(2, Math.min(base, Math.floor((poolSize || 0) * 0.6)));
}

export function createCatch(C) {
  /* C: BOOT, S (getter), ITEMS, toast, dialog, Snd, remotes, addItem, itemToast, dropNear, addClams, hasTool,
        partyActive, pools(kind) -> list of species pools (one per water, or one for bugs), pick(pool) -> item,
        residentNames() -> [{ id, name }], floatMe(text) */
  const myId = () => C.BOOT.myId || 'me';
  const myName = () => (C.BOOT.user && C.BOOT.user.displayName) || C.S.player || 'You';
  const online = () => !!C.BOOT.sendLive && !!C.BOOT.myId;
  const send = d => { if (C.BOOT.sendLive) C.BOOT.sendLive({ t: 'game', d: { cc: 1, ...d } }); };
  const peersHere = () => { let n = 0; for (const r of C.remotes.values()) if (r.seen) n++; return n; };
  let P = null, ui = null, bigT = 0, snapT = 0, dismissed = null, mine = emptyTally(), resendT = 0, lastPick = {};
  // the how-to-play popup: the contest never starts while anyone taking part still has it open
  let readFor = null;
  function showHow(lines) { if (!P) return; readFor = P.id; C.dialog(CATCH_GAMES[P.game].name, 560, lines, null); }
  function readersLeft() { return P && P.reading ? P.players.filter(p => P.reading.has(p.id)) : []; }
  function doneReading(id) { if (!P || !P.isHost || !P.reading || !P.reading.has(id)) return; P.reading.delete(id); if (P.wantStart && P.ph === 'lobby' && !readersLeft().length) startGame(); else { renderUI(); broadcast(); } }

  const G = () => CATCH_GAMES[P.game];
  const nameOf = id => id === myId() ? 'You' : ((P && P.players.find(p => p.id === id)) || {}).name || 'Someone';
  const itemName = id => (C.ITEMS[id] || {}).name || id;

  /* ---------- the host ---------- */
  function hostOpen(game, how) {
    const G0 = CATCH_GAMES[game];
    if (C.partyActive && C.partyActive()) { C.toast('Finish the party game first.'); return; }
    if (P) leave(true);
    const solo = !online() || !peersHere();
    const scoring = G0.mode === 'vs' ? (how === 'any' || !SCORING[how] ? pickAny(game, SCORING) : how) : null;
    const goal = G0.mode === 'coop' ? (how === 'any' || !GOALS[how] ? pickAny(game, GOALS) : how) : null;
    P = { id: Math.random().toString(36).slice(2, 9), game, host: myId(), hostName: myName(), ph: 'lobby', left: LOBBY_MAX, scoring, goal, target: 0,
          players: [{ id: myId(), name: myName(), slot: 0, t: emptyTally() }], isHost: true, joined: true, practice: solo };
    if (solo) { const names = (C.residentNames ? C.residentNames() : []).sort(() => Math.random() - 0.5).slice(0, G0.mode === 'vs' ? 2 : 1);
      if (!names.length && G0.mode === 'vs') { P = null; C.dialog(G0.name, 560, ['Nobody else is here, and no islanders are free to play against you right now.']); return; }
      for (const [i, r] of names.entries()) P.players.push({ id: 'bot:' + r.id, name: r.name, slot: i + 1, bot: true, t: emptyTally(), next: 0 }); }
    mine = emptyTally(); dismissed = null;
    if (!C.hasTool(G0.tool)) setTimeout(() => C.toast(`You'll need ${G0.tool === 'rod' ? 'a fishing rod' : 'a bug net'} for this.`), 400);
    const bots = P.players.filter(p => p.bot).map(p => p.name);
    P.reading = new Set([myId()]);
    showHow([...howLines(), solo ? (bots.length ? `${bots.join(' and ')} ${bots.length > 1 ? 'are' : 'is'} joining in for practice. No prizes, just for fun.` : 'Practice on your own. No prizes, just for fun.') : 'Friends here can join now. Press Start when everyone is in.']);
    renderUI(); broadcast(); }
  function pickAny(game, table) { const keys = Object.keys(table).filter(k => k !== lastPick[game]); const k = keys[Math.floor(Math.random() * keys.length)]; lastPick[game] = k; return k; }
  function howLines() {
    const G0 = G(), k = G0.kind === 'fish' ? 'fish' : 'bug';
    const where = `${fmtT(G0.time)} on the clock. Catch anywhere on the island, the usual way. Everything you catch is yours to keep.`;
    if (G0.mode === 'vs') return [`${SCORING[P.scoring].name}: ${SCORING[P.scoring].how(k)}`, where];
    const g = P.goal === 'count' ? `Catch ${P.target || 'a set number of'} ${k === 'fish' ? 'fish' : 'bugs'} between you.` : P.goal === 'big' ? `Catch ${P.target || 'a set number of'} big ones between you: the top half of their kind's size range. The catch note tells you if one counts.` : `Catch ${P.target || 'a set number of'} different kinds between you.`;
    return [`Team goal: ${g} The bigger the team, the bigger the goal.`, where]; }
  function broadcast() {
    if (!P || !P.isHost || P.practice) return;
    const d = { k: 'st', id: P.id, g: P.game, h: P.host, hn: P.hostName, ph: P.ph, left: +P.left.toFixed(1), s: P.scoring || '', go: P.goal || '', tg: P.target,
      pl: P.players.map(p => [p.id, p.name, p.slot, ...tallyArr(p.t).slice(0, 5), p.t.ids.length]) };
    if (P.ph === 'lobby') { d.rd = readersLeft().map(p => p.id); d.ws = P.wantStart ? 1 : 0; }
    if (P.goal) { d.pg = teamProgress(P.players, P.goal); if (P.goal === 'kinds') d.ku = teamKinds().slice(0, 30); }   // kept small: the live room drops messages over 1,500 characters
    if (P.winners) d.w = P.winners, d.pz = P.prize ? 1 : 0, d.ok = P.made ? 1 : 0;
    send(d); }
  function hostTick(dt) {
    P.left -= dt;
    if (P.practice && P.ph === 'lobby') P.left = LOBBY_MAX;
    if (P.ph === 'lobby' && P.wantStart) P.left = Math.max(P.left, 30);   // Start was pressed: don't put it away while someone finishes reading
    if (P.ph === 'lobby' && P.left <= 0) { closeGame('The contest was never started, so it was put away.'); return; }
    if (P.ph === 'count' && P.left <= 0) { P.ph = 'play'; P.left = G().time; onPhase(); }
    else if (P.ph === 'play' && P.left <= 0) endGame();
    else if (P.ph === 'end' && P.left <= 0) { closeGame(null); return; }
    if (P.ph === 'play') { botsTick(dt);
      // a co-op team that reaches its goal finishes a moment later
      if (P.goal && teamProgress(P.players, P.goal) >= P.target) { P.reachT = (P.reachT || 0) + dt; if (P.reachT >= 1.2) endGame(); } }
    snapT -= dt; if (snapT <= 0) { snapT = P.ph === 'play' ? 1 : 2; broadcast(); } }
  function startGame() {
    if (!P || !P.isHost || P.ph !== 'lobby') return;
    if (readersLeft().length) { P.wantStart = true; renderUI(); broadcast(); return; }   // starts by itself once everyone has clicked through the rules
    P.wantStart = false;
    P.ph = 'count'; P.left = COUNT; P.prize = !P.practice && P.players.filter(p => !p.bot).length >= 2; P.winners = null; P.made = false; P.prized = false; P.reachT = 0;
    for (const p of P.players) { p.t = emptyTally(); if (p.bot) p.next = rnd(...BOT_GAP[G().mode][G().kind]) * rnd(0.4, 1); }
    mine = emptyTally();
    if (P.goal) P.target = goalTarget(P.goal, G().kind, P.players.length, poolSize());
    onPhase(); broadcast(); }
  function poolSize() { const s = new Set(); for (const pool of C.pools(G().kind)) for (const it of pool) s.add(it.id); return s.size; }
  function endGame() {
    if (!P || P.ph === 'end') return;
    if (G().mode === 'vs') P.winners = winnersOf(P.players, P.scoring);
    else { P.made = teamProgress(P.players, P.goal) >= P.target; P.winners = P.made ? P.players.map(p => p.id) : []; }
    P.ph = 'end'; P.left = P.practice ? 60 : END_T; onPhase(); broadcast(); }
  function closeGame(why) { if (!P) return; if (P.isHost && !P.practice) send({ k: 'close', id: P.id }); if (why) C.toast(why); P = null; renderUI(); }

  /* ---------- practice buddies ---------- */
  function botsTick(dt) {
    for (const b of P.players) { if (!b.bot) continue; b.next -= dt; if (b.next > 0) continue;
      b.next = rnd(...BOT_GAP[G().mode][G().kind]);
      const pools = C.pools(G().kind).filter(p => p.length); if (!pools.length) continue;
      const it = C.pick(pools[Math.floor(Math.random() * pools.length)]); if (!it || !it.len) continue;
      let f = Math.pow(Math.random(), 1.7); if (Math.random() < 0.05) f = 0.88 + Math.random() * 0.12;   // the plain size roll, same as yours without Big Game
      const l = +(it.len[0] + (it.len[1] - it.len[0]) * f).toFixed(1);
      addCatch(b, it.id, l, f >= BIG_F); ticker(b.id, it.id, l, f >= BIG_F); } }
  function addCatch(p, id, l, big) { const T = p.t; T.n++; T.tot += l; if (l > T.best) { T.best = l; T.bestId = id; } if (big) T.big++; if (!T.ids.includes(id)) T.ids.push(id);
  }

  /* ---------- catching (called from main.js for every fish or bug caught) ---------- */
  function onCatch(kind, id, meta) {
    if (!P || !P.joined || P.ph !== 'play' || G().kind !== kind || !meta) return;
    const it = C.ITEMS[id]; if (!it) return;
    const l = num(meta.l), f = meta.f !== undefined ? num(meta.f) : (it.len ? (l - it.len[0]) / Math.max(1e-6, it.len[1] - it.len[0]) : 0), big = f >= BIG_F;
    const firstKind = !mine.ids.includes(id), wasBest = l > mine.best;
    mine.n++; mine.tot += l; if (wasBest) { mine.best = l; mine.bestId = id; } if (big) mine.big++; if (firstKind) mine.ids.push(id);
    if (P.isHost) { const me = P.players.find(p => p.id === myId()); if (me) me.t = { ...mine, ids: mine.ids.slice() }; broadcast(); }
    if (!P.practice) send({ k: 'c', id: P.id, i: id, l, b: big ? 1 : 0, t: tallyArr(mine) });   // the host's too, for everyone's ticker
    // what it did for you, shortly after the catch note
    let note = '';
    if (G().mode === 'vs') note = P.scoring === 'kinds' ? (firstKind ? `New kind! That's ${mine.ids.length}.` : 'Already have that kind.') : P.scoring === 'big' ? (wasBest ? `Your biggest yet: ${fmtL(l, kind)}!` : `Your biggest is still ${fmtL(mine.best, kind)}.`) : `+${fmtL(l, kind)}, ${fmtL(mine.tot, kind)} in all.`;
    else if (P.goal === 'big') note = big ? 'Big one! It counts for the team.' : `Not big enough to count. ${an(it.name)} ${it.name} needs ${fmtL(it.len[0] + (it.len[1] - it.len[0]) * BIG_F, kind)} or more.`;
    else if (P.goal === 'kinds') note = firstKind && !teamHas(id) ? 'A new kind for the team!' : 'The team already has that kind.';
    if (note) setTimeout(() => { if (P) { C.toast(note); if (C.floatMe) C.floatMe(note.split(/[.!]/)[0] + '!'); } }, 1400);
    renderUI(); }
  // does someone else on the team already have this kind
  function teamHas(id) { return !!P && (P.isHost ? P.players.some(p => p.id !== myId() && p.t.ids.includes(id)) : (P.teamIds || []).includes(id)); }
  function teamKinds() { const s = new Set(); for (const p of P.players) for (const i of p.t.ids) s.add(i); return [...s]; }
  const prog = () => P.isHost ? teamProgress(P.players, P.goal) : (P.pg | 0);
  function ticker(by, id, l, big) {
    if (!P || !P.joined || by === myId()) return; const k = G().kind;
    C.toast(`${nameOf(by)} caught ${an(itemName(id))} ${itemName(id)} (${fmtL(l, k)}${P.goal === 'big' && big ? ', a big one' : ''}).`); }

  /* ---------- phases, for everyone ---------- */
  function onPhase() {
    if (!P) return;
    if (P.ph === 'count') { bigText('3', 0.9); setTimeout(() => P && P.ph !== 'end' && bigText('2', 0.9), 1000); setTimeout(() => P && P.ph !== 'end' && bigText('1', 0.9), 2000); setTimeout(() => P && (P.ph === 'play' || P.ph === 'count') && bigText('Go!', 1), 3000); C.Snd.click(); }
    if (P.ph === 'end') finish();
    if (P && P.isHost && P.ph !== 'count') broadcast();
    renderUI(); }
  function finish() {
    const G0 = G(), W = P.winners || [], iWon = W.includes(myId()), k = G0.kind;
    if (G0.mode === 'vs') { const names = W.map(nameOf); bigText(!W.length ? 'Nobody caught anything!' : W.length > 1 ? `It's a tie! ${names.join(' & ')}` : `${iWon ? 'You win' : names[0] + ' wins'}!`, 3.5, true); }
    else bigText(P.made ? 'Goal reached!' : 'Out of time!', 3.5, true);
    C.Snd.fanfare();
    if (!P.joined || P.prized) return; P.prized = true;
    // the final standings
    const lines = [];
    if (G0.mode === 'vs') { const rows = P.players.slice().sort((a, b) => scoreOf(b.t, P.scoring) - scoreOf(a.t, P.scoring) || tieOf(b.t, P.scoring) - tieOf(a.t, P.scoring));
      lines.push(rows.map((p, i) => `${i + 1}. ${p.id === myId() ? 'You' : p.name}: ${fmtScore(p.t)}`).join('  ')); }
    else { const got = prog(); lines.push(`${P.made ? 'You made it' : 'So close'}: ${got} of ${P.target} ${goalWord()}. ` + P.players.map(p => `${p.id === myId() ? 'You' : p.name} ${contrib(p.t)}`).join(', ') + '.'); }
    setTimeout(() => { if (P && !P.closedDlg) C.dialog(G0.name, 560, lines, null); }, 2600);
    if (!P.prize) { setTimeout(() => C.toast(P && P.practice ? 'Practice round. Play with friends to win prizes.' : 'Play with a friend to win prizes.'), 1500); return; }
    setTimeout(() => {
      if (G0.mode === 'vs') {
        if (iWon) { const r = C.addItem(G0.prize); if (r) C.itemToast(G0.prize, r === 'new', 'Won'); else { C.dropNear(G0.prize); C.toast(`Your bag is full, so your cup is on the ground next to you.`); } C.addClams(PRIZE.win); }
        else C.addClams(PRIZE.play);
        setTimeout(() => C.toast(iWon ? `+${PRIZE.win} clams for winning!` : `+${PRIZE.play} clams for playing!`), 900); }
      else { const won = !!(P && P.made) || W.length > 0; C.addClams(won ? PRIZE.coopWin : PRIZE.coopTry); setTimeout(() => C.toast(won ? `+${PRIZE.coopWin} clams for reaching the goal!` : `+${PRIZE.coopTry} clams for trying!`), 900); } }, 1600); }
  const goalWord = () => { const k = G().kind; return P.goal === 'big' ? 'big ones' : P.goal === 'kinds' ? 'kinds' : k === 'fish' ? 'fish' : 'bugs'; };
  const contrib = T => P.goal === 'big' ? `${T.big}` : P.goal === 'kinds' ? `${T.ids.length} kinds` : `${T.n}`;
  function fmtScore(T) { const k = G().kind; return P.scoring === 'kinds' ? `${T.ids.length} kind${T.ids.length === 1 ? '' : 's'}` : P.scoring === 'big' ? (T.best ? `${fmtL(T.best, k)} ${itemName(T.bestId)}` : 'nothing') : `${fmtL(T.tot, k)} (${T.n})`; }

  /* ---------- network ---------- */
  function onNet(from, d) {
    if (!d || typeof d !== 'object' || typeof d.k !== 'string') return;
    const nm = id => (C.remotes.get(id) || {}).name || 'Friend';
    if (P && P.isHost && d.id === P.id) {
      if (d.k === 'join') { if (P.ph !== 'lobby') { send({ k: 'full', id: P.id, to: from, why: 'started' }); return; } if (P.players.some(p => p.id === from)) { broadcast(); return; }
        if (P.players.length >= MAXP) { send({ k: 'full', id: P.id, to: from, why: 'full' }); return; }
        const used = new Set(P.players.map(p => p.slot)); let s = 0; while (used.has(s)) s++;
        P.players.push({ id: from, name: nm(from), slot: s, t: emptyTally() }); if (P.reading) P.reading.add(from); C.toast(`${nm(from)} joined the ${G().name}!`); C.Snd.pop(); renderUI(); broadcast(); }
      else if (d.k === 'leave') dropPlayer(from);
      else if (d.k === 'rd') doneReading(from);
      else if ((d.k === 'c' || d.k === 't') && P.ph === 'play') { const p = P.players.find(q => q.id === from); if (!p) return; p.t = tallyOf(d.t);
        if (d.k === 'c') ticker(from, String(d.i || ''), num(d.l), !!d.b);
        renderUI(); broadcast(); }
      return; }
    if (d.k === 'st') {
      if (typeof d.id !== 'string' || !CATCH_GAMES[d.g] || !Array.isArray(d.pl)) return;
      if (P && P.id !== d.id) { if (P.isHost || P.joined) return; P = null; }
      if (from !== d.h) return;
      const fresh = !P;
      if (fresh) { if (dismissed === d.id && d.ph !== 'lobby') return; P = { id: d.id, game: d.g, host: d.h, hostName: nm(d.h), ph: d.ph, left: num(d.left), players: [], isHost: false, joined: false }; if (d.ph === 'lobby' && dismissed !== d.id) C.Snd.jingle(); }
      const prevPh = P.ph;
      P.scoring = SCORING[d.s] ? d.s : null; P.goal = GOALS[d.go] ? d.go : null; P.target = num(d.tg) | 0;
      P.players = d.pl.slice(0, MAXP).map(a => ({ id: String(a[0]), name: String(a[1] || 'Friend').slice(0, 30), slot: num(a[2]) | 0,
        t: { n: num(a[3]) | 0, tot: num(a[4]), best: num(a[5]), bestId: String(a[6] || ''), big: num(a[7]) | 0, ids: Array.from({ length: Math.min(80, num(a[8]) | 0) }, (_, i) => '#' + i) } }));
      P.pg = num(d.pg) | 0; P.teamIds = Array.isArray(d.ku) ? d.ku.slice(0, 30).map(String) : [];
      P.ph = ['lobby', 'count', 'play', 'end'].includes(d.ph) ? d.ph : 'lobby'; P.left = num(d.left);
      const wasIn = P.joined; P.joined = P.players.some(p => p.id === myId());
      P.reading = new Set(Array.isArray(d.rd) ? d.rd.map(String) : []); P.wantStart = !!d.ws;
      if (P.joined && !wasIn) { mine = emptyTally(); if (P.ph === 'lobby') showHow(howLines()); else C.dialog(CATCH_GAMES[P.game].name, 560, howLines(), null); if (!C.hasTool(G().tool)) setTimeout(() => C.toast(`You'll need ${G().tool === 'rod' ? 'a fishing rod' : 'a bug net'} for this.`), 400); }
      // the host still thinks I'm reading but my popup is gone: tell it again
      if (P.joined && P.ph === 'lobby' && P.reading.has(myId()) && readFor !== P.id) send({ k: 'rd', id: P.id });
      if (P.ph === 'count' && prevPh !== 'count') mine = emptyTally();
      // the host lost my catches (a dropped message): send my tally again
      const me = P.players.find(p => p.id === myId()); P.behind = !!(me && P.ph === 'play' && me.t.n < mine.n);
      if (Array.isArray(d.w)) { P.winners = d.w.map(String); P.prize = !!d.pz; P.made = !!d.ok; }
      if (prevPh !== P.ph && !fresh) onPhase();
      renderUI(); return; }
    if (!P || d.id !== P.id) return;
    if (d.k === 'c' && from !== myId()) { const p = P.players.find(q => q.id === from); if (p) { p.t = tallyOf(d.t); ticker(from, String(d.i || ''), num(d.l), !!d.b); } }
    else if (d.k === 'close' && from === P.host) { const was = P.joined && P.ph !== 'end'; P = null; renderUI(); if (was) C.toast('The contest was put away.'); }
    else if (d.k === 'full' && d.to === myId()) C.toast(d.why === 'started' ? 'That contest already started. Catch the next one!' : 'That contest is full (4 players).'); }
  function dropPlayer(id) { if (!P || !P.isHost) return; const p = P.players.find(q => q.id === id); if (!p || id === P.host) return;
    P.players = P.players.filter(q => q.id !== id); C.toast(`${p.name} left the contest.`);
    if (P.reading && P.reading.delete(id) && P.wantStart && P.ph === 'lobby' && !readersLeft().length) { startGame(); return; }
    renderUI(); broadcast(); }
  function onLeave(id) { if (!P) return; if (P.isHost) { dropPlayer(id); return; } if (id === P.host) { const was = P.joined; P = null; renderUI(); if (was) C.toast('The host left, so the contest ended.'); } }
  function join() { if (!P || P.joined || P.ph !== 'lobby') return; if (C.partyActive && C.partyActive()) { C.toast('Finish the party game first.'); return; } send({ k: 'join', id: P.id }); C.Snd.click(); P.wantJoin = true; renderUI(); }
  function leave(quiet) {
    if (!P) return;
    if (P.isHost) { closeGame(quiet || P.practice ? null : 'You put the contest away.'); return; }
    if (P.joined) send({ k: 'leave', id: P.id });
    dismissed = P.id; P.joined = false; P.wantJoin = false;
    if (P.ph !== 'lobby') P = null;
    renderUI(); }

  /* ---------- every frame ---------- */
  function update(dt) {
    bigT -= dt; if (bigT <= 0 && ui && ui.big.classList.contains('show')) ui.big.classList.remove('show');
    if (!P) { readFor = null; return; }
    if (readFor && (readFor !== P.id || !C.dialogOpen())) { const was = readFor; readFor = null;
      if (was === P.id) { if (P.isHost) doneReading(myId()); else if (P.joined) send({ k: 'rd', id: P.id }); } }
    if (!P) return;
    if (P.isHost) hostTick(dt);
    else { P.left -= dt; if (P.ph === 'end' && P.left < -6) { P = null; renderUI(); return; }
      if (P && P.joined && P.ph === 'play') { resendT -= dt; if (P.behind && resendT <= 0) { resendT = 2; send({ k: 't', id: P.id, t: tallyArr(mine) }); } } }
    uiTick(); }

  /* ---------- screen ---------- */
  function ensureUI() {
    if (ui) return ui;
    const st = document.createElement('style'); st.textContent = `
#catchBox{position:absolute;left:calc(env(safe-area-inset-left) + 10px);top:calc(env(safe-area-inset-top) + 150px);pointer-events:auto;max-width:min(270px,calc(100vw - 130px));display:none;flex-direction:column;align-items:flex-start;gap:5px;padding:7px 10px;font-size:13px;text-align:left;z-index:5}
#catchBox.show{display:flex}
#catchBox .pt{font-weight:700;font-size:14px;display:flex;align-items:center;gap:6px;width:100%}
#catchBox .pt small{font-weight:500;color:var(--brown2);flex:1}
#catchBox .chips{display:flex;flex-wrap:wrap;gap:4px}
#catchBox .chip{display:flex;align-items:center;gap:4px;background:#fff;border:2px solid var(--line);border-radius:12px;padding:1px 7px;font-weight:600;font-size:12px}
#catchBox .chip i{width:11px;height:11px;border-radius:50%;display:inline-block}
#catchBox .chip.me{border-color:var(--brown2)}
#catchBox .chip.lead{box-shadow:0 0 0 3px #ffe08a}
#catchBox .goal{width:100%;font-weight:600;font-size:12px}
#catchBox .bar{height:9px;border-radius:5px;background:var(--cream2);border:2px solid var(--line);overflow:hidden;margin-top:3px}
#catchBox .bar b{display:block;height:100%;background:linear-gradient(90deg,#9ee27a,#5fae43)}
#catchBox .row2{display:flex;gap:6px;flex-wrap:wrap}
#catchBox button{font-family:inherit;font-weight:700;font-size:14px;border-radius:14px;border:3px solid #fff;padding:6px 14px;cursor:pointer;background:radial-gradient(circle at 40% 35%,#9ee27a,#5fae43);color:#fff;box-shadow:0 3px 0 #3f8a2f}
#catchBox button.alt{background:var(--cream2);color:var(--brown);border-color:var(--line);box-shadow:0 3px 0 rgba(91,67,50,.2)}
#catchBox button.sm{padding:2px 9px;font-size:12px;border-width:2px}
#catchBox button:active{transform:translateY(2px);box-shadow:none}
#catchBig{position:fixed;left:0;right:0;top:42%;text-align:center;pointer-events:none;font-weight:700;font-size:clamp(34px,9vw,68px);color:#fff;-webkit-text-stroke:3px #5b4332;paint-order:stroke;text-shadow:0 5px 0 rgba(91,67,50,.35);opacity:0;transition:opacity .25s;z-index:6;padding:0 12px;line-height:1.1}
#catchBig.small{font-size:clamp(26px,6.5vw,46px)}
#catchBig.show{opacity:1}
@media (min-width:700px){#catchBox{max-width:340px}}`;
    document.head.appendChild(st);
    const box = document.createElement('div'); box.id = 'catchBox'; box.className = 'pill'; (document.querySelector('#hud') || document.body).appendChild(box);
    const big = document.createElement('div'); big.id = 'catchBig'; document.body.appendChild(big);
    box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('click', e => e.stopPropagation());
    ui = { box, big }; return ui; }
  function bigText(s, dur = 1.2, small) { ensureUI(); ui.big.textContent = s; ui.big.classList.toggle('small', !!small || s.length > 8); ui.big.classList.remove('show'); void ui.big.offsetWidth; ui.big.classList.add('show'); bigT = dur; }
  function chipScore(p) { if (P.ph === 'lobby') return ''; const T = p.t, k = G().kind; if (G().mode === 'coop') return contrib(T);
    return P.scoring === 'kinds' ? `${T.ids.length}` : P.scoring === 'big' ? (T.best ? fmtL(T.best, k) : '0') : fmtL(T.tot, k); }
  function renderUI() {
    ensureUI(); const b = ui.box;
    b.classList.toggle('mgMine', !!(P && P.joined));   // v1.96 scoreboard to the top while you play
    if (!P) { b.classList.remove('show'); return; }
    const G0 = G(), me = myId(), title = esc(G0.name), sub0 = G0.mode === 'vs' ? (P.scoring ? SCORING[P.scoring].name : '') : (P.goal ? GOALS[P.goal].name : '');
    if (!P.joined && (dismissed === P.id || P.ph !== 'lobby')) {
      if (P.ph === 'lobby' && dismissed === P.id) { b.innerHTML = `<div class="row2"><button class="alt" data-a="join">Join ${title}</button></div>`; b.classList.add('show'); bind(); return; }
      b.innerHTML = `<div class="pt">${title} <small>${P.ph === 'end' ? 'finished' : 'in progress'}</small></div>`; b.classList.add('show'); return; }
    const lead = G0.mode === 'vs' && P.ph !== 'lobby' ? winnersOf(P.players, P.scoring) : [];
    const chips = P.players.slice().sort((a, c) => a.slot - c.slot).map(p => `<span class="chip${p.id === me ? ' me' : ''}${lead.includes(p.id) ? ' lead' : ''}"><i style="background:${COLS[p.slot % 4]}"></i>${esc(p.id === me ? 'You' : p.name)} <b>${esc(chipScore(p))}</b></span>`).join('');
    let sub = sub0, btns = '', extra = '';
    if (P.ph === 'lobby') {
      if (P.isHost) { sub = `${sub0} · ${P.practice ? 'Practice' : P.players.length > 1 ? 'Ready when you are' : 'Waiting for friends'}`; btns = `<button data-a="start">Start</button><button class="alt" data-a="cancel">Put away</button>`; }
      else if (P.joined) { sub = `Waiting for ${esc(P.hostName)} to start`; btns = `<button class="alt" data-a="leave">Leave</button>`; }
      else { sub = `${esc(P.hostName)} set one up`; btns = P.wantJoin ? '<span class="muted">Joining...</span>' : `<button data-a="join">Join</button><button class="alt" data-a="no">No thanks</button>`; } }
    else if (P.ph === 'count') sub = 'Get ready';
    else if (P.ph === 'play') { sub = `<span data-t>${fmtT(P.left)}</span> · ${esc(sub0)}`; btns = P.joined ? `<button class="alt sm" data-a="${P.isHost ? 'cancel' : 'leave'}">${P.practice ? 'Stop' : P.isHost ? 'End' : 'Leave'}</button>` : ''; }
    else { sub = 'Finished'; if (P.practice) btns = `<button data-a="again">Play again</button><button class="alt" data-a="cancel">Done</button>`; }
    if (P.ph === 'lobby' && P.joined && P.wantStart) { sub = readWait(readersLeft(), me); if (P.isHost) btns = `<button class="alt" data-a="cancel">Put away</button>`; }
    if (G0.mode === 'coop' && P.ph !== 'lobby' && P.target) { const got = Math.min(P.target, prog());
      extra = `<div class="goal">Team: <span data-g>${got}</span> / ${P.target} ${esc(goalWord())}<div class="bar"><b data-gb style="width:${Math.round(got / P.target * 100)}%"></b></div></div>`; }
    const inline = (P.ph === 'play' || P.ph === 'count') && btns;
    b.innerHTML = `<div class="pt">${title} <small>${sub}</small>${inline ? btns : ''}</div>${extra}${P.ph === 'lobby' && !P.joined ? '' : `<div class="chips">${chips}</div>`}${btns && !inline ? `<div class="row2">${btns}</div>` : ''}`;
    b.classList.add('show'); bind(); }
  function bind() { ui.box.querySelectorAll('[data-a]').forEach(el => el.onclick = () => { const a = el.dataset.a;
    if (a === 'start') startGame(); else if (a === 'again') { P.ph = 'lobby'; P.winners = null; startGame(); } else if (a === 'cancel') { if (P.ph === 'play' && !P.practice && !confirmEnd()) return; leave(); }
    else if (a === 'leave') leave(); else if (a === 'join') { dismissed = null; join(); } else if (a === 'no') { dismissed = P.id; renderUI(); } }); }
  function confirmEnd() { return window.confirm ? window.confirm('End the contest for everyone?') : true; }
  function uiTick() { if (!ui || !P || !ui.box.classList.contains('show')) return; const t = ui.box.querySelector('[data-t]'); if (t) t.textContent = fmtT(P.left); }

  /* ---------- menus ---------- */
  function open() {
    if (P && (P.isHost || P.joined)) { C.dialog(G().name, 560, [`You're in the ${G().name}.`, ...howLines()], null, [{ label: 'Leave it', fn: () => leave() }, { label: 'Keep going', alt: true, fn: () => {} }]); return; }
    if (P && P.ph === 'lobby') { C.dialog('Catch contests', 560, [`${P.hostName} has a ${G().name} waiting.`], null, [{ label: 'Join', fn: () => { dismissed = null; join(); } }, { label: 'Not now', alt: true, fn: () => {} }]); return; }
    const solo = !online() || !peersHere();
    C.dialog('Catch contests', 560, ['Fish or catch bugs anywhere on the island, against each other or as a team.', solo ? 'Nobody else is here, so islanders will join in for practice.' : 'Everyone on the island gets asked to join.'], null, [
      { label: 'Fishing tournament', fn: () => later(() => scoringMenu('fishT')) }, { label: 'Bug tournament', fn: () => later(() => scoringMenu('bugT')) },
      { label: 'Co-op fishing', fn: () => later(() => goalMenu('fishC')) }, { label: 'Co-op bug hunt', fn: () => later(() => goalMenu('bugC')) },
      { label: 'Not now', alt: true, fn: () => {} }]); }
  const later = f => setTimeout(f, 30);
  function scoringMenu(game) { C.dialog(CATCH_GAMES[game].name, 560, ['How should this round be scored?'], null, [
    ...Object.entries(SCORING).map(([k, s]) => ({ label: s.name, fn: () => later(() => hostOpen(game, k)) })), { label: 'Surprise me', fn: () => later(() => hostOpen(game, 'any')) }, { label: 'Back', alt: true, fn: () => later(open) }]); }
  function goalMenu(game) { C.dialog(CATCH_GAMES[game].name, 560, ['What should the team go for?'], null, [
    ...Object.entries(GOALS).map(([k, s]) => ({ label: s.name, fn: () => later(() => hostOpen(game, k)) })), { label: 'Surprise me', fn: () => later(() => hostOpen(game, 'any')) }, { label: 'Back', alt: true, fn: () => later(open) }]); }

  return { open, host: hostOpen, startGame, onCatch, onNet, onLeave, update, join, leave, get active() { return !!P; }, get mine() { return !!P && (P.isHost || P.joined); }, get state() { return P; }, get tally() { return mine; } };
}
