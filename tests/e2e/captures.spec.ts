/**
 * Standard version captures (1920×1080) for the development history.
 *
 *   npm run captures
 *
 * Frames go to docs/captures/v<version>/. Existing files are never replaced
 * unless CAPTURES_OVERWRITE=1 is set (only while the version is unreleased).
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { test } from "@playwright/test";

const version = (JSON.parse(readFileSync("package.json", "utf8")) as { version: string }).version;
const dir = `docs/captures/v${version}`;
const overwrite = process.env.CAPTURES_OVERWRITE === "1";

/** [method of window.__workshop, ...arguments]; "key" presses a key, "wait" pauses (ms). */
type Step = [string, ...unknown[]];

const FRAMES: [string, Step[]][] = [
  ["01_Perspectiva", [["view", "perspective"]]],
  ["02_Profil", [["view", "side"]]],
  ["03_Fata", [["view", "front"]]],
  ["04_Spate", [["view", "rear"]]],
  ["05_Sus", [["view", "top"]]],
  [
    "06_Deschis",
    [
      ["view", "perspective"],
      ["openAll", true],
    ],
  ],
  [
    "07_Tehnic",
    [
      ["openAll", false],
      ["setMode", "tehnic"],
    ],
  ],
  [
    "08_XRay",
    [
      ["setMode", "realist"],
      ["setXray", true],
      ["select", "scaune"],
      ["wait", 1300],
    ],
  ],
  [
    "09_Atelier_Lumini",
    [
      ["setXray", false],
      ["select", null],
      ["openAll", false],
      ["setEnv", "garaj"],
      ["setLights", true],
      ["view", "front"],
    ],
  ],
  [
    "10_Cautare",
    [
      ["setLights", false],
      ["setEnv", "studio"],
      ["view", "perspective"],
      ["search", "far"],
    ],
  ],
  [
    "11_Comparatie",
    [
      ["key", "Escape"],
      ["view", "compare"],
    ],
  ],
  [
    "12_Motor_FiltruUlei",
    [
      ["view", "perspective"],
      ["select", "filtru_ulei"],
      ["wait", 1500],
    ],
  ],
  [
    "13_Dedesubt_DopGolire",
    [
      ["select", "dop_golire_ulei"],
      ["wait", 1500],
    ],
  ],
  [
    "14_Puncte_Intretinere",
    [
      ["select", null],
      ["maintenance", true],
      ["view", "engine"],
      ["wait", 1300],
    ],
  ],
  [
    "15_Atelier_Motor",
    [
      ["maintenance", false],
      ["setEnv", "garaj"],
      ["view", "engine"],
      ["wait", 1300],
    ],
  ],
  [
    "16_Dedesubt_Suspensie",
    [
      ["setEnv", "studio"],
      ["select", "brat_inf_fs"],
      ["wait", 1500],
    ],
  ],
  [
    "17_Diagnoza_Supraincalzire",
    [
      ["select", null],
      ["diagnose", "supraincalzire"],
      ["wait", 1500],
    ],
  ],
  [
    "18_Diagnoza_Frane",
    [
      ["diagnose", "trage_la_franare"],
      ["wait", 1500],
    ],
  ],
];

test("standard captures", async ({ page }) => {
  mkdirSync(dir, { recursive: true });
  await page.goto("/");
  await page.waitForFunction(() => window.__workshop);
  await page.evaluate(() => window.__workshop!.ready);
  await page.waitForTimeout(800);
  for (const [name, steps] of FRAMES) {
    for (const [cmd, ...args] of steps) {
      if (cmd === "key") await page.keyboard.press(args[0] as string);
      else if (cmd === "wait") await page.waitForTimeout(args[0] as number);
      else
        await page.evaluate(
          async ([c, a]) => {
            const api = window.__workshop as unknown as Record<string, (...x: unknown[]) => unknown>;
            await api[c](...a);
          },
          [cmd, args] as const,
        );
    }
    await page.evaluate(() => window.__workshop!.idle());
    const file = `${dir}/${name}.png`;
    if (existsSync(file) && !overwrite) {
      console.log(`kept existing ${file}`);
      continue;
    }
    await page.screenshot({ path: file });
    console.log(`saved ${file}`);
  }
});
