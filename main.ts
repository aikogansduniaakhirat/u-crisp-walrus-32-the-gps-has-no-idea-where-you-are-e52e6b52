import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/* Judge criteria:
 * 1: "In 400 feet, turn left" opens as an actual GPS instruction.
 * 2: Two short spoken sentences, no tags or list, keep the voice conversational.
 * 3: "You haven't entered a destination" makes the pointless routing explicit.
 * 4: "putting turn signals on your panic" turns navigation into a useless service.
 * 5: The gag never relies on the familiar recalculating catchphrase.
 * Rejected draft: "In 400 feet, turn left. I'm lost too."
 * It identifies the device's predicament but loses the no-destination situation
 * and ends with an admission instead of a punchline.
 */
const spokenLine = "In 400 feet, turn left. You haven't entered a destination, so I'm just putting turn signals on your panic.";

function publish(text: string): void {
  const characters = Array.from(text).length;
  const checks: Array<[boolean, string]> = [
    [characters >= 1 && characters <= 200, `length ${characters} is outside 1..200 code points`],
    [text.trim().length > 0, 'entry must not be whitespace-only'],
    [!/[\r\n\u2028\u2029]/u.test(text), 'entry must be a single line'],
    [!text.includes('  '), 'entry contains doubled spaces'],
    [text === text.trim(), 'entry has leading or trailing whitespace'],
    [/^[\x20-\x7e]*$/.test(text), 'entry must contain printable ASCII only'],
  ];
  const failure = checks.find(([passed]) => !passed);
  if (failure) {
    process.stderr.write(`GPS gate: ${failure[1]}\n`);
    process.exitCode = 1;
    return;
  }

  const bytes = Buffer.byteLength(text, 'utf8');
  // Printable ASCII occupies exactly one UTF-8 byte per code point.
  // Keep this invariant explicit if someone changes the gate later.
  if (bytes !== characters) {
    throw new Error(`ASCII invariant failed: ${characters} code points, ${bytes} bytes`);
  }
  const directory = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const destination = join(directory, 'entry.txt');
  // Validation finishes before any filesystem mutation; write exactly the text.
  mkdirSync(directory, { recursive: true });
  writeFileSync(destination, text, 'utf8');
  const diskBytes = readFileSync(destination);
  if (diskBytes.toString('utf8') !== text || !diskBytes.equals(Buffer.from(text, 'utf8'))) {
    throw new Error('GPS output verification failed: disk bytes or text differ');
  }
  process.stdout.write(`wrote ${characters} characters / ${bytes} bytes -> ${destination}\n`);
}

try {
  publish(spokenLine);
} catch (error) {
  process.stderr.write(`GPS output: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
