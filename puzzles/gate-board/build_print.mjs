// Builds gate_board_print.html / .pdf (team card, Keeper card, wiring + test) from board.mjs.
//   node build_print.mjs
import { writeFileSync } from 'node:fs';
import { LIGHTS, DECOYS, lights } from './board.mjs';

const all = v => [0, ...Array(12).fill(v)];
const leds = (p, size = 18) => `<span class="leds">${p.map(b => `<i class="${b ? 'on' : ''}" style="width:${size}px;height:${size}px"></i>`).join('')}</span>`;
const DOWN = lights(all(0)), UP = lights(all(1));
const sws = (hl = []) => `<div class="sws">${Array.from({ length: 12 }, (_, i) => `<span class="${hl.includes(i + 1) ? 'hl' : ''}">${i + 1}</span>`).join('')}</div>`;

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Scrambled Board · STEMQUEST</title>
<style>
@page{size:A4;margin:14mm}
body{font:14px/1.45 system-ui,Segoe UI,sans-serif;color:#1c1416;margin:0;background:#eee}
.page{background:#fff;width:182mm;margin:10px auto;padding:10mm;box-sizing:border-box;page-break-after:always;position:relative}
.page:last-of-type{page-break-after:auto}
@media print{body{background:#fff}.page{margin:0;width:auto;padding:0}}
h1{font:800 26px system-ui;letter-spacing:.08em;margin:0;text-transform:uppercase}
.sub{color:#7a6a6e;letter-spacing:.16em;font-size:11px;text-transform:uppercase;margin:2px 0 14px}
h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#b3122e;margin:18px 0 8px}
.quote{font:italic 18px Georgia,serif;border-left:4px solid #b3122e;padding:6px 14px;margin:10px 0 16px;background:#faf5f3}
.leds{display:inline-flex;gap:5px;vertical-align:middle}.leds i{border-radius:50%;border:2px solid #333;display:inline-block}
.leds i.on{background:#e8202f;border-color:#8a0c18;box-shadow:0 0 6px #e8202f99}
.sws{display:grid;grid-template-columns:repeat(12,1fr);gap:5px}
.sws span{border:2px solid #333;border-radius:6px;text-align:center;font-weight:800;padding:6px 0}
.sws span.hl{background:#1c1416;color:#fff}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px 10px;text-align:left;vertical-align:middle}
th{background:#f4f0ee;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.fill td{height:46px;font-size:18px}
.ans td{font-size:18px;font-weight:700}
.hint{border:2px dashed #b3122e;border-radius:10px;padding:10px 14px;margin:8px 0;font-size:16px}
.secret{position:absolute;top:10mm;right:10mm;background:#b3122e;color:#fff;font-weight:800;padding:4px 10px;border-radius:6px;font-size:12px;letter-spacing:.1em}
@media print{.secret{top:0;right:0}}
.gates{display:flex;gap:10px;flex-wrap:wrap}.gates span{border:1.5px solid #333;border-radius:8px;padding:4px 12px;font-weight:700}
ul,ol{margin:4px 0;padding-left:20px}li{margin:4px 0}
.w td,.w th{padding:5px 8px}.w h2{margin:12px 0 6px}.w p{margin:5px 0}
small{color:#7a6a6e}.foot{margin-top:18px;text-align:center;color:#999;font-size:11px}
</style></head><body>

<!-- ========== TEAM CARD ========== -->
<section class="page">
  <h1>Mirza’s Scrambled Board</h1><div class="sub">STEMQUEST · Round 3 · Digital Lab</div>
  <div class="quote">“Four lights, four gates. I hid which gate guards which light, and I scrambled the switches that feed them. Only someone who understands logic can map my board.”<br><span style="font-size:14px">— R.M.</span></div>
  <h2>The board</h2>
  <p style="margin:0 0 6px"><b>12 switches</b></p>${sws()}
  <p style="margin:12px 0 6px"><b>4 lights</b> &nbsp;<small>1 → 4, left to right</small></p>${leds([0, 0, 0, 0], 26)}
  <h2>Your task</h2>
  <p style="font-size:16px;margin:0 0 8px">Each light is driven by <b>one gate</b>, fed by <b>two switches</b>. Some switches feed nothing. For every light, find its gate and its two switches.</p>
  <div class="gates"><span>AND</span><span>OR</span><span>NAND</span><span>NOR</span><small style="align-self:center">each used once</small></div>
  <h2>Mirza’s map</h2>
  <table class="fill"><tr><th style="width:18%">Light</th><th style="width:34%">Gate</th><th>Switches</th></tr>
  ${[1, 2, 3, 4].map(n => `<tr><td><b>${n}</b></td><td></td><td>____ + ____</td></tr>`).join('')}</table>
  <p style="font-size:15px">Tell the Keeper your full map. The Keeper will only say how many lights you got completely right.</p>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== KEEPER CARD ========== -->
<section class="page">
  <div class="secret">KEEPER ONLY</div>
  <h1>Scrambled Board · Keeper</h1><div class="sub">Digital Lab · do not show to teams</div>
  <h2>Say when the team enters</h2>
  <div class="quote">“This is Mirza’s board. I only guard it. If you ask, I can read you his two notes, nothing more.”</div>
  <h2>Correct map</h2>
  <table class="ans"><tr><th>Light</th><th>Gate</th><th>Switches</th></tr>
  ${LIGHTS.map(L => `<tr><td>${L.led}</td><td>${L.gate}</td><td>${L.sw.join(' + ')} <small>(either order)</small></td></tr>`).join('')}</table>
  <h2>When they give an answer</h2>
  <ul><li>A light counts only if <b>gate and both switches</b> are right.</li>
  <li>All 4 right: <b>solved</b>. Write the time.</li>
  <li>Otherwise say only: <b>“[number] of 4 lights are right.”</b> Never say which ones.</li></ul>
  <h2>Hint 1 (read exactly)</h2><div class="hint">“Put every switch down. Flip one switch at a time and watch which light changes. Then do the same with every switch up.”</div>
  <h2>Hint 2 (read exactly)</h2><div class="hint">“AND and OR react differently when everything is down than when everything is up. That difference tells you the gate.”</div>
  <h2>Between teams</h2>
  <ol><li>Self-test: all 12 switches <b>down</b> → lights ${leds(DOWN)}. All <b>up</b> → ${leds(UP)}. If not, call the head coordinator.</li>
  <li>Put all switches <b>down</b>. Check the lid over the chips has not moved.</li><li>New blank team card.</li></ol>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== WIRING ========== -->
<section class="page w">
  <div class="secret">ORGANISERS</div>
  <h1>Scrambled Board · Wiring</h1><div class="sub">Micro Logics ML-444T · one gate per chip</div>
  <h2>1 · Gates to lights</h2>
  <p>Use gate 1 of each chip. Chip pins 1–7 = socket pins 1–7, so no pin shifting is needed for these.</p>
  <table><tr><th>Light</th><th>Chip</th><th>Input 1</th><th>Input 2</th><th>Output → light</th></tr>
  ${LIGHTS.map(L => `<tr><td><b>LED ${L.led}</b></td><td>${L.chip} ${L.gate}</td><td>Switch <b>${L.sw[0]}</b> → pin ${L.pins.a}</td><td>Switch <b>${L.sw[1]}</b> → pin ${L.pins.b}</td><td>pin ${L.pins.out} → <b>Output LED ${L.led}</b></td></tr>`).join('')}</table>
  <p><small>The lights are deliberately <b>not</b> in socket order. If your teammates already wired outputs in socket order, move the four output cords to match this table.</small></p>
  <h2>2 · Decoy cords (so every switch has a cord)</h2>
  <table><tr><th>Switch</th><th>Goes to</th></tr>${DECOYS.map(d => `<tr><td>Switch <b>${d.sw}</b></td><td>${d.chip} pin ${d.pin} (a spare gate input, harmless)</td></tr>`).join('')}</table>
  <h2>3 · Power</h2>
  <p>Each chip: +5V → chip pin 14 (socket pin <b>16</b>), GND → chip pin 7 (socket pin <b>7</b>), if your kit does not do this already.</p>
  <h2>4 · Test</h2>
  <table><tr><th>Switches</th><th>Lights 1–4</th></tr>
  <tr><td>All 12 down</td><td>${leds(DOWN)}</td></tr><tr><td>All 12 up</td><td>${leds(UP)}</td></tr>
  ${LIGHTS.map(L => { const v = all(0); v[L.sw[0]] = 1; v[L.sw[1]] = 1; return `<tr><td>Only ${L.sw.join(' + ')} up</td><td>${leds(lights(v))}</td></tr>`; }).join('')}</table>
  <h2>5 · Hide it</h2>
  <ul><li>Cover the 4 sockets and all cords with a box lid. Leave the 12 switches and output LEDs 1–4 visible.</li>
  <li>Tape over output LEDs 5–12 and the seven-segment display.</li>
  <li>Bundle the cords under the lid so they can’t be traced by eye.</li></ul>
</section>
</body></html>`;
writeFileSync(new URL('./gate_board_print.html', import.meta.url), html);
console.log('wrote gate_board_print.html');
