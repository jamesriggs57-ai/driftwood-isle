/* Add-on party games. Each module adds one game to the party ring (party.js runs the lobby, clock, buddies and syncing).
   A module exports { key, def, make(api) }. def: { name, blurb, R, time, how, coop, bots, winText, loseText } and, for
   scoring games, { win, prize, go } (go is the word shown when the round starts). practice: [{ label, n }] lists the
   practice buttons on the game's card (n islanders). make(api) returns { build, start, host(dt), bot(b, dt, t), update(dt, t),
   pack(), unpack(x), net(from, d, asHost), swing(tg), act(), sub(), result(), teardown } and optionally spot(id) (where a
   player stands at the start). Messages a game sends use a `k` starting with 'x'. */
import harvest from './party-harvest.js';
import roundup from './party-roundup.js';
import fossil from './party-fossil.js';
import hoops from './party-hoops.js';
import { moleVs, moleCoop } from './party-mole.js';
export const EXT_GAMES = [hoops, moleVs, moleCoop, harvest, roundup, fossil];
