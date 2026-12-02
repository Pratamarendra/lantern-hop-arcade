// Lantern Hop Arcade — the entry program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library,
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shotCount = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length
    : 0;
  console.log(`Lantern Hop: dossier.json written (${dossier.length} bytes, ${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap the entry breaks, in plain words ----

// Walk a directory tree and return every file and directory path under
// it, relative to the tree root, with each file's size.
function walkTree(root: string): { files: { path: string; bytes: number }[]; entries: number } {
  const files: { path: string; bytes: number }[] = [];
  let entries = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) files.push({ path, bytes: lstatSync(join(root, path)).size });
      else files.push({ path, bytes: -1 });
    }
  }
  return { files, entries };
}

// Everything buildDossier would refuse about `dir`, one line per
// problem, so a failed local run says what to fix instead of stopping
// at the first refusal.
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    const { files, entries } = walkTree(gameDir);
    if (entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ holds ${entries} files and directories (max ${caps.game_max_files})`);
    }
    const total = files.reduce((sum, f) => sum + Math.max(0, f.bytes), 0);
    if (total > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/'s files come to ${total} bytes (max ${caps.game_max_bytes})`);
    }
    for (const f of files) {
      if (f.bytes === -1) found.push(`dossier: game/${f.path} is a symbolic link or special file`);
      if (Buffer.byteLength(f.path, 'utf8') > (caps.game_path_max_bytes ?? 1000)) {
        found.push(`dossier cap: game/${f.path} has a path over ${caps.game_path_max_bytes} bytes`);
      }
    }
    const index = files.find((f) => f.path === 'index.html');
    if (!index) found.push('dossier: game/index.html is missing');
    else if (index.bytes > 1024 * 1024) found.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > (caps.screenshots?.max ?? 4)) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots?.max})`);
    }
    for (const name of shots) {
      const bytes = readFileSync(join(shotsDir, name));
      if (bytes.length > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`dossier cap: screenshots/${name} is ${bytes.length} bytes (max ${caps.screenshots?.max_bytes})`);
      }
      const png = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!png && !jpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below
    // still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
