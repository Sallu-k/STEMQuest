// STEMQUEST Round 3 · Mirza's Morse Lock
// One Arduino (Uno/Nano), one buzzer, 5 push buttons.
// The buzzer plays 4 colour words (each colour once, random order) in Morse, one word per press of black.
// Short beeps are high, long beeps are low and 4x as long, so they are easy to tell apart.
// Every word (also when heard again) starts with a rising "whoop", so teams know a word is starting.
// The team presses the colours in the same order. Checked only after all 4 presses.
//
// Hear again: the first time each word plays is free; every repeat (hold black, or going round
// past word 4 again) uses one hear-again (default 3 per team).
//
// The round (order, tries used, hear-agains left, open) and the Keeper's settings are kept in EEPROM,
// so a restart (USB replug, page reload, power blip) does NOT change the answer.
// Only NEW (Keeper "New team" / page "Reset") makes a new order.
//
// Wiring (every button: one leg to the pin, other leg to GND; internal pull-ups are used)
//   Red button    -> D2
//   Blue button   -> D3
//   White button  -> D4
//   Yellow button -> D5
//   Black button  -> D6   (short press = next word, hold 1 s = the same word again)
//   Buzzer +      -> D9, buzzer - -> GND
//   LED on D13 (with its resistor) -> lights during the pause between two letters ("new letter, new line"),
//                                     stays lit when the lock opens.
//
// Serial, 115200 baud, one command per line (sent by the laptop page):
//   PLAY / REPLAY       next word / the last word again
//   KEY R|B|W|Y         a colour press from the screen (when a real button is broken)
//   CLEAR               forget the presses entered so far (no try is used)
//   NEW                 new order, tries and hear-agains refilled (between teams)
//   GIVE n              n more hear-agains for this team
//   ANSWER              Keeper only: e.g. ANSWER RYWB RED,YELLOW,WHITE,BLUE (never sent during play)
//   DEMO DOT|DASH|START one sound;   DEMO WORD xxx   play any word (teaching demo; changes nothing)
//   Settings (saved):   UNIT n (80..300 ms)  GAP n (500..5000 ms, LED lit)  WAIT n (0..8000 ms)
//                       PITCH short long (200..4000 Hz)  REPLAYS n (0..9, 99 = unlimited)
//                       TRIES n (1..9)  LOCKSEC n (0..250)  DEFAULTS
//   SETTINGS / STATUS   report settings / state
// Replies: READY, PLAYING <word>, SYM <.|-|/>, DONE <word>, DEMOPLAY, DEMODONE, PRESS <R|B|W|Y|-> <count>,
//          WRONG <triesLeft>, LOCK <seconds>, LOCKED, OPEN, REPLAYS <left|-> <max|->, NOREPLAY,
//          SETTINGS ..., STATE ...

#include <EEPROM.h>

#define PASSIVE_BUZZER 1   // 1 = passive buzzer (uses tone, pitch can change), 0 = active buzzer (one fixed tone)
#define TONE_HZ 750        // key-press beep
#define DASH_UNITS 4       // standard Morse is 3; 4 makes long beeps clearly longer
#define SEQ_LEN 4
#define HOLD_MS 1000UL     // hold black this long to hear the same word again
#define DEBOUNCE_MS 40
#define MAGIC 0x4D4C3401UL // change if the Saved layout changes

const uint8_t BUZZ = 9, LED = 13;
const uint8_t BTN[5] = {2, 3, 4, 5, 6};          // red, blue, white, yellow, black
const char *WORD[4] = {"RED", "BLUE", "WHITE", "YELLOW"};
const char LETTER[4] = {'R', 'B', 'W', 'Y'};

struct Saved {
  uint32_t magic;
  uint16_t unitMs, gapMs, waitMs, dotHz, dashHz;   // sound settings
  uint8_t replaysMax, maxWrong, lockSec;           // rules
  uint8_t seq[SEQ_LEN], wrong, replaysLeft, opened;// the round in progress
};
Saved S;

