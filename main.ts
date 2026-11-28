import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

function copyEntryFiles(output: string) {
  mkdirSync(output, { recursive: true });
  for (const directory of ["app", "screenshots"]) {
    const source = fileURLToPath(new URL(`./${directory}`, import.meta.url));
    cpSync(source, resolve(output, directory), { recursive: true });
  }
}

const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
copyEntryFiles(output);
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(resolve(output, "dossier.json"), dossier);
