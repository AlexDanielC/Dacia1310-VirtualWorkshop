// Rebuild public/models/dacia1310.glb from the Blender scripts.
// Blender path: $BLENDER, else the default Windows install location.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const candidates = [
  process.env.BLENDER,
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe",
  "/Applications/Blender.app/Contents/MacOS/Blender",
  "blender",
].filter(Boolean);
const blender = candidates.find((p) => p === "blender" || existsSync(p));

const out = join(root, "public", "models", "dacia1310.glb");
const r = spawnSync(blender, ["-b", "--factory-startup", "-P", join(root, "blender", "export.py"), "--", out], {
  stdio: ["ignore", "pipe", "inherit"],
  encoding: "utf8",
});
const lines = (r.stdout ?? "").split(/\r?\n/).filter((l) => /WARN|EXPORTED|Error|Traceback/.test(l));
console.log(lines.join("\n"));
if (r.status !== 0 || !lines.some((l) => l.startsWith("EXPORTED"))) process.exit(r.status || 1);
if (lines.some((l) => l.startsWith("WARN"))) process.exit(2);