uint8_t entry[SEQ_LEN], entered = 0;
uint8_t nextWord = 0, heard = 0;                   // heard: bit i set = word i already played this attempt
int8_t lastWord = -1;
unsigned long lockUntil = 0, blackDown = 0;
bool lastState[5];
unsigned long lastChange[5];
String line;

void save() { EEPROM.put(0, S); }                  // put() only rewrites bytes that changed

void defaults() {
  S.unitMs = 180; S.gapMs = 3000; S.waitMs = 3000; S.dotHz = 1800; S.dashHz = 650;
  S.replaysMax = 3; S.maxWrong = 3; S.lockSec = 30;
}

const char *const MORSE_AZ[26] = {
  ".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---", "-.-", ".-..", "--",
  "-.", "---", ".--.", "--.-", ".-.", "...", "-", "..-", "...-", ".--", "-..-", "-.--", "--.."};
const char *morse(char c) { return (c >= 'A' && c <= 'Z') ? MORSE_AZ[c - 'A'] : ""; }

void beepHz(uint16_t ms, uint16_t hz) {
#if PASSIVE_BUZZER
  tone(BUZZ, hz); delay(ms); noTone(BUZZ);
#else
  digitalWrite(BUZZ, HIGH); delay(ms); digitalWrite(BUZZ, LOW);
#endif
}
void beep(uint16_t ms) { beepHz(ms, TONE_HZ); }

void whoop(bool thenWait) {                        // rising whoop: unlike any short or long beep
#if PASSIVE_BUZZER
  for (uint16_t hz = 500; hz <= 2500; hz += 50) { tone(BUZZ, hz); delay(12); }
  noTone(BUZZ);
#else
  beep(60); delay(80); beep(60); delay(80); beep(60);
#endif
  if (thenWait) delay(S.waitMs);
}

// Letters: beeps inside a letter are close together; a long silence separates letters,
// and the LED is lit for that whole silence, so teams see when to start a new line.
void playLetters(const char *w) {
  bool first = true;
  for (uint8_t j = 0; w[j]; j++) {
    const char *m = morse(w[j]);
    if (!*m) continue;
    if (!first) { digitalWrite(LED, HIGH); delay(S.gapMs); digitalWrite(LED, LOW); }
    first = false;
    for (uint8_t k = 0; m[k]; k++) {
      Serial.print(F("SYM ")); Serial.println(m[k]);
      if (m[k] == '.') beepHz(S.unitMs, S.dotHz); else beepHz(S.unitMs * DASH_UNITS, S.dashHz);
      if (m[k + 1]) delay(S.unitMs);
    }
    Serial.println(F("SYM /"));
  }
}

void playWord(uint8_t i) {
  lastWord = i;
  Serial.print(F("PLAYING ")); Serial.println(i + 1);
  whoop(true);
  playLetters(WORD[S.seq[i]]);
  Serial.print(F("DONE ")); Serial.println(i + 1);
}

void reportReplays() {
  Serial.print(F("REPLAYS "));
  if (S.replaysMax == 255) Serial.println(F("- -"));
  else { Serial.print(S.replaysLeft); Serial.print(' '); Serial.println(S.replaysMax); }
}

void reportSettings() {
  Serial.print(F("SETTINGS unit=")); Serial.print(S.unitMs);
  Serial.print(F(" gap=")); Serial.print(S.gapMs);
  Serial.print(F(" wait=")); Serial.print(S.waitMs);
  Serial.print(F(" dot=")); Serial.print(S.dotHz);
  Serial.print(F(" dash=")); Serial.print(S.dashHz);
  Serial.print(F(" replays=")); Serial.print(S.replaysMax == 255 ? 99 : S.replaysMax);
  Serial.print(F(" tries=")); Serial.print(S.maxWrong);
  Serial.print(F(" lock=")); Serial.println(S.lockSec);
}

bool mayPlay(uint8_t i) {                          // a word's first play is free; again costs one
  if (!(heard & (1 << i))) { heard |= 1 << i; return true; }
  if (S.replaysMax == 255) return true;
  if (S.replaysLeft == 0) { Serial.println(F("NOREPLAY")); beepHz(150, 200); return false; }
  S.replaysLeft--; save(); reportReplays();
  return true;
}

