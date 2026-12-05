# STEMQUEST Rounds 3–4 · Risk audit and contingency plan

STEMQUEST Team · organisers only (contains imposter mechanics) · 5 Dec 2026

How to read this: 🔴 fix before the day · 🟠 decide or prepare · 🟢 already handled.

---

## 1. The 12 things to act on first

| # | | Risk | What to do |
|---|---|---|---|
| 1 | 🔴 | **Admin code is still 0000.** Anyone who guesses it can wipe records or change scores. | Vercel → Settings → Environment Variables → `ADMIN_PIN` (8+ digits) → Redeploy. |
| 2 | 🔴 | **Timeline no longer fits 60 min.** §5 of the context still shows 2 venues. With 3 venues × (10 + 2 min) + 3 walks + briefing + hint round ≈ 65–70 min. | Write the new timeline. Decide: is the hint round inside a puzzle block or between blocks? Where does Code Red fall? |
| 3 | 🔴 | **Venue 3 crosses gender** (Blue → Digital Lab, Red → Innovation Centre…). A fast team can reach a room while a team of the other gender is still inside. | 🟢 The site now shows **"⛔ Wait outside · Green (Girls) is still inside"** on the Next button. Also brief Keepers: **knock, and wait outside until the room is empty.** |
| 4 | 🔴 | **The Shadow card gives the imposter away.** Recording "Puzzle 4 solved at handover" puts a ~0:05 solve on the score sheet. Round 4 step 2 shows "Official Round 3 score sheet (solve times only)" on screen. | 🟢 Team and SH2 phones no longer show the board by default. Decide how the Shadow solve is recorded **and** whether Round 4 shows times or only points. |
| 5 | 🔴 | **Girls' teams need female volunteers.** One volunteer walks with each team the whole round. | Assign 2 female volunteers (Red, Green) and 2 male volunteers (Blue, Yellow). Pick SH2 staff by who sits on which side. |
| 6 | 🟠 | **Prayer times.** Most participants are Muslim, and a 60–90 min Round 3 + Round 4 can overlap Dhuhr/Asr (or Jumu'ah on a Friday). | Check the event date and the salah times. Schedule the break **between** Round 3 and Round 4, never inside a puzzle block. |
| 7 | 🟠 | **Code Red and the hint round run while puzzle timers are running.** The site has no pause, so a team can say "the blackout cost us time". | Put Code Red during a walk, or say at the briefing: "the timer does not stop for Code Red". If it must happen mid-puzzle, the head coordinator moves that START later by the same time in **Records**. |
| 8 | 🟠 | **Same answers at every venue.** The next team at a venue gets the same puzzle (Four Chips is always 7408 · 7432 · 7408 · 7402). A participant could WhatsApp the answer to a friend in another team. | Phones go into the team's file bag at the briefing (the volunteer's phone is the only phone). |
| 9 | 🟠 | **The hint-round token = "1 free hint" for the whole round,** but the site's "free hints" setting counts per puzzle. | Keep free hints at 0. When a team uses its token, the head coordinator crosses out that one hint in **Records** (it stays listed, so it can be checked). |
| 10 | 🟠 | **Scores can go negative** (−1 × many hints on an unsolved puzzle: 5 − 8 = −3). | Decide: allow it, or cap hints at 2 per puzzle (each puzzle has exactly 2 printed hints, so that is the natural cap). |
| 11 | 🟠 | **Kit-bag mix-up breaks the whole mystery.** 16 bags, 4 roles, colour and role must match the lookup row. | Two people pack, one checks against the lookup table. Seal and label each bag (colour + tiny role code). Re-check after the offer is accepted. |
| 12 | 🟠 | **Hostage crossword timing.** The 10 + 2 timer vs the T+25 deadline in the old flow. | Decide one rule. The SH2 phone uses whatever ⚙ Setup says. |

---

## 2. What the live site was tested for

**54 automated checks, all passing.** The suite is `tests/live_site_contingency.mjs`, so it can be run again after any change.

