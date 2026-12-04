// STEMQUEST Round 3 · Mirza's Morse Lock
// One Arduino (Uno/Nano), one buzzer, 5 push buttons.
// The buzzer plays 4 colour words (each colour once, random order) in Morse, one word per press of black.
// Dots are short HIGH beeps, dashes are long LOW beeps (4 dots long), so they are easy to tell apart.
// Every word (also when heard again) starts with a rising "whoop", so teams know a word is starting.
// The team presses the colours in the same order. Checked only after all 4 presses.
//
// Replays: the first time each word plays is free; every repeat (hold black, or going round
// past word 4 again) uses one replay. 3 per team (same for everyone).
//
// Wiring (every button: one leg to the pin, other leg to GND; internal pull-ups are used)
//   Red button    -> D2
//   Blue button   -> D3
//   White button  -> D4
//   Yellow button -> D5
//   Black button  -> D6   (short press = next word, hold 1 s = the same word again;
//                          a new sequence comes only from the laptop Keeper panel)
//   Buzzer +      -> D9, buzzer - -> GND
//   Built-in LED D13 flashes with every beep and stays lit when the lock opens.
//
// Serial, 115200 baud, one command per line (sent by the laptop page):
//   PLAY      play the next word (after word 4 it goes back to word 1)
//   REPLAY    play the last word again
//   CLEAR     forget the presses entered so far
//   NEW       new random sequence, reset attempts and replays (Keeper, between teams)
//   REPLAYS n replay budget 0..9, 99 = unlimited (resets the budget now); default 3
//   UNIT n    dot length in ms (80..300), default 180
//   GAP n     silence between letters in ms (500..5000), default 2000
//   WAIT n    silence after the start whoop in ms (500..8000), default 3000
//   PITCH d D dot and dash pitch in Hz (200..4000), e.g. PITCH 1800 650
//   DEMO DOT | DEMO DASH | DEMO START   play one sound on the buzzer (the page's "try the sounds")
//   STATUS    report state
//   ANSWER    Keeper only: buttons and words, e.g. ANSWER RYWB RED,YELLOW,WHITE,BLUE
// Replies: READY, PLAYING <word 1..4>, SYM <.|-|/> (each dot, dash, end of letter), DONE <word>, PRESS <R|B|W|Y> <count>, WRONG <attemptsLeft>,
//          LOCK <seconds>, LOCKED, OPEN, UNIT <n>, REPLAYS <left|-> <max|->, NOREPLAY, STATE ...
// The answer is sent only on the ANSWER command (Keeper panel); never during play.

#define PASSIVE_BUZZER 1   // 1 = passive buzzer (uses tone), 0 = active buzzer (on/off)
#define TONE_HZ 750        // key-press and error beeps
#define DOT_HZ 1800        // dots: short and high (change live with PITCH)
#define DASH_HZ 650        // dashes: long and low
#define DASH_UNITS 4       // standard Morse is 3; 4 makes dashes clearly longer
#define SEQ_LEN 4
#define MAX_WRONG 3
#define LOCK_MS 30000UL
#define HOLD_MS 1000UL      // hold black this long to replay the same word

const uint8_t BUZZ = 9, LED = 13;
const uint8_t BTN[5] = {2, 3, 4, 5, 6};          // red, blue, white, yellow, black
const char *WORD[4] = {"RED", "BLUE", "WHITE", "YELLOW"};
const char LETTER[4] = {'R', 'B', 'W', 'Y'};

uint16_t unitMs = 180, dotHz = DOT_HZ, dashHz = DASH_HZ;
uint16_t gapMs = 2000;            // silence between letters: long, so letters never blur together
uint16_t afterStartMs = 3000;     // silence after the start whoop, before the first dot/dash
uint8_t replaysMax = 3, replaysLeft = 3;   // 255 = unlimited
uint8_t heard = 0;                // bit i set = word i already played this attempt
uint8_t seq[SEQ_LEN], entry[SEQ_LEN], entered = 0, wrong = 0;
uint8_t nextWord = 0;            // index of the word the next black press plays
int8_t lastWord = -1;            // the word played last (for replay)
unsigned long blackDown = 0;
bool opened = false;
unsigned long lockUntil = 0;
bool lastState[5];
unsigned long lastChange[5];
String line;

const char *const MORSE_AZ[26] = {
  ".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---", "-.-", ".-..", "--",
  "-.", "---", ".--.", "--.-", ".-.", "...", "-", "..-", "...-", ".--", "-..-", "-.--", "--.."};
const char *morse(char c) { return (c >= 'A' && c <= 'Z') ? MORSE_AZ[c - 'A'] : ""; }

