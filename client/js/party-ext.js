/* Add-on party games. Each module adds one game to the party ring (party.js runs the lobby, clock, buddies and syncing).
   A module exports { key, def, make(api) }. def: { name, R, time, how, coop, bots, winText, loseText }.
   make(api) returns { build, start, host(dt), bot(b, dt, t), update(dt, t), pack(), unpack(x), net(from, d, asHost),
   swing(tg), act(), sub(), result(), teardown }. Messages a game sends use a `k` starting with 'x'. */
import harvest from './party-harvest.js';
import roundup from './party-roundup.js';
import fossil from './party-fossil.js';
export const EXT_GAMES = [harvest, roundup, fossil];
