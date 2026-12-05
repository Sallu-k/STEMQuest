// Storage: Upstash Redis over its REST API when configured (Vercel Marketplace sets KV_REST_API_URL / KV_REST_API_TOKEN).
// Without it, an in-memory store is used, which is only for local testing (dev.mjs).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const P = process.env.SQ_PREFIX || 'sq';
const K = { ev: P + ':ev', log: P + ':log', dev: P + ':dev', epoch: P + ':epoch', cfg: P + ':cfg', side: P + ':side', full: P + ':full' };

async function call(path, body) {
  const r = await fetch(URL_ + path, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('database: ' + (j.error || r.status));
  return j;
}
const cmd = async c => (await call('', c)).result;
const pipe = async cs => (await call('/pipeline', cs)).map(x => { if (x.error) throw new Error('database: ' + x.error); return x.result; });

// store the event once (by id) and append it to the ordered log; returns 0 if it was already stored
const ADD = "if redis.call('HSETNX',KEYS[1],ARGV[1],ARGV[2])==1 then return redis.call('RPUSH',KEYS[2],ARGV[2]) else return 0 end";

const redis = {
  epoch: async () => Number(await cmd(['GET', K.epoch])) || 0,
  addMany: items => items.length ? pipe(items.map(([id, json]) => ['EVAL', ADD, 2, K.ev, K.log, id, json])) : [],
  len: () => cmd(['LLEN', K.log]),
  range: after => cmd(['LRANGE', K.log, after, -1]),
  setDev: (id, json) => cmd(['HSET', K.dev, id, json]),
  devs: async () => { const a = await cmd(['HGETALL', K.dev]) || []; const o = []; for (let i = 1; i < a.length; i += 2) o.push(a[i]); return o; },
  reset: async () => { const [e] = await pipe([['INCR', K.epoch], ['DEL', K.ev, K.log, K.dev]]); return Number(e); },
  // full restart number: every phone that has not yet seen this number wipes itself completely (now, or when it comes back online)
  full: async () => Number(await cmd(['GET', K.full])) || 0,
  setFull: n => cmd(['SET', K.full, String(n)]),
  // event settings (puzzle list, team order, rules): kept when records are wiped
  getCfg: () => cmd(['GET', K.cfg]),
  setCfg: json => cmd(['SET', K.cfg, json]),
  // boys or girls per team colour: also kept when records are wiped
  getSide: async () => { const a = await cmd(['HGETALL', K.side]) || []; const o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; },
  setSide: (team, side) => side ? cmd(['HSET', K.side, team, side]) : cmd(['HDEL', K.side, team]),
  delCfg: () => cmd(['DEL', K.cfg]),
  clearSide: () => cmd(['DEL', K.side]),
};

const m = { ev: new Map(), log: [], dev: new Map(), epoch: 0, cfg: null, side: {}, full: 0 };
const memory = {
  epoch: async () => m.epoch,
  addMany: async items => items.map(([id, json]) => { if (m.ev.has(id)) return 0; m.ev.set(id, json); return m.log.push(json); }),
  len: async () => m.log.length,
  range: async after => m.log.slice(after),
  setDev: async (id, json) => { m.dev.set(id, json); },
  devs: async () => [...m.dev.values()],
  reset: async () => { m.ev.clear(); m.log.length = 0; m.dev.clear(); return ++m.epoch; },
  full: async () => m.full,
  setFull: async n => { m.full = n; },
  getCfg: async () => m.cfg,
  setCfg: async json => { m.cfg = json; },
  getSide: async () => ({ ...m.side }),
  setSide: async (team, side) => { if (side) m.side[team] = side; else delete m.side[team]; },
  delCfg: async () => { m.cfg = null; },
  clearSide: async () => { m.side = {}; },
};

export const configured = !!(URL_ && TOKEN);
export const store = configured ? redis : memory;
// On Vercel without a database, refuse instead of silently losing data between requests.
export const storeError = !configured && process.env.VERCEL ? 'Database not connected. Add Upstash Redis to this Vercel project.' : null;