void beepHz(uint16_t ms, uint16_t hz) {
#if PASSIVE_BUZZER
  digitalWrite(LED, HIGH); tone(BUZZ, hz); delay(ms); noTone(BUZZ);
#else
  digitalWrite(LED, HIGH); digitalWrite(BUZZ, HIGH); delay(ms); digitalWrite(BUZZ, LOW);
#endif
  if (!opened) digitalWrite(LED, LOW);
}

void beep(uint16_t ms) { beepHz(ms, TONE_HZ); }

// Farnsworth-style timing: normal dots and dashes, longer gaps so beginners can write letters down.
void startMarker() {                         // rising whoop: unlike any dot or dash
#if PASSIVE_BUZZER
  digitalWrite(LED, HIGH);
  for (uint16_t hz = 500; hz <= 2500; hz += 50) { tone(BUZZ, hz); delay(12); }
  noTone(BUZZ); digitalWrite(LED, LOW);
#else
  beep(60); delay(80); beep(60); delay(80); beep(60);
#endif
  delay(afterStartMs);
}

void playWord(uint8_t i) {
  lastWord = i;
  Serial.print(F("PLAYING ")); Serial.println(i + 1);
  startMarker();                             // whoop before every word
  const char *w = WORD[seq[i]];
  for (uint8_t j = 0; w[j]; j++) {
    const char *m = morse(w[j]);
    for (uint8_t k = 0; m[k]; k++) {
      Serial.print(F("SYM ")); Serial.println(m[k]);
      if (m[k] == '.') beepHz(unitMs, dotHz); else beepHz(unitMs * DASH_UNITS, dashHz);
      if (m[k + 1]) delay(unitMs);             // inside a letter: short gap, so a letter sounds like one burst
    }
    Serial.println(F("SYM /"));
    if (w[j + 1]) delay(gapMs);                // between letters: long silence
  }
  Serial.print(F("DONE ")); Serial.println(i + 1);
}

void reportReplays() {
  Serial.print(F("REPLAYS "));
  if (replaysMax == 255) Serial.println(F("- -"));
  else { Serial.print(replaysLeft); Serial.print(' '); Serial.println(replaysMax); }
}

// A word's first play is free; hearing it again costs one replay.
bool mayPlay(uint8_t i) {
  if (!(heard & (1 << i))) { heard |= 1 << i; return true; }
  if (replaysMax == 255) return true;
  if (replaysLeft == 0) { Serial.println(F("NOREPLAY")); beepHz(150, 200); return false; }
  replaysLeft--; reportReplays();
  return true;
}

void playNext() {
  if (opened) return;
  if (!mayPlay(nextWord)) return;
  if (nextWord == 0 && entered) { entered = 0; Serial.println(F("PRESS - 0")); }   // a new round of listening
  playWord(nextWord);
  nextWord = (nextWord + 1) % SEQ_LEN;
}

void replayWord() {
  if (opened) return;
  if (lastWord < 0) { playNext(); return; }
  if (mayPlay(lastWord)) playWord(lastWord);
}

void newSequence() {
  for (uint8_t i = 0; i < SEQ_LEN; i++) seq[i] = i;          // each colour exactly once, shuffled
  for (uint8_t i = SEQ_LEN - 1; i > 0; i--) { uint8_t j = random(i + 1), t = seq[i]; seq[i] = seq[j]; seq[j] = t; }
  entered = 0; wrong = 0; opened = false; lockUntil = 0; nextWord = 0; lastWord = -1;
  heard = 0; replaysLeft = replaysMax;
  digitalWrite(LED, LOW);
  Serial.println(F("READY"));
  reportReplays();
}

void openLock() {
  opened = true;
  digitalWrite(LED, HIGH);
  Serial.println(F("OPEN"));
  const uint16_t notes[4] = {523, 659, 784, 1047};
  for (uint8_t i = 0; i < 4; i++) {
#if PASSIVE_BUZZER
    tone(BUZZ, notes[i], 140); delay(170);
#else
    beep(120); delay(60);
#endif
  }
}

void colourPressed(uint8_t c) {
  if (opened) return;
  if (millis() < lockUntil) { Serial.println(F("LOCKED")); return; }
  entry[entered++] = c;
  Serial.print(F("PRESS ")); Serial.print(LETTER[c]); Serial.print(' '); Serial.println(entered);
  beep(40);
  if (entered < SEQ_LEN) return;
  bool right = true;
  for (uint8_t i = 0; i < SEQ_LEN; i++) if (entry[i] != seq[i]) right = false;
  entered = 0; nextWord = 0; lastWord = -1;     // after any attempt, listening starts again at word 1
  heard = 0;                                   // ...and each word's next play is free again (replays are not refilled)
  if (right) { openLock(); return; }
  wrong++;
  if (wrong >= MAX_WRONG) {
    wrong = 0; lockUntil = millis() + LOCK_MS;
    Serial.print(F("LOCK ")); Serial.println(LOCK_MS / 1000);
  } else {
    Serial.print(F("WRONG ")); Serial.println(MAX_WRONG - wrong);
  }
  beepHz(500, 200);                            // low buzz: wrong
}

