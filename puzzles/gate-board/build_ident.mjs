// Gate Identification (the teammates' build): 4 circuits, one gate each, team names gate + IC.
// Builds gate_ident_print.html (team card, Keeper card, setup + test).   node build_ident.mjs
import { writeFileSync } from 'node:fs';

const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b };
const CIRCUITS = [
  { n: 1, gate: 'AND',  ic: '7408', ins: [1, 2], out: 3 },
  { n: 2, gate: 'OR',   ic: '7432', ins: [1, 2], out: 3 },
  { n: 3, gate: 'AND',  ic: '7408', ins: [1, 2], out: 3 },
  { n: 4, gate: 'NOR',  ic: '7402', ins: [5, 6], out: 4 },
];
const CHIPS = [['7400', '2-input NAND'], ['7402', '2-input NOR'], ['7404', 'NOT (inverter)'], ['7408', '2-input AND'], ['7432', '2-input OR'], ['7486', '2-input XOR']];
const ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const TT = { '7400': F.NAND, '7402': F.NOR, '7404': a => 1 - a, '7408': F.AND, '7432': F.OR, '7486': F.XOR };
const CODE = CIRCUITS.map(c => c.ic).join(' · ');
const led = (on, s = 16) => `<i class="led ${on ? 'on' : ''}" style="width:${s}px;height:${s}px"></i>`;
const leds = arr => `<span class="leds">${arr.map(b => led(b)).join('')}</span>`;
const DOWN = CIRCUITS.map(c => F[c.gate](0, 0)), UP = CIRCUITS.map(c => F[c.gate](1, 1));

