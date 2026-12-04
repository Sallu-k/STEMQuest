// ===== EVENT SETTINGS (edit here) =====
window.SQ = {
  TEAMS: {
    Blue:   { c: '#2f6fd6', side: 'Boys' },
    Yellow: { c: '#e0b21c', side: 'Boys' },
    Red:    { c: '#d23a3a', side: 'Girls' },
    Green:  { c: '#2e9b5b', side: 'Girls' },
  },
  // Which puzzle sits in which room: change the puzzle names once decided.
  ROOMS: {
    IC:   { name: 'Innovation Centre', puzzle: 'Morse Lock' },
    LIB:  { name: 'Library',           puzzle: 'Picture Restore' },
    DL:   { name: 'Digital Lab',       puzzle: 'Puzzle 3' },
    AL:   { name: 'Analog Lab',        puzzle: 'Puzzle 4' },
    HALL: { name: 'Seminar Hall 2',    puzzle: 'Witness Page' },
  },
  PUZZLE_ROOMS: ['IC', 'LIB', 'DL', 'AL'],
  // Room order for each team (slot 1 → 4), same as the Round 3 sim.
  ROT: {
    Blue:   ['IC', 'LIB', 'DL', 'AL'],
    Yellow: ['LIB', 'IC', 'AL', 'DL'],
    Red:    ['DL', 'AL', 'IC', 'LIB'],
    Green:  ['AL', 'DL', 'LIB', 'IC'],
  },
  LIMIT_MS: 12 * 60e3,        // a puzzle is "time up" after 12 min
  HALL_LIMIT_MS: 30 * 60e3,   // Witness Page deadline
  UNDO_MS: 30e3,              // a volunteer can undo their own tap for 30 s
  // Round 3 score (max 75): 4 puzzles × 10, Witness Page 10, speed 5/3/2/1 per room (max 20), Witness speed 5/3/2/1, −3 per hint
  POINTS: { puzzle: 10, witness: 10, hint: -3, speed: [5, 3, 2, 1], witnessSpeed: [5, 3, 2, 1] },
};
