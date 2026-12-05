// STEMQUEST Live: contingency test suite (54 checks: bad input, scoring edge cases, phones offline / wrong clock /
// server down, safeguards). How to run, from the ops folder:
//   PORT=3311 node dev.mjs   and   PORT=3312 VOL_PIN=4321 ADMIN_PIN=87654321 node dev.mjs
//   node ../tests/live_site_contingency.mjs <folder for screenshots>
// Needs Microsoft Edge and playwright-core (installed with the Playwright CLI).
import { createRequire } from 'module';
const require = createRequire(process.env.APPDATA.split(String.fromCharCode(92)).join('/') + '/npm/node_modules/@playwright/cli/node_modules/');
const { chromium } = require('playwright-core');
const SHOTS = process.argv[2], U = 'http://localhost:3311/', U2 = 'http://localhost:3312/';
const results = []; let group = '';
const ok = (name, pass, info = '') => { results.push({ group, name, pass: !!pass, info }); console.log((pass ? 'PASS ' : 'FAIL ') + group + ' · ' + name + (info ? '  [' + info + ']' : '')); };
const req = async (base, path, body, pin = '') => { const r = await fetch(base + path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': pin }, body: JSON.stringify(body) } : { headers: { 'x-pin': pin } }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
const post = (p, b, pin) => req(U, p, b, pin);
const epoch = async (base = U) => (await (await fetch(base + 'api/time')).json()).epoch;
let N = 0; const id = () => 'e' + (++N) + '-' + Math.random().toString(36).slice(2, 8);
const ev = async (type, team, pz, t, extra = {}) => ({ id: id(), type, team, pz, t: Math.round(t), ep: await epoch(), dev: 'test', by: 'test', ...extra });
const send = async (list, pin = '') => (await post('api/events', { events: list }, pin)).j;
const reset = async () => { await post('api/reset', { confirm: 'RESET' }, '0000'); await post('api/config', { reset: true }, '0000'); await post('api/side', { clearAll: true }, '0000'); };
const sides = async (m) => { for (const [t, s] of Object.entries(m)) await post('api/side', { team: t, side: s }); };
const M = 60e3, T0 = () => Date.now() - 30 * M;

const b = await chromium.launch({ channel: 'msedge' });
const errs = [];
const page = async (opts = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, ...opts }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept(p._dlg || '')); return p; };
const loginAdmin = async (p, base = U, pin = '0000') => { await p.goto(base); await p.fill('#lname', 'Head'); await p.click('[data-role=admin]'); await p.fill('#lpin', pin); await p.click('#lgo'); await p.waitForSelector('nav button', { timeout: 15000 }); await p.waitForTimeout(1500); };
const loginTeam = async (p, team, side, name = 'Vol') => { await p.goto(U); await p.fill('#lname', name); await p.click(`[data-team=${team}]`); await p.click(`[data-side=${side}]`); await p.click('#lgo'); await p.waitForSelector('.tband', { timeout: 15000 }); await p.waitForTimeout(1200); };
let A;
const scoresNow = async () => { await A.reload(); await A.waitForSelector('nav button'); await A.waitForTimeout(2500); await A.click('[data-tab=scores]'); await A.waitForTimeout(400);
  return A.evaluate(() => { const o = {}; document.querySelectorAll('.pod').forEach(p => o[p.querySelector('b').textContent] = Number(p.querySelector('strong').textContent)); o._order = [...document.querySelectorAll('.pod b')].map(x => x.textContent).join(','); o._warn = [...document.querySelectorAll('main .note')].map(n => n.textContent).filter(t => t.includes('⚠')).join(' | '); return o; }); };

