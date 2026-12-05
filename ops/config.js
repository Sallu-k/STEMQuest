// ===== EVENT SETTINGS =====
// Teams are fixed here. Puzzles, each team's order, timer and points are DEFAULTS only:
// the head coordinator changes them on the site (⚙ Setup tab), and every phone picks the change up.
window.SQ = {
  TEAMS: {
    Blue:   { c: '#3f76e4', ink: '#fff', side: 'Boys' },
    Yellow: { c: '#e4b43c', ink: '#1a1400', side: 'Boys' },
    Red:    { c: '#d9434b', ink: '#fff', side: 'Girls' },
    Green:  { c: '#2e9d69', ink: '#fff', side: 'Girls' },
  },
  DEFAULT_CFG: {
    puzzles: [
      { id: 'morse',     name: 'Morse Lock',       venue: 'Innovation Centre' },
      { id: 'picture',   name: 'Picture Restore',  venue: 'Library' },
      { id: 'chips',     name: 'Four Chips',       venue: 'Digital Lab' },
      { id: 'cipher',    name: 'Counting Code',    venue: 'EC Lab' },
      { id: 'crossword', name: 'Mirza’s Crossword', venue: 'Seminar Hall 2', hall: true },
    ],
    // each team's route (Venue 1 → 2 → 3), from STEMQUEST_context.md
    order: {
      Blue:   ['morse', 'picture', 'chips'],
      Yellow: ['picture', 'morse', 'cipher'],
      Red:    ['chips', 'cipher', 'morse'],
      Green:  ['cipher', 'chips', 'picture'],
    },
    limitMin: 10,               // main time
    extraMin: 2,                // extra time for everyone, then time up
    points: [15, 12, 10, 7],    // per puzzle, by solve time across all teams
    unfinished: 5,              // started but not solved
    hint: -1,                   // per hint
  },
  UNDO_MS: 30e3,                // a volunteer can undo their own tap for 30 s
  GRACE_MS: 10e3,               // a SOLVED tap up to 10 s after time up still counts (reaction time)
  ROOM2PZ: { IC: 'morse', LIB: 'picture', DL: 'chips', AL: 'cipher', EC: 'cipher', HALL: 'crossword' },   // older laptop pages
};
