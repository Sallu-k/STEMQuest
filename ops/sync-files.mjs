// Copies the puzzle files into the site, ENCRYPTED, so answers are safe on a public link.
// Phones/laptops open them on files.html after typing the files code once.
//   node sync-files.mjs                (uses the code saved in .files-code, or asks you to set one)
//   FILES_CODE=yourcode node sync-files.mjs   (sets / changes the code; old links stop working)
// Run again whenever a puzzle file changes, then push.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { createHash, pbkdf2Sync, createCipheriv } from 'node:crypto';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), src = join(here, '..', 'puzzles'), out = join(here, 'files');
const codeFile = join(here, '.files-code');
const code = process.env.FILES_CODE || (existsSync(codeFile) ? readFileSync(codeFile, 'utf8').trim() : '');
if (!code || code.length < 6) { console.error('Set a files code (6+ characters):  FILES_CODE=yourcode node sync-files.mjs'); process.exit(1); }
writeFileSync(codeFile, code);

// What goes on the site. who: team = can be shown to teams · keeper = answers inside · setup = organisers
const CATALOGUE = [
  { puzzle: 'Morse Lock', venue: 'Innovation Centre', items: [
    ['morse-lock/morse_lock.html', 'Puzzle laptop page', 'laptop', 'Plug the Arduino in by USB. Use Edge or Chrome. Keeper PIN 1111.'],
    ['morse-lock/morse_card_print.pdf', 'Team card (A5, 2 per A4)', 'team'],
    ['morse-lock/wiring_diagram.png', 'Wiring diagram', 'setup'],
  ] },
  { puzzle: 'Picture Restore', venue: 'Library', items: [
    ['picture-restore/picture_restore.html', 'Puzzle laptop page', 'laptop', 'Works with no internet. Keeper PIN 1111.'],
    ['picture-restore/picture_restore_formulas.pdf', 'Formula card for teams (A5, 2 per A4)', 'team'],
    ['picture-restore/picture_restore_print.pdf', 'Keeper card (answers)', 'keeper'],
  ] },
  { puzzle: 'Four Chips', venue: 'Digital Lab', items: [
    ['gate-board/gate_ident_print.pdf', 'Team card, Keeper card, setup, bonus cards', 'keeper'],
    ['gate-board/gate_board_print.pdf', 'Spare version: Scrambled Board (harder)', 'keeper'],
  ] },
  { puzzle: 'Counting Code', venue: 'EC Lab', items: [
    ['cipher-note/cipher_note_print.pdf', 'Team sheet', 'team'],
    ['cipher-note/cipher_note_key.pdf', 'Keeper key (answers)', 'keeper'],
    ['cipher-note/cipher_note_demo.pdf', 'Practice example (not the real note)', 'team'],
  ] },
  { puzzle: 'Mirza’s Crossword', venue: 'Seminar Hall 2', items: [
    ['hostage-crossword/hostage_crossword_team.pdf', 'Team sheet', 'team'],
    ['hostage-crossword/hostage_crossword_keeper.pdf', 'Keeper key (answers)', 'keeper'],
  ] },
];

// same code + same file = same output, so unchanged files don't show up as changes in git
const salt = createHash('sha256').update('stemquest-salt:' + code).digest().subarray(0, 16), iter = 150000;
const key = pbkdf2Sync(code, salt, iter, 32, 'sha256');
const seal = buf => { const iv = createHash('sha256').update(key).update(buf).digest().subarray(0, 12), c = createCipheriv('aes-256-gcm', key, iv); return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]); };

rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const groups = [];
for (const g of CATALOGUE) {
  const items = [];
  for (const [rel, label, who, note] of g.items) {
    const p = join(src, rel);
    if (!existsSync(p)) { console.warn('missing, skipped:', rel); continue; }
    const data = readFileSync(p), id = createHash('sha256').update(rel + salt.toString('hex')).digest('hex').slice(0, 20);
    writeFileSync(join(out, id + '.bin'), seal(data));
    items.push({ id, name: basename(rel), label, who, note: note || '', size: statSync(p).size });
  }
  groups.push({ puzzle: g.puzzle, venue: g.venue, items });
}
// the manifest itself is encrypted too (file names give hints); only salt + check are readable
const manifest = { salt: salt.toString('base64'), iter, check: seal(Buffer.from('STEMQUEST')).toString('base64'), list: seal(Buffer.from(JSON.stringify(groups))).toString('base64') };
writeFileSync(join(out, 'files.json'), JSON.stringify(manifest));
console.log('encrypted', groups.reduce((n, g) => n + g.items.length, 0), 'files into ops/files/');
