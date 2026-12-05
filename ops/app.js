'use strict';
/* STEMQUEST Live · Round 3
   One phone per team (the volunteer walks with the team), one phone in Seminar Hall 2, one head coordinator.
   Every tap is saved on the phone at once (with a corrected clock time) and uploaded when there is signal. */
const C = window.SQ, TEAMS = Object.keys(C.TEAMS);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const get = k => { try { return JSON.parse(localStorage.getItem('sqo.' + k)); } catch { return null; } };
const put = (k, v) => localStorage.setItem('sqo.' + k, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = ms => { if (ms == null || isNaN(ms)) return '—'; const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const mmssUp = ms => { if (ms == null || isNaN(ms)) return '—'; const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const hms = t => new Date(t).toLocaleTimeString('en-GB', { hour12: false });
const ago = t => { if (!t) return 'never'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + ' s ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago'; };
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

let dev = get('dev') || uid(); put('dev', dev);
let me = get('me');                       // {name, role:'team'|'hall'|'admin', team, pin}
if (me && !(me.role === 'admin' || me.role === 'hall' || (me.role === 'team' && C.TEAMS[me.team]))) { me = null; put('me', null); }   // logged in on the old room-based version
let clock = get('clock') || { off: 0, rtt: 9e9, at: 0 };
let queue = get('queue') || [];           // taps not yet accepted by the server
let known = get('known') || {};           // every event we know of, by id
let cfg = get('cfg');                     // settings from the server (null → defaults)
let sides = get('sides') || {};          // Boys / Girls per team colour, from the server
let next = get('next') || 0, epoch = get('epoch') ?? 0, lastOk = get('lastOk') || 0, seenMsg = get('seenMsg') || 0;
let clSel = { t: '', p: '' };             // Records → Clear timers: chosen team and puzzle
let online = false, devices = [], tab = null, sel = get('sel') || {}, armed = null, lastErr = '', draft = null;
let beeped = get('beeped') || {};
let edits = {};                           // ✎ Edit table: values typed but not saved yet, by row          // which 10:00 / 12:00 alarms already rang
const now = () => Date.now() + clock.off;
// new session (records wiped): forget everything this phone remembered from the old one, not just the records
const forgetSession = () => { known = {}; next = 0; sel = {}; beeped = {}; put('beeped', beeped); };
// Full restart by the head coordinator: wipe EVERYTHING this phone stored (records, settings, open puzzle, Boys/Girls,
// login) and go back to the login screen. The order is kept on the server, so a phone that was off or had no signal
// does this as soon as it reconnects. Only the phone's own id is kept.
let fullSeen = get('fullSeen'), wiping = false;
function obeyFull(f) {
  if (typeof f !== 'number') return false;
  if (f <= (fullSeen || 0)) { if (fullSeen == null) { fullSeen = f; put('fullSeen', f); } return false; }
  wiping = true;
  Object.keys(localStorage).filter(k => k.startsWith('sqo.') && k !== 'sqo.dev').forEach(k => localStorage.removeItem(k));
  put('fullSeen', f);
  setTimeout(() => location.reload(), 50);
  return true;
}
// 🧹 Clear this phone: the volunteer's own button. Removes everything this site stored on this phone, plus its saved
// copy of the app, then reloads. The records on the server are not touched; anything real comes back from there.
async function wipeThisPhone() {
  if (queue.length && !confirm(queue.length + ' taps on this phone are not uploaded yet and will be LOST. Clear anyway?')) return;
  if (!confirm('Clear this phone? It forgets everything it saved (scores, timers, settings, login) and asks you to log in again.')) return;
  wiping = true;
  Object.keys(localStorage).filter(k => k.startsWith('sqo.') && k !== 'sqo.dev' && k !== 'sqo.fullSeen').forEach(k => localStorage.removeItem(k));
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { }
  try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); } catch { }
  location.reload();
}
document.addEventListener('click', e => { const a = e.target.closest?.('[data-wipe]'); if (a) { e.preventDefault(); wipeThisPhone(); } });
const save = () => { if (wiping) return; put('queue', queue); put('known', known); put('next', next); put('clock', clock); put('epoch', epoch); put('lastOk', lastOk); put('sel', sel); put('seenMsg', seenMsg); put('cfg', cfg); put('sides', sides); };

/* ---------------- settings ---------------- */
const CFG = () => { const c = cfg || C.DEFAULT_CFG; for (const k in C.DEFAULT_CFG) if (c[k] === undefined || (k === 'routes' && !TEAMS.some(t => Array.isArray(c.routes?.[t])))) c[k] = JSON.parse(JSON.stringify(C.DEFAULT_CFG[k])); return c; };
const GRACE = () => CFG().graceSec * 1000;
const PZ = id => CFG().puzzles.find(p => p.id === id) || { id, name: id, venue: '' };
const LIM = () => CFG().limitMin * 60e3, END = () => (CFG().limitMin + CFG().extraMin) * 60e3;
const roundPuzzles = () => CFG().puzzles.filter(p => !p.hall);
const hallPuzzles = () => CFG().puzzles.filter(p => p.hall);
const sideOf = t => sides[t] || (me?.role === 'team' && me.team === t ? me.side : '') || '';
const sideWarn = s => { const n = TEAMS.filter(t => sideOf(t) === s).length; return n > 2 ? n + ' teams chose ' + s : ''; };
const orderOf = team => (CFG().routes[team] || []).filter(id => CFG().puzzles.some(p => p.id === id && !p.hall));
const pzOf = e => e.pz || C.ROOM2PZ[e.room] || String(e.room || '').toLowerCase();

/* ---------------- network ---------------- */
async function api(method, path, body, pin) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(path, { method, cache: 'no-store', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-pin': pin ?? me?.pin ?? '' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'HTTP ' + r.status); e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(to); }
}
// clock correction: keep the measurement with the shortest round trip, refresh every 2 min
function tick(server, t0, t1) {
  const rtt = t1 - t0, off = server - (t0 + t1) / 2;
  if (rtt <= clock.rtt * 1.5 || Date.now() - clock.at > 120e3) clock = { off, rtt, at: Date.now() };
}
async function measureClock() {
  clock = { off: 0, rtt: 9e9, at: 0 };
  for (let i = 0; i < 5; i++) { const t0 = Date.now(); const r = await api('GET', '/api/time'); tick(r.now, t0, Date.now()); epoch = r.epoch; if (typeof r.full === 'number') { if (r.full > (fullSeen || 0)) { forgetSession(); queue = []; sides = {}; cfg = null; } fullSeen = r.full; put('fullSeen', r.full); } }
}

let busy = false, lastBeat = 0, timer = null, soon = false;
async function sync() {
  if (busy || !me || wiping) return;
  busy = true;
  try {
    if (me.role === 'team' && me.side && get('sidePending')) { const r = await api('POST', '/api/side', { team: me.team, side: me.side }); sides = r.side; put('sidePending', null); }
    if (queue.length || Date.now() - lastBeat > 30e3) {
      const batch = queue.slice(0, 100), t0 = Date.now();
      const r = await api('POST', '/api/events', { events: batch, device: { id: dev, full: fullSeen || 0, by: me.name, role: me.role, room: me.team || (me.role === 'hall' ? 'SH2' : ''), off: Math.round(clock.off), pending: queue.length - batch.length } });
      tick(r.now, t0, Date.now()); lastBeat = Date.now();
      if (obeyFull(r.full)) return;
      const done = new Set([...r.ok, ...r.bad.map(b => b.id)]);
      r.bad.forEach(b => { delete known[b.id]; toast('Not saved: ' + b.err); });
      queue = queue.filter(e => !done.has(e.id));
    }
    const t0 = Date.now(), g = await api('GET', '/api/events?after=' + next);
    tick(g.now, t0, Date.now());
    if (obeyFull(g.full)) return;
    const prevSides = sides;
    if (g.side) { if (me.role === 'team' && me.side && sides[me.team] === me.side && g.side[me.team] && g.side[me.team] !== me.side) { me.side = g.side[me.team]; put('me', me); toast(me.team + ' is now marked ' + me.side + ' by the head coordinator'); } sides = g.side; }
    if (g.cfg === null && cfg) { cfg = null; draft = null; toast('Settings reset to the defaults'); }
    if (g.side && me.role === 'team' && me.side && !get('sidePending') && prevSides[me.team] && !g.side[me.team]) { me.side = ''; put('me', me); toast('Choose Boys or Girls again'); }
    if (g.cfg && (!cfg || g.cfg.v !== cfg.v)) { cfg = g.cfg; if (!draft) toast('Puzzle settings updated'); }
    if (g.reset || g.epoch !== epoch) {           // admin wiped the rehearsal data: start again from a clean slate
      const fresh = g.epoch !== epoch;
      epoch = g.epoch; put('epochSeen', epoch);
      queue = queue.filter(e => e.ep === epoch);
      forgetSession(); queue.forEach(e => known[e.id] = { ...e, local: 1 });
      if (fresh && !g.reset) { next = 0; online = true; soon = true; return; }
    }
    g.events.forEach(e => known[e.id] = e);
    next = g.next; if (g.devices) devices = g.devices;
    online = true; lastOk = Date.now(); lastErr = '';
  } catch (e) {
    online = false; lastErr = e.status === 401 ? 'PIN changed: log out and in again' : (e.status === 503 ? e.message : '');
  } finally {
    busy = false; save(); render();
    clearTimeout(timer); timer = setTimeout(sync, soon ? 300 : !online ? 8000 : queue.length ? 1500 : document.hidden ? 60000 : anyRunning() ? 5000 : 15000); soon = false;
  }
}
// poll every 5 s while any timer runs, 15 s otherwise, 60 s when the screen is off (keeps the free database limit safe)
const anyRunning = () => Object.values(known).some(e => e.type === 'start' && now() - e.t < END() + 60e3);
addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

function record(type, extra = {}, t) {
  const e = { id: uid(), type, t: Math.round(t ?? now()), dev, by: me.name, ep: epoch, ...extra };
  queue.push(e); known[e.id] = { ...e, local: 1 };
  save(); render(true); navigator.vibrate?.(40); sync();
  return e;
}

/* ---------------- what the records mean ---------------- */
// status: none · running (main time) · extra · solved · timeup (gave up / ended) · over (12 min passed) · late (solve tapped after time)
function statusOf(c, at = now()) {
  const lim = LIM(), end = END();
  if (c.solved != null && c.start == null) return { s: 'solved', dur: null, warn: 'no start time' };
  if (c.solved != null && c.solved >= c.start - 1000 && c.solved - c.start <= end + GRACE() && (c.timeup == null || c.solved <= c.timeup))
    return { s: 'solved', dur: Math.max(0, Math.min(c.solved - c.start, end)) };
  if (c.timeup != null) return { s: 'timeup', at: c.timeup };
  if (c.start == null) return { s: 'none' };
  if (c.solved != null) return { s: 'late', warn: 'SOLVED tapped after time up' };
  const el = at - c.start;
  return el < lim ? { s: 'running', el } : el < end ? { s: 'extra', el } : { s: 'over', at: c.start + end };
}
const FINAL = new Set(['solved', 'timeup', 'over', 'late']);
const UNFIN = new Set(['timeup', 'over', 'late']);
function derive() {
  const list = Object.values(known).sort((a, b) => a.t - b.t), dead = new Set();
  for (const e of list) {
    if (e.type === 'void') dead.add(e.ref);
    if (e.type === 'undo') { const r = known[e.ref]; if (r && r.dev === e.dev && e.t - r.t <= C.UNDO_MS + 5e3) dead.add(e.ref); }
  }
  const cells = {};
  const blank = (t, p) => ({ team: t, pz: p, start: null, solved: null, timeup: null, hints: 0, hintT: [], src: '', lap: [] });
  const ignored = new Set();   // puzzle-laptop solves that did not count (that team never started that puzzle)
  for (const e of list) {
    if (dead.has(e.id) || !e.team || !['start', 'solved', 'hint', 'timeup'].includes(e.type)) continue;
    const p = pzOf(e), c = cells[e.team + '|' + p] ||= blank(e.team, p);
    if (e.type === 'start' && c.start == null) c.start = e.t;
    if (e.type === 'solved' && e.src === 'puzzle') c.lap.push(e);   // laptop solves are checked below, once the start is known
    else if (e.type === 'solved' && (c.solved == null || e.t < c.solved)) { c.solved = e.t; c.src = e.src || 'phone'; }   // earliest solve counts (phone or puzzle laptop)
    if (e.type === 'timeup' && c.timeup == null) c.timeup = e.t;
    if (e.type === 'hint') c.hintT.push(e.t);
  }
  // a puzzle laptop only knows which team is at it from the timers, so its solve counts only if this team STARTED this puzzle
  for (const c of Object.values(cells)) for (const e of c.lap) {
    if (c.start == null || e.t < c.start - 1000) { ignored.add(e.id); continue; }
    if (c.solved == null || e.t < c.solved) { c.solved = e.t; c.src = 'puzzle'; }
  }
  const msgs = list.filter(e => e.type === 'msg' && !dead.has(e.id));
  const cell = (t, p) => { const c = cells[t + '|' + p] || blank(t, p); c.hints = c.hintT.filter(h => c.solved == null || h <= c.solved).length; return { ...c, ...statusOf(c) }; };   // a hint after the solve cannot have helped: not counted
  return { list, dead, msgs, cell, ignored };
}
function scores(d) {
  const K = CFG(), S = {}, per = {};
  TEAMS.forEach(t => S[t] = { by: {}, hints: 0, hintPts: 0, solved: 0, total: 0, time: 0, warn: [] });
  const same = (a, b) => K.tieSec > 0 ? Math.round(a / (K.tieSec * 1000)) === Math.round(b / (K.tieSec * 1000)) : a === b;
  for (const p of K.puzzles) {
    const w = p.mult ?? 1, rows = TEAMS.map(t => d.cell(t, p.id));
    const fin = rows.filter(c => c.s === 'solved' && c.dur != null).sort((a, b) => a.dur - b.dur);
    per[p.id] = fin.map(c => c.team);
    const groups = K.rankBy === 'side' ? ['Boys', 'Girls', ''].map(s => fin.filter(c => sideOf(c.team) === s)) : [fin];
    for (const g of groups) g.forEach((c, i) => {
      let r = i; while (r > 0 && same(g[r - 1].dur, c.dur)) r--;   // same time = same place
      const base = K.points[r] ?? K.points[K.points.length - 1], late = c.dur > LIM() ? K.extraPenalty : 0;
      S[c.team].by[p.id] = { pts: (base - late) * w, rank: r + 1, dur: c.dur, extra: !!late };
      S[c.team].solved++; S[c.team].time += c.dur;
    });
    rows.forEach(c => {
      S[c.team].hints += c.hints; S[c.team].hintPts += Math.max(0, c.hints - K.freeHints) * K.hint;
      if (UNFIN.has(c.s)) S[c.team].by[p.id] = { pts: K.unfinished * w, rank: null };
      if (c.s === 'running' || c.s === 'extra') S[c.team].by[p.id] = { pts: null, live: true };
      if (c.warn) S[c.team].warn.push(p.name + ': ' + c.warn);
      if (c.s === 'solved' && c.dur == null) S[c.team].by[p.id] = { pts: 0, rank: null };
    });
  }
  TEAMS.forEach(t => S[t].total = Object.values(S[t].by).reduce((n, x) => n + (x.pts || 0), 0) + S[t].hintPts);
  const tb = { 'solved,time': (a, b) => S[b].solved - S[a].solved || S[a].time - S[b].time, time: (a, b) => S[a].time - S[b].time,
    'hints,time': (a, b) => S[a].hints - S[b].hints || S[a].time - S[b].time, none: () => 0 }[K.tiebreak] || (() => 0);
  const ranked = [...TEAMS].sort((a, b) => S[b].total - S[a].total || tb(a, b));
  return { S, per, ranked };
}

/* ---------------- pieces ---------------- */
const R = 54, CIRC = 2 * Math.PI * R;
function ring(c) {
  const lim = LIM(), end = END();
  return `<div class="ring" data-ring="${c.start}">
    <svg viewBox="0 0 128 128"><circle class="trk" cx="64" cy="64" r="${R}"/><circle class="arc" cx="64" cy="64" r="${R}" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="0"/></svg>
    <div class="ri"><b class="rt">${mmssUp(lim - (now() - c.start))}</b><small class="rl">left</small></div></div>`;
}
// updates every ring on screen; returns true if any timer changed phase (needs a full re-render)
function paintRings() {
  const lim = LIM(), end = END(), ex = end - lim;
  let changed = false;
  $$('[data-ring]').forEach(el => {
    const el_ = now() - Number(el.dataset.ring);
    const ph = el_ < lim ? 'main' : el_ < end ? 'extra' : 'over';
    if (el.dataset.ph && el.dataset.ph !== ph) changed = true;
    el.dataset.ph = ph; el.className = 'ring ' + ph;
    const left = ph === 'main' ? lim - el_ : ph === 'extra' ? end - el_ : 0;
    const frac = ph === 'main' ? left / lim : ph === 'extra' ? left / (ex || 1) : 0;
    el.querySelector('.arc').style.strokeDashoffset = (CIRC * (1 - frac)).toFixed(1);
    el.querySelector('.rt').textContent = ph === 'over' ? 'TIME UP' : mmssUp(left);
    el.querySelector('.rl').textContent = ph === 'main' ? 'left · ' + mmss(el_) + ' gone' : ph === 'extra' ? 'EXTRA TIME' : 'stop the team';
  });
  $$('[data-since]').forEach(el => { const ms = now() - Number(el.dataset.since); el.textContent = mmss(ms); el.classList.toggle('x', ms > lim); });
  return changed;
}
const ICO = { none: '', running: '⏱', extra: '⏱', solved: '✔', timeup: '✖', over: '✖', late: '✖' };
function btn(key, cls, label, attrs, confirm = true) {
  return `<button class="btn ${armed === key ? 'armed' : cls}" data-key="${key}" ${attrs}${confirm ? ' data-confirm="1"' : ''}>${armed === key ? 'Tap again to confirm' : label}</button>`;
}
function undoBtn(d, team, pz) {
  const mine = d.list.filter(e => e.dev === dev && e.team === team && pzOf(e) === pz && e.type !== 'undo' && !d.dead.has(e.id) && now() - e.t < C.UNDO_MS).pop();
  return mine ? `<button class="undo" data-undo="${mine.id}">↶ Undo “${{ start: 'start', solved: 'solved', hint: 'hint', timeup: 'end' }[mine.type]}” · ${Math.ceil((C.UNDO_MS - (now() - mine.t)) / 1000)} s</button>` : '';
}
// the control block for one team on one puzzle (used by team phones and the SH2 phone)
function control(d, team, pz, compact) {
  const c = d.cell(team, pz), K = CFG(), a = `data-team="${team}" data-pz="${pz}"`, k = x => team + '|' + pz + '|' + x;
  let h = '';
  if (c.s === 'none') {
    h = `<div class="idle"><div class="clock0">${mmss(LIM())}</div><small>${K.limitMin} min + ${K.extraMin} min extra</small></div>
      ${btn(k('start'), 'go huge', '▶ START TIMER<small>when the puzzle is in their hands</small>', a + ' data-act="start"')}`;
  } else if (c.s === 'running' || c.s === 'extra') {
    h = `${ring(c)}
      ${btn(k('solved'), 'ok huge', '✔ SOLVED', a + ' data-act="solved"')}
      <div class="row2">${btn(k('hint'), 'hint', `💡 Hint ${K.hint}${c.hints ? ' <span class="pill">' + c.hints + '</span>' : ''}`, a + ' data-act="hint"')}
      ${btn(k('timeup'), 'sec', '✖ Team gives up', a + ' data-act="timeup"')}</div>
      <p class="tiny">Started ${hms(c.start)}${c.hints ? ' · ' + c.hints + ' hint' + (c.hints > 1 ? 's' : '') : ''}</p>`;
  } else if (c.s === 'solved') {
    const { S } = scores(d), sc = S[team].by[pz];
    h = `<div class="result ok"><div class="big">✔ ${mmss(c.dur)}</div><div>Solved${c.src === 'puzzle' ? ' · reported by the puzzle laptop' : ''}</div>
      <div class="sub">${c.start ? hms(c.start) : '—'} → ${hms(c.solved)}${c.hints ? ' · ' + c.hints + ' hint' + (c.hints > 1 ? 's' : '') : ''}</div>
      ${me.role === 'admin' && sc && sc.rank ? `<div class="place">${ord(sc.rank)} fastest so far · ${sc.pts} pts</div>` : ''}${c.warn ? `<div class="warnl">⚠ ${esc(c.warn)}: tell the head coordinator</div>` : ''}</div>`;
  } else {
    h = `<div class="result bad"><div class="big">⏱ Time up</div><div>Not solved · ${K.unfinished} points</div>
      <div class="sub">${c.start ? 'Started ' + hms(c.start) : ''}${c.hints ? ' · ' + c.hints + ' hint' + (c.hints > 1 ? 's' : '') : ''}</div>
      ${c.warn ? `<div class="warnl">⚠ ${esc(c.warn)}</div>` : ''}<p class="tiny">Hand over the notebook page anyway.</p></div>`;
  }
  return h + undoBtn(d, team, pz);
}

/* ---------------- screens ---------------- */
function viewLogin() {
  const pick = get('pick') || {};
  const tb = t => `<button class="tpick ${pick.role === 'team' && pick.team === t ? 'sel' : ''}" data-role="team" data-team="${t}" style="--tc:${C.TEAMS[t].c};--ti:${C.TEAMS[t].ink}"><b>${t}</b><small>${sides[t] || '&nbsp;'}</small></button>`;
  const sb = s => `<button class="${pick.side === s ? 'sel' : ''}" data-side="${s}">${s === 'Boys' ? '👦' : '👧'} ${s}</button>`;
  return `<div class="hero"><div class="logo">STEM<span>QUEST</span></div><div class="tag">Round 3 · Live</div></div>
  <div class="card">
  <label>Your name</label><input id="lname" autocomplete="name" value="${esc(pick.name || '')}" placeholder="e.g. Ayaan">
  <label>Which team do you walk with?</label><div class="tgrid">${TEAMS.map(tb).join('')}</div>
  ${pick.role === 'team' && pick.team ? `<label>Is ${pick.team} a boys’ or girls’ team?</label><div class="sides" style="--tc:${C.TEAMS[pick.team].c}">${sb('Boys')}${sb('Girls')}</div>
  <p class="note">The route is set by the head coordinator.</p>` : ''}
  <div class="roles"><button data-role="hall" class="${pick.role === 'hall' ? 'sel' : ''}">🏛 Seminar Hall 2<small>hostage crossword · all teams</small></button>
  <button data-role="admin" class="${pick.role === 'admin' ? 'sel' : ''}">⭐ Head coordinator<small>board · scores · setup</small></button></div>
  <div style="display:${pick.role === 'admin' || pick.needPin ? 'block' : 'none'}"><label>${pick.role === 'admin' ? 'Admin code' : 'Volunteer PIN'}</label><input id="lpin" type="password" inputmode="numeric" autocomplete="off"></div>
  <button class="btn go" id="lgo">Start</button>
  <p class="note">Do this once on good Wi-Fi before the event. It also checks your phone’s clock.</p>
  <p class="note" id="lerr" style="color:var(--bad)"></p></div>
  <p class="note center"><a href="#" data-files>📁 Puzzle files</a> &nbsp;·&nbsp; <a href="#" data-wipe>🧹 Clear this phone</a></p>`;
}
function bindLogin() {
  const pick = get('pick') || {};
  $$('[data-role]').forEach(b => b.onclick = () => { if (pick.team !== (b.dataset.team || '')) pick.side = sides[b.dataset.team] || ''; pick.role = b.dataset.role; pick.team = b.dataset.team || ''; pick.name = $('#lname').value; put('pick', pick); render(true); });
  $$('[data-side]').forEach(b => b.onclick = () => { pick.side = b.dataset.side; pick.name = $('#lname').value; put('pick', pick); render(true); });
  if (!bindLogin.asked) { bindLogin.asked = 1; api('GET', '/api/side').then(r => { sides = r.side || {}; put('sides', sides); if (!pick.side && sides[pick.team]) pick.side = sides[pick.team], put('pick', pick); render(true); }).catch(() => { }); }
  $('#lgo').onclick = async () => {
    const name = $('#lname').value.trim(), pin = $('#lpin').value.trim(), err = $('#lerr');
    if (!name) return err.textContent = 'Enter your name.';
    if (!pick.role) return err.textContent = 'Choose your team, the hall, or head coordinator.';
    if (pick.role === 'team' && !pick.side) return err.textContent = 'Choose Boys or Girls for ' + pick.team + '.';
    err.textContent = 'Checking…';
    try {
      const r = await api('POST', '/api/login', {}, pin);
      if (pick.role === 'admin' && r.role !== 'admin') return err.textContent = 'Wrong admin code.';
      me = { name, role: pick.role, team: pick.role === 'team' ? pick.team : '', side: pick.role === 'team' ? pick.side : '', pin };
      if (me.role === 'team') put('sidePending', true);
      put('me', me); pick.name = name; put('pick', pick);
      await measureClock();
      if (get('epochSeen') !== epoch) forgetSession();
      put('epochSeen', epoch);
      tab = null; save(); toast('Clock checked · phone is ' + Math.abs(clock.off / 1000).toFixed(1) + ' s ' + (clock.off > 0 ? 'slow' : 'fast'));
      render(true); sync();
    } catch (e) {
      if (e.status === 401 && !pick.needPin) { pick.needPin = true; put('pick', pick); render(true); return $('#lerr').textContent = 'This site needs a volunteer PIN. Ask the head coordinator.'; }
      err.textContent = e.status === 401 ? 'Wrong PIN.' : e.status ? 'Server: ' + e.message : 'No connection. Move to better Wi-Fi and try again.';
    }
  };
}

// teams whose timer is running at a venue (so another team must wait outside: venues are never shared)
const busyAt = (d, venue, except) => !venue ? [] : TEAMS.filter(t => t !== except).flatMap(t => CFG().puzzles.filter(p => !p.hall && p.venue === venue)
  .map(p => ({ t, c: d.cell(t, p.id) })).filter(x => ['running', 'extra'].includes(x.c.s)).map(x => ({ t, start: x.c.start })));
function viewTeam(d) {
  const team = me.team, T = C.TEAMS[team], order = orderOf(team);
  if (!sideOf(team)) return `<div class="tband" style="--tc:${T.c};--ti:${T.ink}"><b>${team}</b><span>&nbsp;</span></div>
    <div class="card" style="margin-top:12px"><label style="margin-top:0">Is ${team} a boys’ or girls’ team?</label><div class="sides" style="--tc:${T.c}"><button data-myside="Boys">👦 Boys</button><button data-myside="Girls">👧 Girls</button></div>
    </div>`;
  if (!order.length) return `<div class="card">No route is set for ${team}. Ask the head coordinator.</div>`;
  const firstOpen = order.find(p => !FINAL.has(d.cell(team, p).s));
  const running = order.find(p => ['running', 'extra'].includes(d.cell(team, p).s));
  let cur = sel[team] && CFG().puzzles.some(p => p.id === sel[team]) ? sel[team] : (running || firstOpen || order[order.length - 1]);
  if (running && cur !== running && !FINAL.has(d.cell(team, cur).s) && d.cell(team, cur).s === 'none') cur = running;
  const idx = order.indexOf(cur), P = PZ(cur), c = d.cell(team, cur);
  const steps = order.map((p, i) => { const s = d.cell(team, p).s; return `<button class="step ${p === cur ? 'on' : ''} s-${s}" data-sel="${p}"><i>${ICO[s] || i + 1}</i><span>${esc(PZ(p).venue || PZ(p).name)}</span><small>${esc(PZ(p).name)}</small></button>`; }).join('');
  const nxt = order.slice(idx + 1).find(p => !FINAL.has(d.cell(team, p).s)) || (idx < 0 ? firstOpen : null);
  const busy = nxt ? busyAt(d, PZ(nxt).venue, team) : [];
  const wait = busy.length ? `<div class="card busy"><b>⛔ Wait outside ${esc(PZ(nxt).venue)}</b><br>${busy.map(b => `<span class="dot" style="background:${C.TEAMS[b.t].c}"></span>${b.t}${sideOf(b.t) ? ' (' + sideOf(b.t) + ')' : ''} is still inside · up to ${mmssUp(END() - (now() - b.start))} left`).join('<br>')}<br><small>Go in only when they have left.</small></div>` : '';
  const after = FINAL.has(c.s) ? (nxt ? `${wait}<button class="btn next" data-sel="${nxt}">Next: ${esc(PZ(nxt).venue)} · ${esc(PZ(nxt).name)} →</button>`
    : `<div class="card center doneall">🏁 All puzzles done.<br><small>Walk the team back to Seminar Hall 2.</small></div>`) : '';
  const others = CFG().puzzles.filter(p => !p.hall && !order.includes(p.id));
  return `<div class="tband" style="--tc:${T.c};--ti:${T.ink}"><b>${team}</b><span>${sideOf(team)} · ${order.filter(p => FINAL.has(d.cell(team, p).s)).length} of ${order.length} done</span></div>
  ${sideWarn(sideOf(team)) ? `<p class="warnl center">⚠ ${sideWarn(sideOf(team))}: tell the head coordinator</p>` : ''}
  <p class="note center steplbl">Tap the puzzle the team is at</p><div class="steps">${steps}</div>
  <div class="card pz" style="--tc:${T.c}">
    <div class="pzh"><small>${idx >= 0 ? 'Puzzle ' + (idx + 1) + ' of ' + order.length : 'Extra puzzle'} · ${esc(P.venue)}</small><h1>${esc(P.name)}</h1></div>
    ${control(d, team, cur)}
  </div>${after}
  ${others.length ? `<details class="other"><summary>Team went to a different puzzle?</summary><div class="chips">${others.map(p => `<button class="mini" data-sel="${p.id}">${esc(p.venue)} · ${esc(p.name)}</button>`).join('')}</div></details>` : ''}`;
}
function viewHall(d) {
  const hp = hallPuzzles();
  if (!hp.length) return `<div class="card">No Seminar Hall puzzle is set up. Ask the head coordinator.</div>`;
  return hp.map(p => { const idle = TEAMS.filter(t => d.cell(t, p.id).s === 'none'); return `<h2>${esc(p.venue)} · ${esc(p.name)}</h2>
  ${idle.length > 1 ? btn('all|' + p.id, 'go', `▶ Start all ${idle.length} teams now`, `data-all="${p.id}"`) : ''}<div class="hgrid" style="margin-top:10px">${TEAMS.map(t => {
    const T = C.TEAMS[t], s = d.cell(t, p.id).s;
    return `<div class="card hcard s-${s}" style="--tc:${T.c}"><div class="hct"><span class="dot" style="background:${T.c}"></span><b>${t}</b><small>${sideOf(t)}</small></div>${control(d, t, p.id, true)}</div>`;
  }).join('')}</div>`; }).join('');
}
function cellHtml(c, sc) {
  const pts = sc && sc.pts != null ? `<em>${sc.pts}</em>` : '';
  if (c.s === 'solved') return `<td class="c-solved">✔ ${mmss(c.dur)}${pts}${c.hints ? '<i>💡' + c.hints + '</i>' : ''}</td>`;
  if (c.s === 'running' || c.s === 'extra') return `<td class="c-${c.s}"><span data-since="${c.start}">${mmss(now() - c.start)}</span>${c.hints ? '<i>💡' + c.hints + '</i>' : ''}</td>`;
  if (UNFIN.has(c.s)) return `<td class="c-timeup">✖${pts}${c.hints ? '<i>💡' + c.hints + '</i>' : ''}</td>`;
  return `<td class="c-none">·</td>`;
}
function viewBoard(d) {
  const P = CFG().puzzles, { S } = scores(d), admin = me.role === 'admin';
  const live = TEAMS.map(t => { const p = P.find(p => ['running', 'extra'].includes(d.cell(t, p.id).s)); return p ? { t, p, c: d.cell(t, p.id) } : null; }).filter(Boolean);
  return `<h2>Running now</h2>${live.length ? `<div class="live">${live.map(({ t, p, c }) => `<div class="lv ${c.s}" style="--tc:${C.TEAMS[t].c}"><b>${t}</b><span>${esc(p.name)}</span><strong data-since="${c.start}">${mmss(now() - c.start)}</strong></div>`).join('')}</div>` : '<p class="note">No timer running.</p>'}
  <h2>Board</h2><div class="card scroll"><table class="board"><tr><th></th>${P.map(p => `<th>${esc(p.name)}<small>${esc(p.venue)}</small></th>`).join('')}${admin ? '<th>Total</th>' : ''}</tr>
  ${TEAMS.map(t => `<tr><td class="tn"><span class="dot" style="background:${C.TEAMS[t].c}"></span>${t}<small class="dim" style="display:block;font-weight:600;font-size:11px;margin-left:18px">${sideOf(t)}</small></td>${P.map(p => cellHtml(d.cell(t, p.id), admin ? S[t].by[p.id] : null)).join('')}${admin ? `<td class="total">${S[t].total}</td>` : ''}</tr>`).join('')}</table>
  <p class="note">✔ solved (time) · ⏱ running · ✖ not solved · 💡 hints${admin ? ' · small number = points' : ''}</p></div>
  ${admin ? `<button class="btn sec" id="bigscreen">📺 Big screen (projector)</button>` : ''}`;
}
function viewScores(d) {
  const K = CFG(), P = K.puzzles, { S, per, ranked: order } = scores(d);
  const medal = ['🥇', '🥈', '🥉', ''];
  return `<h2>Round 3 · live standings</h2><div class="podium">${order.map((t, i) => `<div class="pod" style="--tc:${C.TEAMS[t].c}"><span>${medal[i] || ord(i + 1)}</span><b>${t}</b><strong>${S[t].total}</strong></div>`).join('')}</div>
  <div class="card scroll"><table><tr><th></th>${P.map(p => `<th>${esc(p.name)}</th>`).join('')}<th>Hints</th><th>Total</th></tr>
  ${order.map(t => `<tr><td class="tn"><span class="dot" style="background:${C.TEAMS[t].c}"></span>${t}</td>${P.map(p => { const x = S[t].by[p.id]; return `<td>${!x ? '<span class="dim">—</span>' : x.live ? '⏱' : x.pts + (x.rank ? `<small> ${ord(x.rank)}</small>` : '')}</td>`; }).join('')}<td>${S[t].hintPts}</td><td class="total">${S[t].total}</td></tr>`).join('')}</table>
  ${order.filter(t => S[t].warn.length).map(t => `<p class="note" style="color:var(--am)">⚠ ${t}: ${esc(S[t].warn.join(' · '))} → fix in Records</p>`).join('')}
  <p class="note">Each puzzle: solved teams ranked by time ${K.rankBy === 'side' ? '(boys and girls separately)' : 'across all teams'} → ${K.points.join(' / ')}${K.extraPenalty ? ' (−' + K.extraPenalty + ' if in extra time)' : ''}. Not solved → ${K.unfinished}. Not played → —. Hint ${K.hint} each${K.freeHints ? ' after ' + K.freeHints + ' free per puzzle' : ''}. ${K.tieSec ? 'Within ' + K.tieSec + ' s = same place.' : ''} Equal totals: ${{ 'solved,time': 'more solved, then less time', time: 'less total time', 'hints,time': 'fewer hints, then less time', none: 'shared' }[K.tiebreak]}. ${P.some(p => (p.mult ?? 1) !== 1) ? 'Multipliers: ' + P.filter(p => (p.mult ?? 1) !== 1).map(p => esc(p.name) + ' ×' + (p.mult ?? 1)).join(', ') + '.' : ''}</p>
  <div class="row2"><button class="btn sec" id="csvS">⬇ Scores CSV</button><button class="btn sec" id="csvE">⬇ All records CSV</button></div></div>
  <h2>Per puzzle</h2>${P.map(p => `<div class="card mini-card"><b>${esc(p.name)}</b> <small class="dim">${esc(p.venue)}</small><div class="rk">${per[p.id].map((t, i) => `<span style="--tc:${C.TEAMS[t].c}">${ord(S[t].by[p.id].rank)} ${t} · ${mmss(S[t].by[p.id].dur)}</span>`).join('') || '<small class="dim">no solves yet</small>'}</div></div>`).join('')}`;
}
function viewSetup() {
  const K = draft || JSON.parse(JSON.stringify(CFG())); draft = K;
  const opts = (v, list, ven) => list.map(p => `<option value="${p.id}" ${p.id === v ? 'selected' : ''}>${ven && p.venue ? esc(p.venue) + ' · ' : ''}${esc(p.name)}</option>`).join('');
  return `<h2>Puzzles</h2><div class="card">${K.puzzles.map((p, i) => `<div class="prow">
    <input data-f="name" data-i="${i}" value="${esc(p.name)}" placeholder="Puzzle name"><input data-f="venue" data-i="${i}" value="${esc(p.venue)}" placeholder="Venue"><label class="ck">×<input type="number" step="0.5" min="0" data-f="mult" data-i="${i}" value="${p.mult ?? 1}" style="width:56px;padding:8px"></label>
    <label class="ck"><input type="checkbox" data-f="hall" data-i="${i}" ${p.hall ? 'checked' : ''}> SH2 phone</label><button class="mini" data-delp="${i}">✖</button></div>`).join('')}
    <button class="mini" id="addp">+ Add puzzle</button>
    <p class="note">× = points multiplier for that puzzle (1 normal, 2 double, 0 not scored). “SH2 phone” = recorded by the Seminar Hall phone for all 4 teams (the hostage crossword).</p></div>
  <h2>Teams</h2><div class="card">${TEAMS.map(t => `<div class="orow"><span class="dot" style="background:${C.TEAMS[t].c}"></span><b>${t}</b>
    <div class="sides sm" style="--tc:${C.TEAMS[t].c}">${['Boys', 'Girls'].map(s => `<button class="${sides[t] === s ? 'sel' : ''}" data-aside="${t}|${s}">${s}</button>`).join('')}</div>
    ${sides[t] ? '' : '<small class="dim">not chosen yet</small>'}</div>`).join('')}
    ${['Boys', 'Girls'].map(sideWarn).filter(Boolean).map(w => `<p class="warnl">⚠ ${w}</p>`).join('')}
    <p class="note">The team’s volunteer chooses this at login. A change here applies at once.</p></div>
  <h2>Routes (puzzle 1 → 2 → 3 → 4)</h2><div class="card">${TEAMS.map(t => `<div class="orow"><span class="dot" style="background:${C.TEAMS[t].c}"></span><b>${t}</b>
    ${(K.routes[t] ||= []).map((id, j) => `<select data-rt="${t}" data-j="${j}">${opts(id, K.puzzles.filter(p => !p.hall), true)}</select>`).join('')}
    <button class="mini" data-radd="${t}">+</button>${K.routes[t].length ? `<button class="mini" data-rdel="${t}">−</button>` : ''}</div>`).join('')}
    ${routeWarn(K).map(w => `<p class="warnl">⚠ ${w}</p>`).join('')}
    <p class="note">Each team’s volunteer sees this order. They can still tap a different puzzle if the team goes elsewhere.</p></div>
  <h2>Timer</h2><div class="card"><div class="grid3">
    <label>Main time (min)<input type="number" data-r="limitMin" value="${K.limitMin}"></label>
    <label>Extra time (min)<input type="number" data-r="extraMin" value="${K.extraMin}"></label>
    <label>Grace after time up (s)<input type="number" data-r="graceSec" value="${K.graceSec}"></label></div>
    <label class="ck" style="margin-top:12px"><input type="checkbox" data-r="showBoard" ${K.showBoard ? 'checked' : ''}> Team and SH2 phones can see the live board</label>
    <p class="note">Off by default: teams carry these phones, and the imposter’s Shadow-card solve would show on the board.</p></div>
  <h2>Scoring</h2><div class="card"><div class="grid3">
    <label>Points by place (1st, 2nd, …)<input data-r="points" value="${K.points.join(', ')}"></label>
    <label>Rank solves<select data-r="rankBy"><option value="all" ${K.rankBy === 'all' ? 'selected' : ''}>across all teams</option><option value="side" ${K.rankBy === 'side' ? 'selected' : ''}>boys and girls separately</option></select></label>
    <label>Same place if within (s)<input type="number" data-r="tieSec" value="${K.tieSec}"></label>
    <label>Solved in extra time: minus<input type="number" data-r="extraPenalty" value="${K.extraPenalty}"></label>
    <label>Not solved (points)<input type="number" data-r="unfinished" value="${K.unfinished}"></label>
    <label>Each hint (points)<input type="number" data-r="hint" value="${K.hint}"></label>
    <label>Free hints per puzzle<input type="number" data-r="freeHints" value="${K.freeHints}"></label>
    <label>Equal totals: order by<select data-r="tiebreak">${[['solved,time', 'more solved, then less time'], ['time', 'less total time'], ['hints,time', 'fewer hints, then less time'], ['none', 'share the place']].map(([v, l]) => `<option value="${v}" ${K.tiebreak === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="note">Example now: fastest solve ${K.points[0]}, ${K.points.length > 1 ? 'next ' + K.points.slice(1).join(', ') + ', ' : ''}not solved ${K.unfinished}, hint ${K.hint}${K.freeHints ? ' after ' + K.freeHints + ' free' : ''}${K.extraPenalty ? ', solved in extra time −' + K.extraPenalty : ''}.</p></div>
  <div class="row2"><button class="btn go" id="savecfg">Save for every phone</button><button class="btn sec" id="undocfg">Discard changes</button></div>
  <p class="note">Records are kept per puzzle, so renaming a puzzle or changing a route never loses times already recorded.</p>`;
}
function viewLog(d) {
  const rows = d.list.filter(e => e.type !== 'msg').slice().reverse().slice(0, 400), k = id => 'void|' + id;
  return `<h2>Add a correction</h2><div class="card">
  <div class="row2"><select id="cteam">${TEAMS.map(t => `<option>${t}</option>`).join('')}</select><select id="cpz">${CFG().puzzles.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
  <div class="row2" style="margin-top:8px"><select id="ctype"><option value="start">start</option><option value="solved">solved</option><option value="timeup">ended, not solved</option><option value="hint">hint</option></select><input id="ctime" type="time" step="1"></div>
  <button class="btn sec" id="cadd">Add (marked as admin correction)</button>
  <p class="note">To remove a wrong record, tap ✖ next to it. Nothing is ever deleted: it is crossed out and kept.</p></div>
  <h2>All records (newest first)</h2><div class="card scroll"><table class="log"><tr><th>Time</th><th>What</th><th>Team</th><th>Puzzle</th><th>By</th><th></th></tr>
  ${rows.map(e => `<tr class="${d.dead.has(e.id) ? 'void' : ''}"><td>${hms(e.t)}</td><td>${e.type}${e.src ? ' <small>(' + esc(e.src) + ')</small>' : ''}${e.local ? ' ⏳' : ''}${d.ignored.has(e.id) ? ' <small style="color:var(--bad)">not counted: no START</small>' : ''}</td><td>${esc(e.team || '')}</td><td>${e.team ? esc(PZ(pzOf(e)).name) : ''}</td><td>${esc(e.by)}</td>
    <td>${['undo', 'void'].includes(e.type) || d.dead.has(e.id) ? '' : `<button class="mini ${armed === k(e.id) ? 'armed' : ''}" data-void="${e.id}">${armed === k(e.id) ? 'sure?' : '✖'}</button>`}</td></tr>`).join('') || '<tr><td colspan="6">No records yet</td></tr>'}</table></div>
  <h2>Clear and restart</h2><div class="card">
    <label style="margin-top:0">Clear timers (they can start again)</label>
    <div class="row2"><select id="clteam"><option value="">All teams</option>${TEAMS.map(t => `<option ${clSel.t === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <select id="clpz"><option value="">All puzzles</option>${CFG().puzzles.map(p => `<option value="${p.id}" ${clSel.p === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    <button class="btn sec ${armed === 'clr' ? 'armed' : ''}" id="clr">${armed === 'clr' ? 'Tap again to clear' : '⟲ Clear these timers'}</button>
    <p class="note">Their records are crossed out (still listed below), so the timer, hints and points start fresh.</p>
    <div class="row2"><button class="btn sec ${armed === 'clm' ? 'armed' : ''}" id="clm">${armed === 'clm' ? 'Tap again' : '✉ Clear messages'}</button>
    <button class="btn sec ${armed === 'cls' ? 'armed' : ''}" id="cls">${armed === 'cls' ? 'Tap again' : '👦👧 Clear Boys/Girls'}</button></div>
    <button class="btn sec ${armed === 'clc' ? 'armed' : ''}" id="clc">${armed === 'clc' ? 'Tap again to reset' : '⚙ Reset settings to the defaults'}</button>
    <p class="note">Settings = puzzles, routes, timer and scoring.</p>
    <button class="btn warn" id="reset">Wipe all records (after the rehearsal)</button><p class="note">Starts a fresh session on every phone. Settings and Boys/Girls are kept.</p>
    <button class="btn warn" id="fullreset" style="background:linear-gradient(180deg,#8a0303,#4d0207)">☠ Full restart: everything</button>
    <p class="note">Records, messages, Boys/Girls and settings. Every other phone wipes itself and logs out. Needs the wipe code.</p></div>`;
}
// ✎ Fix: volunteers correct their own records (team phone: its team; Seminar Hall 2 phone: the hall puzzle). Nothing is deleted:
// a wrong record is crossed out and stays visible, and every fix carries the volunteer's name.
const mineRec = e => e && e.team && (me.role === 'team' ? e.team === me.team : me.role === 'hall' ? !!PZ(pzOf(e)).hall : true);
function viewFix(d) {
  // ✎ Edit table: one row per team and puzzle. What is typed here REPLACES that row's records when you tap Save.
  const pairs = me.role === 'team' ? (orderOf(me.team).length ? orderOf(me.team) : roundPuzzles().map(p => p.id)).map(p => [me.team, p])
    : me.role === 'hall' ? hallPuzzles().flatMap(p => TEAMS.map(t => [t, p.id]))
    : TEAMS.flatMap(t => CFG().puzzles.map(p => [t, p.id]));
  const why = (c, t, p) => {
    const n = d.list.filter(e => d.ignored.has(e.id) && e.team === t && pzOf(e) === p && !d.dead.has(e.id)).length;
    const s = { none: 'not started', running: '⏱ running ' + mmss(c.el), extra: '⏱ extra time ' + mmss(c.el), timeup: '✖ ended, not solved',
      over: '✖ time over (START tapped, no SOLVED)', late: '✖ SOLVED tapped after time up' }[c.s]
      || '✔ solved in ' + mmss(c.dur) + (c.src === 'puzzle' ? ' (laptop)' : c.src === 'fix' || c.src === 'admin' ? ' (edited)' : '');
    return s + (c.warn ? ' · ⚠ ' + c.warn : '') + (c.hints ? ' · ' + c.hints + ' hint' + (c.hints > 1 ? 's' : '') : '') + (n ? ' · ' + n + ' laptop solve not counted' : '');
  };
  const inp = (row, k, v, type = 'time') => `<input data-row="${row}" data-k="${k}" type="${type}" ${type === 'time' ? 'step="1"' : 'min="0" max="20" inputmode="numeric"'} value="${esc(edits[row]?.[k] ?? v)}">`;
  const hintAt = c => c.hintT.length ? c.hints : '';
  return `<h2>Edit table</h2><p class="note" style="margin-top:0">Change any time or the hint count, then <b>Save</b>: that row becomes exactly what you typed. <b>Clear</b> empties the row (the timer can start again). Old records are crossed out, never deleted, and every edit shows your name.</p>
  ${pairs.map(([t, p]) => { const c = d.cell(t, p), row = t + '|' + p, T = C.TEAMS[t], dirty = !!edits[row];
    return `<div class="card erow" style="margin-bottom:10px;border-left:5px solid ${T.c}">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${esc(t)} · ${esc(PZ(p).name)}</b><small class="dim">${esc(PZ(p).venue || '')}</small></div>
    <div class="note" style="margin:3px 0 8px">${esc(why(c, t, p))}</div>
    <div class="egrid"><label>Start${inp(row, 's', c.start != null ? hms(c.start) : '')}</label><label>Solved${inp(row, 'v', c.solved != null ? hms(c.solved) : '')}</label>
    <label>Ended (not solved)${inp(row, 'e', c.timeup != null ? hms(c.timeup) : '')}</label><label>Hints${inp(row, 'h', hintAt(c), 'number')}</label></div>
    <div class="row2" style="margin-top:8px"><button class="btn ${dirty ? 'go' : 'sec'} ${armed === 'esave|' + row ? 'armed' : ''}" data-esave="${row}">${armed === 'esave|' + row ? 'Tap again to save' : dirty ? '💾 Save changes' : '💾 Save'}</button>
    <button class="btn sec ${armed === 'eclr|' + row ? 'armed' : ''}" data-eclear="${row}">${armed === 'eclr|' + row ? 'Tap again to clear' : '⟲ Clear row'}</button></div></div>`; }).join('')}
  <h2>${me.role === 'team' ? esc(me.team) + ' records' : me.role === 'hall' ? 'Seminar Hall 2 records' : 'All records'} (newest first)</h2>${recTable(d)}`;
}
function recTable(d) {
  const rows = d.list.filter(e => e.type !== 'msg' && (mineRec(e) || (['void', 'undo'].includes(e.type) && mineRec(known[e.ref])))).slice().reverse().slice(0, 200), k = id => 'void|' + id;
  return `<div class="card scroll"><table class="log"><tr><th>Time</th><th>What</th><th>Team</th><th>Puzzle</th><th>By</th><th></th></tr>
  ${rows.map(e => { const r = ['void', 'undo'].includes(e.type) ? known[e.ref] : null; return `<tr class="${d.dead.has(e.id) ? 'void' : ''}"><td>${hms(e.t)}</td><td>${e.type === 'void' ? 'crossed out' : e.type}${e.src ? ' <small>(' + esc(e.src) + ')</small>' : ''}${e.local ? ' ⏳' : ''}${d.ignored.has(e.id) ? ' <small style="color:var(--bad)">not counted: no START</small>' : ''}</td><td>${esc((r || e).team || '')}</td><td>${esc(PZ(pzOf(r || e)).name)}</td><td>${esc(e.by)}</td>
    <td>${['undo', 'void'].includes(e.type) || d.dead.has(e.id) ? '' : `<button class="mini ${armed === k(e.id) ? 'armed' : ''}" data-void="${e.id}">${armed === k(e.id) ? 'sure?' : '✖'}</button>`}</td></tr>`; }).join('') || '<tr><td colspan="6">No records yet</td></tr>'}</table></div>`;
}
function viewDevices() {
  const list = [...devices].sort((a, b) => (a.room || '').localeCompare(b.room || ''));
  return `<h2>Phones and laptops</h2><div class="card scroll"><table><tr><th>Who</th><th>With</th><th>Last seen</th><th>Waiting</th><th>Clock</th></tr>
  ${list.map(v => `<tr><td class="tn">${esc(v.by)}</td><td>${C.TEAMS[v.room] ? `<span class="dot" style="background:${C.TEAMS[v.room].c}"></span>` : ''}${esc(v.room || v.role)}</td><td style="color:${Date.now() - v.seen > 120e3 ? 'var(--bad)' : 'inherit'}">${ago(v.seen)}</td><td>${v.pending ? '⏳ ' + v.pending : '✓'}</td><td>${(v.off / 1000).toFixed(1)} s</td></tr>`).join('') || '<tr><td colspan="5">Nobody yet</td></tr>'}</table>
  <p class="note">“Waiting” = taps saved on that phone but not uploaded yet. “Clock” = how far that phone’s clock was off (already corrected).</p></div>`;
}
function viewMsgs(d) {
  const admin = me.role === 'admin';
  const list = d.msgs.filter(m => admin || m.to === 'all' || m.dev === dev).slice().reverse();
  return `<h2>${admin ? 'Message everyone' : 'Message the head coordinator'}</h2>
  <div class="card"><textarea id="mtext" rows="2" placeholder="${admin ? 'e.g. All teams: walk now' : 'e.g. Morse buzzer not working'}"></textarea><button class="btn go" id="msend">Send</button>
  <p class="note">Urgent things (Code Red, the offer chain): call or WhatsApp. This is for records.</p></div>
  <h2>Messages</h2>${list.map(m => `<div class="msg ${m.to === 'all' ? 'all' : 'admin'}"><small>${hms(m.t)} · ${esc(m.by)}${m.room ? ' · ' + esc(m.room) : ''} → ${m.to === 'all' ? 'everyone' : 'head coordinator'}${m.local ? ' · ⏳ not sent yet' : ''}</small>${esc(m.text)}</div>`).join('') || '<p class="note">No messages yet.</p>'}`;
}

function viewScreen(d) {
  const P = CFG().puzzles, { S } = scores(d), pts = me.role === 'admin' && !/nopoints/.test(location.hash);
  const order = pts ? scores(d).ranked : TEAMS;
  return `<div class="scr"><div class="scrh"><div class="logo">STEM<span>QUEST</span></div><div class="tag">Round 3 · Now you see me, now you don’t</div><div class="scrc" id="clock">${hms(now())}</div></div>
  <table class="sboard"><tr><th></th>${P.map(p => `<th>${esc(p.name)}<small>${esc(p.venue)}</small></th>`).join('')}${pts ? '<th>Points</th>' : ''}</tr>
  ${order.map((t, i) => `<tr style="--tc:${C.TEAMS[t].c}"><td class="stn">${pts ? `<span class="pos">${i + 1}</span>` : ''}${t}</td>${P.map(p => cellHtml(d.cell(t, p.id), pts ? S[t].by[p.id] : null)).join('')}${pts ? `<td class="total">${S[t].total}</td>` : ''}</tr>`).join('')}</table>
  </div><a href="#" id="exitscr" class="exitscr">✕ Exit big screen</a>`;
}

/* ---------------- render ---------------- */
let deferred = false;
function render(force) {
  const ae = document.activeElement;
  if (!force && ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) && $('#view').contains(ae)) { deferred = true; return; }
  deferred = false;
  document.body.dataset.mode = me ? me.role : 'login';
  if (!me) { $('#hdr').innerHTML = ''; $('#nav').innerHTML = ''; $('#view').innerHTML = viewLogin(); bindLogin(); bindCommon(); return; }
  const d = derive();
  const tabs = me.role === 'admin' ? [['board', '▦', 'Board'], ['scores', '🏆', 'Scores'], ['setup', '⚙', 'Setup'], ['fix', '✎', 'Edit'], ['log', '☰', 'Records'], ['devices', '📱', 'Phones'], ['msgs', '✉', 'Msgs']]
    : [['main', '⏱', me.role === 'hall' ? 'SH2' : 'Timer'], ...(CFG().showBoard ? [['board', '▦', 'Board']] : []), ['fix', '✎', 'Edit'], ['msgs', '✉', 'Msgs']];
  if (!tab || !tabs.some(t => t[0] === tab)) tab = tabs[0][0];
  const st = queue.length ? `<span class="chip wait">⏳ ${queue.length}</span>` : online ? '<span class="chip ok">● Live</span>' : '<span class="chip off">○ Offline</span>';
  const where = me.role === 'admin' ? 'Head coordinator' : me.role === 'hall' ? 'Seminar Hall 2' : me.team + ' team';
  const tc = me.role === 'team' ? C.TEAMS[me.team].c : 'var(--acc)';
  $('#hdr').innerHTML = `<span class="mark" style="background:${tc}"></span><div class="who"><b>${esc(where)}</b><small>${esc(me.name)} · synced ${ago(lastOk)}${lastErr ? ' · ' + esc(lastErr) : ''}</small></div>
    <a href="#" data-files class="hbtn" title="Puzzle files">📁</a><span id="clock">${hms(now())}</span>${st}<a href="#" data-wipe class="hbtn" title="Clear this phone (old scores or timers stuck)">🧹</a><a href="#" id="logout" class="swbtn" title="Log out / change team">Switch</a>`;
  $('#nav').innerHTML = tabs.map(([k, i, l]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}"><i>${i}</i>${l}</button>`).join('');
  document.body.classList.toggle('screen', location.hash.startsWith('#screen'));
  if (location.hash.startsWith('#screen')) { $('#view').innerHTML = viewScreen(d); paintRings(); fitScreen(); $('#exitscr').onclick = e => { e.preventDefault(); location.hash = ''; document.exitFullscreen?.().catch(() => { }); render(true); }; return; }
  const V = { main: me.role === 'hall' ? viewHall : viewTeam, board: viewBoard, msgs: viewMsgs, scores: viewScores, setup: viewSetup, log: viewLog, devices: viewDevices, fix: viewFix };
  $('#view').innerHTML = V[tab](d);
  paintRings();
  bind(d); bindCommon();
  banner(d);
}
// Big screen is laid out for a projector: on a smaller screen (a phone) shrink the whole board to fit, never wider than the screen
function fitScreen() {
  const s = $('.scr'); if (!s) return;
  const de = document.documentElement; let z = 1; s.style.zoom = '';
  for (let i = 0; i < 6; i++) { const over = Math.max(de.scrollWidth, s.scrollWidth * z) / de.clientWidth; if (over <= 1.005) break; z = Math.max(0.25, z / over * 0.98); s.style.zoom = String(z); }
}
addEventListener('resize', () => { if (location.hash.startsWith('#screen')) fitScreen(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && location.hash.startsWith('#screen')) { location.hash = ''; render(true); } });
function bindCommon() {
  $$('[data-files]').forEach(a => a.onclick = e => { e.preventDefault(); location.href = 'files.html'; });
}
function arm(key) { armed = key; render(true); setTimeout(() => { if (armed === key) { armed = null; render(); } }, 3000); }
function bind(d) {
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; armed = null; if (tab !== 'setup') draft = null; render(true); scrollTo(0, 0); });
  $('#logout').onclick = e => { e.preventDefault(); if (queue.length) return toast('Wait: ' + queue.length + ' taps not uploaded yet'); if (confirm('Log out of this phone? (to change team or role)')) { me = null; put('me', null); render(true); } };
  $$('[data-sel]').forEach(b => b.onclick = () => { sel[me.team] = b.dataset.sel; armed = null; save(); render(true); scrollTo(0, 0); });
  $$('[data-myside]').forEach(b => b.onclick = () => { me.side = b.dataset.myside; put('me', me); put('sidePending', true); render(true); sync(); });
  $$('[data-act]').forEach(b => b.onclick = () => {
    const { act, team, pz, key } = b.dataset;
    if (b.dataset.confirm && armed !== key) return arm(key);
    armed = null;
    const c = d.cell(team, pz);
    if (act === 'start' && c.s !== 'none') return toast('Already started');
    if (act === 'solved' && !['running', 'extra'].includes(c.s) && !(c.s === 'over' && now() - c.start < END() + GRACE())) return toast('Time is already up');
    if (me.role === 'team') sel[team] = pz;
    record(act, { team, pz });
    toast({ start: '▶ Timer started', solved: '✔ Solved', hint: '💡 Hint recorded (' + CFG().hint + ')', timeup: '✖ Ended, not solved' }[act] + ' · ' + hms(now()));
  });
  $$('[data-all]').forEach(b => b.onclick = () => {
    const pz = b.dataset.all, key = b.dataset.key; if (armed !== key) return arm(key); armed = null;
    const t = Math.round(now()), idle = TEAMS.filter(x => d.cell(x, pz).s === 'none');
    idle.forEach(team => record('start', { team, pz }, t)); toast('▶ ' + idle.join(', ') + ' started · ' + hms(t));
  });
  $$('[data-undo]').forEach(b => b.onclick = () => { record('undo', { ref: b.dataset.undo }); toast('Undone'); });
  const ms = $('#msend');
  if (ms) ms.onclick = () => { const t = $('#mtext').value.trim(); if (!t) return; record('msg', { text: t, to: me.role === 'admin' ? 'all' : 'admin', room: me.team || (me.role === 'hall' ? 'SH2' : undefined) }); $('#mtext').value = ''; $('#mtext').blur(); toast('Message queued'); render(true); };
  $$('[data-void]').forEach(b => b.onclick = () => { const key = 'void|' + b.dataset.void; if (armed !== key) return arm(key); armed = null; record('void', { ref: b.dataset.void }); toast('Crossed out'); });
  const ca = $('#cadd');
  if (ca) ca.onclick = () => {
    const tv = $('#ctime').value; if (!tv) return toast('Enter the time from the paper slip');
    const [h, m, s] = tv.split(':').map(Number), dt = new Date(now()); dt.setHours(h, m, s || 0, 0);
    record($('#ctype').value, { team: $('#cteam').value, pz: $('#cpz').value, src: me.role === 'admin' ? 'admin' : 'fix' }, dt.getTime());
    toast('Correction added');
  };
  const voidMany = ids => { if (!ids.length) return 0; ids.forEach(ref => { const e = { id: uid(), type: 'void', ref, t: Math.round(now()), dev, by: me.name, ep: epoch }; queue.push(e); known[e.id] = { ...e, local: 1 }; }); save(); render(true); sync(); return ids.length; };
  const live = f => derive().list.filter(e => !derive().dead.has(e.id) && f(e)).map(e => e.id);
  // ✎ Edit table
  const forget = row => { edits = Object.fromEntries(Object.entries(edits).filter(([k]) => k !== row)); };
  $$('[data-row]').forEach(i => i.oninput = () => { (edits[i.dataset.row] ||= {})[i.dataset.k] = i.value; });
  const rowIds = (t, p) => live(e => e.team === t && pzOf(e) === p && ['start', 'solved', 'hint', 'timeup'].includes(e.type));
  const val = (row, k) => edits[row]?.[k] ?? $(`[data-row="${row}"][data-k="${k}"]`)?.value ?? '';
  const at = v => { if (!v) return null; const [h, m, s] = v.split(':').map(Number); const dt = new Date(now()); dt.setHours(h, m, s || 0, 0); return dt.getTime(); };
  $$('[data-esave]').forEach(b => b.onclick = () => {
    const row = b.dataset.esave, [t, p] = row.split('|');
    const st = at(val(row, 's')), so = at(val(row, 'v')), en = at(val(row, 'e')), hn = Math.max(0, Math.min(20, parseInt(val(row, 'h'), 10) || 0));
    if (st != null && so != null && so < st) return toast('Solved is before Start: check the times');
    if (st != null && en != null && en < st) return toast('Ended is before Start: check the times');
    if (so != null && en != null) return toast('Fill Solved OR Ended, not both');
    two('esave|' + row, () => {
      const src = me.role === 'admin' ? 'admin' : 'fix', base = { team: t, pz: p, src };
      voidMany(rowIds(t, p));
      if (st != null) record('start', base, st);
      if (so != null) record('solved', base, so);
      if (en != null) record('timeup', base, en);
      const h0 = st ?? so ?? en ?? now();
      for (let i = 0; i < hn; i++) record('hint', base, Math.min(h0 + 1000 * (i + 1), so ?? Infinity));
      forget(row); render(true); toast(t + ' · ' + PZ(p).name + ' saved');
    });
  });
  $$('[data-eclear]').forEach(b => b.onclick = () => { const row = b.dataset.eclear, [t, p] = row.split('|');
    two('eclr|' + row, () => { const n = voidMany(rowIds(t, p)); forget(row); render(true); toast(n ? t + ' · ' + PZ(p).name + ' cleared' : 'Nothing to clear'); }); });
  const two = (key, fn) => { if (armed !== key) return arm(key); armed = null; fn(); };
  const clr = $('#clr');
  if (clr) { $('#clteam').onchange = e => { clSel.t = e.target.value; armed = null; }; $('#clpz').onchange = e => { clSel.p = e.target.value; armed = null; }; }
  if (clr) clr.onclick = () => { const t = me.role === 'admin' ? clSel.t : $('#clteam').value, p = me.role === 'admin' ? clSel.p : $('#clpz').value; if (me.role !== 'admin' && (!t || !p)) return; two('clr', () => { const n = voidMany(live(e => e.team && ['start', 'solved', 'hint', 'timeup'].includes(e.type) && (!t || e.team === t) && (!p || pzOf(e) === p))); toast(n ? 'Cleared ' + n + ' records · ' + (t || 'all teams') + ' · ' + (p ? PZ(p).name : 'all puzzles') : 'Nothing to clear'); }); };
  const clm = $('#clm');
  if (clm) clm.onclick = () => two('clm', () => { const n = voidMany(live(e => e.type === 'msg')); toast(n ? 'Cleared ' + n + ' messages' : 'No messages'); });
  const clearSides = async () => { sides = (await api('POST', '/api/side', { clearAll: true })).side; save(); };
  const clearCfg = async () => { await api('POST', '/api/config', { reset: true }); cfg = null; draft = null; save(); };
  const cls = $('#cls');
  if (cls) cls.onclick = () => two('cls', async () => { try { await clearSides(); toast('Boys/Girls cleared · team phones ask again'); render(true); } catch (e) { toast('Not cleared: ' + e.message); } });
  const clc = $('#clc');
  if (clc) clc.onclick = () => two('clc', async () => { try { await clearCfg(); toast('Settings back to the defaults'); render(true); } catch (e) { toast('Not reset: ' + e.message); } });
  const fr = $('#fullreset');
  if (fr) fr.onclick = async () => {
    const code = prompt('Full restart: wipes records, messages, Boys/Girls and settings, and wipes and logs out every other phone (phones that are off do it when they reconnect). Enter the wipe code to confirm.');
    if (code == null || code === '') return;
    try { const r = await api('POST', '/api/reset', { confirm: 'RESET', full: true, code: code.trim() }); await clearSides(); await clearCfg(); epoch = r.epoch; forgetSession(); queue = []; put('epochSeen', epoch); fullSeen = r.full; put('fullSeen', r.full); sides = {}; save(); toast('Everything restarted · every other phone wipes itself and logs out'); sync(); }
    catch (e) { toast('Could not restart: ' + e.message); }
  };
  const rs = $('#reset');
  if (rs) rs.onclick = async () => {
    if (prompt('This wipes every record for everyone. Type RESET to confirm.') !== 'RESET') return;
    try { const r = await api('POST', '/api/reset', { confirm: 'RESET' }); epoch = r.epoch; forgetSession(); queue = []; put('epochSeen', epoch); save(); toast('All records wiped'); sync(); }
    catch (e) { toast('Could not wipe: ' + e.message); }
  };
  const bs = $('#bigscreen'); if (bs) bs.onclick = () => { location.hash = 'screen'; render(true); document.documentElement.requestFullscreen?.().catch(() => { }); };
  const csv = (name, rows) => { const s = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + s], { type: 'text/csv' })); a.download = name; a.click(); };
  const cs = $('#csvS');
  if (cs) cs.onclick = () => { const { S } = scores(d), P = CFG().puzzles; csv('stemquest_round3_scores.csv', [['Team', ...P.flatMap(p => [p.name + ' time', p.name + ' points']), 'Hints', 'Hint points', 'Total'], ...TEAMS.map(t => [t, ...P.flatMap(p => { const c = d.cell(t, p.id), x = S[t].by[p.id]; return [c.s === 'solved' ? mmss(c.dur) : c.s, x ? x.pts ?? '' : '']; }), S[t].hints, S[t].hintPts, S[t].total])]); };
  const ce = $('#csvE');
  if (ce) ce.onclick = () => csv('stemquest_round3_records.csv', [['Time', 'Type', 'Team', 'Puzzle', 'By', 'Source', 'Crossed out', 'Text', 'Id'], ...d.list.map(e => [hms(e.t), e.type, e.team, e.team ? PZ(pzOf(e)).name : '', e.by, e.src, d.dead.has(e.id) ? 'yes' : '', e.text, e.id])]);
  bindSetup();
  $$('#view input,#view textarea,#view select').forEach(el => el.addEventListener('blur', () => setTimeout(() => { if (deferred) render(); }, 50)));
}
const eachRoute = (K, f) => TEAMS.forEach(t => K.routes[t] = f(K.routes[t] || []));
// route problems: a puzzle missed or repeated, or two teams at the same venue at the same step
function routeWarn(K) {
  const rp = K.puzzles.filter(p => !p.hall), w = [], n = Math.max(0, ...TEAMS.map(t => (K.routes[t] || []).length));
  for (const t of TEAMS) { const r = K.routes[t] || [], miss = rp.filter(p => !r.includes(p.id)), dup = r.filter((x, i) => r.indexOf(x) !== i);
    if (miss.length) w.push(t + ' misses ' + miss.map(p => p.name).join(', '));
    if (dup.length) w.push(t + ' repeats ' + [...new Set(dup)].map(id => K.puzzles.find(p => p.id === id)?.name || id).join(', ')); }
  for (let j = 0; j < n; j++) { const at = {}; for (const t of TEAMS) { const v = K.puzzles.find(p => p.id === (K.routes[t] || [])[j])?.venue; if (v) (at[v] ||= []).push(t); }
    for (const v in at) if (at[v].length > 1) w.push('Step ' + (j + 1) + ': ' + at[v].join(' and ') + ' both at ' + v); }
  return w;
}
function bindSetup() {
  if (tab !== 'setup' || !draft) return;
  const K = draft, slug = s => (s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'puzzle').slice(0, 20);
  $$('[data-f]').forEach(el => el.oninput = el.onchange = () => { const p = K.puzzles[el.dataset.i]; if (el.type === 'checkbox') { p.hall = el.checked; eachRoute(K, r => r.filter(id => !K.puzzles.find(x => x.id === id)?.hall)); render(true); } else p[el.dataset.f] = el.dataset.f === 'mult' ? Number(el.value) : el.value; });
  $$('[data-delp]').forEach(b => b.onclick = () => { const p = K.puzzles[b.dataset.delp]; if (!confirm('Remove “' + p.name + '”? Its records are kept.')) return; K.puzzles.splice(b.dataset.delp, 1); eachRoute(K, r => r.filter(id => id !== p.id)); render(true); });
  $('#addp').onclick = () => { const name = prompt('Puzzle name'); if (!name) return; let id = slug(name), n = 2; while (K.puzzles.some(p => p.id === id)) id = slug(name).slice(0, 17) + '-' + n++; K.puzzles.push({ id, name, venue: '' }); render(true); };
  const R = t => (K.routes[t] ||= []);
  $$('[data-rt]').forEach(s => s.onchange = () => { R(s.dataset.rt)[s.dataset.j] = s.value; render(true); });
  $$('[data-radd]').forEach(b => b.onclick = () => { const r = R(b.dataset.radd), rp = K.puzzles.filter(p => !p.hall); if (!rp.length) return; r.push(rp.find(p => !r.includes(p.id))?.id || rp[0].id); render(true); });
  $$('[data-rdel]').forEach(b => b.onclick = () => { R(b.dataset.rdel).pop(); render(true); });
  $$('[data-aside]').forEach(b => b.onclick = async () => {
    const [t, s] = b.dataset.aside.split('|'), side = sides[t] === s ? '' : s;
    try { sides = (await api('POST', '/api/side', { team: t, side })).side; save(); toast(t + ': ' + (side || 'not chosen')); render(true); }
    catch (e) { toast(e.status ? 'Not saved: ' + e.message : 'No connection: not saved'); }
  });
  $$('[data-r]').forEach(el => el.oninput = el.onchange = () => { const f = el.dataset.r; K[f] = f === 'points' ? el.value.split(/[ ,]+/).filter(Boolean).map(Number) : el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Number(el.value); });
  $('#undocfg').onclick = () => { draft = null; render(true); };
  $('#savecfg').onclick = async () => {
    if (!Array.isArray(K.points) || !K.points.length || K.points.length > 8 || K.points.some(isNaN)) return toast('Points by place: give 1 to 8 numbers, e.g. 15, 12, 10, 7');
    try { const r = await api('POST', '/api/config', { cfg: K }); cfg = r.cfg; draft = null; save(); toast('Saved · phones update within seconds'); render(true); }
    catch (e) { toast(e.status ? 'Not saved: ' + e.message : 'No connection: not saved'); }
  };
}
function banner(d) {
  const want = me.role === 'admin' ? m => m.to !== 'all' : m => m.to === 'all';
  const m = d.msgs.filter(want).filter(m => m.t > seenMsg && m.dev !== dev).pop(), el = $('#banner');
  if (!m) { el.style.display = 'none'; return; }
  if (el.dataset.id !== m.id) { navigator.vibrate?.([200, 100, 200]); el.dataset.id = m.id; }
  el.innerHTML = `<small>${hms(m.t)} · ${esc(m.by)}${m.room ? ' · ' + esc(m.room) : ''} · tap to close</small>${esc(m.text)}`;
  el.style.display = 'block';
  el.onclick = () => { seenMsg = m.t; save(); el.style.display = 'none'; };
}
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400); }

