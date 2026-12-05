import { store, storeError } from './_store.js';
import { cors, roleOf, body } from './_auth.js';

// Admin only: wipe all records (after the rehearsal) and start a new session.
// Phones still holding unsent rehearsal taps will have them refused, because they belong to the old session.
// {"full":true} also orders every phone to wipe itself completely and log out (now, or whenever it next gets signal).
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (storeError) return res.status(503).json({ error: storeError });
  if (roleOf(req) !== 'admin') return res.status(403).json({ error: 'Admin PIN needed' });
  if (req.method !== 'POST' || body(req).confirm !== 'RESET') return res.status(400).json({ error: 'Send {"confirm":"RESET"}' });
  try {
    const full = body(req).full === true;
    // full restart also needs the wipe code (Vercel setting WIPE_CODE, default 1234)
    if (full && String(body(req).code ?? '') !== (process.env.WIPE_CODE || '1234')) return res.status(403).json({ error: 'Wrong wipe code' });
    const epoch = await store.reset();
    if (full) await store.setFull(epoch);
    res.status(200).json({ epoch, full: await store.full(), now: Date.now() });
  }
  catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
