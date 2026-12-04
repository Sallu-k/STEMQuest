# Morse Lock: Keeper guide

The lock plays **4 colour words** (RED, BLUE, WHITE, YELLOW, each once, random order) as short and long beeps.
Teams decode them and press the 4 colour buttons in the same order.

Open `morse_lock.html` in **Chrome or Edge** on the laptop next to the lock. The Keeper panel is behind **⚙** (PIN `1111` until you change it).

---

## 1. Before the event (once)

- [ ] Plug in the lock and open the page. It connects by itself after the first time; if not, click **🔌 Connect** and choose the *USB-SERIAL CH340* port.
- [ ] Keeper → **🎓 Open demo** → **▶ Play demo**. You should hear the whoop, then T-E-A-M, and see it written on screen.
- [ ] During the demo, check that the **LED lights between letters** (and only then).
- [ ] Press each colour button once. The circles on screen fill with that colour. Then click **✖ Clear my presses**.
- [ ] Tune the sound for the room (Keeper → *Sound*). The settings are saved on the lock itself, not on the laptop.
- [ ] Set the success clue (Keeper → *Clue shown on success*) and change the Keeper PIN.
- [ ] Label the physical buttons R / B / W / Y with tape (helps colour-blind players).
- [ ] Turn off laptop sleep and the screensaver. The page also asks the browser to keep the screen on.
- [ ] Have paper and pens on the table for every team.

## 2. Each team

1. Keeper → **New team**. This makes a new order, refills tries and hear-agains, and shows the story intro.
2. **Briefing with the demo (2 min).** On the story screen click **🎓 Show me a demo first** (or **🎓 Demo** on the main page), then **▶ Play demo**. Say:
   - "Every word starts with a **whoop**."
   - "**Short beep** = a dot. **Long beep** = a bar. Write them as you hear them."
   - "When the beeps stop and the **light comes on**, start a **new line**. One line is one letter."
   - "Use the chart to turn each line into a letter. Every word is a colour."
   - "**Black** button = next word. **Hold black** for 1 second = hear it again (3 times only)."
   - "Then press the colour buttons in the same order."
3. Optional: start the **Timer** (Keeper → Timer → ▶ Start). 0 minutes = count up.
4. When it opens: show the code screen, hand over the notebook page, message the Archivist "[Colour] lock open".

## 3. Every Keeper control

| Control | What it does | Saved where |
|---|---|---|
| New team | New order + tries and hear-agains refilled + story intro | lock |
| ⟲ Reset (main page) | Same as New team, without the story. Asks first | lock |
| Clear presses / ✖ Clear my presses | Forgets the colours pressed so far. **No try is used** | – |
| +1 hear again | Gives this team one extra hear-again | lock |
| 👁 Show answer | Shows the 4 colours and words for 20 s. Never sent during play | – |
| Timer | Countdown (or count-up with 0) shown big on the players' screen. Nothing locks at 0 | laptop |
| 🎓 Demo + Demo word | Plays any word (not a colour) and decodes it live on screen. Changes nothing in the round | laptop |
| Hear-agains per team | 0, 1, 2, 3, 4, 5, 9 or unlimited (default 3) | lock |
| Wrong tries before lockout | 1–9 (default 3) | lock |
| Lockout | none, 15 s, 30 s, 60 s, 2 min (default 30 s) | lock |
| Speed | Length of a short beep, 80–300 ms (default 180). A long beep is 4× this | lock |
| Short / long beep pitch | Default 1800 Hz / 650 Hz. Keep them far apart | lock |
| Pause between letters | 0.5–5 s (default 3 s). The LED is lit for this whole pause | lock |
| Pause after whoop | 0–8 s (default 3 s) | lock |
| Restore default sound + rules | Back to all the defaults above | lock |
| Help | 0 sound only (normal) · 1 beeps shown on screen while playing · 2 also shows each colour word as beeps | laptop |
| Laptop speaker also plays the beeps | For a noisy room or a weak or dead buzzer | laptop |
| On-screen colour buttons | For a broken physical button: the screen buttons press for the team | laptop |
| Players may use "Clear my presses" | Shows or hides that button for players | laptop |
| Keeper PIN | Change it from 1111 | laptop |
| Clue shown on success | The code shown when the lock opens | laptop |
| ⬆ Install lock code | Flashes this version onto a new or spare Arduino | – |