/* ============ A. Server refuses bad or unauthorised input ============ */
group = 'A server';
await reset();
{
  const t = Date.now();
  const r = await send([{ ...(await ev('start', 'Purple', 'morse', t)) }]); ok('unknown team refused', r.bad?.length === 1, r.bad?.[0]?.err);
  const r2 = await send([await ev('start', 'Blue', 'morse', t + 3 * 864e5)]); ok('time 3 days off refused', r2.bad?.length === 1, r2.bad?.[0]?.err);
  const r3 = await send([{ ...(await ev('start', 'Blue', 'morse', t)), ep: 999 }]); ok('tap from an old session refused', r3.bad?.length === 1, r3.bad?.[0]?.err);
  const r4 = await send([{ ...(await ev('void', undefined, undefined, t)), ref: 'x' }]); ok('volunteer cannot cross out', r4.bad?.length === 1, r4.bad?.[0]?.err);
  const r5 = await send([{ ...(await ev('msg', undefined, undefined, t)), to: 'all', text: 'hi' }]); ok('volunteer cannot message everyone', r5.bad?.length === 1);
  const r6 = await send([await ev('solved', 'Blue', 'morse', t, { src: 'admin' })]); ok('volunteer cannot enter admin corrections', r6.bad?.length === 1);
  const r7 = await send([{ ...(await ev('start', 'Blue', '../../x', t)) }]); ok('bad puzzle id refused', r7.bad?.length === 1);
  const e = await ev('start', 'Blue', 'morse', t); await send([e]); await send([e]); await send([e]);
  const all = (await req(U, 'api/events?after=0')).j.events; ok('same tap sent 3 times is stored once', all.filter(x => x.id === e.id).length === 1);
  const long = await ev('msg', undefined, undefined, t, { to: 'admin', text: 'x'.repeat(5000) }); await send([long]);
  const got = (await req(U, 'api/events?after=0')).j.events.find(x => x.id === long.id); ok('very long message cut to 300 chars', got?.text?.length === 300);
  ok('settings change needs admin', (await post('api/config', { cfg: { puzzles: [{ id: 'a', name: 'A' }] } })).status === 403);
  ok('settings reset needs admin', (await post('api/config', { reset: true })).status === 403);
  ok('duplicate puzzle ids refused', (await post('api/config', { cfg: { puzzles: [{ id: 'a' }, { id: 'a' }] } }, '0000')).status === 400);
  ok('wipe needs admin', (await post('api/reset', { confirm: 'RESET' })).status === 403);
  ok('wipe needs the word RESET', (await post('api/reset', {}, '0000')).status === 400);
  ok('Boys/Girls: other values refused', (await post('api/side', { team: 'Blue', side: 'Both' })).status === 400);
  ok('Boys/Girls: volunteer cannot clear', (await post('api/side', { team: 'Blue', side: '' })).status === 400);
  ok('Boys/Girls: volunteer cannot clear all', (await post('api/side', { clearAll: true })).status === 403);
  const big = await post('api/config', { cfg: { puzzles: [{ id: 'a', name: 'A', mult: 99 }], limitMin: 999, points: [1e9], hint: -999 } }, '0000');
  ok('silly settings clamped to safe values', big.j.cfg?.limitMin === 10 && big.j.cfg?.puzzles[0].mult === 1 && big.j.cfg?.points[0] === 0 && big.j.cfg?.hint === -1, JSON.stringify({ l: big.j.cfg?.limitMin, m: big.j.cfg?.puzzles[0].mult, p: big.j.cfg?.points, h: big.j.cfg?.hint }));
  await post('api/config', { reset: true }, '0000');
  // PIN-protected server
  ok('VOL_PIN: no PIN → refused', (await req(U2, 'api/events?after=0')).status === 401);
  ok('VOL_PIN: right PIN → allowed', (await req(U2, 'api/events?after=0', null, '4321')).status === 200);
  ok('ADMIN_PIN: 0000 no longer admin', (await req(U2, 'api/reset', { confirm: 'RESET' }, '0000')).status === 403);
  const devs = (await req(U, 'api/events?after=0')).j.devices; ok('phone list hidden from volunteers', devs === undefined);
}

