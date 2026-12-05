# STEMQUEST Live · Round 3

One website for the whole of Round 3:

- **Team phones** (one volunteer per team, walking with the team to every venue): a big timer, START, SOLVED, HINT.
- **Seminar Hall 2 phone**: the hostage crossword for all 4 teams (with "Start all teams now").
- **Head coordinator**: live board, scores, settings, records, phone status, messages, and a **big screen** for the projector.
- **📁 Puzzle files**: every puzzle laptop page and printable, **encrypted** (some contain answers). Unlock once with the files code.

Every tap is saved on the phone at once, with a corrected clock time, and uploaded when there is signal. Weak internet does not lose anything.

## Rules built in (change them in ⚙ Setup)

| | |
|---|---|
| Timer | 10 min, then 2 min extra for everyone (amber), then **time up** (red). The phone buzzes at 10:00 and 12:00. |
| Points per puzzle | Solved teams are ranked by time across all 4 teams: **15 / 12 / 10 / 7**. Same second = same place. |
| Not solved | **5** (time up, or the team gives up) |
| Hint | **−1** each |
| Order of the final table | total points, then puzzles solved, then less total time |
| Also in Setup | points by place (any number of places), rank boys and girls separately, tie window, extra-time penalty, free hints, grace time, × points per puzzle |

A SOLVED tap up to 10 s after time up still counts (reaction time). Later than that, the phone refuses it.

## Deploy (Vercel)

1. vercel.com → **Add New → Project** → import the **STEMQuest** repo. **Root Directory:** `ops` · **Framework:** Other.
2. **Storage** → add **Upstash Redis** (free) → connect it to the project.
3. **Settings → Environment Variables**: `ADMIN_PIN` = your own admin code (8+ digits). Without it the code is 0000.
   Optional: `VOL_PIN` to make volunteers enter a PIN.
4. **Deployments → Redeploy**. Every push to GitHub redeploys by itself.

## Puzzle files (encrypted)

The files are built into `ops/files/` by:

```
node sync-files.mjs                         # uses the saved code (ops/.files-code, never pushed)
FILES_CODE=newcode node sync-files.mjs      # set or change the code
```

Run it after any puzzle file changes, then push. The list of files is in `sync-files.mjs`.

On a **puzzle laptop**: open the site → 📁 → enter the code → **Download** the laptop page. The saved file works with no internet.
Then in that page: ⚙ → 1111 → **Live board** → paste the site address → Save. Its solve is sent to the board by itself,
for the team whose timer is running on that puzzle (or tap the team colour).

## The day before

- Every volunteer opens the site **on good Wi-Fi**, enters their name, taps their team colour, then **Boys** or **Girls** (this gives the venues), Start. This also checks the phone’s clock.
  Then browser menu → **Add to Home screen**. Keep the phone charged; the screen stays on while the timer shows.
- Head coordinator: ⚙ **Setup** → check each team’s Boys/Girls, the puzzle list (Innovation Centre = Picture Restore, Library = Counting Code, EC Lab = Morse Lock, Digital Lab = Four Chips) and each team’s route of 4. Save. A ⚠ shows if a route misses a puzzle or puts two teams in one venue at once.
- Rehearse with fake taps. Watch **Phones**: everyone should show ✓.
- Then **Records → Wipe all records** (settings are kept). Unsent rehearsal taps are refused automatically.
- **Records → Clear and restart** also clears one team or one puzzle (that timer starts fresh), messages, Boys/Girls, the settings, or everything at once.
- **☠ Full restart** is an order kept on the server: every other phone wipes everything it stored (records, settings, open puzzle, Boys/Girls, login) and goes back to the login screen. A phone that is off or has no signal does it the moment it reconnects, and it is not listed under Phones again until it has. Volunteers then log in again. It asks for the **wipe code: 1234** (change it with the Vercel environment variable `WIPE_CODE`).

## On the day

| Who | Does |
|---|---|
| Team volunteer | Puzzle in their hands → **▶ START** (tap twice). Hint given → **💡 Hint**. Keeper confirms the answer → **✔ SOLVED**. Then **Next →** and walk. |
| SH2 volunteer | **▶ Start all teams now** when the crossword is handed out, then SOLVED / hint per team. |
| Head coordinator | Board, Scores; fixes mistakes in **✎ Edit** (or Records); 📺 **Big screen** on the projector (it shrinks to fit a phone; **✕ Exit** top right, or Esc). |

- If the next venue still has a team inside, the phone shows **⛔ Wait outside** with who is inside. Wait; the timer only starts at handover.
- Team and SH2 phones do not show the board (setting in ⚙ Setup), so teams cannot read other teams’ times.
- Big taps need **two taps**. A volunteer can **undo** their own tap for 30 s; after that only the head coordinator can cross it out.
- Nothing is ever deleted. Crossed-out records stay visible.
- **✎ Edit** (every phone: team phone = its own team, SH2 phone = the crossword, head coordinator = everything): one row per team and puzzle showing what the site thinks and why (e.g. "time over: START tapped, no SOLVED", "laptop solve not counted"). Type the Start / Solved / Ended times and the hint count, **Save** (tap twice): that row becomes exactly what you typed. **Clear row** empties it so the timer can start again. Old records are crossed out, never deleted, and every edit carries the editor's name.
- A puzzle laptop's SOLVED only counts if that team tapped START on that puzzle. Otherwise it is listed as "not counted: no START" (so a laptop being tested cannot mark a team solved).
- After the first visit the site opens at once from the phone's saved copy, even with no signal; a new version is fetched in the background and used from the next opening.
- Old scores or timers stuck on one phone: tap **🧹** (top bar, or on the login screen) → it forgets everything it saved and its copy of the app, then you log in again. Records on the server are not touched. It warns first if taps are not uploaded yet.
- If a phone dies: log in on any other phone as the **same team**. Everything recorded so far appears.
- If the laptop and the phone both record a solve, the **earlier** time counts.
- Paper slips stay the backup. If they disagree, enter the paper time in **Records → Add a correction**.
- Urgent things (Code Red, the offer chain) go by call or WhatsApp.

After the event: **Scores → ⬇ CSV** (both), then delete the Vercel project and the database.

## Test on your computer

```
node dev.mjs        # http://localhost:3000 · volunteers open · admin code 0000
```
