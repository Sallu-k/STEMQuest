// ===== EVENT SETTINGS =====
// Team colours are fixed here; each team's volunteer picks Boys or Girls at login. Puzzles, the routes, timer and points are DEFAULTS only:
// the head coordinator changes them on the site (⚙ Setup tab), and every phone picks the change up.
window.SQ = {
  TEAMS: {
    Blue:   { c: '#3f76e4', ink: '#fff' },
    Yellow: { c: '#e4b43c', ink: '#1a1400' },
    Red:    { c: '#d9434b', ink: '#fff' },
    Green:  { c: '#2e9d69', ink: '#fff' },
  },
  DEFAULT_CFG: {
    puzzles: [
      { id: 'morse',     name: 'Morse Lock',       venue: 'Innovation Centre' },
      { id: 'picture',   name: 'Picture Restore',  venue: 'Library' },
      { id: 'chips',     name: 'Four Chips',       venue: 'Digital Lab' },
      { id: 'cipher',    name: 'Counting Code',    venue: 'EC Lab' },
      { id: 'crossword', name: 'Mirza’s Crossword', venue: 'Seminar Hall 2', hall: true },
    ],
    // routes (Venue 1 → 2 → 3), from STEMQUEST_context.md. The first boys' team (in the order Blue, Yellow, Red, Green)
    // takes route 1, the other boys' team route 2; the same for the girls.
    routes: {
      Boys:  [['morse', 'picture', 'chips'], ['picture', 'morse', 'cipher']],
      Girls: [['chips', 'cipher', 'morse'], ['cipher', 'chips', 'picture']],
    },
    limitMin: 10,               // main time
    extraMin: 2,                // extra time for everyone, then time up
    points: [15, 12, 10, 7],    // per puzzle, by solve time (1st, 2nd, ...)
    rankBy: 'all',              // 'all' = rank across all teams · 'side' = boys and girls ranked separately
    tieSec: 1,                  // solves within the same N seconds share the higher place (0 = exact time)
    extraPenalty: 0,            // points taken off a solve made in extra time
    unfinished: 5,              // started but not solved
    hint: -1,                   // per hint
    freeHints: 0,               // hints per puzzle that cost nothing
    graceSec: 10,               // a SOLVED tap this long after time up still counts (reaction time)
    showBoard: false,           // team and SH2 phones see the live board (off: the imposter's Shadow-card solve would show)
    tiebreak: 'solved,time',    // final table, after total points: 'solved,time' · 'time' · 'hints,time' · 'none'
  },
  UNDO_MS: 30e3,                // a volunteer can undo their own tap for 30 s
  ROOM2PZ: { IC: 'morse', LIB: 'picture', DL: 'chips', AL: 'cipher', EC: 'cipher', HALL: 'crossword' },   // older laptop pages
};
