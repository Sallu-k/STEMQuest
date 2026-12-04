// Compiles morse_lock/morse_lock.ino and puts the .hex inside morse_lock.html.
// Run after changing the Arduino code:  node build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cli = [
  process.env.ARDUINO_CLI,
  join(process.env.LOCALAPPDATA || '', 'Programs/Arduino IDE/resources/app/lib/backend/resources/arduino-cli.exe'),
  'arduino-cli',
].find(p => p && (p === 'arduino-cli' || existsSync(p)));

execFileSync(cli, ['compile', '-b', 'arduino:avr:uno', '--output-dir', join(here, 'build'), join(here, 'morse_lock')], { stdio: 'inherit' });

const hex = readFileSync(join(here, 'build/morse_lock.ino.hex'), 'utf8').trim();
const page = join(here, 'morse_lock.html');
const html = readFileSync(page, 'utf8');
const re = /\/\*HEX\*\/[\s\S]*?\/\*HEX\*\//;
if (!re.test(html)) throw new Error('HEX marker not found in morse_lock.html');
writeFileSync(page, html.replace(re, () => `/*HEX*/${hex}/*HEX*/`));
console.log(`Embedded ${hex.split('\n').length} hex lines into morse_lock.html`);