void playNext() {
  if (S.opened) return;
  if (!mayPlay(nextWord)) return;
  if (nextWord == 0 && entered) { entered = 0; Serial.println(F("PRESS - 0")); }   // listening again from word 1
  playWord(nextWord);
  nextWord = (nextWord + 1) % SEQ_LEN;
}

void replayWord() {
  if (S.opened) return;
  if (lastWord < 0) { playNext(); return; }
  if (mayPlay(lastWord)) playWord(lastWord);
}

void newSequence() {
  for (uint8_t i = 0; i < SEQ_LEN; i++) S.seq[i] = i;          // each colour exactly once, shuffled
  for (uint8_t i = SEQ_LEN - 1; i > 0; i--) { uint8_t j = random(i + 1), t = S.seq[i]; S.seq[i] = S.seq[j]; S.seq[j] = t; }
  S.wrong = 0; S.opened = 0; S.replaysLeft = S.replaysMax;
  save();
  entered = 0; lockUntil = 0; nextWord = 0; lastWord = -1; heard = 0;
  digitalWrite(LED, LOW);
  Serial.println(F("READY"));
  reportReplays();
}

void openLock() {
  S.opened = 1; save();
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
  if (S.opened) return;
  if (millis() < lockUntil) { Serial.println(F("LOCKED")); return; }
  entry[entered++] = c;
  Serial.print(F("PRESS ")); Serial.print(LETTER[c]); Serial.print(' '); Serial.println(entered);
  beep(40);
  if (entered < SEQ_LEN) return;
  bool right = true;
  for (uint8_t i = 0; i < SEQ_LEN; i++) if (entry[i] != S.seq[i]) right = false;
  entered = 0; nextWord = 0; lastWord = -1; heard = 0;   // after any attempt, listening starts again at word 1
  if (right) { openLock(); return; }
  S.wrong++;
  if (S.wrong >= S.maxWrong) {
    S.wrong = 0; lockUntil = millis() + S.lockSec * 1000UL;
    Serial.print(F("LOCK ")); Serial.println(S.lockSec);
  } else {
    Serial.print(F("WRONG ")); Serial.println(S.maxWrong - S.wrong);
  }
  save();
  beepHz(500, 200);                                // low buzz: wrong
}

long arg(const String &c, uint8_t from) { return c.substring(from).toInt(); }

