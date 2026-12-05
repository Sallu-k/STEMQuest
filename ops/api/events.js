import { store, storeError } from './_store.js';
import { cors, roleOf, body } from './_auth.js';

// Append-only log. Nothing is ever edited or deleted; corrections are new events ("void", or an admin entry).
const TEAMS = new Set(['Blue', 'Yellow', 'Red', 'Green']);
const PZ = /^[a-z0-9-]{1,24}$/;
const TEAM_TYPES = new Set(['start', 'solved', 'hint', 'timeup', 'release']);
const TYPES = new Set([...TEAM_TYPES, 'undo', 'void', 'msg']);
const DAY = 864e5;

function check(e, role, epoch, now) {
  if (!e || typeof e !== 'object') return 'not an event';
  if (typeof e.id !== 'string' || !e.id || e.id.length > 64) return 'bad id';
  if (!TYPES.has(e.type)) return 'unknown type';
  if (typeof e.t !== 'number' || Math.abs(e.t - now) > DAY) return 'bad time';
  if (e.ep !== epoch) return 'from an old session (before reset)';
  if (TEAM_TYPES.has(e.type) && (!TEAMS.has(e.team) || !(PZ.test(e.pz || '') || PZ.test(String(e.room || '').toLowerCase())))) return 'team or puzzle missing';
  if ((e.type === 'undo' || e.type === 'void') && typeof e.ref !== 'string') return 'nothing to undo';
  // volunteers are trusted to cross out their own team's mistakes (every void carries their name and stays visible)
  if (e.type === 'msg' && (typeof e.text !== 'string' || !e.text.trim())) return 'empty message';
  if (e.type === 'msg' && e.to === 'all' && role !== 'admin') return 'only admin can message everyone';
  if (e.src === 'admin' && role !== 'admin') return 'only admin can enter corrections';
  return null;
}
const KEEP = ['id', 'type', 't', 'ep', 'team', 'pz', 'room', 'dev', 'by', 'src', 'ref', 'to', 'text'];
const clean = e => Object.fromEntries(KEEP.filter(k => e[k] !== undefined).map(k => [k, typeof e[k] === 'string' ? e[k].slice(0, 300) : e[k]]));

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  const role = roleOf(req);
  if (!role) return res.status(401).json({ error: 'Wrong PIN' });
  try {
    const now = Date.now(), epoch = await store.epoch(), full = await store.full();
    if (req.method === 'POST') {
      const b = body(req), list = Array.isArray(b.events) ? b.events.slice(0, 200) : [];
      const ok = [], bad = [], items = [];
      for (const e of list) {
        const err = check(e, role, epoch, now);
        if (err) bad.push({ id: e && e.id, err }); else { ok.push(e.id); items.push([e.id, JSON.stringify({ ...clean(e), rx: now })]); }
      }
      await store.addMany(items);
      const d = b.device;
      // a phone that has not wiped itself after a full restart is not listed again under Phones
      if (d && typeof d.id === 'string' && (Number(d.full) || 0) >= full) await store.setDev(d.id.slice(0, 64), JSON.stringify({ ...clean(d), id: d.id.slice(0, 64), role: String(d.role || role).slice(0, 20), room: String(d.room || '').slice(0, 10), off: Number(d.off) || 0, pending: Number(d.pending) || 0, seen: now }));
      return res.status(200).json({ ok, bad, now, epoch, full });
    }
    let after = Math.max(0, parseInt(req.query.after, 10) || 0);
    const len = await store.len();
    const reset = after > len;
    if (reset) after = 0;
    const raw = after < len ? await store.range(after) : [];
    const out = { events: raw.map(s => JSON.parse(s)), next: after + raw.length, reset, epoch, full, now: Date.now() };
    const cfg = await store.getCfg(); out.cfg = cfg ? JSON.parse(cfg) : null;
    out.side = await store.getSide();
    if (role === 'admin') out.devices = (await store.devs()).map(s => JSON.parse(s));
    res.status(200).json(out);
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
}