| Area | Checked |
|---|---|
| 🛡 Wrong or bad input | Unknown team, wrong time, taps from a wiped session, duplicate taps, very long text, HTML in names/messages, absurd settings (clamped), duplicate puzzle ids |
| 🔑 Permissions | Volunteers cannot cross out, cannot message everyone, cannot enter corrections, cannot change settings or wipe. A volunteer PIN works when set, and 0000 stops working once `ADMIN_PIN` is set. Volunteers can't see the phone list. |
| 🧮 Scoring | Same second = same place. Solve 9 s after 12:00 counts, 15 s after doesn't (and is flagged). Solve with no START is flagged and gets 0. Two phones pressing START (earliest counts). Laptop + phone solve (earliest counts). Gave up then SOLVED (stays not solved). A hint after the solve is not charged. Crossed-out solve. Undo after 30 s ignored. Tie order. Every new scoring option. |
| 📱 Phones | A single tap doesn't start. Reload mid-timer. Offline taps survive a reload and upload with their real time. **A phone clock 5 min wrong still records the right time.** Second phone for the same team. TIME UP after 12:00. Wipe while a phone was offline (old taps refused). **Server down** (timer keeps running, taps wait, then upload). Wrong admin code. Three teams pick Boys (warning). Big screen without points. "Start all" in SH2. |
| 🚪 Safeguards | "Wait outside" while the next venue is occupied, and it clears by itself. Board hidden from team phones (host can turn it on). Phones poll less when nothing runs. |

### Limits of the site (by design, know them)

| Limit | Meaning on the day |
|---|---|
| A volunteer's phone can record for any team. | Trust model: volunteers are ours. Every tap shows who made it and from which phone (Records). |
| Free database = 500,000 commands a month. | About 40,000 per hour with 10 screens on while timers run. Rehearsal + event day is fine. **Don't leave laptops and the big screen open for days.** Delete the project after the event. |
| The timer cannot be paused. | Corrections go through Records (move START, add/cross out). |
| Wiping records while a phone is offline throws away that phone's unsent taps. | Only wipe after the rehearsal, never during the event. |
| Every tap needs a volunteer to press it. | Paper score slips stay the backup. |

---

## 3. Risk register

### 3a. Technology

| What could go wrong | Prevention | If it happens |
|---|---|---|
| No signal in a venue (labs, library) | Offline queue is built in; test every venue on rehearsal day. | Keep tapping. The ⏳ number shows unsent taps. They upload later with the correct times. |
| Site or database down | Rehearse; check Vercel and Upstash dashboards that morning. | Phones keep timing. Paper slips are the record of truth. Enter them in Records afterwards. |
| Volunteer's phone dies | Full charge, power bank per volunteer, screen brightness low. | Log in on any phone as the **same team**: everything recorded so far appears. |
| Volunteer taps the wrong button | Two-tap on big buttons; 30 s Undo. | Head coordinator crosses out in Records. |
| Volunteer forgets START | Volunteer card: "puzzle in hands → START". | Enter START from the paper slip time in Records. |
| Phone shows a wrong team or role | 🟢 Gold **Switch** button in the header. | Switch → log in again. |
| Puzzle laptop sleeps or the browser closes | Power plugged in, sleep off, page saved offline from 📁. | Re-open the saved file. Its settings are kept. |
| Laptop reports a solve for the wrong team | Laptop picks the team whose timer is running at that puzzle. | Phone and laptop both record; head coordinator crosses out the wrong one. |
| Morse Lock (Arduino): USB unplugged, port changes, firmware old | Reinstall firmware from the page (⚙ → Install) the day before. Tape the cable. | Page reconnects itself. Printed Morse card = fallback. |
| Four Chips board (ML-444T): no power, loose wire, dead chip | Spare 7408/7432/7402, spare jumper wires, check all 4 circuits that morning. | Keeper card has the answers. Swap the chip, restart the timer via Records if time was lost. |
| Picture Restore: team insists a correct answer was refused | Answers ignore typed units; check tolerance on the Keeper card. | Keeper card lists common slips (450/60/600/48). If the answer is right, the head coordinator records the solve at the time of the refused attempt. |
| Projector / big screen fails | Test HDMI; second laptop ready. | Read scores from the head coordinator's phone. |
| Files code leaks to a participant | Only Keepers and coordinators get it. | Change it: `FILES_CODE=new node ops/sync-files.mjs`, push. |

