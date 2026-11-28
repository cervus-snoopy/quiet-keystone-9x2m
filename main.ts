// KEYSTONE — the entrypoint (Node 22, standard library only). The game is this
// directory's game/ folder: plain static files a desktop browser loads offline.
// This program copies game/, screenshots/, shots.json, LICENSE and the vendored
// make.fun library into MAKEFUN_OUTPUT_DIR (default /output), then writes
// dossier.json with the kit's own library, byte for byte as the gate rebuilds it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts   # play game/ at http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
for (const name of ['shots.json', 'LICENSE']) {
  if (existsSync(join(here, name))) cpSync(join(here, name), join(out, name));
}
if (existsSync(join(here, 'vendor'))) cpSync(join(here, 'vendor'), join(out, 'vendor'), { recursive: true });

// The scorer's own caps: text_max_bytes shapes the dossier text; the rest refuse an
// entry the scorer would refuse (over 4 screenshots or one over 256 KiB; over 993
// files or 48 MiB under game/, or a game path over 1,000 bytes).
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
console.log(`KEYSTONE dossier written to ${join(out, 'dossier.json')}`);
