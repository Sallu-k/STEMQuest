import { store, storeError } from './_store.js';
import { cors, roleOf, body } from './_auth.js';

// Admin only: wipe all records (after the rehearsal) and start a new session.
// Phones still holding unsent rehearsal taps will have them refused, because they belong to the old session.
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  if (roleOf(req) !== 'admin') return res.status(403).json({ error: 'Admin PIN needed' });
  if (req.method !== 'POST' || body(req).confirm !== 'RESET') return res.status(400).json({ error: 'Send {"confirm":"RESET"}' });
  try { res.status(200).json({ epoch: await store.reset(), now: Date.now() }); }
  catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
