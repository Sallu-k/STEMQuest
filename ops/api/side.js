import { store, storeError } from './_store.js';
import { cors, roleOf, body } from './_auth.js';

// Boys or girls for each team colour. The team's volunteer picks it at login; the head coordinator can change it.
// Kept when records are wiped. Phones also receive it with every /api/events read.
const TEAMS = ['Blue', 'Yellow', 'Red', 'Green'], SIDES = ['Boys', 'Girls'];

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  try {
    if (req.method === 'POST') {
      const role = roleOf(req);
      if (!role) return res.status(401).json({ error: 'Wrong PIN' });
      const { team, side, clearAll } = body(req);
      if (clearAll === true) {
        if (role !== 'admin') return res.status(403).json({ error: 'Admin code needed' });
        await store.clearSide(); return res.status(200).json({ side: {} });
      }
      if (!TEAMS.includes(team) || !(SIDES.includes(side) || (side === '' && role === 'admin')))
        return res.status(400).json({ error: 'Choose a team and Boys or Girls' });
      await store.setSide(team, side);
    }
    res.status(200).json({ side: await store.getSide() });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
