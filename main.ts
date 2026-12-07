// Riverside Cup — a 5-a-side soccer game for the make.fun best-soccer-game bounty.
//
// This program hands the entry in: it copies game/ and screenshots/ from beside
// this file into /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the kit's vendored library. Node 22, stdlib only.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps, from the kit's reference/gate.json: text_max_bytes shapes
// the dossier bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listAllRefusals(out, caps).join('\n'));
  process.exitCode = 1;
}

// ---- refusal report: every rule buildDossier would refuse, one line each ----

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function walk(dir: string, shown: string, found: string[], caps: DossierCaps): void {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    const s = `${shown}/${e.name}`;
    if (Buffer.byteLength(s, 'utf8') > GAME_PATH_MAX_BYTES) {
      found.push(`dossier cap: ${s} path over ${GAME_PATH_MAX_BYTES} bytes`);
    }
    if (e.isDirectory()) walk(p, s, found, caps);
  }
}

function listAllRefusals(outDir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  // Dossier size cap.
  try {
    const dossier = readFileSync(join(outDir, 'dossier.json'));
    if (dossier.length > DOSSIER_MAX_BYTES) {
      found.push(`dossier cap: dossier.json ${dossier.length} bytes over ${DOSSIER_MAX_BYTES}`);
    }
  } catch {
    // buildDossier already reported the real failure; nothing to add.
  }
  // Screenshots.
  const shotsDir = join(outDir, 'screenshots');
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  if (shots.length > DOSSIER_MAX_IMAGES) {
    found.push(`dossier cap: ${shots.length} screenshots over ${DOSSIER_MAX_IMAGES}`);
  }
  for (const n of shots) {
    try {
      const size = lstatSync(join(shotsDir, n)).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${n} ${size} bytes over ${caps.screenshots.max_bytes}`);
      }
    } catch {
      found.push(`dossier: screenshots/${n} cannot be read`);
    }
  }
  // Game tree: file count, bytes, path lengths.
  const gameDir = join(outDir, 'game');
  let files = 0;
  let bytes = 0;
  const count = (dir: string): void => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      files++;
      const p = join(dir, e.name);
      if (e.isDirectory()) count(p);
      else {
        try {
          bytes += lstatSync(p).size;
        } catch {
          /* ignored */
        }
      }
    }
  };
  if (isDir(gameDir)) {
    count(gameDir);
    walk(gameDir, 'game', found, caps);
  } else {
    found.push('dossier: game/ is missing');
  }
  if (files > caps.game_max_files) {
    found.push(`dossier cap: game/ has ${files} files over ${caps.game_max_files}`);
  }
  if (bytes > caps.game_max_bytes) {
    found.push(`dossier cap: game/ is ${bytes} bytes over ${caps.game_max_bytes}`);
  }
  if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('dossier: game/index.html is missing');
  }
  return found.length ? found : ['dossier: buildDossier refused the entry (no further detail)'];
}
