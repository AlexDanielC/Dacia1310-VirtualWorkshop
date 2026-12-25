// Copy the release exe to a stable path: portable/Dacia1310.exe.
// The user always opens the same file after every update.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src-tauri", "target", "release", "Dacia1310.exe");
const outDir = join(root, "portable");
const dest = join(outDir, "Dacia1310.exe");

if (!existsSync(src)) {
  console.error(`missing ${src}: run "npm run desktop"`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
copyFileSync(src, dest);
console.log(`portable exe: ${dest} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`);
