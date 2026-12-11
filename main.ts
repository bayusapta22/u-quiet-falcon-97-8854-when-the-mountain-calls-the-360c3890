// When the Mountain Calls, a best-game-01 entry (Node 22, standard library only): the game
// is this directory's game/ folder, plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request), and the program
// hands it in. It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in
// game/ or 48 MiB of game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every plain file under `dir`, as paths relative to it, with sizes. */
function walk(dir: string, rel = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walk(dir, path));
    else if (entry.isFile()) found.push({ path, bytes: statSync(join(dir, path)).size });
  }
  return found;
}

/**
 * Why this entry would be refused, in plain lines: the caps buildDossier enforces, checked
 * here so a local run can print them all at once instead of stopping at the first.
 */
function refusals(): string[] {
  const lines: string[] = [];
  const gameDir = join(out, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('dossier: game/index.html is missing');
  else if (statSync(join(gameDir, 'index.html')).size > 1024 * 1024) lines.push('dossier cap: game/index.html is over 1 MiB');
  const gameFiles = existsSync(gameDir) ? walk(gameDir) : [];
  if (gameFiles.length > 993) lines.push(`dossier cap: game/ has ${gameFiles.length} files and directories (max 993)`);
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (gameBytes > 48 * 1024 * 1024) lines.push(`dossier cap: game/ is ${gameBytes} bytes (max 48 MiB)`);
  for (const f of gameFiles) {
    if (Buffer.byteLength(f.path) > 1000) lines.push(`dossier cap: game/${f.path} is a path over 1000 bytes`);
    if (!lstatSync(join(gameDir, f.path)).isFile()) lines.push(`dossier: game/${f.path} is not a plain file`);
  }
  const shotsDir = join(out, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > 4) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name}: bad name`);
    if (statSync(join(shotsDir, name)).size > 262144) lines.push(`dossier cap: screenshots/${name} is over 256 KiB`);
  }
  return lines;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one found here, then its own words.
  const found = refusals();
  console.error(
    [`main.ts: no dossier.json written: buildDossier refuses this entry:`, ...found.map((l) => `  ${l}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n'),
  );
  process.exitCode = 1;
}