// ---------- Bonus for early finishers: the same four circuits spell the room's imposter tell ----------
// Each letter = one row of switch settings. The four lights give a pattern; the code book turns it into a letter.
let seed = 4782; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BOOK_LETTERS = shuffle('TWONEPDARKFILSHC'.split(''));            // 16 letters, one per light pattern
const BOOK = BOOK_LETTERS.map((L, n) => ({ L, bits: [3, 2, 1, 0].map(k => (n >> k) & 1) }));
const BONUS = [
  { id: 'DL-1', who: 'Red · first visit', page: 'p.44', words: ['TWO', 'TONE', 'PEN'] },
  { id: 'DL-2', who: 'Green · second visit', page: 'p.48', words: ['DARKER', 'FILE'] },
].map(b => ({ ...b, rows: b.words.join('').split('').map(L => {
  const e = BOOK.find(x => x.L === L); if (!e) throw new Error('letter not in code book: ' + L);
  return { L, bits: e.bits, set: CIRCUITS.map((c, k) => { const ok = ROWS.filter(([a, b2]) => F[c.gate](a, b2) === e.bits[k]); return ok[Math.floor(rnd() * ok.length)]; }) };
}) }));
// self-check: every row really gives its letter through the real gates
BONUS.forEach(b => b.rows.forEach(r => { const got = CIRCUITS.map((c, k) => F[c.gate](...r.set[k])).join(''); if (got !== r.bits.join('')) throw new Error('bonus row wrong'); }));
const EX = { set: [[1, 1], [0, 0], [0, 1], [0, 0]] }; EX.bits = CIRCUITS.map((c, k) => F[c.gate](...EX.set[k])); EX.L = BOOK.find(x => x.bits.join('') === EX.bits.join('')).L;
const bonusPage = b => `<section class="page bonus">
  <div class="tagid">${b.id}</div>
  <h1>Bonus · Mirza’s Light Code</h1><div class="sub">STEMQUEST · Round 3 · Digital Lab · for teams that finish early</div>
  <div class="quote">“You found my four chips. Use them once more: my lights spell something I saw the helper carry.” <span style="font-size:14px">— R.M.</span></div>
  <h2>How</h2>
  <ol class="steps"><li>Each row gives the two switches (A B) for circuits 1 to 4.</li>
  <li>Work out each light with the chip you found for that circuit (or set the switches on the board and look). Write <b>1</b> = on, <b>0</b> = off.</li>
  <li>Find the four lights in the code book. That is the letter.</li></ol>
  <p style="margin:2px 0 6px"><b>Example:</b> ${EX.set.map(s => s.join(' ')).join(' &nbsp;·&nbsp; ')} &nbsp;→&nbsp; lights ${leds(EX.bits)} = ${EX.bits.join('')} &nbsp;→&nbsp; <b>${EX.L}</b></p>
  <div class="bgrid"><table class="brow"><tr><th>#</th>${CIRCUITS.map(c => `<th>Circuit ${c.n}<br><span>A B</span></th>`).join('')}<th>Lights<br><span>1 2 3 4</span></th><th>Letter</th></tr>
  ${b.rows.map((r, i) => `<tr><td>${i + 1}</td>${r.set.map(s => `<td>${s.join(' ')}</td>`).join('')}<td class="blank"></td><td class="blank"></td></tr>`).join('')}</table>
  <table class="book"><tr><th colspan="2">Code book</th></tr>${BOOK.map(e => `<tr><td>${leds(e.bits)} <small>${e.bits.join('')}</small></td><td><b>${e.L}</b></td></tr>`).join('')}</table></div>
  <h2>Mirza saw the helper carry</h2>
  <div class="ans">${(() => { let i = 0; return b.words.map(w => `<span class="word">${w.split('').map(() => `<i>${++i}</i>`).join('')}</span>`).join(''); })()}</div>
  <div class="foot">STEMQUEST Team</div>
</section>`;

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Gate Identification · STEMQUEST</title>
<style>
@page{size:A4;margin:14mm}
body{font:14px/1.45 system-ui,Segoe UI,sans-serif;color:#1c1416;margin:0;background:#eee}
.page{background:#fff;width:182mm;margin:10px auto;padding:10mm;box-sizing:border-box;page-break-after:always;position:relative}
.page:last-of-type{page-break-after:auto}
@media print{body{background:#fff}.page{margin:0;width:auto;padding:0}.secret{top:0!important;right:0!important}}
h1{font:800 26px system-ui;letter-spacing:.08em;margin:0;text-transform:uppercase}
.sub{color:#7a6a6e;letter-spacing:.16em;font-size:11px;text-transform:uppercase;margin:2px 0 12px}
h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#b3122e;margin:16px 0 8px}
.quote{font:italic 17px Georgia,serif;border-left:4px solid #b3122e;padding:6px 14px;margin:8px 0 12px;background:#faf5f3}
.leds{display:inline-flex;gap:5px;vertical-align:middle}.led{border-radius:50%;border:2px solid #333;display:inline-block;vertical-align:middle}
.led.on{background:#e8202f;border-color:#8a0c18;box-shadow:0 0 6px #e8202f99}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px 9px;text-align:left;vertical-align:middle}
th{background:#f4f0ee;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.circ{border:2px solid #333;border-radius:10px;padding:10px}
.circ h3{margin:0 0 6px;font-size:15px}.circ table td,.circ table th{text-align:center;padding:4px}
.circ td.blank{width:40%}
.line{display:flex;gap:8px;margin-top:8px;font-weight:700}.line span{flex:1;border-bottom:2px solid #333;height:26px}
.code{font:800 30px ui-monospace,Consolas,monospace;letter-spacing:.1em;text-align:center;border:3px solid #1f8a4c;border-radius:12px;padding:10px;margin:8px 0;color:#1f6b3d}
.hint{border:2px dashed #b3122e;border-radius:10px;padding:9px 14px;margin:6px 0;font-size:15px}
.secret{position:absolute;top:10mm;right:10mm;background:#b3122e;color:#fff;font-weight:800;padding:4px 10px;border-radius:6px;font-size:12px;letter-spacing:.1em}
ul,ol{margin:4px 0;padding-left:20px}li{margin:3px 0}
small{color:#7a6a6e}.foot{margin-top:14px;text-align:center;color:#999;font-size:11px}
.tt td,.tt th{text-align:center;padding:4px 6px}.tt th span{font-weight:400;text-transform:none;letter-spacing:0;font-size:11px}.tt td{font:700 16px ui-monospace,Consolas,monospace}
.steps{margin:4px 0 8px;padding-left:22px}.steps li{margin:3px 0}
.team h2{margin:10px 0 5px}.team .quote{margin:6px 0 8px;font-size:16px}.team .circ{padding:7px 9px}.team .circ table td,.team .circ table th{padding:2px 4px}.team .line{margin-top:5px}.team .grid{gap:9px}.team .slots span{height:38px}
.bonus h2{margin:10px 0 5px}.bonus .quote{margin:6px 0 8px;font-size:16px}
.tagid{position:absolute;top:10mm;right:10mm;border:2px solid #333;border-radius:6px;padding:2px 8px;font:800 12px ui-monospace,Consolas,monospace}
@media print{.tagid{top:0!important;right:0!important}}
.bgrid{display:grid;grid-template-columns:1fr 150px;gap:12px;align-items:start}
.brow td,.brow th{text-align:center;padding:3px 4px}.brow td{font:700 15px ui-monospace,Consolas,monospace}.brow th span{font-weight:400;text-transform:none;letter-spacing:0}.brow td.blank{width:70px}
.book td,.book th{padding:2px 6px}.book td{font-size:13px}.book small{font:11px ui-monospace,Consolas,monospace}.book td:last-child{text-align:center;font-size:15px}
.book .led{width:11px!important;height:11px!important}.leds{gap:4px}
.ans{display:flex;gap:22px;justify-content:center;flex-wrap:wrap;margin:6px 0}.word{display:flex;gap:5px}.word i{width:34px;height:40px;border-bottom:3px solid #333;font:10px system-ui;color:#999;font-style:normal;text-align:left}
.slots{display:flex;gap:10px;justify-content:center;margin:8px 0}.slots span{width:110px;height:44px;border:2.5px solid #333;border-radius:8px}
</style></head><body>

<!-- ========== TEAM CARD ========== -->
<section class="page team">
  <h1>Mirza’s Four Chips</h1><div class="sub">STEMQUEST · Round 3 · Digital Lab</div>
  <div class="quote">“Each of my four circuits hides one chip under the lid. Name the chips in order and you have my code.” <span style="font-size:14px">— R.M.</span></div>
  <h2>How to test</h2>
  <ol class="steps"><li>Set a circuit’s two switches: <b>0 = down, 1 = up</b>. Try all four settings: 0 0, 0 1, 1 0, 1 1.</li>
  <li>Each time, write <b>1</b> if its light is on, <b>0</b> if it is off.</li>
  <li>Find the column in Mirza’s chip table that matches your four answers. Its number is that circuit’s chip.</li></ol>
  <div class="grid">${CIRCUITS.map(c => `<div class="circ"><h3>Circuit ${c.n}</h3>
    <table><tr><th>A</th><th>B</th><th>Light (1/0)</th></tr>${ROWS.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td class="blank"></td></tr>`).join('')}</table>
    <div class="line">Gate <span></span> IC <span></span></div></div>`).join('')}</div>
  <h2>Mirza’s chip table</h2>
  <table class="tt"><tr><th>A</th><th>B</th>${CHIPS.map(([ic, g]) => `<th>${ic}<br><span>${g.replace('2-input ', '')}</span></th>`).join('')}</tr>
  ${ROWS.map(([a, b]) => `<tr><td><b>${a}</b></td><td><b>${b}</b></td>${CHIPS.map(([ic]) => `<td>${TT[ic](a, b)}</td>`).join('')}</tr>`).join('')}</table>
  <p style="font-size:12px;color:#7a6a6e;margin:4px 0 0">1 = light on, 0 = light off. The 7404 (NOT) only listens to A.</p>
  <h2>The code</h2>
  <div class="slots"><span></span><span></span><span></span><span></span></div>
  <p style="text-align:center;margin:4px 0">Give the Keeper four IC numbers, circuit 1 → 4. 0 = switch down, 1 = switch up.</p>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== KEEPER CARD ========== -->
<section class="page">
  <div class="secret">KEEPER ONLY</div>
  <h1>Four Chips · Keeper</h1><div class="sub">Digital Lab · do not show to teams</div>
  <h2>Say when the team enters</h2>
  <div class="quote">“This is Mirza’s bench. I only guard it. If you ask, I can read you his two notes, nothing more.”</div>
  <h2>Correct code</h2>
  <div class="code">${CODE}</div>
  <table><tr><th>Circuit</th>${CIRCUITS.map(c => `<th>${c.n}</th>`).join('')}</tr><tr><td>Gate</td>${CIRCUITS.map(c => `<td><b>${c.gate}</b></td>`).join('')}</tr></table>
  <h2>When they give a code</h2>
  <ul><li>All 4 right, in order: <b>solved</b>. Write the time.</li>
  <li>Otherwise say only: <b>“[number] of 4 are right.”</b> Never say which ones.</li>
  <li>Circuits 1 and 3 are the same chip. That is correct; don’t comment on it.</li></ul>
  <h2>Hint 1 (read exactly)</h2><div class="hint">“Try all four switch settings on each circuit and write down the light every time.”</div>
  <h2>Hint 2 (read exactly)</h2><div class="hint">“Read your four answers top to bottom, like 1 1 1 0, and look for the column in the chip table with exactly the same four.”</div>
  <h2>Bonus (only if they finish with 3+ min left)</h2>
  <ul><li>First-visit team (Red): card <b>DL-1</b> → <b>${BONUS[0].words.join(' ')}</b> (${BONUS[0].page} tell). Second-visit team (Green): card <b>DL-2</b> → <b>${BONUS[1].words.join(' ')}</b> (${BONUS[1].page} tell).</li>
  <li>It is extra, not a lock: no hints, take the card back when time is up. Hand over the notebook page as normal.</li></ul>
  <h2>Between teams</h2>
  <ol><li>Self-test: every switch <b>down</b> → circuits 1–4 ${leds(DOWN)}. Every switch <b>up</b> → ${leds(UP)}. If not, call the head coordinator.</li>
  <li>All switches down. Check the lid still covers the chips (the part number is printed on top).</li><li>New blank team card.</li></ol>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== SETUP + TEST ========== -->
<section class="page">
  <div class="secret">ORGANISERS</div>
  <h1>Four Chips · Setup</h1><div class="sub">Micro Logics ML-444T · as built by the team</div>
  <h2>1 · Circuits</h2>
  <table><tr><th>Circuit</th><th>Chip</th><th>Inputs</th><th>Output</th></tr>
  ${CIRCUITS.map(c => `<tr><td><b>${c.n}</b></td><td>${c.ic} ${c.gate}</td><td>pins ${c.ins.join(' + ')}</td><td>pin ${c.out} → light ${c.n}</td></tr>`).join('')}</table>
  <p><small>Pins checked against the datasheet: on the 7402 the first gate’s output is pin 1, so pins 5, 6 → 4 (gate 2) is right. Power each chip: +5V → pin 14, GND → pin 7.</small></p>
  <h2>2 · Test every row</h2>
  <div class="grid">${CIRCUITS.map(c => `<table><tr><th colspan="4">Circuit ${c.n} · ${c.gate}</th></tr><tr><th>A</th><th>B</th><th>Light</th><th>✓</th></tr>${ROWS.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td>${led(F[c.gate](a, b))}</td><td style="width:26px"></td></tr>`).join('')}</table>`).join('')}</div>
  <h2>3 · Before teams arrive</h2>
  <ul><li><b>Cover the chips.</b> the chip number (e.g. “74LS08”) is printed on top, so an open chip gives the answer away.</li>
  <li>Label each circuit’s two switches with stickers: <b>1A 1B · 2A 2B · 3A 3B · 4A 4B</b>, and its light <b>1 · 2 · 3 · 4</b>.</li>
  <li>Tape over unused switches, LEDs and the seven-segment display.</li>
  <li>Print one chip list per team (it’s on the team card).</li></ul>
</section>
${BONUS.map(bonusPage).join('')}
</body></html>`;
writeFileSync(new URL('./gate_ident_print.html', import.meta.url), html);
console.log('wrote gate_ident_print.html ·', CODE, '· bonus', BONUS.map(b => b.id + ' ' + b.rows.length + ' rows').join(', '), '· down', DOWN.join(''), 'up', UP.join(''));
