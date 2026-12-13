// Lantern Shoal — hand-in program for the make.fun fishing game bounty.
// Copies game/ and screenshots/ from this repository to the output
// directory and writes dossier.json with the kit's buildDossier, exactly
// as the gate will rebuild it. Node 22, standard library only.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const name of ["game", "screenshots"]) {
    const dest = join(outputDir, name);
    rmSync(dest, { recursive: true, force: true });
    cpSync(join(repoRoot, name), dest, { recursive: true });
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
}

handIn();
console.log(`Lantern Shoal handed in: game/, screenshots/, dossier.json -> ${outputDir}`);
