/**
 * The GPS Has No Idea Where You Are — entry.
 *
 * One spoken line, in the voice of a navigation unit, written to
 * ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt by a stdlib-only Node program:
 * no network, no clock, nothing sampled at runtime, no dependencies.
 *
 * The line is assembled from named parts rather than pasted as one blob, so a
 * revision is a content edit and the source shows what each part is doing:
 *
 *   anchor — the device does its ordinary job, giving a turn with a distance,
 *            in the calm helpful register it always uses
 *   turn   — the confidence is spent on something the device invented
 *   sting  — the admission, cheerful and slightly wounded, that it never knew
 *            the destination either
 *
 * Against the published judge brief, in its own order:
 *  1. It is the device talking, about being lost: the first clause is a real
 *     navigation instruction, so the line cannot be mistaken for a passenger.
 *  2. It sounds like the unit speaking out loud: one breath, the standard
 *     "In N feet, turn left onto ..." construction, no dialogue, no list.
 *  3. The laugh is the situation — a machine routing a driver who has no
 *     destination — not a generic technology joke.
 *  4. The punchline lands on a first read ("made up" is literal the second time)
 *     and improves once the reader sees the second "made up" coming.
 *  5. It is not the recalculating gag: nothing is recalculated, and the device
 *     never pretends the road exists.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The three parts of the line, kept apart so the edit is a content edit. */
const PARTS = {
  anchor: "In 400 feet, turn left onto a road I made up",
  turn: "If you'd told me where you were going",
  sting: "I could have made that up too",
} as const;

/** A first draft that lost on the brief: "Turn left in 400 feet, then let's
 *  both pretend that was the plan." (74 chars) — funny, but it drops the
 *  ordinary navigation instruction in clause one, which is criterion 1, so the
 *  judge can read it as a person in the car. The shipped line keeps the device
 *  doing its actual job before it confesses. */

/** RULES.txt gate: UTF-8 text, 1 to 200 characters, not only white space. */
const MAX_CHARS = 200;
const MIN_CHARS = 1;

/** Local ceiling under the rule's 200, so a bloating edit fails here first. */
const TARGET_CHARS = 190;

/** The file the sealed scorer reads. */
const OUTPUT_NAME = "entry.txt";

function composeLine(p: typeof PARTS): string {
  return `${p.anchor}. ${p.turn}, ${p.sting}.`;
}

/** Count code points, the way the gate counts them, not UTF-16 units. */
function charCount(text: string): number {
  return [...text].length;
}

function refuse(reason: string): never {
  process.stderr.write(`entry gate failed: ${reason}\n`);
  process.exit(1);
}

/**
 * The gate, mirrored locally. Every rule here comes from RULES.txt; a failing
 * line exits non-zero and writes nothing, so a bad edit cannot reach the
 * sealed scorer and burn one of the five daily submissions.
 */
function check(text: string): number {
  const chars = charCount(text);
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    refuse(`${chars} characters, want ${MIN_CHARS}..${MAX_CHARS}`);
  }
  if (chars > TARGET_CHARS) {
    refuse(`${chars} characters, over the local ${TARGET_CHARS} ceiling`);
  }
  if (text.trim().length === 0) {
    refuse("text is empty or whitespace only");
  }
  if (text.includes("\n") || text.includes("\r")) {
    refuse("text spans more than one line");
  }
  if (text !== text.trim() || / {2,}/.test(text)) {
    refuse("stray or doubled spaces cost Size bytes");
  }
  // ASCII only, so the byte count the Size column shows is the character count
  // the gate measured and the two numbers can be reasoned about together.
  if (!/^[\x20-\x7E]+$/.test(text)) {
    refuse("non-ASCII characters make bytes and characters diverge");
  }
  return chars;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const line = composeLine(PARTS);
  const chars = check(line);

  // ASCII-only above means bytes and code points must agree; assert it once so
  // the Size column and the gate can never disagree about this file.
  const bytes = Buffer.byteLength(line, "utf8");
  if (bytes !== chars || bytes > TARGET_CHARS) {
    refuse(`${bytes} bytes vs ${chars} chars, ceiling ${TARGET_CHARS}`);
  }

  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, OUTPUT_NAME);
  // No trailing newline: the file's bytes are the entry, and Size is a
  // tie-break, so a single stray byte is a real cost.
  writeFileSync(outPath, line, "utf8");

  // The judge reads the file on disk, so verify the file and not memory.
  const written = readFileSync(outPath, "utf8");
  if (written !== line) {
    refuse(`the file on disk differs from the entry text (${written.length} units)`);
  }

  process.stdout.write(`wrote ${chars} characters / ${bytes} bytes -> ${outPath}\n`);
}

main();
