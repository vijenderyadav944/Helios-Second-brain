/**
 * Capture the app for the README.
 *
 * Drives a real Chromium against the dev server and writes one PNG per view.
 * WebGL runs on SwiftShader, so frames are slow but deterministic — every shot
 * waits for the camera to settle rather than for a fixed delay.
 *
 *   node scripts/shoot.mjs [--url http://localhost:3000] [--out docs/screenshots]
 */

import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer-core";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, all) => {
    if (arg.startsWith("--")) acc.push([arg.slice(2), all[i + 1]]);
    return acc;
  }, [])
);

const URL = args.url ?? "http://localhost:3000";
const OUT = resolve(args.out ?? "docs/screenshots");
const WIDTH = Number(args.width ?? 1600);
const HEIGHT = Number(args.height ?? 1000);

const CHROMIUM = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));

if (!CHROMIUM) {
  console.error("No Chrome or Edge found. Install one, or pass --browser <path>.");
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shoot(page, name) {
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  console.log(`  ${name}.png`);
}

const dispatch = (page, fn, arg) =>
  page.evaluate(
    ([body, value]) => {
      const s = window.__helios.useHelios.getState();
      // eslint-disable-next-line no-new-func
      new Function("s", "v", body)(s, value);
    },
    [fn, arg ?? null]
  );

const browser = await puppeteer.launch({
  executablePath: args.browser ?? CHROMIUM,
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--hide-scrollbars",
    "--force-color-profile=srgb",
    "--disable-lcd-text",
    `--window-size=${WIDTH},${HEIGHT}`,
  ],
  defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("  page error:", e.message));

  console.log(`Loading ${URL} at ${WIDTH}x${HEIGHT} …`);
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });

  await page.waitForFunction(() => !!window.__helios, { timeout: 60000 });
  await sleep(9000); // boot cinematic + first render

  console.log("Capturing:");
  await shoot(page, "01-cosmos");

  // hovering a world lights its threads
  await page.evaluate(() => {
    const s = window.__helios.useHelios.getState();
    const field = window.__helios.getField();
    const busiest = field.corpus.spaces.reduce((a, b) => (a.gravity >= b.gravity ? a : b));
    s.hoverSpace(busiest.id);
  });
  await sleep(1200);
  await shoot(page, "02-cosmos-world-hover");
  await dispatch(page, "s.hoverSpace(null)");

  await dispatch(page, "s.setView('graph')");
  await sleep(4200);
  await shoot(page, "03-graph");

  await dispatch(page, "s.setView('timeline')");
  await sleep(4200);
  await shoot(page, "04-timeline");

  // a project world, with its ledger
  await page.evaluate(() => {
    const s = window.__helios.useHelios.getState();
    const field = window.__helios.getField();
    const busiest = field.corpus.spaces.reduce((a, b) => (a.gravity >= b.gravity ? a : b));
    s.focusSpace(busiest.id);
  });
  await sleep(4500);
  await shoot(page, "05-space");

  // a memory dossier
  await page.evaluate(() => {
    const s = window.__helios.useHelios.getState();
    const field = window.__helios.getField();
    const heaviest = [...field.corpus.memories].sort((a, b) => b.weight - a.weight)[0];
    s.select(heaviest.id);
  });
  await sleep(1400);
  await shoot(page, "06-dossier");
  await dispatch(page, "s.select(null)");

  // ask — the question, then the answer
  await dispatch(page, "s.setView('cosmos')");
  await sleep(3500);
  await dispatch(page, "s.openAsk()");
  await sleep(1000);
  await shoot(page, "07-ask");

  await page.evaluate(() => {
    const s = window.__helios.useHelios.getState();
    const cam = window.__heliosCamInfo ?? { pos: [0, 1, 62], dir: [0, 0, -1] };
    s.ask("What was that Salesforce validation rule?", {
      pos: [...cam.pos],
      dir: [...cam.dir],
    });
  });
  await sleep(4200);
  await shoot(page, "08-recall");
  await dispatch(page, "s.closeAsk()");
  await sleep(1500);

  await dispatch(page, "s.setView('inbox')");
  await sleep(2200);
  await shoot(page, "09-inbox");

  await dispatch(page, "s.setView('vault')");
  await sleep(2500);
  await shoot(page, "10-vault");

  console.log(`\nWrote ${OUT}`);
} finally {
  await browser.close();
}
