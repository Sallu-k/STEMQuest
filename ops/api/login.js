import { store, storeError } from './_store.js';
import { cors, roleOf } from './_auth.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  const role = roleOf(req);
  if (!role) return res.status(401).json({ error: 'Wrong PIN' });
  try { res.status(200).json({ role, epoch: await store.epoch(), now: Date.now() }); }
  catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
