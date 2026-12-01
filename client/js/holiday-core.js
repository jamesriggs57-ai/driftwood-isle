// The holiday season and the seasonal events' calendar, as plain functions (no three.js), so main.js and tests share them.
// The holiday season runs December 1 to January 6. Decorations spread a little every day until Christmas, then stay up.

export const HOLIDAY_END_JAN = 6;

// null outside the season; otherwise { p, day } where p goes from 0 on December 1 to 1 on December 25 (and stays 1 till January 6)
export function holidayOf(d){
  const m=d.getMonth()+1, day=d.getDate();
  if (m===12) return { p:Math.max(0, Math.min(1, (day-1)/24)), day, month:12 };
  if (m===1 && day<=HOLIDAY_END_JAN) return { p:1, day, month:1 };
  return null;
}

// How much of each kind of thing is decorated at progress p (0..1). Each thing gets a fixed rank in [0,1); it is
// decorated once its rank is below the share for today, so decorations only ever go up during the season.
export const HOLIDAY_SHARE = {
  house:   p => p<=0 ? 0.12 : Math.min(1, 0.12 + 0.88*Math.min(1, p*24/21)),   // every house by December 22
  shop:    p => Math.min(1, 0.25 + 0.75*Math.min(1, p*24/18)),                 // shops, hall and museum by December 19
  pine:    p => 0.06 + 0.82*Math.pow(p, 1.15),                                 // most pines by Christmas
  broad:   p => 0.04 + 0.46*p,                                                  // leafy trees near houses, about half
  palm:    p => 0.03 + 0.32*p,
  snow:    p => 0.15 + 0.35*p,                                                  // a share of decorated roofs carry a little snow
};

// Ornaments and bulbs on the plaza tree (0 on December 1: a plain tree, fully dressed by Christmas)
export const plazaTreeLevel = p => Math.max(0, Math.min(1, p));

/* ---------- the seasonal events, for islanders to look forward to ---------- */
// first Saturday of a month (1-based day of month)
export function firstSaturday(y, m){ return 1 + ((6 - new Date(y, m-1, 1).getDay() + 7) % 7); }
export const FEST_MONTHS = [3,6,9,12];

// The next Driftwood Festival weekend on or after date d: { start: Date (Saturday), days: whole days from d's date to it }
export function nextFestival(d){
  const base=new Date(d.getFullYear(), d.getMonth(), d.getDate());
  for (let k=0;k<15;k++){ const y=base.getFullYear()+Math.floor((base.getMonth()+k)/12), m=((base.getMonth()+k)%12)+1;
    if (!FEST_MONTHS.includes(m)) continue; const sat=new Date(y, m-1, firstSaturday(y,m)), sun=new Date(y, m-1, firstSaturday(y,m)+1);
    if (sun>=base){ const days=Math.round((sat-base)/864e5); return { start:sat, days, month:m }; } }
  return null; }

// The spring flower show: the first Saturday of April
export function nextFlowerShow(d){
  const base=new Date(d.getFullYear(), d.getMonth(), d.getDate());
  for (const y of [base.getFullYear(), base.getFullYear()+1]){ const s=new Date(y, 3, firstSaturday(y,4)); if (s>=base) return { start:s, days:Math.round((s-base)/864e5) }; }
  return null; }

// Christmas Day, from December 1
export function daysToChristmas(d){ if (d.getMonth()!==11) return null; return 25-d.getDate(); }
