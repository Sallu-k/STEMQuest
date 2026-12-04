// Mirza's Scrambled Board: the hidden wiring (one gate per chip, each fed by two random switches).
export const LIGHTS = [            // output LED → gate and its two input switches
  { led: 1, gate: 'NOR',  chip: '7402', sw: [3, 10], pins: { a: 2, b: 3, out: 1 } },
  { led: 2, gate: 'AND',  chip: '7408', sw: [1, 8],  pins: { a: 1, b: 2, out: 3 } },
  { led: 3, gate: 'OR',   chip: '7432', sw: [5, 11], pins: { a: 1, b: 2, out: 3 } },
  { led: 4, gate: 'NAND', chip: '7400', sw: [2, 9],  pins: { a: 1, b: 2, out: 3 } },
];
// decoy cords: unused switches → a spare gate input on a chip (so every cord goes somewhere real)
export const DECOYS = [
  { sw: 4,  chip: '7408', pin: 4 },
  { sw: 6,  chip: '7432', pin: 4 },
  { sw: 7,  chip: '7400', pin: 4 },
  { sw: 12, chip: '7402', pin: 5 },
];
export const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b) };
export const lights = sw => LIGHTS.map(L => F[L.gate](sw[L.sw[0]], sw[L.sw[1]]));   // sw[1..12]
