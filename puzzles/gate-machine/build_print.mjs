// Builds gate_machine_print.html (team card, Keeper card, wiring sheet) from netlist.mjs.
//   node verify.mjs && node build_print.mjs
import { writeFileSync } from 'node:fs';
import { SOCKETS, sp, NETS } from './netlist.mjs';

const MSG = 'I HAD A MOLE';
const box = (A, B, C, D) => [C, D, A ^ (C & D), 1 - (B ^ (C | D))];
const enc = n => box(...[8, 4, 2, 1].map(w => (n & w) ? 1 : 0));
const card = [...MSG].map(ch => enc(ch === ' ' ? 0 : ch.charCodeAt(0) - 64));
const leds = p => `<span class="leds">${p.map(b => `<i class="${b ? 'on' : ''}"></i>`).join('')}</span>`;
const where = t => {
  const [k, v] = t.split(' ');
  if (k === 'SW') return `<b>Input switch ${v}</b> (${'ABCD'[v - 1]})`;
  if (k === 'LED') return `<b>Output LED ${v}</b>`;
  const [s, p] = v.split('.').map(Number);
  return `Socket ${s} · pin <b>${sp(p)}</b> <small>(chip pin ${p})</small>`;
};
const letters = Array.from({ length: 16 }, (_, n) => `<td><b>${n}</b><br>${n ? String.fromCharCode(64 + n) : '␣'}</td>`).join('');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Gate Machine · STEMQUEST</title>
<style>
@page{size:A4;margin:14mm}
body{font:14px/1.45 system-ui,Segoe UI,sans-serif;color:#1c1416;margin:0;background:#eee}
.page{background:#fff;width:182mm;min-height:269mm;margin:10px auto;padding:10mm;box-sizing:border-box;page-break-after:always;position:relative}
.page:last-of-type{page-break-after:auto}
@media print{body{background:#fff}.page{margin:0;width:auto;min-height:0;padding:0}}
h1{font:800 26px system-ui;letter-spacing:.08em;margin:0;text-transform:uppercase}
.sub{color:#7a6a6e;letter-spacing:.16em;font-size:11px;text-transform:uppercase;margin:2px 0 14px}
h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#b3122e;margin:18px 0 8px}
.quote{font:italic 18px Georgia,serif;border-left:4px solid #b3122e;padding:6px 14px;margin:10px 0 16px;background:#faf5f3}
.leds{display:inline-flex;gap:4px}.leds i{width:16px;height:16px;border-radius:50%;border:2px solid #333;display:inline-block}
.leds i.on{background:#e8202f;border-color:#8a0c18;box-shadow:0 0 6px #e8202f99}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.big .leds i{width:24px;height:24px;border-width:2.5px}
.cell{border:1.5px solid #ccc;border-radius:10px;padding:8px 4px 6px;text-align:center}
.cell{padding:12px 6px 10px}.cell .n{font-size:12px;color:#999;margin-bottom:6px}.cell .blank{margin:14px 10px 0;border-bottom:2px solid #333;height:34px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:5px 7px;text-align:left;vertical-align:top}
th{background:#f4f0ee;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.lt td{text-align:center;padding:6px 2px;font-size:17px}
.key{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.sw{display:inline-grid;grid-template-columns:repeat(4,38px);gap:6px;text-align:center;font-weight:800}
.sw span{border:2px solid #333;border-radius:6px;padding:4px 0}
.ans{font:800 34px ui-monospace,Consolas,monospace;letter-spacing:.18em;text-align:center;border:3px solid #1f8a4c;border-radius:12px;padding:12px;margin:10px 0;color:#1f6b3d}
.hint{border:2px dashed #b3122e;border-radius:10px;padding:10px 14px;margin:8px 0;font-size:16px}
.secret{position:absolute;top:10mm;right:10mm;background:#b3122e;color:#fff;font-weight:800;padding:4px 10px;border-radius:6px;font-size:12px;letter-spacing:.1em}
ul,ol{margin:4px 0;padding-left:20px}li{margin:3px 0}
.foot{margin-top:18px;text-align:center;color:#999;font-size:11px}
small{color:#7a6a6e}
.w td,.w th{padding:3px 6px}.w .lt td{padding:5px 6px;font-size:15px}.w .leds i{width:18px;height:18px}.w h2{margin:12px 0 6px}.w p{margin:6px 0}
</style></head><body>

<!-- ========== TEAM CARD ========== -->
<section class="page">
  <h1>Mirza’s Gate Machine</h1><div class="sub">STEMQUEST · Round 3 · Digital Lab</div>
  <div class="quote">“I never wrote my last message in plain words. I fed it through my gates. Only my machine can turn it back.” <br><span style="font-size:14px">— R.M.</span></div>
  <div class="key"><div><b>Switches</b><div class="sw"><span>A</span><span>B</span><span>C</span><span>D</span></div></div>
  <div><b>Lights</b><div style="margin-top:4px">${leds([1, 0, 1, 0])} <small>&nbsp;● on &nbsp;○ off, read left → right</small></div></div></div>
  <h2>The machine gave out these lights</h2>
  <div class="grid big">${card.map((p, i) => `<div class="cell"><div class="n">${i + 1}</div>${leds(p)}<div class="blank"></div></div>`).join('')}</div>
  <h2>Find what went in</h2>
  <table class="lt"><tr>${letters}</tr></table>
  <p style="margin-top:14px;font-size:15px">Set the switches. Watch the lights. Find the switch setting behind each pattern, turn it into a letter, and read Mirza’s message.</p>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== KEEPER CARD ========== -->
<section class="page">
  <div class="secret">KEEPER ONLY</div>
  <h1>Gate Machine · Keeper</h1><div class="sub">Digital Lab · do not show to teams</div>
  <h2>Say when the team enters</h2>
  <div class="quote">“This is Mirza’s machine. I only guard it. If you ask, I can read you his two notes, nothing more.”</div>
  <h2>Correct answer</h2>
  <div class="ans">I HAD A MOLE</div>
  <p>Accept it with or without spaces. Anything else: say only <b>“That is not his message.”</b> Do not say which part is wrong.</p>
  <h2>Hint 1 (read exactly)</h2><div class="hint">“Make a table. Try all 16 switch settings and write what the lights show.”</div>
  <h2>Hint 2 (read exactly)</h2><div class="hint">“Read the switches as a binary number: A is 8, B is 4, C is 2, D is 1. That number is the letter.”</div>
  <h2>Between teams</h2>
  <ol><li>All four switches <b>down</b>.</li><li>Check the lid over the chips has not moved and no cord is unplugged.</li><li>Quick test: all switches down → lights must be <b>${leds(enc(0))}</b>. All up → <b>${leds(enc(15))}</b>. If not, call the head coordinator.</li><li>New blank team card.</li></ol>
  <h2>Answer key (for you only)</h2>
  <div class="grid" style="grid-template-columns:repeat(6,1fr);gap:8px">${card.map((p, i) => `<div class="cell"><div class="n">${i + 1}</div>${leds(p)}<div style="font:800 20px ui-monospace,Consolas,monospace;margin-top:6px">${MSG[i] === ' ' ? 'space' : MSG[i]}</div></div>`).join('')}</div>
  <div class="foot">STEMQUEST Team</div>
</section>

<!-- ========== WIRING SHEET ========== -->
<section class="page w">
  <div class="secret">ORGANISERS</div>
  <h1>Gate Machine · Wiring</h1><div class="sub">Micro Logics ML-444T Digital IC Trainer</div>
  <h2>1 · Chips</h2>
  <table><tr><th>Socket</th>${[1, 2, 3, 4].map(s => `<th>${s}</th>`).join('')}</tr><tr><td>Chip</td>${[1, 2, 3, 4].map(s => `<td><b>${SOCKETS[s]}</b></td>`).join('')}</tr></table>
  <p>Seat each 14-pin chip at the <b>top</b> of the 16-pin socket (lever end), notch up. Then chip pins 1–7 = socket pins 1–7, and chip pins 8–14 = socket pins <b>10–16</b>.</p>
  <h2>2 · Power (8 cords)</h2>
  <p>On <b>each</b> socket: that socket’s red <b>+5V</b> → socket pin <b>16</b> (chip pin 14), and its green <b>GND</b> → socket pin <b>7</b> (chip pin 7).</p>
  <h2>3 · Signals (${NETS.reduce((n, x) => n + x[2].length, 0)} cords)</h2>
  <table><tr><th>Signal</th><th>From</th><th>To</th></tr>
  ${NETS.map(([name, src, dst]) => `<tr><td><b>${name}</b></td><td>${where(src)}</td><td>${dst.map(where).join('<br>')}</td></tr>`).join('')}</table>
  <p><small>Where one jack feeds two or three places, stack the banana plugs or chain from the jack you just plugged into. Unused gates: leave them (TTL 74LS). If your chips are 74HC, tie their unused inputs to GND.</small></p>
</section>
<section class="page w">
  <div class="secret">ORGANISERS</div>
  <h1>Gate Machine · Test</h1><div class="sub">Run this after wiring, and again on the morning of the event</div>
  <h2>4 · Check every row before the event</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${[0, 8].map(o => `<table class="lt"><tr><th>A B C D</th><th>Lights 1–4</th><th>✓</th></tr>${Array.from({ length: 8 }, (_, i) => `<tr><td style="font:600 14px ui-monospace,Consolas,monospace">${(o + i).toString(2).padStart(4, '0').split('').join(' ')}</td><td>${leds(enc(o + i))}</td><td style="width:26px"></td></tr>`).join('')}</table>`).join('')}</div>
  <h2>5 · Hide the wiring</h2>
  <ul><li>Cover the 4 sockets and cords with a box lid; leave switches 1–4 and output LEDs 1–4 visible.</li><li>Tape over switches 5–12, output LEDs 5–12 and the seven-segment display.</li><li>Label switches 1–4 as <b>A B C D</b>.</li></ul>
</section>
</body></html>`;
writeFileSync(new URL('./gate_machine_print.html', import.meta.url), html);
console.log('wrote gate_machine_print.html');
