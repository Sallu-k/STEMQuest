// STEMQUEST Round 3 · Mirza's Morse Lock
// One Arduino (Uno/Nano), one buzzer, 5 push buttons.
// The buzzer plays a sequence of 6 colours as Morse code (full words).
// The team presses the colours in the same order. Checked only after all 6 presses.
//
// Wiring (every button: one leg to the pin, other leg to GND; internal pull-ups are used)
//   Red button    -> D2
//   Blue button   -> D3
//   White button  -> D4
//   Yellow button -> D5
//   Black button  -> D6   (press = play / replay; a new sequence comes only from the laptop Keeper panel)
//   Buzzer +      -> D9, buzzer - -> GND
//   Built-in LED D13 flashes with every beep and stays lit when the lock opens.
//
// Serial, 115200 baud, one command per line (sent by the laptop page):
//   PLAY      play the sequence (or replay); clears unfinished presses
//   CLEAR     forget the presses entered so far
//   NEW       new random sequence, reset attempts (Keeper, between teams)
//   UNIT n    dot length in ms (80..300), default 150
//   STATUS    report state
//   ANSWER    Keeper only: the colour sequence, e.g. ANSWER RBWYRY (sent only when asked)
// Replies: READY, PLAYING, DONE, PRESS <R|B|W|Y> <count>, WRONG <attemptsLeft>,
//          LOCK <seconds>, LOCKED, OPEN, UNIT <n>, STATE ...
// The answer is sent only on the ANSWER command (Keeper panel); never during play.

#define PASSIVE_BUZZER 1   // 1 = passive buzzer (uses tone), 0 = active buzzer (on/off)
#define TONE_HZ 750
#define SEQ_LEN 6
#define MAX_WRONG 3
#define LOCK_MS 30000UL

const uint8_t BUZZ = 9, LED = 13;
const uint8_t BTN[5] = {2, 3, 4, 5, 6};          // red, blue, white, yellow, black
const char *WORD[4] = {"RED", "BLUE", "WHITE", "YELLOW"};
const char LETTER[4] = {'R', 'B', 'W', 'Y'};

uint16_t unitMs = 150;
uint8_t seq[SEQ_LEN], entry[SEQ_LEN], entered = 0, wrong = 0;
bool opened = false;
unsigned long lockUntil = 0;
bool lastState[5];
unsigned long lastChange[5];
String line;

const char *morse(char c) {
  switch (c) {
    case 'B': return "-...";  case 'D': return "-..";  case 'E': return ".";
    case 'H': return "....";  case 'I': return "..";   case 'L': return ".-..";
    case 'O': return "---";   case 'R': return ".-.";  case 'T': return "-";
    case 'U': return "..-";   case 'W': return ".--";  case 'Y': return "-.--";
  }
  return "";
}

void beep(uint16_t ms) {
#if PASSIVE_BUZZER
  digitalWrite(LED, HIGH); tone(BUZZ, TONE_HZ); delay(ms); noTone(BUZZ);
#else
  digitalWrite(LED, HIGH); digitalWrite(BUZZ, HIGH); delay(ms); digitalWrite(BUZZ, LOW);
#endif
  if (!opened) digitalWrite(LED, LOW);
}

// Farnsworth-style timing: normal dots and dashes, longer gaps so beginners can write letters down.
void playSequence() {
  if (entered) { entered = 0; Serial.println(F("PRESS - 0")); }
  Serial.println(F("PLAYING"));
  for (uint8_t i = 0; i < SEQ_LEN; i++) {
    const char *w = WORD[seq[i]];
    for (uint8_t j = 0; w[j]; j++) {
      const char *m = morse(w[j]);
      for (uint8_t k = 0; m[k]; k++) {
        beep(m[k] == '.' ? unitMs : unitMs * 3);
        delay(unitMs);                         // gap inside a letter
      }
      delay(unitMs * 6);                       // gap between letters (7 units in total)
    }
    delay(unitMs * 10);                        // gap between colours (17 units in total)
  }
  Serial.println(F("DONE"));
}

void newSequence() {
  bool ok = false;
  while (!ok) {                                // every colour at least once, no colour 3 times in a row
    uint8_t seen = 0; ok = true;
    for (uint8_t i = 0; i < SEQ_LEN; i++) {
      seq[i] = random(4);
      seen |= 1 << seq[i];
      if (i >= 2 && seq[i] == seq[i - 1] && seq[i] == seq[i - 2]) ok = false;
    }
    if (seen != 0x0F) ok = false;
  }
  entered = 0; wrong = 0; opened = false; lockUntil = 0;
  digitalWrite(LED, LOW);
  Serial.println(F("READY"));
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
  entered = 0;
  if (right) { openLock(); return; }
  wrong++;
  if (wrong >= MAX_WRONG) {
    wrong = 0; lockUntil = millis() + LOCK_MS;
    Serial.print(F("LOCK ")); Serial.println(LOCK_MS / 1000);
  } else {
    Serial.print(F("WRONG ")); Serial.println(MAX_WRONG - wrong);
  }
  beep(500);
}

void handleCommand(String c) {
  c.trim(); c.toUpperCase();
  if (c == "PLAY") { if (!opened) playSequence(); }
  else if (c == "CLEAR") { entered = 0; Serial.println(F("PRESS - 0")); }
  else if (c == "NEW") newSequence();
  else if (c.startsWith("UNIT ")) {
    int u = c.substring(5).toInt();
    if (u >= 80 && u <= 300) unitMs = u;
    Serial.print(F("UNIT ")); Serial.println(unitMs);
  }
  else if (c == "ANSWER") {
    Serial.print(F("ANSWER "));
    for (uint8_t i = 0; i < SEQ_LEN; i++) Serial.print(LETTER[seq[i]]);
    Serial.println();
  }
  else if (c == "STATUS") {
    Serial.print(F("STATE open=")); Serial.print(opened);
    Serial.print(F(" entered=")); Serial.print(entered);
    Serial.print(F(" attemptsLeft=")); Serial.print(MAX_WRONG - wrong);
    long l = (long)(lockUntil - millis());
    Serial.print(F(" lock=")); Serial.print(l > 0 ? l / 1000 : 0);
    Serial.print(F(" unit=")); Serial.println(unitMs);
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
      if (i == 4 && s == HIGH && !opened) playSequence();   // play on release
    }
  }
}
