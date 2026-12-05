import { store, storeError } from './_store.js';
import { cors } from './_auth.js';

// Server clock (used by phones and laptops to correct their own clocks) and the current session number.
export default async function handler(req, res) {
  if (cors(req, res)) return;
  const now = Date.now();
  if (storeError) return res.status(503).json({ error: storeError, now });
  try { res.status(200).json({ now, epoch: await store.epoch(), full: await store.full() }); }
  catch (e) { res.status(500).json({ error: String(e.message || e), now }); }
}
