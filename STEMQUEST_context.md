# STEMQUEST – Full Context (for continuing in a new chat)

Paste or attach this file at the start of a new chat. It summarises everything decided so far about STEMQUEST Rounds 3 and 4.

## 1. Who and what

- I am a coordinator of **STEMQUEST**, an event at my college's fest **STEM 2026 (STEM'26)**, Anjuman Institute of Technology and Management (AITM).
- The event is run by the **STEMQUEST Team**. It is **not** under the IoT Club: never mention the IoT Club in any document, and credit documents to "STEMQUEST Team".
- Tagline: **"Lies in disguise. Truth in surprise."**
- My job: designing and running **Round 3 and Round 4**. Other co-coordinators handle Rounds 1 and 2 and help with the rest.
- Living design doc (v3, most detailed, includes story bible, puzzles and evaluation): https://claude.ai/artifact/Wc76Jg5AaveouDysxJsmTa

### The four rounds (from the official synopsis)

| Round | Name | Summary | Venue |
|---|---|---|---|
| 1 | Flash Memory | Objects shown 3–4 s; teams sketch and name them. Top 8 teams qualify. | Seminar Hall 2 |
| 2 | Neural Echo | Team members take turns answering technical prompts into a mic; on "SWITCH" the mic passes on. | Seminar Hall 2 |
| 3 | Now You See Me, Now You Don't | Multi-location investigation; teams collect evidence (clues). | 4 puzzle venues + SH2 |
| 4 | The Endgame | Teams use the evidence to identify the imposter, with a courtroom-style verdict. | Seminar Hall 2 |

## 2. Hard constraints

- **4 teams** reach Round 3: **2 boys' teams and 2 girls' teams**. Team size is **3 or 4 (not yet decided)**.
- **Gender segregation at every level.** Most participants are Muslim. Boys and girls use separate venues, sit on separate sides, and never share a room for puzzles.
- **Keep it simple for volunteers.** Volunteers must never make judgement calls; they deliver pre-labelled items and follow scripts. Only the head coordinator (me) knows who the imposter is.
- **Scoring must be fully objective** (counts, recorded times, secret ballots) so no team can complain about evaluation. This applies to Round 2 and Round 3 as well.
- The imposter role must be **tempting** (benefits outweigh risk) but the imposter must be **findable but not obvious**: not 1-vs-3, everyone should look somewhat suspicious.
- Venue classes are **time-blocked**: all teams move between venues at the same time.

## 3. Venues and routes

| Venue | Use |
|---|---|
| Seminar Hall 2 (SH2) | Rounds 1, 2, 4; Round 3 briefing; Round 3 hostages wait here and solve the hostage puzzle |
| Innovation Centre (IC) | Boys' venue, 2 puzzles |
| Library (LIB) | Boys' venue, 2 puzzles |
| Digital Lab (DL) | Girls' venue, 2 puzzles |
| EC Lab (EC) | Girls' venue, 2 puzzles (called EC Lab in older notes) |

| Team | File colour | Venue 1 (Block A) | Venue 2 (Block B) | Venue 3 (after Venue 2, changed Dec 2026) |
|---|---|---|---|---|
| Boys 1 | Blue | Innovation Centre | Library | Digital Lab |
| Boys 2 | Yellow | Library | Innovation Centre | EC Lab |
| Girls 1 | Red | Digital Lab | EC Lab | Innovation Centre |
| Girls 2 | Green | EC Lab | Digital Lab | Library |

**Route change (Dec 2026):** after the second venue, teams no longer go straight back to SH2. Library → Digital Lab and Digital Lab → Library; Innovation Centre → EC Lab and EC Lab → Innovation Centre. The organisers have made the matching "where next" clue images themselves (in `story/images/`: `lib to dig.png`, `Dig to lib.png`, `innov to ec.png`, `ec to innov.png`). What happens at Venue 3 is not yet recorded here; the timeline below still shows the old plan.

Each venue holds exactly one team at a time, so the same puzzle is reused for both teams that visit a venue and copying is impossible.

## 4. The story (full story bible is in the design doc)

