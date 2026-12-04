// Wiring for the ML-444T trainer. Chip pin p sits on socket pin p (1–7) or p+2 (8–14): 14-pin chip at the top of a 16-pin ZIF.
export const SOCKETS = { 1: '7408 AND', 2: '7432 OR', 3: '7400 NAND', 4: '7402 NOR' };
export const sp = p => (p <= 7 ? p : p + 2);
// gates: [socket, type, inA, inB, out] in chip pins
export const GATES = [
  [1, 'AND', 1, 2, 3],
  [2, 'OR', 1, 2, 3],
  [3, 'NAND', 1, 2, 3], [3, 'NAND', 4, 5, 6], [3, 'NAND', 9, 10, 8], [3, 'NAND', 12, 13, 11],
  [4, 'NOR', 2, 3, 1], [4, 'NOR', 5, 6, 4], [4, 'NOR', 8, 9, 10], [4, 'NOR', 11, 12, 13],
];
// nets: name, source, destinations. Sources/destinations: 'SW n' (logic input n), 'LED n' (logic output n), 'IC s.p' (socket s, chip pin p)
export const NETS = [
  ['A', 'SW 1', ['IC 3.1', 'IC 3.4']],
  ['B', 'SW 2', ['IC 4.2', 'IC 4.5']],
  ['C', 'SW 3', ['IC 1.1', 'IC 2.1', 'LED 1']],
  ['D', 'SW 4', ['IC 1.2', 'IC 2.2', 'LED 2']],
  ['P = C AND D', 'IC 1.3', ['IC 3.2', 'IC 3.9']],
  ['Q = C OR D', 'IC 2.3', ['IC 4.3', 'IC 4.8']],
  ['n1', 'IC 3.3', ['IC 3.5', 'IC 3.10']],
  ['n2', 'IC 3.6', ['IC 3.12']],
  ['n3', 'IC 3.8', ['IC 3.13']],
  ['L3 = A XOR P', 'IC 3.11', ['LED 3']],
  ['m1', 'IC 4.1', ['IC 4.6', 'IC 4.9']],
  ['m2', 'IC 4.4', ['IC 4.11']],
  ['m3', 'IC 4.10', ['IC 4.12']],
  ['L4 = B XNOR Q', 'IC 4.13', ['LED 4']],
];