/* ============ B. Scoring edge cases ============ */
A = await page(); await loginAdmin(A);
group = 'B scoring';
{
  await reset(); await sides({ Blue: 'Boys', Yellow: 'Boys', Red: 'Girls', Green: 'Girls' });
  const t = T0();
  // tie in the same second → both 1st (15); third gets 10
  await send([await ev('start', 'Blue', 'morse', t), await ev('solved', 'Blue', 'morse', t + 3 * M + 200),
    await ev('start', 'Red', 'morse', t), await ev('solved', 'Red', 'morse', t + 3 * M + 400),
    await ev('start', 'Yellow', 'morse', t), await ev('solved', 'Yellow', 'morse', t + 5 * M)]);
  let s = await scoresNow(); ok('same second = same place (15, 15, then 10)', s.Blue === 15 && s.Red === 15 && s.Yellow === 10, JSON.stringify(s));

  await reset(); await sides({ Blue: 'Boys', Yellow: 'Boys', Red: 'Girls', Green: 'Girls' });
  await send([await ev('start', 'Blue', 'morse', t), await ev('solved', 'Blue', 'morse', t + 12 * M + 9000),
    await ev('start', 'Red', 'morse', t), await ev('solved', 'Red', 'morse', t + 12 * M + 15000)]);
  s = await scoresNow(); ok('solve 9 s after 12:00 counts (grace)', s.Blue === 15, JSON.stringify(s));
  ok('solve 15 s after 12:00 = not solved (5) + warning', s.Red === 5 && s._warn.includes('Red'), s._warn);

  await reset();
  await send([await ev('solved', 'Green', 'morse', t + 2 * M)]);
  s = await scoresNow(); ok('solve without a start → 0 points and a warning', s.Green === 0 && s._warn.includes('no start'), s._warn);

  await reset();
  await send([await ev('start', 'Blue', 'morse', t + 30000, { dev: 'phoneA' }), await ev('start', 'Blue', 'morse', t, { dev: 'phoneB' }), await ev('solved', 'Blue', 'morse', t + 4 * M)]);
  await A.reload(); await A.waitForTimeout(2500); await A.click('[data-tab=board]'); await A.waitForTimeout(300);
  const cell = await A.evaluate(() => document.querySelectorAll('.board tr')[1].children[[...document.querySelectorAll('.board tr')[0].children].findIndex(h => h.textContent.includes('Morse'))].innerText.replace(/\n/g, ' '));
  ok('two phones tapped START → the earlier start is used', cell.includes('04:00'), cell);

  await reset();
  await send([await ev('start', 'Blue', 'morse', t), await ev('solved', 'Blue', 'morse', t + 6 * M, { src: 'puzzle' }), await ev('solved', 'Blue', 'morse', t + 6 * M + 20000)]);
  await A.reload(); await A.waitForTimeout(2500); await A.click('[data-tab=board]'); await A.waitForTimeout(300);
  const c2 = await A.evaluate(() => document.querySelectorAll('.board tr')[1].children[[...document.querySelectorAll('.board tr')[0].children].findIndex(h => h.textContent.includes('Morse'))].innerText.replace(/\n/g, ' '));
  ok('laptop and phone both report a solve → earlier time used', c2.includes('06:00'), c2);

  await reset();
  await send([await ev('start', 'Blue', 'morse', t), await ev('timeup', 'Blue', 'morse', t + 5 * M), await ev('solved', 'Blue', 'morse', t + 6 * M)]);
  s = await scoresNow(); ok('"gives up" then SOLVED later → stays not solved (5)', s.Blue === 5, JSON.stringify(s));

  await reset();
  await send([await ev('start', 'Blue', 'morse', t), await ev('hint', 'Blue', 'morse', t + M), await ev('solved', 'Blue', 'morse', t + 4 * M), await ev('hint', 'Blue', 'morse', t + 5 * M)]);
  s = await scoresNow(); ok('hint tapped after the solve is not charged', s.Blue === 14, JSON.stringify(s));

  await reset();
  const h = []; for (let i = 0; i < 8; i++) h.push(await ev('hint', 'Blue', 'morse', t + M + i * 1000));
  await send([await ev('start', 'Blue', 'morse', t), ...h, await ev('timeup', 'Blue', 'morse', t + 9 * M)]);
  s = await scoresNow(); ok('many hints can push a team below zero (policy check)', s.Blue === -3, 'Blue = ' + s.Blue + ' → flagged for the host to decide');

  await reset();
  const st = await ev('start', 'Blue', 'morse', t), sv = await ev('solved', 'Blue', 'morse', t + 2 * M);
  await send([st, sv]); await send([{ ...(await ev('void', undefined, undefined, Date.now())), ref: sv.id }], '0000');
  s = await scoresNow(); ok('head coordinator crosses out a wrong SOLVED → points removed', !(s.Blue > 5), JSON.stringify(s));

  await reset();
  const s2 = await ev('solved', 'Blue', 'morse', t + 2 * M, { dev: 'phoneA' });
  await send([await ev('start', 'Blue', 'morse', t, { dev: 'phoneA' }), s2, { ...(await ev('undo', undefined, undefined, t + 2 * M + 60000)), ref: s2.id, dev: 'phoneA' }]);
  s = await scoresNow(); ok('undo after 60 s is ignored (limit 30 s)', s.Blue === 15, JSON.stringify(s));

  await reset();
  await send([await ev('start', 'Blue', 'morse', t), await ev('solved', 'Blue', 'morse', t + 2 * M),
    await ev('start', 'Yellow', 'morse', t), await ev('solved', 'Yellow', 'morse', t + 3 * M)]);
  s = await scoresNow(); ok('equal totals → order by puzzles solved, then time (default)', s._order.startsWith('Blue'), s._order);
}

