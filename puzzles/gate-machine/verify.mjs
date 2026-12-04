// Simulates the trainer from the netlist (pin by pin) and checks it against the intended logic and the cipher card.
import { GATES, NETS } from './netlist.mjs';
const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b) };
function run(sw) {
  const v = {}; ['SW 1', 'SW 2', 'SW 3', 'SW 4'].forEach((k, i) => v[k] = sw[i]);
  for (let pass = 0; pass < 10; pass++) {
    for (const [, src, dst] of NETS) if (v[src] !== undefined) dst.forEach(d => v[d] = v[src]);
    for (const [s, t, a, b, o] of GATES) { const x = v[`IC ${s}.${a}`], y = v[`IC ${s}.${b}`]; if (x !== undefined && y !== undefined) v[`IC ${s}.${o}`] = F[t](x, y); }
  }
  return [1, 2, 3, 4].map(n => v['LED ' + n]);
}
const want = (A, B, C, D) => [C, D, A ^ (C & D), 1 - (B ^ (C | D))];
let ok = true; const table = {};
for (let n = 0; n < 16; n++) {
  const sw = [8, 4, 2, 1].map(w => (n & w) ? 1 : 0), got = run(sw), exp = want(...sw);
  if (got.join() !== exp.join()) { ok = false; console.log('MISMATCH', sw.join(''), got, exp); }
  table[got.join('')] = n;
}
console.log('netlist matches logic for all 16 settings:', ok, '| distinct patterns:', Object.keys(table).length);
const card = '0110 0001 0011 0100 0000 0001 0100 0001 0111 1101 0010 0101'.split(' ');
console.log('card decodes to:', card.map(p => table[p] ? String.fromCharCode(64 + table[p]) : ' ').join(''));
console.log('patch cords:', NETS.reduce((n, x) => n + x[2].length, 0), '+ 8 for power');
