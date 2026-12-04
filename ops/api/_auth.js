// PINs live only on the server (Vercel environment variables VOL_PIN and ADMIN_PIN).
export function roleOf(req) {
  const pin = String(req.headers['x-pin'] || '');
  if (!pin) return null;
  if (process.env.ADMIN_PIN && pin === process.env.ADMIN_PIN) return 'admin';
  if (process.env.VOL_PIN && pin === process.env.VOL_PIN) return 'vol';
  return null;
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
