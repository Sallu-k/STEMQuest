# STEMQUEST Live: volunteer records

A small website for Round 3. Each volunteer phone records start, solve, hint, time up and hostage-release taps.
Every tap is saved on the phone at once, with a corrected clock time, and uploaded when there is signal.
The head coordinator sees a live board, scores, all records and every phone's status.

## Deploy (temporary, on Vercel)

1. Make sure this `ops/` folder is pushed to GitHub (it is part of the STEMQuest repo).
2. On vercel.com: **Add New → Project →** import the **STEMQuest** repo.
   - **Root Directory:** `ops`
   - **Framework Preset:** Other
   - Deploy.
3. In the new project, open **Storage** and add an **Upstash Redis** database (the free plan is enough).
   Connect it to this project. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
4. Access (optional while testing):
   - Volunteers need **no PIN** by default: they enter a name and pick their room.
   - Head coordinator code is **0000** by default. Before the real event, set your own in
     **Settings → Environment Variables**: `ADMIN_PIN` (8+ digits). Optionally `VOL_PIN` to make volunteers enter a PIN too.
5. After changing any setting: **Deployments → Redeploy**.
6. Open the site. If it says "Database not connected", step 3 is not done yet.

After the event: download both CSVs from **Scores**, then delete the Vercel project and the database.

## The day before

- Every volunteer opens the site **on good Wi-Fi**, enters their name, picks their room and logs in.
  This also measures their phone's clock. Then: browser menu → **Add to Home screen**.
- Run a rehearsal with fake taps. Watch the **Phones** tab: everyone should show "✓".
- When done: **Records → Wipe all records**. Unsent rehearsal taps on any phone are then refused automatically.
- Puzzle laptops: in each puzzle page, ⚙ → 1111 → **Live board**: paste the site address (and the volunteer PIN, if you set one), pick the room, Save.

## On the day

| Who | Does |
|---|---|
| Room Keeper | Taps the team colour, **▶ START** when the puzzle is handed over, **✔ SOLVED**, **💡 Hint**, **🔓 Hostage out**, **⏱ Time up** |
| Hall coordinator | Same, for all four teams on the Witness Page |
| Puzzle laptop | Keeper taps the team colour in the Live board panel before the team starts; the solve is sent by itself |
| Head coordinator | Watches **Board**, **Scores**, **Phones**; fixes mistakes in **Records** |

- Important taps (start, solved, hint, time up) need **two taps** to confirm.
- A volunteer can **undo** their own tap for 30 seconds. After that only the head coordinator can cross it out.
- Nothing is ever deleted: crossed-out records stay visible.
- If the puzzle laptop and the Keeper both record a solve, the **earlier** time counts.
- The **paper slip** stays the backup. If the site and the paper disagree, the paper wins: enter it in **Records → Add a correction**.
- Urgent messages (Code Red, the offer chain) go by phone or WhatsApp. The site's messages are for records.

## Scores (Round 3, max 75)

- Puzzle solved: 10 each (4 rooms)
- Speed: in each room, fastest solve 5, then 3, 2, 1
- Witness Page: 10, plus speed 5 / 3 / 2 / 1
- Hint: −3 each

Change the points, room names, puzzles or rotation in `config.js`.

## Test on your computer

```
node dev.mjs
```
Open http://localhost:3000 (volunteers need no PIN, admin code 0000). Data is kept in memory until you stop it.
