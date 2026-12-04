// Admin code: Vercel environment variable ADMIN_PIN, or 0000 if it is not set (testing only).
// Volunteers: open to anyone, unless VOL_PIN is set on Vercel; then they need that PIN.
const ADMIN = () => process.env.ADMIN_PIN || '0000';
export function roleOf(req) {
  const pin = String(req.headers['x-pin'] || '');
  if (pin && pin === ADMIN()) return 'admin';
  if (!process.env.VOL_PIN) return 'vol';
  return pin === process.env.VOL_PIN ? 'vol' : null;
}

// Puzzle laptops may open their page from a file, so the API allows any origin.
export function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-pin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}

export function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
