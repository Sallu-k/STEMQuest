'use strict';
/* STEMQUEST Live: offline-first records for volunteers.
   Every tap is saved on the phone at once (with a corrected time) and uploaded when there is signal. */
const C = window.SQ, TEAMS = Object.keys(C.TEAMS);
const $ = s => document.querySelector(s);
const get = k => { try { return JSON.parse(localStorage.getItem('sqo.' + k)); } catch { return null; } };
const put = (k, v) => localStorage.setItem('sqo.' + k, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = ms => { if (ms == null || isNaN(ms)) return '—'; const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const hms = t => new Date(t).toLocaleTimeString('en-GB', { hour12: false });
const ago = t => { if (!t) return 'never'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago'; };

let dev = get('dev') || uid(); put('dev', dev);
let me = get('me');                       // {name, role:'room'|'hall'|'admin', room, pin}
let clock = get('clock') || { off: 0, rtt: 9e9, at: 0 };
let queue = get('queue') || [];           // taps not yet accepted by the server
let known = get('known') || {};           // every event we know of, by id
let next = get('next') || 0, epoch = get('epoch') ?? 0, lastOk = get('lastOk') || 0, seenMsg = get('seenMsg') || 0;
let online = false, devices = [], tab = null, sel = get('sel') || {}, armed = null, lastErr = '';
const now = () => Date.now() + clock.off;
const save = () => { put('queue', queue); put('known', known); put('next', next); put('clock', clock); put('epoch', epoch); put('lastOk', lastOk); put('sel', sel); put('seenMsg', seenMsg); };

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
  for (let i = 0; i < 5; i++) { const t0 = Date.now(); const r = await api('GET', '/api/time'); tick(r.now, t0, Date.now()); epoch = r.epoch; }
}

let busy = false, lastBeat = 0, timer = null, soon = false;
async function sync() {
  if (busy || !me) return;
  busy = true;
  try {
    if (queue.length || Date.now() - lastBeat > 30e3) {
      const batch = queue.slice(0, 100), t0 = Date.now();
      const r = await api('POST', '/api/events', { events: batch, device: { id: dev, by: me.name, role: me.role, room: me.room || '', off: Math.round(clock.off), pending: queue.length - batch.length } });
      tick(r.now, t0, Date.now()); lastBeat = Date.now();
      const done = new Set([...r.ok, ...r.bad.map(b => b.id)]);
      r.bad.forEach(b => { delete known[b.id]; toast('Not saved: ' + b.err); });
      queue = queue.filter(e => !done.has(e.id));
    }
    const t0 = Date.now(), g = await api('GET', '/api/events?after=' + next);
    tick(g.now, t0, Date.now());
    if (g.reset || g.epoch !== epoch) {           // admin wiped the rehearsal data: start again from a clean slate
      const fresh = g.epoch !== epoch;
      epoch = g.epoch; put('epochSeen', epoch);
      queue = queue.filter(e => e.ep === epoch);
      known = {}; queue.forEach(e => known[e.id] = { ...e, local: 1 });
      if (fresh && !g.reset) { next = 0; online = true; soon = true; return; }   // re-read everything on the next round
    }
    g.events.forEach(e => known[e.id] = e);
    next = g.next; if (g.devices) devices = g.devices;
    online = true; lastOk = Date.now(); lastErr = '';
  } catch (e) {
    online = false; lastErr = e.status === 401 ? 'PIN changed: log out and in again' : (e.status === 503 ? e.message : '');
  } finally {
    busy = false; save(); render();
    clearTimeout(timer); timer = setTimeout(sync, soon ? 300 : online ? (queue.length ? 1500 : 5000) : 8000); soon = false;
  }
}
addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

function record(type, extra = {}, t) {
  const e = { id: uid(), type, t: Math.round(t ?? now()), dev, by: me.name, ep: epoch, ...extra };
  queue.push(e); known[e.id] = { ...e, local: 1 };
  save(); render(); navigator.vibrate?.(40); sync();
  return e;
}

/* ---------------- what the records mean ---------------- */
function derive() {
  const list = Object.values(known).sort((a, b) => a.t - b.t), dead = new Set();
  for (const e of list) {
    if (e.type === 'void') dead.add(e.ref);
    if (e.type === 'undo') { const r = known[e.ref]; if (r && r.dev === e.dev && e.t - r.t <= C.UNDO_MS + 5e3) dead.add(e.ref); }
  }
  const cells = {};
  const cell = (t, r) => cells[t + '|' + r] ||= { team: t, room: r, start: null, solved: null, timeup: null, hints: 0, release: 0, src: '' };
  for (const e of list) {
    if (dead.has(e.id) || !e.team || !e.room) continue;
    const c = cell(e.team, e.room);
    if (e.type === 'start' && c.start == null) c.start = e.t;
    if (e.type === 'solved' && c.solved == null) { c.solved = e.t; c.src = e.src || 'keeper'; }
    if (e.type === 'timeup' && c.timeup == null) c.timeup = e.t;
    if (e.type === 'hint') c.hints++;
    if (e.type === 'release') c.release++;
  }
  for (const c of Object.values(cells)) {
    if (c.solved != null && (c.timeup == null || c.solved <= c.timeup)) { c.status = 'solved'; c.dur = c.start != null ? c.solved - c.start : null; }
    else if (c.timeup != null) c.status = 'timeup';
    else if (c.start != null) c.status = 'running';
    else c.status = 'none';
  }
  const msgs = list.filter(e => e.type === 'msg' && !dead.has(e.id));
  return { list, dead, msgs, cell: (t, r) => cells[t + '|' + r] || { team: t, room: r, status: 'none', hints: 0, release: 0 } };
}
function scores(d) {
  const P = C.POINTS, S = {};
  TEAMS.forEach(t => S[t] = { puzzles: 0, speed: 0, witness: 0, wspeed: 0, hints: 0, total: 0, warn: [] });
  const rank = (room, pts, field) => TEAMS.map(t => d.cell(t, room)).filter(c => c.status === 'solved' && c.dur != null)
    .sort((a, b) => a.dur - b.dur).forEach((c, i) => S[c.team][field] += pts[i] || 0);
  for (const r of C.PUZZLE_ROOMS) {
    TEAMS.forEach(t => { const c = d.cell(t, r); if (c.status === 'solved') { S[t].puzzles += P.puzzle; if (c.dur == null) S[t].warn.push(r + ': no start time'); } });
    rank(r, P.speed, 'speed');
  }
  TEAMS.forEach(t => { const c = d.cell(t, 'HALL'); if (c.status === 'solved') { S[t].witness += P.witness; if (c.dur == null) S[t].warn.push('Witness: no start time'); } });
  rank('HALL', P.witnessSpeed, 'wspeed');
  TEAMS.forEach(t => {
    S[t].hints = [...C.PUZZLE_ROOMS, 'HALL'].reduce((n, r) => n + d.cell(t, r).hints, 0);
    S[t].total = S[t].puzzles + S[t].speed + S[t].witness + S[t].wspeed + S[t].hints * P.hint;
  });
  return S;
}
const roomOrder = room => room === 'HALL' ? TEAMS : [...TEAMS].sort((a, b) => C.ROT[a].indexOf(room) - C.ROT[b].indexOf(room));
const limitOf = room => room === 'HALL' ? C.HALL_LIMIT_MS : C.LIMIT_MS;

/* ---------------- screens ---------------- */
function viewLogin() {
  const roles = [...C.PUZZLE_ROOMS.map(r => ['room', r, C.ROOMS[r].name]), ['hall', 'HALL', 'Hall · Witness Page'], ['admin', '', 'Head coordinator']];
  const pick = get('pick') || {};
  return `<div class="card" style="margin-top:10px"><h2 style="margin-top:0">STEMQUEST · Live records</h2>
  <label>Your name</label><input id="lname" autocomplete="name" value="${esc(pick.name || '')}" placeholder="e.g. Ayaan">
  <label>Where are you?</label><div class="roles">${roles.map(([ro, rm, nm]) => `<button data-role="${ro}" data-room="${rm}" class="${pick.role === ro && (pick.room || '') === rm ? 'sel' : ''}">${esc(nm)}</button>`).join('')}</div>
  <div style="display:${pick.role === 'admin' || pick.needPin ? 'block' : 'none'}"><label>${pick.role === 'admin' ? 'Admin code' : 'Volunteer PIN'}</label><input id="lpin" type="password" inputmode="numeric" autocomplete="off"></div>
  <button class="btn go" id="lgo">Start</button>
  <p class="note">Do this once on good Wi-Fi before the event. It also checks your phone’s clock.</p>
  <p class="note" id="lerr" style="color:var(--bad)"></p></div>`;
}
function bindLogin() {
  const pick = get('pick') || {};
  document.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { pick.role = b.dataset.role; pick.room = b.dataset.room; pick.name = $('#lname').value; put('pick', pick); render(true); });
  $('#lgo').onclick = async () => {
    const name = $('#lname').value.trim(), pin = $('#lpin').value.trim(), err = $('#lerr');
    if (!name) return err.textContent = 'Enter your name.';
    if (!pick.role) return err.textContent = 'Choose where you are.';
    err.textContent = 'Checking…';
    try {
      const r = await api('POST', '/api/login', {}, pin);
      if (pick.role === 'admin' && r.role !== 'admin') return err.textContent = 'Wrong admin code.';
      me = { name, role: pick.role, room: pick.role === 'admin' ? '' : pick.room, pin };
      put('me', me); pick.name = name; put('pick', pick);
      await measureClock();
      if (get('epochSeen') !== epoch) { known = {}; next = 0; }
      put('epochSeen', epoch);
      tab = null; save(); toast('Clock checked · phone is ' + Math.abs(clock.off / 1000).toFixed(1) + ' s ' + (clock.off > 0 ? 'slow' : 'fast'));
      render(true); sync();
    } catch (e) {
      if (e.status === 401 && !pick.needPin) { pick.needPin = true; put('pick', pick); render(true); return $('#lerr').textContent = 'This site needs a volunteer PIN. Ask the head coordinator.'; }
      err.textContent = e.status === 401 ? 'Wrong PIN.' : e.status ? 'Server: ' + e.message : 'No connection. Move to better Wi-Fi and try again.';
    }
  };
}

function teamCard(d, team, room) {
  const c = d.cell(team, room), T = C.TEAMS[team], lim = limitOf(room);
  const slot = room === 'HALL' ? T.side : 'Slot ' + (C.ROT[team].indexOf(room) + 1) + ' · ' + T.side;
  const k = a => team + '|' + room + '|' + a;
  const b = (a, cls, label, confirm) => `<button class="btn ${armed === k(a) ? 'armed' : cls}" data-act="${a}" data-team="${team}" data-room="${room}"${confirm ? ' data-confirm="1"' : ''}>${armed === k(a) ? 'Tap again to confirm' : label}</button>`;
  let body = '';
  if (c.status === 'none') body = `<div class="state">Not started</div>${b('start', 'go', '▶ START · puzzle given', true)}`;
  else if (c.status === 'running') {
    const over = now() - c.start > lim;
    body = `<div class="big ${over ? 'over' : ''}" data-since="${c.start}" data-lim="${lim}">${mmss(now() - c.start)}</div>
      <div class="state">Started ${hms(c.start)} · limit ${lim / 60e3} min${c.hints ? ' · hints ' + c.hints : ''}${c.release ? ' · released ' + c.release : ''}</div>
      ${b('solved', 'ok', '✔ SOLVED', true)}
      <div class="row2">${b('hint', 'sec', '💡 Hint given' + (c.hints ? ' (' + c.hints + ')' : ''), true)}${room === 'HALL' ? b('timeup', over ? 'warn' : 'sec', '⏱ Time up', true) : b('release', 'sec', '🔓 Hostage out' + (c.release ? ' (' + c.release + ')' : ''), false)}</div>
      ${room === 'HALL' ? '' : b('timeup', over ? 'warn' : 'sec', over ? '⏱ TIME UP · over ' + lim / 60e3 + ' min' : '⏱ Time up', true)}`;
  } else if (c.status === 'solved') body = `<div class="done ok">✔ Solved in ${mmss(c.dur)}</div><div class="state">${c.start ? hms(c.start) : '—'} → ${hms(c.solved)}${c.src === 'puzzle' ? ' · reported by puzzle laptop' : ''}${c.hints ? ' · hints ' + c.hints : ''}</div>
      ${room !== 'HALL' ? `<div class="row2">${b('release', 'sec', '🔓 Hostage out' + (c.release ? ' (' + c.release + ')' : ''), false)}<div></div></div>` : ''}`;
  else body = `<div class="done bad">⏱ Time up · 0 points</div><div class="state">${c.start ? hms(c.start) : '—'} → ${hms(c.timeup)}</div>
      ${room !== 'HALL' ? `<div class="row2">${b('release', 'sec', '🔓 Hostage out' + (c.release ? ' (' + c.release + ')' : ''), false)}<div></div></div>` : ''}`;
  const mine = d.list.filter(e => e.dev === dev && e.team === team && e.room === room && e.type !== 'undo' && !d.dead.has(e.id) && now() - e.t < C.UNDO_MS).pop();
  const undo = mine ? `<button class="undo" data-undo="${mine.id}">↶ Undo “${mine.type}” (${Math.ceil((C.UNDO_MS - (now() - mine.t)) / 1000)} s)</button>` : '';
  return `<div class="card tcard" style="--tc:${T.c}"><div class="top"><span class="nm" style="color:${T.c}">${team}</span><span class="state">${slot}</span></div>${body}${undo}</div>`;
}
function viewRoom(d) {
  const room = me.role === 'hall' ? 'HALL' : me.room, R = C.ROOMS[room], order = roomOrder(room);
  const head = `<h2 style="margin-top:4px">${esc(R.name)} · ${esc(R.puzzle)}</h2>`;
  if (room === 'HALL') return head + order.map(t => teamCard(d, t, room)).join('');
  const expected = order.find(t => !['solved', 'timeup'].includes(d.cell(t, room).status)) || order[order.length - 1];
  const cur = TEAMS.includes(sel[room]) ? sel[room] : expected;
  const ico = { none: '·', running: '⏱', solved: '✔', timeup: '✖' };
  const finished = ['solved', 'timeup'].includes(d.cell(cur, room).status);
  const nextBtn = finished && expected !== cur ? `<button class="btn sec" data-sel="${expected}">Next team: ${expected} →</button>` : '';
  return head + `<div class="teams">${order.map(t => `<button class="tb ${t === cur ? 'sel' : ''} ${t}" style="background:${C.TEAMS[t].c}" data-sel="${t}">${t}<small>slot ${C.ROT[t].indexOf(room) + 1} ${ico[d.cell(t, room).status]}</small></button>`).join('')}</div>`
    + teamCard(d, cur, room) + nextBtn + `<p class="note">Teams are listed in the order they visit this room. Tap another colour only if a different team walks in.</p>`;
}
function cellHtml(c, room) {
  if (c.status === 'solved') return `<td class="c-solved">✔ ${mmss(c.dur)}${c.hints ? '<br>💡' + c.hints : ''}</td>`;
  if (c.status === 'running') return `<td class="c-running"><span data-since="${c.start}" data-lim="${limitOf(room)}">${mmss(now() - c.start)}</span>${c.hints ? '<br>💡' + c.hints : ''}</td>`;
  if (c.status === 'timeup') return `<td class="c-timeup">✖ 0</td>`;
  return `<td class="c-none">·</td>`;
}
function viewBoard(d) {
  const rooms = [...C.PUZZLE_ROOMS, 'HALL'];
  return `<h2 style="margin-top:4px">Live board</h2><div class="card scroll"><table><tr><th></th>${rooms.map(r => `<th>${r === 'HALL' ? 'Witness' : r}</th>`).join('')}</tr>
  ${TEAMS.map(t => `<tr><td class="tn"><span class="dot" style="background:${C.TEAMS[t].c}"></span>${t}</td>${rooms.map(r => cellHtml(d.cell(t, r), r)).join('')}</tr>`).join('')}</table>
  <p class="note">✔ solved (time) · ⏱ running · ✖ time up · 💡 hints. Rooms: ${C.PUZZLE_ROOMS.map(r => r + ' = ' + esc(C.ROOMS[r].puzzle)).join(' · ')}</p></div>`;
}
function viewMsgs(d) {
  const admin = me.role === 'admin';
  const list = d.msgs.filter(m => admin || m.to === 'all' || m.dev === dev).slice().reverse();
  return `<h2 style="margin-top:4px">${admin ? 'Message everyone' : 'Message the head coordinator'}</h2>
  <div class="card"><textarea id="mtext" rows="2" placeholder="${admin ? 'e.g. All rooms: walk now' : 'e.g. Morse buzzer not working'}"></textarea><button class="btn go" id="msend">Send</button>
  <p class="note">Urgent things (Code Red, the offer chain): use the phone or WhatsApp. This is for records.</p></div>
  <h2>Messages</h2>${list.map(m => `<div class="msg ${m.to === 'all' ? 'all' : 'admin'}"><small>${hms(m.t)} · ${esc(m.by)}${m.room ? ' · ' + esc(m.room) : ''} → ${m.to === 'all' ? 'everyone' : 'head coordinator'}${m.local ? ' · ⏳ not sent yet' : ''}</small>${esc(m.text)}</div>`).join('') || '<p class="note">No messages yet.</p>'}`;
}
function viewScores(d) {
  const S = scores(d), order = [...TEAMS].sort((a, b) => S[b].total - S[a].total);
  return `<h2 style="margin-top:4px">Round 3 scores (live)</h2><div class="card scroll"><table><tr><th></th><th>Puzzles</th><th>Speed</th><th>Witness</th><th>W. speed</th><th>Hints</th><th>Total</th></tr>
  ${order.map(t => `<tr><td class="tn"><span class="dot" style="background:${C.TEAMS[t].c}"></span>${t}</td><td>${S[t].puzzles}</td><td>${S[t].speed}</td><td>${S[t].witness}</td><td>${S[t].wspeed}</td><td>${S[t].hints ? '−' + S[t].hints * 3 : 0}</td><td class="total">${S[t].total}</td></tr>`).join('')}</table>
  ${order.filter(t => S[t].warn.length).map(t => `<p class="note" style="color:var(--am)">⚠ ${t}: ${S[t].warn.join(', ')} (counts as solved, no speed points)</p>`).join('')}
  <p class="note">Puzzle 10 each · speed 5/3/2/1 per room (fastest first) · Witness Page 10 + speed 5/3/2/1 · −3 per hint. Max 75.</p>
  <div class="row2"><button class="btn sec" id="csvS">⬇ Scores CSV</button><button class="btn sec" id="csvE">⬇ All records CSV</button></div></div>`;
}
function viewLog(d) {
  const rows = d.list.filter(e => e.type !== 'msg').slice().reverse().slice(0, 300);
  const k = id => 'void|' + id;
  return `<h2 style="margin-top:4px">Add a correction</h2><div class="card">
  <div class="row2"><select id="cteam">${TEAMS.map(t => `<option>${t}</option>`).join('')}</select><select id="croom">${[...C.PUZZLE_ROOMS, 'HALL'].map(r => `<option value="${r}">${r === 'HALL' ? 'Witness' : r}</option>`).join('')}</select></div>
  <div class="row2" style="margin-top:8px"><select id="ctype"><option value="start">start</option><option value="solved">solved</option><option value="timeup">time up</option><option value="hint">hint</option><option value="release">hostage out</option></select><input id="ctime" type="time" step="1"></div>
  <button class="btn sec" id="cadd">Add (marked as admin correction)</button>
  <p class="note">To remove a wrong record, tap ✖ next to it below. Nothing is ever deleted: it is crossed out and kept.</p></div>
  <h2>All records (newest first)</h2><div class="card scroll"><table class="log"><tr><th>Time</th><th>What</th><th>Team</th><th>Room</th><th>By</th><th></th></tr>
  ${rows.map(e => `<tr class="${d.dead.has(e.id) ? 'void' : ''}"><td>${hms(e.t)}</td><td>${e.type}${e.src ? ' <small>(' + esc(e.src) + ')</small>' : ''}${e.local ? ' ⏳' : ''}</td><td>${esc(e.team || '')}</td><td>${esc(e.room || '')}</td><td>${esc(e.by)}</td>
    <td>${['undo', 'void'].includes(e.type) || d.dead.has(e.id) ? '' : `<button class="mini ${armed === k(e.id) ? 'armed' : ''}" data-void="${e.id}">${armed === k(e.id) ? 'sure?' : '✖'}</button>`}</td></tr>`).join('')}</table></div>
  <h2>Danger</h2><div class="card"><button class="btn warn" id="reset">Wipe all records (after the rehearsal)</button></div>`;
}
function viewDevices() {
  const list = [...devices].sort((a, b) => (a.room || '').localeCompare(b.room || ''));
  return `<h2 style="margin-top:4px">Phones and laptops</h2><div class="card scroll"><table><tr><th>Who</th><th>Where</th><th>Last seen</th><th>Waiting</th><th>Clock</th></tr>
  ${list.map(v => `<tr><td class="tn">${esc(v.by)}</td><td>${esc(v.room || v.role)}</td><td style="color:${Date.now() - v.seen > 120e3 ? 'var(--bad)' : 'inherit'}">${ago(v.seen)}</td><td>${v.pending ? '⏳ ' + v.pending : '✓'}</td><td>${(v.off / 1000).toFixed(1)} s</td></tr>`).join('') || '<tr><td colspan="5">Nobody yet</td></tr>'}</table>
  <p class="note">“Waiting” = taps saved on that phone but not uploaded yet. “Clock” = how far that phone’s clock was off (already corrected).</p></div>`;
}

/* ---------------- render ---------------- */
let deferred = false;
function render(force) {
  const ae = document.activeElement;
  if (!force && ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) && $('#view').contains(ae)) { deferred = true; return; }
  deferred = false;
  if (!me) { $('#hdr').innerHTML = '<div class="who"><b>STEMQUEST · Live</b><small>Volunteer records</small></div>'; $('#nav').innerHTML = ''; $('#view').innerHTML = viewLogin(); bindLogin(); return; }
  const d = derive();
  const tabs = me.role === 'admin' ? [['board', '▦', 'Board'], ['scores', '🏆', 'Scores'], ['log', '☰', 'Records'], ['devices', '📱', 'Phones'], ['msgs', '✉', 'Messages']]
    : [['room', '●', me.role === 'hall' ? 'Hall' : 'My room'], ['board', '▦', 'Board'], ['msgs', '✉', 'Messages']];
  if (!tab || !tabs.some(t => t[0] === tab)) tab = tabs[0][0];
  const st = queue.length ? `<span class="chip wait">⏳ ${queue.length} waiting</span>` : online ? '<span class="chip ok">✓ Live</span>' : '<span class="chip off">Offline</span>';
  const where = me.role === 'admin' ? 'Head coordinator' : C.ROOMS[me.role === 'hall' ? 'HALL' : me.room].name;
  $('#hdr').innerHTML = `<div class="who"><b>${esc(where)}</b><small>${esc(me.name)} · synced ${ago(lastOk)}${lastErr ? ' · ' + esc(lastErr) : ''} · <a href="#" id="logout" style="color:var(--dim)">log out</a></small></div><span id="clock">${hms(now())}</span>${st}`;
  $('#nav').innerHTML = tabs.map(([k, i, l]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}"><i>${i}</i>${l}</button>`).join('');
  const V = { room: viewRoom, board: viewBoard, msgs: viewMsgs, scores: viewScores, log: viewLog, devices: viewDevices };
  $('#view').innerHTML = V[tab](d);
  bind(d);
  banner(d);
}
function bind(d) {
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; armed = null; render(true); scrollTo(0, 0); });
  $('#logout').onclick = e => { e.preventDefault(); if (queue.length) return toast('Wait: ' + queue.length + ' taps not uploaded yet'); if (confirm('Log out?')) { me = null; put('me', null); render(true); } };
  document.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { sel[me.room] = b.dataset.sel; armed = null; save(); render(true); });
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    const { act, team, room } = b.dataset, key = team + '|' + room + '|' + act;
    if (b.dataset.confirm && armed !== key) { armed = key; render(true); setTimeout(() => { if (armed === key) { armed = null; render(); } }, 3000); return; }
    armed = null; if (room !== 'HALL') sel[room] = team;   // stay on this team until the Keeper moves on
    record(act, { team, room });
    toast({ start: '▶ Started', solved: '✔ Solved', hint: '💡 Hint recorded', timeup: '⏱ Time up recorded', release: '🔓 Hostage release recorded' }[act] + ' · ' + hms(now()));
  });
  document.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => { record('undo', { ref: b.dataset.undo }); toast('Undone'); });
  const ms = $('#msend');
  if (ms) ms.onclick = () => { const t = $('#mtext').value.trim(); if (!t) return; record('msg', { text: t, to: me.role === 'admin' ? 'all' : 'admin', room: me.room || undefined }); $('#mtext').value = ''; $('#mtext').blur(); toast('Message queued'); render(true); };
  document.querySelectorAll('[data-void]').forEach(b => b.onclick = () => {
    const key = 'void|' + b.dataset.void;
    if (armed !== key) { armed = key; render(true); setTimeout(() => { if (armed === key) { armed = null; render(); } }, 3000); return; }
    armed = null; record('void', { ref: b.dataset.void }); toast('Crossed out');
  });
  const ca = $('#cadd');
  if (ca) ca.onclick = () => {
    const tv = $('#ctime').value; if (!tv) return toast('Enter the time from the paper slip');
    const [h, m, s] = tv.split(':').map(Number), dt = new Date(now()); dt.setHours(h, m, s || 0, 0);
    record($('#ctype').value, { team: $('#cteam').value, room: $('#croom').value, src: 'admin' }, dt.getTime());
    toast('Correction added'); render(true);
  };
  const rs = $('#reset');
  if (rs) rs.onclick = async () => {
    if (prompt('This wipes every record for everyone. Type RESET to confirm.') !== 'RESET') return;
    try { const r = await api('POST', '/api/reset', { confirm: 'RESET' }); epoch = r.epoch; known = {}; queue = []; next = 0; put('epochSeen', epoch); save(); toast('All records wiped'); sync(); }
    catch (e) { toast('Could not wipe: ' + e.message); }
  };
  const csv = (name, rows) => { const s = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = name; a.click(); };
  const cs = $('#csvS');
  if (cs) cs.onclick = () => { const S = scores(d); csv('stemquest_round3_scores.csv', [['Team', 'Puzzles', 'Speed', 'Witness', 'Witness speed', 'Hints used', 'Total', ...C.PUZZLE_ROOMS.map(r => r + ' time'), 'Witness time'], ...TEAMS.map(t => [t, S[t].puzzles, S[t].speed, S[t].witness, S[t].wspeed, S[t].hints, S[t].total, ...[...C.PUZZLE_ROOMS, 'HALL'].map(r => { const c = d.cell(t, r); return c.status === 'solved' ? mmss(c.dur) : c.status; })])]); };
  const ce = $('#csvE');
  if (ce) ce.onclick = () => csv('stemquest_round3_records.csv', [['Time', 'Type', 'Team', 'Room', 'By', 'Source', 'Crossed out', 'Text', 'Id'], ...d.list.map(e => [hms(e.t), e.type, e.team, e.room, e.by, e.src, d.dead.has(e.id) ? 'yes' : '', e.text, e.id])]);
  document.querySelectorAll('#view input,#view textarea,#view select').forEach(el => el.addEventListener('blur', () => setTimeout(() => { if (deferred) render(); }, 50)));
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
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }

// live timers and clock without a full re-render
setInterval(() => {
  if (!me) return;
  const c = $('#clock'); if (c) c.textContent = hms(now());
  document.querySelectorAll('[data-since]').forEach(el => { const ms = now() - Number(el.dataset.since); el.textContent = mmss(ms); el.classList.toggle('over', ms > Number(el.dataset.lim)); });
  if (document.querySelector('.undo')) { const ae = document.activeElement; if (!ae || !['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) render(); }
}, 1000);

render(true);
if (me) sync();
