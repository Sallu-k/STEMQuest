import { store, storeError } from './_store.js';
import { cors, roleOf, body } from './_auth.js';

// Event settings: puzzle list, the boys' and girls' routes, timer and points. Anyone may read; only admin may change.
// Kept when records are wiped. Phones also receive it with every /api/events read.
const ID = /^[a-z0-9-]{1,24}$/, SIDES = ['Boys', 'Girls'];
const str = (v, n) => String(v ?? '').slice(0, n);
const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) && x >= lo && x <= hi ? x : d; };

function validate(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.puzzles)) return null;
  const puzzles = c.puzzles.slice(0, 20).filter(p => p && ID.test(p.id)).map(p => ({ id: p.id, name: str(p.name, 40) || p.id, venue: str(p.venue, 40), hall: !!p.hall, mult: num(p.mult, 0, 10, 1) }));
  const ids = new Set(puzzles.map(p => p.id));
  if (!puzzles.length || ids.size !== puzzles.length) return null;
  // two routes for the boys' teams and two for the girls' teams (Venue 1 → 2 → 3)
  const route = r => (Array.isArray(r) ? r : []).filter(id => ids.has(id)).slice(0, 12);
  const routes = {};
  for (const s of SIDES) routes[s] = [0, 1].map(i => route(c.routes?.[s]?.[i]));
  const pts = (Array.isArray(c.points) ? c.points : []).slice(0, 8).map(x => num(x, -100, 100, 0));
  return {
    puzzles, routes,
    limitMin: num(c.limitMin, 1, 60, 10), extraMin: num(c.extraMin, 0, 30, 2),
    points: pts.length ? pts : [15, 12, 10, 7], unfinished: num(c.unfinished, -100, 100, 5), hint: num(c.hint, -20, 20, -1),
    rankBy: c.rankBy === 'side' ? 'side' : 'all', tieSec: num(c.tieSec, 0, 60, 1), extraPenalty: num(c.extraPenalty, 0, 100, 0),
    freeHints: num(c.freeHints, 0, 10, 0), graceSec: num(c.graceSec, 0, 120, 10), showBoard: c.showBoard === true,
    tiebreak: ['solved,time', 'time', 'hints,time', 'none'].includes(c.tiebreak) ? c.tiebreak : 'solved,time',
    v: Date.now(),
  };
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  try {
    if (req.method === 'POST') {
      if (roleOf(req) !== 'admin') return res.status(403).json({ error: 'Admin code needed' });
      if (body(req).reset === true) { await store.delCfg(); return res.status(200).json({ cfg: null }); }   // back to the defaults in config.js
      const c = validate(body(req).cfg);
      if (!c) return res.status(400).json({ error: 'Settings not valid (each puzzle needs a unique id)' });
      await store.setCfg(JSON.stringify(c));
      return res.status(200).json({ cfg: c });
    }
    const raw = await store.getCfg();
    res.status(200).json({ cfg: raw ? JSON.parse(raw) : null });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