void handleCommand(String c) {
  c.trim(); c.toUpperCase();
  if (c == "PLAY") playNext();
  else if (c == "REPLAY") replayWord();
  else if (c.startsWith("KEY ") && c.length() == 5) {
    for (uint8_t i = 0; i < 4; i++) if (c[4] == LETTER[i]) colourPressed(i);
  }
  else if (c == "CLEAR") { entered = 0; Serial.println(F("PRESS - 0")); }
  else if (c == "NEW") newSequence();
  else if (c.startsWith("GIVE ")) {
    long n = arg(c, 5);
    if (S.replaysMax != 255 && n > 0 && n < 10) { S.replaysLeft = min(50, S.replaysLeft + n); save(); }
    reportReplays();
  }
  else if (c.startsWith("UNIT ")) { long v = arg(c, 5); if (v >= 80 && v <= 300) { S.unitMs = v; save(); } reportSettings(); }
  else if (c.startsWith("GAP "))  { long v = arg(c, 4); if (v >= 500 && v <= 5000) { S.gapMs = v; save(); } reportSettings(); }
  else if (c.startsWith("WAIT ")) { long v = arg(c, 5); if (v >= 0 && v <= 8000) { S.waitMs = v; save(); } reportSettings(); }
  else if (c.startsWith("PITCH ")) {
    int sp = c.indexOf(' ', 6);
    long d = c.substring(6, sp).toInt(), D = sp > 0 ? c.substring(sp + 1).toInt() : 0;
    if (d >= 200 && d <= 4000) S.dotHz = d;
    if (D >= 200 && D <= 4000) S.dashHz = D;
    save(); reportSettings();
  }
  else if (c.startsWith("REPLAYS ")) {
    long r = arg(c, 8);
    if (r >= 0 && r <= 9) S.replaysMax = r; else if (r == 99) S.replaysMax = 255;
    S.replaysLeft = S.replaysMax; save();
    reportSettings(); reportReplays();
  }
  else if (c.startsWith("TRIES ")) {
    long t = arg(c, 6);
    if (t >= 1 && t <= 9) { S.maxWrong = t; if (S.wrong >= t) S.wrong = 0; save(); }
    reportSettings();
  }
  else if (c.startsWith("LOCKSEC ")) { long v = arg(c, 8); if (v >= 0 && v <= 250) { S.lockSec = v; save(); } reportSettings(); }
  else if (c == "DEFAULTS") { defaults(); S.replaysLeft = S.replaysMax; if (S.wrong >= S.maxWrong) S.wrong = 0; save(); reportSettings(); reportReplays(); }
  else if (c == "SETTINGS") reportSettings();
  else if (c == "DEMO DOT") beepHz(S.unitMs, S.dotHz);
  else if (c == "DEMO DASH") beepHz(S.unitMs * DASH_UNITS, S.dashHz);
  else if (c == "DEMO START") whoop(false);
  else if (c.startsWith("DEMO WORD ")) {
    String w = c.substring(10); if (w.length() > 12) w = w.substring(0, 12);
    Serial.println(F("DEMOPLAY"));
    whoop(true);
    playLetters(w.c_str());
    Serial.println(F("DEMODONE"));
  }
  else if (c == "ANSWER") {
    Serial.print(F("ANSWER "));
    for (uint8_t i = 0; i < SEQ_LEN; i++) Serial.print(LETTER[S.seq[i]]);
    for (uint8_t i = 0; i < SEQ_LEN; i++) { Serial.print(i ? ',' : ' '); Serial.print(WORD[S.seq[i]]); }
    Serial.println();
  }
  else if (c == "STATUS") {
    Serial.print(F("STATE open=")); Serial.print(S.opened);
    Serial.print(F(" entered=")); Serial.print(entered);
    Serial.print(F(" attemptsLeft=")); Serial.print(S.maxWrong - S.wrong);
    long l = (long)(lockUntil - millis());
    Serial.print(F(" lock=")); Serial.print(l > 0 ? l / 1000 : 0);
    Serial.print(F(" word=")); Serial.println(nextWord + 1);
    reportReplays();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZ, OUTPUT); pinMode(LED, OUTPUT);
  for (uint8_t i = 0; i < 5; i++) { pinMode(BTN[i], INPUT_PULLUP); lastState[i] = HIGH; lastChange[i] = 0; }
  randomSeed(analogRead(A0) ^ (analogRead(A1) << 5) ^ micros());
  EEPROM.get(0, S);
  bool valid = S.magic == MAGIC && S.maxWrong >= 1 && S.maxWrong <= 9 && S.unitMs >= 80 && S.unitMs <= 300;
  for (uint8_t i = 0, seen = 0; valid && i < SEQ_LEN; i++) { if (S.seq[i] > 3 || (seen & (1 << S.seq[i]))) valid = false; seen |= 1 << S.seq[i]; }
  if (!valid) { S.magic = MAGIC; defaults(); newSequence(); return; }
  if (S.wrong >= S.maxWrong) S.wrong = 0;
  digitalWrite(LED, S.opened ? HIGH : LOW);
  Serial.println(F("RESUMED"));                    // same round as before the restart
  reportReplays();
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
    if (s != lastState[i] && now - lastChange[i] > DEBOUNCE_MS) {
      lastChange[i] = now; lastState[i] = s;
      if (i < 4 && s == LOW) colourPressed(i);
      if (i == 4 && s == LOW) blackDown = now;
      if (i == 4 && s == HIGH && !S.opened) {                 // act on release: short = next, long = same again
        if (now - blackDown >= HOLD_MS) replayWord(); else playNext();
      }
    }
  }
}