/* ============ C. Phones in the real world ============ */
group = 'C phones';
{
  await reset();
  // C1 reload mid-timer
  const P = await page(); await loginTeam(P, 'Blue', 'Boys');
  await P.click('[data-act=start]'); ok('a single tap on START does not start', !(await P.isVisible('.ring')));
  await P.click('[data-act=start]'); await P.waitForTimeout(3500);
  const before = await P.textContent('.rt'); await P.reload(); await P.waitForSelector('.ring'); const after = await P.textContent('.rt');
  ok('page reload keeps the running timer', before && after && after <= before, before + ' → ' + after);
  // C2 offline taps survive a reload and upload later with their real times
  await P.context().setOffline(true); await P.waitForTimeout(500);
  const tHint = Date.now(); await P.click('[data-act=hint]'); await P.click('[data-act=hint]'); await P.waitForTimeout(800);
  await P.reload().catch(() => { });
  await P.context().setOffline(false); await P.waitForTimeout(9000);
  const hints = (await req(U, 'api/events?after=0')).j.events.filter(e => e.type === 'hint' && e.team === 'Blue');
  ok('tap made offline + page reloaded → uploaded later with its real time', hints.length === 1 && Math.abs(hints[0].t - tHint) < 5000, hints.map(h => ((h.rx - h.t) / 1000).toFixed(0) + ' s late').join());
  // C3 phone clock 5 minutes wrong
  const W = await page(); await W.addInitScript(() => { const o = Date.now; Date.now = () => o() + 5 * 60e3; });
  await loginTeam(W, 'Red', 'Girls'); const tReal = Date.now();
  await W.click('[data-act=start]'); await W.click('[data-act=start]'); await W.waitForTimeout(2500);
  const rs = (await req(U, 'api/events?after=0')).j.events.find(e => e.type === 'start' && e.team === 'Red');
  ok('phone clock 5 min fast → recorded time still correct', rs && Math.abs(rs.t - tReal) < 3000, rs ? ((rs.t - tReal) / 1000).toFixed(1) + ' s off' : 'none');
  // C4 two phones on the same team
  const Q = await page(); await loginTeam(Q, 'Red', 'Girls', 'Backup'); await Q.waitForTimeout(1500);
  ok('second phone for the same team shows the running timer', await Q.isVisible('.ring'));
  // C5 SOLVED refused after 12:10 on the phone
  await send([await ev('start', 'Green', 'cipher', Date.now() - 13 * M)]); await sides({ Green: 'Girls' });
  const G = await page(); await loginTeam(G, 'Green', 'Girls'); await G.waitForTimeout(1000);
  await G.click('[data-sel=cipher]').catch(() => { }); await G.waitForTimeout(500);
  ok('timer past 12:00 shows TIME UP', (await G.textContent('main')).toUpperCase().includes('TIME UP'));
  // C6 wipe while a phone holds unsent taps → refused, phone told
  await P.context().setOffline(true); await P.click('[data-act=hint]'); await P.click('[data-act=hint]'); await P.waitForTimeout(500);
  await post('api/reset', { confirm: 'RESET' }, '0000');
  await P.context().setOffline(false); await P.waitForTimeout(9000);
  const after2 = (await req(U, 'api/events?after=0')).j.events.length;
  ok('records wiped while a phone was offline → its old taps are NOT added to the new session', after2 === 0, after2 + ' events');
  // C7 server down
  const D = await page(); await loginTeam(D, 'Yellow', 'Boys');
  await D.route('**/api/**', r => r.fulfill({ status: 503, body: '{"error":"Database not connected"}' }));
  await D.click('[data-act=start]'); await D.click('[data-act=start]'); await D.waitForTimeout(9500);
  ok('server down → timer still runs on the phone', await D.isVisible('.ring'));
  ok('server down → phone shows taps waiting', (await D.textContent('.chip')).includes('⏳'), await D.textContent('.chip'));
  await D.unroute('**/api/**'); await D.waitForTimeout(9000);
  ok('server back → waiting taps upload', !(await D.textContent('.chip')).includes('⏳'), await D.textContent('.chip'));
  // C8 HTML in names and messages is shown as text
  const X = await page(); await X.goto(U); await X.fill('#lname', '<img src=x onerror=alert(1)>'); await X.click('[data-team=Blue]'); await X.click('[data-side=Boys]'); await X.click('#lgo'); await X.waitForSelector('.tband');
  await X.click('[data-tab=msgs]'); await X.fill('#mtext', '<b>bold</b><script>alert(2)</script>'); await X.click('#msend'); await X.waitForTimeout(3000);
  await A.reload(); await A.waitForTimeout(2500); await A.click('[data-tab=msgs]'); await A.waitForTimeout(400);
  ok('HTML typed in a name/message is shown as plain text', (await A.$$('main img')).length === 0 && (await A.textContent('main')).includes('<b>bold</b>'));
  // C9 three teams pick Boys
  await sides({ Blue: 'Boys', Yellow: 'Boys', Red: 'Boys' });
  const W3 = await page(); await loginTeam(W3, 'Red', 'Boys'); await W3.waitForTimeout(800);
  ok('three teams choose Boys → warning on the phone', (await W3.textContent('main')).includes('3 teams chose Boys'));
  // C10 wrong admin code
  const Z = await page(); await Z.goto(U); await Z.fill('#lname', 'X'); await Z.click('[data-role=admin]'); await Z.fill('#lpin', '1111'); await Z.click('#lgo'); await Z.waitForTimeout(1500);
  ok('wrong admin code refused', (await Z.textContent('#lerr')).includes('Wrong'));
  // C11 big screen hides points
  await A.goto(U + '#screen-nopoints'); await A.waitForTimeout(1500);
  ok('big screen without points shows no totals', (await A.$$('.total')).length === 0);
  await A.goto(U); await A.waitForTimeout(1500);
  // C12 hall: start-all skips teams already started
  await reset();
  await send([await ev('start', 'Blue', 'crossword', Date.now() - 2 * M)]);
  const H = await page(); await H.goto(U); await H.fill('#lname', 'Hall'); await H.click('[data-role=hall]'); await H.click('#lgo'); await H.waitForSelector('[data-all]'); await H.waitForTimeout(1500);
  await H.click('[data-all]'); await H.click('[data-all]'); await H.waitForTimeout(3000);
  const cs = (await req(U, 'api/events?after=0')).j.events.filter(e => e.pz === 'crossword' && e.type === 'start');
  ok('"Start all" leaves an already-running team alone', cs.filter(e => e.team === 'Blue').length === 1 && cs.length === 4, cs.map(e => e.team).join());
}