### 3b. Physical and venue

| What could go wrong | Prevention | If it happens |
|---|---|---|
| Boys and girls meet in a corridor or room (Venue 3 crossover) | 🟢 "Wait outside" warning; walk routes that don't cross; staggered moves. | Volunteer stops the team and waits. Time lost while waiting is not charged (START is tapped only when the puzzle is in hands). |
| Room locked or occupied by a class | Book rooms in writing, get keys the day before. | Swap to a spare room; change the venue name in ⚙ Setup (records are kept). |
| Lights can't be switched off for Code Red | Check every venue (open item). | Siren clip on a phone/speaker. |
| Lights off = someone trips, or equipment is knocked over | Only 10 s; Keepers say "stay where you are" before it happens. No stairs during blackout. | First aid kit at SH2. |
| Walking takes longer than 5 min (stairs, crowds at a fest) | Time each walk on rehearsal day. | Timer starts only at handover, so walking time never costs points. |
| Printed papers missing or wrong (pages 41–49, fakes 43/44, newspapers, offer letters, Shadow cards, crosswords, slips, ballots) | Print checklist; count by venue; one spare set per venue. | Spare set in the head coordinator's bag. |
| Kit bags handed to the wrong team | Labels + check by 2 people (see #11). | Swap before the team opens it; if opened, decide immediately (ruins only if the imposter tells are wrong). |
| Envelopes 1/2 given in the wrong order | Keepers hold only envelopes marked 1 and 2, and wait for the head coordinator's reply. | Head coordinator decides; the record of who finished Puzzle 2 first is on the board. |

### 3c. People and social

| What could go wrong | Prevention | If it happens |
|---|---|---|
| Segregation broken (seating, rooms, mixed volunteers) | Female volunteers for girls' teams; separate SH2 sides; separate walking times. | Stop and separate at once. |
| Volunteer helps a team (or is accused of it) | Script: Keepers only read the 2 printed hints. | Hint tapped on the phone. Every tap is logged with time and name. |
| Team says "the timer started too early" | START only when the puzzle is in their hands; volunteer shows the team the phone when tapping. | Records show the exact START time and who pressed it. Paper slip signed by the team settles it. |
| Imposter declines; nobody accepts | No-imposter path exists (plain bags, "still checking" newspaper). | Follow the no-imposter row; Round 4 "Clean" is correct for everyone. |
| Imposter reveals themselves, or a team guesses from the timings | 🟢 Board hidden from team phones. Don't project live times during Round 3. | Decide #4 before the day. |
| Round 4 accusations get personal or heated | Rule: accuse a **team**, never a person; host cuts off personal remarks; 90 s timers. | Host stops the round; secret ballot proceeds. |
| A participant is upset by the "death" storyline | Briefing says it is fiction; mild wording. | Volunteer checks on them; they can sit out. |
| Team of 3 vs team of 4 | Decide team size (open item); hostage counts differ (2 vs 3). | Unlock rule already covers both. |
| Member needs the washroom or falls ill mid-puzzle | Briefing: "the timer does not stop". | For illness: head coordinator decides and adjusts in Records; note it on the slip. |
| Photos of participants without consent (especially girls) | Ask at registration; photographers briefed. | Delete on request. |
| Fire alarm or real emergency | Know the exits of every venue; volunteers know them. | Safety first; scores for that block are void or re-run, as the head coordinator decides. |

### 3d. Scoring and fairness

| Risk | Status |
|---|---|
| Each puzzle is played by only **3** teams, so the 4th place (7 points) never happens and teams play different puzzle sets. | Same maximum for everyone (3 × 15 + crossword 15). Difficulty differences remain. Say so at the briefing, or use × multipliers in Setup to balance. |
| Ties | 🟢 Same second = same place; tie-break order is a setting and is written on the Scores page. |
| Late taps | 🟢 10 s grace, then refused and flagged. |
| Missing START | 🟢 Flagged "no start time → fix in Records". |
| Changing timer settings mid-event changes running timers too. | Don't change timer settings during the round. |
| Shadow card solve | 🔴 Decide (#4). |
| Hint token | 🟠 Cross out one hint (#9). |
| Round 4 scoring | 🟠 Not final; ballots must be printed before the day. |

---

## 4. Complaint playbook

Every answer comes from the records, never from memory. Keep the 5-minute dispute window after the scores go up.

| Complaint | Evidence | Answer |
|---|---|---|
| "Our timer started before we had the puzzle." | Records: START time, by whom; paper slip | Compare with the signed slip. If the slip is later, enter the slip time as a correction. |
| "We solved it before the volunteer tapped." | Laptop solve (if any), slip signature time | The earliest recorded solve already counts (phone or laptop). |
| "We were charged a hint we didn't take." | Records: each hint with time and name | Cross out if the volunteer confirms the mistake. A hint after the solve is never charged. |
| "The other team got more help." | Hints per team in Records | Keepers can only read 2 printed hints; every hint is logged. |
| "We had to wait outside the room." | "Wait outside" screen; START time | Waiting never costs time: the timer starts only at handover. |
| "Code Red / blackout cost us time." | Code Red time (head coordinator notes it) | Pre-announced rule, or move START by the lost seconds (decision #7). |
| "Our puzzle was harder." | Puzzle list per team | Same maximum for all; rules read at the briefing. |
| "We tied but got placed lower." | Scores page shows the tie rule | Rule printed on the Scores page and read at the briefing. |
| "The laptop refused our right answer." | Keeper card answers and tolerance | If right, record the solve at that moment. |
| "That team is the imposter, they got a free solve." | — | Round 4 is where accusations belong. |

After the event, export both CSVs (Scores → ⬇) **before** deleting anything.

---

## 5. Day before

- [ ] `ADMIN_PIN` set; site redeployed; head coordinator logs in.
- [ ] ⚙ Setup: puzzles, venues, 4 routes, timer, scoring, "show board" off. Save.
- [ ] Every volunteer: open the site on Wi-Fi, name, team, Boys/Girls, Start, Add to Home screen.
- [ ] Rehearsal with fake taps in every venue (signal check). **Phones** tab: everyone ✓.
- [ ] Records → **Wipe all records**.
- [ ] Laptops: pages downloaded from 📁, Live board set, power, sleep off. Morse firmware installed. Four Chips circuits checked, spare chips.
- [ ] Printing done and counted; 16 kit bags packed, checked by two people, sealed.
- [ ] Lights / siren tested per venue. Walk times measured.
- [ ] Power banks; first-aid kit; venue keys; spare paper set.
- [ ] Prayer times checked against the schedule.

## 6. On the day: emergency card (print for the head coordinator)

| Problem | First move |
|---|---|
| Phone dead | Same team on another phone |
| No internet | Keep tapping; paper slips |
| Wrong tap | Undo (30 s) or Records → ✖ |
| Room occupied | Wait outside (phone shows who) |
| Hardware fails | Fallback card; Keeper card; adjust START in Records |
| Dispute | Records + slip, within 5 min, final |
| Emergency | People first; void that block |

---

## 7. Decisions still needed

1. New 3-venue timeline: where the hint round and Code Red fall.
2. How the Shadow card's solve is recorded, and what Round 4 shows on screen.
3. Hint cap (2 per puzzle?) or allow negative totals.
4. Hostage crossword: 10 + 2 timer or T+25 deadline.
5. Participants' phones in the file bag during Round 3?
6. Team size 3 or 4.
7. Round 4 scoring.
