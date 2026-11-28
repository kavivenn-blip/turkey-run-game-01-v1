// Pip's Pardon — the entry program for make.fun turkey-run-game-01.
// Node 22, standard library only. It hands the game in: game/ and
// screenshots/ are copied from beside this file into /output, and
// /output/dossier.json is written with the kit's vendored library, so the
// judge reads the screenshots plus an outline of the game's own source.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Grading runs it twice and the bytes must match, so it copies only files
// from this repository and writes no timestamps.
//
// Deliberately no chmod step: cpSync keeps the modes the files already
// have in git (0644 for files, 0755 for folders), and writeFileSync
// creates dossier.json 0644 under the usual umask, so every output file
// is already readable by all users. An explicit chmod would fail in the
// grader, where /output belongs to root while this program runs as
// uid 65534 — that chmod was the whole run_completes failure of V1
// (submission 01a2206c, exit 1, EPERM).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps taken from the scorer's own gate.json. Only text_max_bytes changes
// the dossier bytes; the rest mirror refusals the scorer itself would
// make: more than 4 screenshots or any one over 256 KiB; game/ holding
// more than 993 files or 48 MiB in total, or any path under game/ longer
// than 1000 bytes. game/ is counted next to /output's own 1000-entry cap,
// its screenshots/ folder, and dossier.json.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