/* ============ D. Event safeguards ============ */
group = 'D safeguards';
{
  await reset(); await sides({ Blue: 'Boys', Yellow: 'Boys', Red: 'Girls', Green: 'Girls' });
  const t = Date.now() - 25 * M;
  await send([await ev('start', 'Blue', 'picture', t), await ev('solved', 'Blue', 'picture', t + 5 * M), await ev('start', 'Blue', 'cipher', t + 10 * M), await ev('solved', 'Blue', 'cipher', t + 15 * M),
    await ev('start', 'Green', 'morse', Date.now() - 2 * M)]);
  const B = await page(); await loginTeam(B, 'Blue', 'Boys'); await B.click('[data-sel=cipher]'); await B.waitForTimeout(500);
  const txt = await B.textContent('main');
  ok('next venue still occupied → "Wait outside" shows who is inside', txt.includes('Wait outside EC Lab') && txt.includes('Green'), txt.slice(txt.indexOf('Wait'), txt.indexOf('Wait') + 90));
  await B.screenshot({ path: SHOTS + '/d-busy.png' });
  await send([await ev('solved', 'Green', 'morse', Date.now())]); await B.waitForTimeout(16500);
  ok('venue empties → warning goes away by itself', !(await B.textContent('main')).includes('Wait outside'));
  ok('team phone has no Board tab by default', !(await B.$('[data-tab=board]')));
  await A.goto(U); await A.waitForTimeout(1500); await A.click('[data-tab=setup]'); await A.waitForTimeout(300);
  await A.check('[data-r=showBoard]'); await A.click('#savecfg'); await A.waitForTimeout(1000);
  await B.waitForTimeout(16500);
  ok('host turns the board on → team phones get it', !!(await B.$('[data-tab=board]')));
  const idle = await page(); await loginTeam(idle, 'Red', 'Girls'); let n = 0; idle.on('request', r => { if (r.url().includes('/api/events?')) n++; });
  await reset(); await idle.waitForTimeout(31000);
  ok('nothing running → phone checks about every 15 s (saves the free database)', n <= 3, n + ' reads in 31 s');
}
console.log('page errors:', errs);
const fs = await import('node:fs');
fs.writeFileSync(SHOTS + '/audit_results.json', JSON.stringify(results, null, 1));
console.log(`\n${results.filter(r => r.pass).length} / ${results.length} passed`);
await b.close();