## 4. What can go wrong, and what to do

### Hardware and laptop

| What happens | What the system does | What you do |
|---|---|---|
| USB cable pulled or loose | Red banner "Lock disconnected". The answer, tries and hear-agains are kept on the lock | Plug it back in. It reconnects by itself |
| Page reloaded or browser closed | Reconnects by itself on reopen. Same round continues ("Lock restarted. Same round as before") | Nothing |
| Arduino loses power or restarts | Same round continues (kept in the lock's memory). Only a lockout timer is cleared | Nothing |
| "Port busy" | Another tab or the Arduino IDE has the lock | Close the other tab or IDE, then replug the USB |
| Laptop goes to sleep | The page keeps the screen awake while connected. If it still sleeps, it reconnects on wake | Turn off sleep in Windows settings |
| Buzzer too quiet or room too loud | – | Keeper → tick "Laptop speaker also plays the beeps", or move the pitch closer to 2000–2500 Hz (louder on small buzzers) |
| Buzzer dead | – | Tick "Laptop speaker also plays the beeps". The game works from the laptop sound |
| Short and long beeps sound the same pitch | The buzzer is an "active" type (one fixed tone) | Length still differs (4×). Or swap in a passive buzzer |
| A colour button is broken or stuck | – | Tick "On-screen colour buttons" and let the team use the screen |
| Black button broken | – | Use **▶ Next word** and **↺ Hear again** on screen |
| A button registers twice (bounce) | Debounced on the lock (40 ms) | Use ✖ Clear my presses. No try is lost |
| New or replacement Arduino | – | Keeper → ⬆ Install lock code (Chrome/Edge), or upload `morse_lock.ino` with the Arduino IDE |

### Players

| What happens | What the system does | What you do |
|---|---|---|
| Didn't understand how to play | – | Play the demo again (🎓 Demo). Help level 1 shows the beeps on screen |
| Lost their place mid-word | Every word starts with a whoop. The screen shows "Word 2 of 4 · letter 3" | Tell them to hold black to hear the word again |
| Letters blur together | The LED lights between letters | Point at the light. Raise *Pause between letters* (try 4 s) or lower *Speed* (e.g. 220 ms) |
| Short and long beeps hard to tell apart | – | Lower *Speed* (longer beeps) or widen the pitch gap |
| Used all hear-agains and stuck | "No more hear again left" | Give one with **+1 hear again**, or set Help to 1 |
| Pressed a wrong colour by accident | – | **✖ Clear my presses** (no try used) |
| Pressed colours while a word was playing | The lock ignores presses during a word | Wait for the word to end, then press |
| Wrong order | "Wrong order, 2 tries left". Listening restarts at word 1 (each word's next play is free) | – |
| Too many wrong tries | Locked for the lockout time, then the tries are refilled | Wait, or change *Lockout* |
| Team badly stuck or out of time | – | Help level 2 (shows each colour word as beeps), or tell them one word using 👁 Show answer |
| Pressed ⟲ Reset by mistake | Asks to confirm first | If it went through: the new order needs listening again. Give hear-agains if fair |
| Next team overheard the answer | New team / Reset makes a new random order | Always press New team between teams |
| Colour-blind player | – | Buttons labelled R/B/W/Y. The how-to card and chart name every colour |

### Keeper

| What happens | What to do |
|---|---|
| Forgot the PIN | Clear the site data for this page in the browser (the PIN goes back to 1111) |
| Want the same order for the next team | Don't press New team (not recommended: answers spread) |
| Want a fresh order mid-team | ⟲ Reset (asks first) |
| Settings feel wrong after many changes | Restore default sound + rules |

## 5. Defaults

4 words · 3 hear-agains · 3 wrong tries · 30 s lockout · short beep 180 ms at 1800 Hz · long beep 720 ms at 650 Hz · 3 s between letters (LED lit) · 3 s after the whoop · Help 0 · demo word TEAM.