- **Dr. Rehan Mirza** (fictional), inventor of **HELIX** (low-cost sensor that detects contaminated drinking water), has **gone missing along with the HELIX file**.
- **The Archivist** = masked host, Mirza's record-keeper who carries out his instructions. **The Keepers** = venue volunteers, Mirza's assistants who guard his locks and hold his notebook pages; they may only read his two pre-written hints (this is why volunteers can't help more). **The Buyer** = unseen rival who wants HELIX; communicates only through sealed envelopes.
- Mirza built **HELIX-SHIELD**: 4 puzzle locks in the rooms where he worked, 1 encrypted page left with the Archivist (the hostage puzzle), 5 notebook pages describing a traitor, and a security system that marks suspects.
- **Key announced rule:** "Mirza's system will mark those it suspects. It is never certain. It always marks more than one." Each of SHIELD's 5 traps marks two teams; only the traitor is caught by every trap (this justifies the twin teams).
- Lockdown explains runner + hostages; solving a lock = Keeper tells the Archivist the lock vouches for the team = one more member cleared.
- Hint round: sealed envelopes from the Buyer arrive at each venue (Keepers hand over whatever arrives without reading). The offer letter + Shadow card (code to Mirza's last lock, already cracked by the Buyer) go to the fastest team; others get the informant's puzzle + hint token and the 2 extra pages = fake pages planted by the helper (reused page numbers 43/44, single underline): a coffee ring and a paper clip, each pointing at a different innocent team.
- **Code Red:** Mirza found dead; SHIELD detects the cloned investigator pass, cuts power (lights off) and reissues every pass, pen and file copy (kit bags); its traps mark suspects. Newspaper leaks the death; the Buyer stopped the morning delivery to one building wing (the imposter's gender wing = imposter + Twin A), so that wing gets a different city paper, THE CITY HERALD, with word-for-word the same news (subtler option: same paper, different font). Both papers print a leaked phone chat in which the helper admits planting the coffee and paper-clip clues (plain words, not a riddle).
- Twist is an escalation, not a reversal (rejected: "he faked his death"). Round 4: the Archivist presides; Inquiry card = reading SHIELD's logs; ballots = jurors.

## 5. Round 3 flow (60 minutes; L9 dropped)

Each puzzle has a hard 10-minute limit from when it is given; fast teams move on early; times are the latest. All teams walk together.

| Latest time | Where | What |
|---|---|---|
| T+0–5 | SH2 | Briefing by the masked Archivist. Runner takes file + ID card to Venue 1; the rest stay as hostages and get the Witness Page. |
| T+5–15 | Venue 1 | Puzzle 1 (solo runner) → releases one hostage |
| T+15–25 | Venue 1 | Puzzle 2 (team) → releases the rest |
| T+25–30 | Venue 1 | **Hint round**, exactly 5 min per team (starts when the team solves Puzzle 2) |
| T+30–35 | Walking | All teams to Venue 2 |
| T+35–45 | Venue 2 | Puzzle 3 |
| T+40 | All venues | **Code Red**: lights off 10 s (or siren), newspaper, kit bags |
| T+45–55 | Venue 2 | Puzzle 4 (imposter skips it with the Shadow card) |
| T+55–60 | SH2 | Return |

Unlock: team of 4 = 3 hostages (P1 releases 1, P2 releases 2); team of 3 = 2 hostages (1 and 1). Unsolved after 10 min → hostages released anyway, page given, 0 points. Hostage puzzle solvable only in SH2 until T+25.

### Hint round (imposter selection)

- Keeper messages head coordinator "[Colour] finished Puzzle 2". Head coordinator replies with an envelope number; Keepers hold sealed envelopes marked only 1 and 2.
- **Envelope 1 (offer)** goes to the **first team to finish Puzzle 2**: offer letter + Shadow card. Team writes ACCEPT/DECLINE on a reply card; Keeper sends it privately to the head coordinator and tells nobody.
- Accept → imposter; keeps Shadow card; gets nothing else. Decline → returns Shadow card, gets Envelope 2; the offer passes to the next team to finish Puzzle 2.
- **Envelope 2 (Buyer's hint envelope)** for everyone else: Informant Note puzzle (solve in 5 min → 1 hint token) + 2 extra pages (the fakes), given whether solved or not.
- No acceptance by T+30 → no imposter.

## 6. Clue system (5 real + 2 fake) — revised Dec 2026

**Delivery:** every solved venue gives one printed **notebook page** from Mirza: front = an easy riddle naming the **next venue**, back = an easy riddle giving **one clue** about the imposter. The hostage puzzle page has a clue only. Real pages: signed **R.M. underlined twice**; fakes: **single underline** and **reused page numbers 43 and 44**.

| Page | Given at | Next venue (riddle) | Clue | Tell in the kit | Imp | A | B | C |
|---|---|---|---|---|---|---|---|---|
| p.41 | Innovation Centre | Library | "One file came back a shade too dark" | Darker file copy | ✓ | | ✓ | |
| p.42 | Library (+ I'M POSTER on the wall) | Innovation Centre | "Every badge carries a number. Innocent numbers grow like computer memory: 2, 4, 8, 16 … keep doubling." (512 = 2⁹ is on it; 526 is not). The numbers are never named, so every badge is suspect | ID card No. 526 (all innocents 512) | ✓ | | | |
| p.43 | SH2 hostage puzzle | — | "Soon the whole city will read about me. The words will be the same for everyone, but the helper's news comes from a different press." | Gets THE CITY HERALD instead of THE DAILY CIRCUIT at Code Red | ✓ | ✓ | | |
| p.44 | Digital Lab | EC Lab | "The helper's pen changes its coat halfway down" | Pen taped in two colours (top half / bottom half) | ✓ | ✓ | | |
| p.45 | EC Lab | Digital Lab | "Every badge should print clean and clear. One badge stutters, its letters GLITCHED." | Glitched ID card (only 2 exist: imposter 526, Twin C 512) | ✓ | | | ✓ |
| F p.43 | Hint-round envelope | — | "Look for a brown ring on a file" | Coffee ring on file | | | ✓ | |
| F p.44 | Hint-round envelope | — | "The helper keeps their pages together with a paper clip" | Paper clip | | | | ✓ |

**Second-visit pages:** at a team's second venue the Keeper hands a second-visit page: "Where next" now sends the team to its Venue 3 (see the route change in §3; previously back to the Seminar Hall), and "What I saw" gives a clue from the other gender's venues. New page numbers, so only the fakes reuse numbers.

| Venue | 1st visit | 2nd visit |
|---|---|---|
| Innovation Centre | p.41 darker file (Blue) | p.46 glitched card (Yellow) |
| Library | p.42 badge number (Yellow) | p.47 pen (Blue) |
| Digital Lab | p.44 pen (Red) | p.48 darker file (Green) |
| EC Lab | p.45 glitched card (Green) | p.49 badge number (Red) |

So Blue gets file + pen, Yellow badge + glitch, Red pen + badge, Green glitch + file; every venue clue reaches one boys' and one girls' team. Everyone pools evidence in Round 4.

**Kit bags (Code Red)**

| Role | Pen tape | File copy | ID card | Newspaper | Decoy | Matches |
|---|---|---|---|---|---|---|
| Imposter | Changes colour | Darker | 526, glitched | City Herald | — | 5 real |
| Twin A | Changes colour | Normal | 512, clean | City Herald | — | 2 real |
| Twin B | One colour | Darker | 512, clean | Daily Circuit | Coffee ring | 1 real + 1 fake |
| Twin C | One colour | Normal | 512, glitched | Daily Circuit | Paper clip | 1 real + 1 fake |

**Hints that the fakes are fake:** double vs single underline and reused page numbers (the newspaper mentions the double-underline habit); the newspaper's leaked chat (helper: "A coffee ring on one team's file and a paper clip on another team's papers. Those clues are fake."). The leaked chat is in both papers, so every team can learn the fakes.

Newspaper (Code Red): reports Mirza's death ("found dead early today, a day after he went missing… signed every page of his notebook R.M., underlined twice… Police have not yet said how he died.") plus one screenshot of a leaked chat in which the helper admits the coffee and paper-clip clues are fake. It does not point at the imposter. THE DAILY CIRCUIT (serif) goes to Twin B and Twin C; THE CITY HERALD (condensed sans-serif, different layout, same words and chat) goes to the imposter and Twin A. If no imposter: everyone gets a version without the chat, ending "Police are still checking whether anyone inside helped."

**I'M POSTER** (Library wall + a copy on the EC Lab wall): looks like an ordinary "RULES OF THIS ROOM" notice signed "Posted by: I'M POSTER" (say it fast). Hidden rules: same colour cover (darker file), one ink cap to tip (two-tone pen), membership numbers on the ladder 2, 4, 8, 16 … (badge 526), a badly printed card is not valid (glitched ID), notice who printed the paper (different newspaper); mixed with normal rules.

Image prompts for every printed paper (notebook pages, fakes, poster, newspaper, ID cards, offer letter, Shadow card, Informant Note): `docs/image_prompts.md`.

### Lookup (head coordinator only)

| Imposter | Twin A | Twin B | Twin C |
|---|---|---|---|
| Blue | Yellow | Red | Green |
| Yellow | Blue | Green | Red |
| Red | Green | Blue | Yellow |
| Green | Red | Yellow | Blue |

16 bags pre-packed (4 per colour). No imposter: use the first-offered team's row but give it a plain bag; all get the "still checking" newspaper (no leaked chat).

## 7. Round 4 – The Endgame (SH2, ~30 min)

1. Evidence on screen via phone/document camera (no one crosses the hall).
2. Official Round 3 score sheet (solve times only) on screen.
3. 90-second opening statement per team (imposter must speak too).
4. One Inquiry card per team: a factual question answered from the records.
5. Cross-questions: one per team, 30 s to answer.
6. Secret ballot: each team marks every other team **Killer** or **Clean** (any number, including none).
7. Reveal: ballots read, imposter shows signed offer letter + Shadow card.

## 8. Evaluation (all objective; full detail in the design doc)

**Round 3 live scoring (decided 5 Dec 2026, replaces the older scheme below; built into the STEMQUEST Live site, `ops/`):** one volunteer phone per team, walking with the team to every venue; one phone in SH2 for the hostage crossword (all 4 teams). The volunteer taps START when the puzzle is in the team's hands. Timer 10 min + 2 min extra for everyone, then time up (a solve in the extra 2 min counts normally). Per puzzle, solved teams are ranked by time across all 4 teams: **15 / 12 / 10 / 7**; not solved = **5**; **−1 per hint**; same second = same place. Final order: total, then puzzles solved, then less total time. The puzzle list and each team's order are editable on the site (⚙ Setup). Round 4 evaluation not yet finalised. **Later the same day:** volunteers choose Boys or Girls for their team colour at login, and the routes follow (Boys 1/2, Girls 1/2; the first team of that side in the order Blue, Yellow, Red, Green takes route 1). The host can change every scoring rule in ⚙ Setup (points by place, rank boys and girls separately, tie window, extra-time penalty, free hints, grace, × per puzzle, tie-break) and clear anything in Records → Clear and restart. Phones warn "Wait outside" when the next venue is still occupied; team phones do not show the board. Hints after a solve are not charged. Risk audit and decisions needed: `docs/round3-4_risk_audit.md`; site test suite: `tests/live_site_contingency.mjs` (54 checks).

**Older scheme (superseded) · Round 3 (max 75):** 10 per venue puzzle solved (40); 10 for the hostage puzzle (by T+25); venue-puzzle speed compared only with the other team that did the same puzzle: faster 5, slower 2 (20); hostage-puzzle speed ranked across all 4 teams 5/3/2/1; −3 per hint (hint-round token = one free hint). Solved = matches printed key (case/spaces ignored); wrong attempts free. Time = solved − given in seconds; exact tie = 4 each; hint round is exactly 5 min for every team; Shadow card = Puzzle 4 solved at handover. Unsolved after its 10 min = 0 but page still given; hostages released anyway.

**Score slip** per team per puzzle: time given, time solved (HH:MM:SS), hints with time/token, Keeper + team signatures at solve time; one synced clock. Keepers never: help beyond 2 printed hints, judge partial answers, stop clocks, change signed slips.

**Round 4:** pre-printed ballot (Killer/Clean per other team), signed, sealed, collected simultaneously; +10 per correct mark (max 30); blank/double tick = wrong; imposter's own ballot unscored; imposter +20 per Clean, −10 per Killer; no imposter = Clean is correct for all; speeches unscored.

**Final = R3 + R4.** Ties: more correct R4 marks → more puzzles solved → lower total solve time.

**Round 2 (qualifier, my proposal):** 3-min turn, category read out, SWITCH on a 20-s timer beep, +1 valid (printed list 40+), 0 repeat, −1 not on list, −1 per 5 s silence; two tallies + audio. Top 2 boys + top 2 girls. Ties: fewer −1s, then 30-s sudden death.

**Disputes:** rules read aloud and printed on slips; sample slip shown at briefing; scores on screen; 5-min dispute window; settled only from slips/recordings by head coordinator; final.

## 9. Existing puzzle assets

- **Round 3 Quiz** (PDF): 10 science MCQs; first letters spell **FILE WAS NEW**. Teams must get a blank copy (the shared PDF has answers filled in).
- **Gate Decoder** (HTML, laptop): 6 stages of logic expressions on waveforms; output bits → ASCII letters spelling **POISON**. Settings: WORD, STAGES, SEED. Comes with a **Gates Sheet** (PDF: symbols, truth tables, worked examples).
- **Clear the Picture** (HTML, laptop): 5 circuit/electrical questions (Ohm's law, series, parallel, power, capacitive reactance; 2% tolerance); each correct answer unblurs a picture (a water bottle with a sensor, fits HELIX). Has 4 "cards" with destination + clue text that still use **old venue names** (Electronics Lab, Classroom block) and need updating; card 4 uses an easier "simple" set (fairness risk: use the same set for both teams).

## 10. Puzzles (current design)

Boys' and girls' venues mirror each other, so all teams solve the same 4 venue puzzles. Each puzzle has a hard 10-min limit. Each venue: first a solo puzzle (lone runner), then a team puzzle. **Fixed:** Picture Restore and Arduino Vault. Every puzzle: one printed answer, exactly two pre-written hints.

| Story place | Boys | Girls | Solo | Team |
|---|---|---|---|---|
| Mirza's workbench | Innovation Centre | Digital Lab | Resistor Lock | Arduino Vault |
| Mirza's study | Library | EC Lab | Code Notes | Picture Restore |
| Quarantine | SH2 hostages | SH2 hostages | Mirza's Crossword (paper, 2–3 people, replaces the Witness Page) | |
| Buyer's envelope | Venue 1, hint round | Venue 1, hint round | Informant Note (5 min) | |

- **Resistor Lock:** 4 real resistors (4.7k, 1k, 820, 220); add first two digits, keep last digit → **1104** opens a padlocked drawer box.
- **Arduino Vault (fixed):** pre-built button box (Arduino sealed inside; teams never touch wiring): 4 buttons — blue D2, green D4, red D7, yellow D8 — green/red LED, USB to laptop Serial Monitor. Sequence card of 5 questions → pins **4,7,8,2,8**; printed circuit diagram maps pins to colours → **green, red, yellow, blue, yellow**; correct → "VAULT OPEN. KEY: **HX-4782**"; wrong press → red LED, reset. Printed fallback card.
- **Code Notes:** 6 Python snippets → 83,72,73,69,76,68 → **SHIELD**.
- **Picture Restore (physics version, `puzzles/picture-restore/`):** laptop page; 5 two-step physics questions, any order, each repairs a fifth of a pixel photo of Mirza's notebook signature (R, dot, M, dot, then the two underlines last). Reveal = the common clue for every team: **real pages are signed R.M., underlined twice; a single underline is a fake** (backs up the newspaper and exposes the coffee/paper-clip fake pages). No HELIX picture or code word any more; HELIX only appears in the question wording. Q1 Electricity: 9 V battery, LED takes 2 V, 20 mA → resistor **350** Ω. Q2 Motion: 40 kg cart, 0→6 m/s in 3 s → **80** N. Q3 Energy: 12 V, 0.5 A, 10 min → **3600** J. Q4 Pressure: 300 kg tank on 0.5 m², g=10 → **6000** Pa. Q5 Circuits (hard): 24 V, 9 Ω in series with 6 Ω ∥ 6 Ω, power in the 9 Ω → **36** W. Number answers ignore typed units. Wrong answer locks that card 5 s; tip after 2 misses; ⟲ Reset (PIN 1111). Printed: Mirza's Formula Card (participants, A5, 2 per A4; just 10 plain formulas, symbols and g / mA / min values, not grouped by question, no hints) + Keeper card (answers, common slips 450/60/600/48). Teams need pens, paper and a calculator. Keeper still hands over the venue's notebook page (What I saw + where next).
- **Four Chips (gate identification, Digital Lab only, `puzzles/gate-board/build_ident.mjs` → `gate_ident_print.pdf`):** 4 circuits on the Micro Logics ML-444T, one gate each, chips covered; teams test all 4 switch settings and match the chip table → **7408 · 7432 · 7408 · 7402** (AND, OR, AND, NOR). **Bonus for early finishers (3+ min left):** "Mirza's Light Code" card: 10 rows of switch settings for circuits 1–4 → four lights → 16-entry light-pattern code book → letters spelling that team's imposter tell. Card **DL-1** (Red, first visit) → **TWO TONE PEN** (p.44 tell); card **DL-2** (Green, second visit) → **DARKER FILE** (p.48 tell). Extra, not a lock: no hints, Keeper takes the card back, notebook page still handed over. PDF = team card, Keeper card, setup, DL-1, DL-2 (5 pages).
- **Morse Lock (Arduino, built and committed, `puzzles/morse-lock/`):** 4 colour words (red, blue, white, yellow) played as short/long beeps; teams decode and press the 4 colour buttons in order. Web page with Keeper panel, demo, reset, auto-reconnect; LED on pin 13 lights between letters. See `KEEPER_GUIDE.md`. Printed team card `morse_card_print.pdf`: A5, 2 per A4 landscape (cut in the middle); steps, A–Z chart, the 4 colours, 4 write-in word columns.
- **Mirza's Crossword (hostage puzzle, `puzzles/hostage-crossword/build.py` → `hostage_crossword_team.pdf` + `hostage_crossword_keeper.pdf`):** 13 everyday words with school-style clues that fit the story, no tell objects (SCIENTIST, MISSING, WATER, NOTEBOOK, LIBRARY, LOCK, KEY, SECRET, CLUE, DETECTIVE, CAMERA, PHOTO, ENVELOPE); 6 grey squares spell **HELPER**. Reward: 2 **fake** pages, deliberately vague, single underline, reused numbers: F p.43 “The helper’s day always starts the same way, and their papers remember every morning of it.” (coffee ring) and F p.44 “The helper hates loose ends. Everything they carry is held together, nothing out of place.” (paper clip). Two 1-page PDFs: team sheet and Keeper key (fake page texts are on the Keeper key; the fake pages themselves are made separately). **Open:** whether the real p.43 (newspaper tell) is still given here, and whether the hint-round envelope still carries its own coffee/paper-clip fakes.
- **Witness Page (replaced by the crossword):** 7 element riddles (1 decoy: hydrogen) → Cl, O, Ne, P, As, S; register logic clues order them → **CLONE PASS** (foreshadows the cloned pass).
- **Informant Note** (in the Buyer's hint envelope): Caesar +3 "WKH SDJHV DUH WUXH" → **THE PAGES ARE TRUE** (ironic; comes with the forged pages); earns 1 hint token.
- **Backups:** Round 3 Quiz (FILE WAS NEW), Gate Decoder (POISON); printed versions of the vault card and Picture Restore questions.

Still to build: printable sheets for Resistor Lock, Code Notes, Witness Page, Informant Note; notebook pages, I'M POSTER, newspaper, ID cards (image prompts ready in `docs/image_prompts.md`); answer keys, score slips, ballots, kit-packing sheet.

## 11. Open items

- Team size (3 or 4); real Round 3 start time and block lengths.
- Finalise and build the puzzles; blank quiz copies.
- Confirm: EC Lab = the old Analog Lab; whether the Morse Lock replaces the Arduino Vault design above; the hostage-puzzle clue (currently "older newspaper edition").
- Badge riddle strength: glitched + 526 together identify the imposter from ID cards alone; decide if that is acceptable.
- Print notebook pages (real 41–49 double underline (46–49 = second-visit pages); fakes 43, 44 single), both newspapers (Daily Circuit + City Herald) and the no-imposter version, offer letters, Shadow cards, score slips; pack 16 kit bags.
- Round 2 categories with answer lists.
- Check lights can be switched off in all venues (else siren clip).
- Volunteer briefing: release messages, hint-round envelopes, Code Red steps, newspaper excuse.

## 12. Ideas already discussed and dropped

- Perk Box / steal cards / Live Board (an early design). Replaced by fixed tells in kit bags.
- Relay through Library / Innovation / Electronics Lab with a single shared Puzzle Room.
- All teams in one room (clashed with segregation).
- Lying to the imposter that only 2 teams reach Round 4 (felt unfair, no real benefit).
- "Mirza faked his death" twist.
- Choice between taking the file or taking teammates (removed).
