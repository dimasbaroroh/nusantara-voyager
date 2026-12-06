/* NUSANTARA VOYAGER — main.ts
 * Entry program for the make.fun bounty "Make the best space exploration game".
 * Node 22, stdlib only. No network, no dependencies.
 *
 * What it does:
 *   1. Copies game/ (index.html, style.css, game.js) into out/
 *   2. Checks out/index.html exists and that no game file references an
 *      external URL (the game must play offline from static files).
 *   3. Prints a short validation report.
 *
 * Usage:  node --experimental-strip-types main.ts
 *    or:  npx tsc main.ts --outDir dist --module nodenext --target es2022
 *         node dist/main.js
 *    or simply:  node main.ts   (on Node 22.6+ with type stripping, or
 *         after renaming the logic — the file is plain TS with no enums,
 *         namespaces or parameter properties, so it also runs as JS.)
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const gameDir = resolve(root, "game");
const outDir = resolve(root, "out");

const EXTERNAL = /(https?:\/\/|\/\/cdn\.|\/\/fonts\.|https?:%2F%2F)/i;

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

function main(): void {
  if (!existsSync(join(gameDir, "index.html"))) {
    console.error("FAIL: game/index.html is missing.");
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, outDir, { recursive: true });

  const files = listFiles(outDir);
  const problems: string[] = [];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    if (EXTERNAL.test(text)) problems.push(f + ": external URL reference");
  }
  if (!existsSync(join(outDir, "index.html"))) problems.push("out/index.html missing after copy");
  if (!existsSync(join(outDir, "game.js"))) problems.push("out/game.js missing after copy");
  if (!existsSync(join(outDir, "style.css"))) problems.push("out/style.css missing after copy");

  console.log("NUSANTARA VOYAGER — build report");
  console.log("  game/ -> out/ : " + files.length + " file(s) copied");
  for (const f of files) console.log("    " + f.replace(outDir + "/", ""));
  if (problems.length > 0) {
    console.error("FAIL:");
    for (const p of problems) console.error("  - " + p);
    process.exit(1);
  }
  console.log("  index.html : OK");
  console.log("  no external URLs : OK (offline, static files only)");
  console.log("OK — open out/index.html in desktop Chrome to play.");
}

main();