// alarm when main time ends and when extra time ends (team phones and SH2)
function alarm(kind) {
  navigator.vibrate?.(kind === 'over' ? [400, 150, 400, 150, 400] : [250, 120, 250]);
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = kind === 'over' ? 520 : 880; o.connect(g); g.connect(a.destination); g.gain.value = .15; o.start(); o.stop(a.currentTime + (kind === 'over' ? 1.2 : .5)); } catch { }
  toast(kind === 'over' ? '⏱ TIME UP · stop the team' : '⏳ 10 minutes gone · extra time started');
}
function checkAlarms() {
  if (!me || me.role === 'admin') return;
  const d = derive(), teams = me.role === 'team' ? [me.team] : TEAMS, pz = me.role === 'team' ? orderOf(me.team) : hallPuzzles().map(p => p.id);
  for (const t of teams) for (const p of pz) {
    const c = d.cell(t, p); if (c.start == null || c.s === 'solved' || c.s === 'timeup') continue;
    const el = now() - c.start, k = t + '|' + p + '|' + c.start;
    if (el >= LIM() && el < LIM() + 15e3 && !beeped[k + 'x']) { beeped[k + 'x'] = 1; alarm('extra'); }
    if (el >= END() && el < END() + 15e3 && !beeped[k + 'o']) { beeped[k + 'o'] = 1; alarm('over'); }
  }
  put('beeped', beeped);
}

// live timers and clock without a full re-render
setInterval(() => {
  if (!me) return;
  const c = $('#clock'); if (c) c.textContent = hms(now());
  const changed = paintRings();
  checkAlarms();
  if (changed || $('.undo')) render();
}, 1000);
// keep the screen awake while a timer is on screen (where supported)
let lock = null;
async function wake() { try { if (me && !document.hidden && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } } catch { } }
document.addEventListener('visibilitychange', wake); document.addEventListener('click', wake, { once: true });

render(true);
if (me) sync();
