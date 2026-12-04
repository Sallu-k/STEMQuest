// Gate Identification (the teammates' build): 4 circuits, one gate each, team names gate + IC.
// Builds gate_ident_print.html (team card, Keeper card, setup + test).   node build_ident.mjs
import { writeFileSync } from 'node:fs';

const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b };
const CIRCUITS = [
  { n: 1, gate: 'NAND', ic: '7400', ins: [1, 2], out: 3 },
  { n: 2, gate: 'OR',   ic: '7432', ins: [1, 2], out: 3 },
  { n: 3, gate: 'NAND', ic: '7400', ins: [1, 2], out: 3 },
  { n: 4, gate: 'NOR',  ic: '7402', ins: [5, 6], out: 4 },
];
const CHIPS = [['7400', '2-input NAND'], ['7402', '2-input NOR'], ['7404', 'NOT (inverter)'], ['7408', '2-input AND'], ['7432', '2-input OR'], ['7486', '2-input XOR']];
const ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const CODE = CIRCUITS.map(c => c.ic).join(' · ');
const led = (on, s = 16) => `<i class="led ${on ? 'on' : ''}" style="width:${s}px;height:${s}px"></i>`;
const leds = arr => `<span class="leds">${arr.map(b => led(b)).join('')}</span>`;
const DOWN = CIRCUITS.map(c => F[c.gate](0, 0)), UP = CIRCUITS.map(c => F[c.gate](1, 1));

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
.slots{display:flex;gap:10px;justify-content:center;margin:8px 0}.slots span{width:110px;height:44px;border:2.5px solid #333;border-radius:8px}
</style></head><body>

<!-- ========== TEAM CARD ========== -->
<section class="page">
  <h1>Mirza’s Four Chips</h1><div class="sub">STEMQUEST · Round 3 · Digital Lab</div>
  <div class="quote">“Each of my four circuits hides one chip under the lid. Name the chips in order and you have my code.” <span style="font-size:14px">— R.M.</span></div>
  <h2>Test each circuit</h2>
  <div class="grid">${CIRCUITS.map(c => `<div class="circ"><h3>Circuit ${c.n}</h3>
    <table><tr><th>A</th><th>B</th><th>Light</th></tr>${ROWS.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td class="blank"></td></tr>`).join('')}</table>
    <div class="line">Gate <span></span> IC <span></span></div></div>`).join('')}</div>
  <h2>Mirza’s chip list</h2>
  <table><tr>${CHIPS.map(([ic]) => `<th style="text-align:center">${ic}</th>`).join('')}</tr><tr>${CHIPS.map(([, g]) => `<td style="text-align:center">${g}</td>`).join('')}</tr></table>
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
  <h2>Hint 2 (read exactly)</h2><div class="hint">“NAND is the opposite of AND. NOR is the opposite of OR.”</div>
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
  <ul><li><b>Cover the chips.</b> “74LS00” is printed on top, so an open chip gives the answer away.</li>
  <li>Label each circuit’s two switches with stickers: <b>1A 1B · 2A 2B · 3A 3B · 4A 4B</b>, and its light <b>1 · 2 · 3 · 4</b>.</li>
  <li>Tape over unused switches, LEDs and the seven-segment display.</li>
  <li>Print one chip list per team (it’s on the team card).</li></ul>
</section>
</body></html>`;
writeFileSync(new URL('./gate_ident_print.html', import.meta.url), html);
console.log('wrote gate_ident_print.html ·', CODE, '· down', DOWN.join(''), 'up', UP.join(''));