void handleCommand(String c) {
  c.trim(); c.toUpperCase();
  if (c == "PLAY") playNext();
  else if (c == "REPLAY") replayWord();
  else if (c == "CLEAR") { entered = 0; Serial.println(F("PRESS - 0")); }
  else if (c == "NEW") newSequence();
  else if (c.startsWith("REPLAYS ")) {
    int r = c.substring(8).toInt();
    if (r >= 0 && r <= 9) replaysMax = r; else if (r == 99) replaysMax = 255;
    replaysLeft = replaysMax;
    reportReplays();
  }
  else if (c.startsWith("UNIT ")) {
    int u = c.substring(5).toInt();
    if (u >= 80 && u <= 300) unitMs = u;
    Serial.print(F("UNIT ")); Serial.println(unitMs);
  }
  else if (c.startsWith("GAP ")) {
    int g = c.substring(4).toInt();
    if (g >= 500 && g <= 5000) gapMs = g;
    Serial.print(F("GAP ")); Serial.println(gapMs);
  }
  else if (c.startsWith("WAIT ")) {
    int w = c.substring(5).toInt();
    if (w >= 500 && w <= 8000) afterStartMs = w;
    Serial.print(F("WAIT ")); Serial.println(afterStartMs);
  }
  else if (c.startsWith("PITCH ")) {
    int sp = c.indexOf(' ', 6);
    int d = c.substring(6, sp).toInt(), D = sp > 0 ? c.substring(sp + 1).toInt() : 0;
    if (d >= 200 && d <= 4000) dotHz = d;
    if (D >= 200 && D <= 4000) dashHz = D;
    Serial.print(F("PITCH ")); Serial.print(dotHz); Serial.print(' '); Serial.println(dashHz);
  }
  else if (c == "DEMO DOT") beepHz(unitMs, dotHz);
  else if (c == "DEMO DASH") beepHz(unitMs * DASH_UNITS, dashHz);
  else if (c == "DEMO START") { uint16_t w = afterStartMs; afterStartMs = 0; startMarker(); afterStartMs = w; }
  else if (c == "ANSWER") {
    Serial.print(F("ANSWER "));
    for (uint8_t i = 0; i < SEQ_LEN; i++) Serial.print(LETTER[seq[i]]);
    for (uint8_t i = 0; i < SEQ_LEN; i++) { Serial.print(i ? ',' : ' '); Serial.print(WORD[seq[i]]); }
    Serial.println();
  }
  else if (c == "STATUS") {
    Serial.print(F("STATE open=")); Serial.print(opened);
    Serial.print(F(" entered=")); Serial.print(entered);
    Serial.print(F(" attemptsLeft=")); Serial.print(MAX_WRONG - wrong);
    long l = (long)(lockUntil - millis());
    Serial.print(F(" lock=")); Serial.print(l > 0 ? l / 1000 : 0);
    Serial.print(F(" unit=")); Serial.print(unitMs);
    Serial.print(F(" word=")); Serial.println(nextWord + 1);
    reportReplays();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZ, OUTPUT); pinMode(LED, OUTPUT);
  for (uint8_t i = 0; i < 5; i++) { pinMode(BTN[i], INPUT_PULLUP); lastState[i] = HIGH; lastChange[i] = 0; }
  randomSeed(analogRead(A0) ^ (analogRead(A1) << 5) ^ micros());
  newSequence();
}

void loop() {
  while (Serial.available()) {
    char ch = Serial.read();
    if (ch == '\n') { handleCommand(line); line = ""; }
    else if (ch != '\r' && line.length() < 32) line += ch;
  }
  unsigned long now = millis();
  for (uint8_t i = 0; i < 5; i++) {
    bool s = digitalRead(BTN[i]);
    if (s != lastState[i] && now - lastChange[i] > 30) {   // debounce
      lastChange[i] = now; lastState[i] = s;
      if (i < 4 && s == LOW) colourPressed(i);
      if (i == 4 && s == LOW) blackDown = now;
      if (i == 4 && s == HIGH && !opened) {                 // act on release: short = next, long = same again
        if (now - blackDown >= HOLD_MS) replayWord(); else playNext();
      }
    }
  }
}
