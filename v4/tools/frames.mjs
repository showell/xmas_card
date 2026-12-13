// frames.mjs renders the v4 card's frames headless, v4 served on a
// loopback port. It opens v4/play.html?still in headless Chromium, saves
// one PNG per frame and contact sheets of them, and exits 1 on any uncaught
// exception or console error in the page, or if it wrote no frame. It imports
// roc-apps' Chromium driver by its absolute path on the box.
//
//   node v4/tools/frames.mjs <out folder> <from> <to> [step]
//
// Movie seconds (from the moment the camera rolls, as play.html counts
// them) from `from` to `to` (both included, stopping at the movie's end),
// every `step` seconds (default 0.5). Writes <out>/<second>.png (960 by
// 540) and, 16 frames to a sheet, 4 across, <out>/sheet-<first>-<last>.png
// with the .html page it was shot from.
import { withBrowser, tab, load, shot, evaluate, sleep } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { serveFolders } from "./server.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FRAME_W = 960, FRAME_H = 540, PER_SHEET = 16, ACROSS = 4;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [outArg, fromArg, toArg, stepArg = "0.5"] = process.argv.slice(2);
const from = Number(fromArg), to = Number(toArg), step = Number(stepArg);
if (!outArg || !Number.isFinite(from) || !Number.isFinite(to) || !(step > 0) || to < from) {
  console.error("usage: node v4/tools/frames.mjs <out folder> <from> <to> [step]   (seconds)");
  process.exit(2);
}
const OUT = resolve(outArg);
mkdirSync(OUT, { recursive: true });

const server = await serveFolders({ "/v4/": join(ROOT, "v4"), "/out/": OUT });
const base = server.base;

const name = (m) => m.toFixed(2).padStart(6, "0");
const times = [];
for (let k = 0; from + k * step <= to + 1e-9; k++) times.push(Number((from + k * step).toFixed(6)));
const written = [];
let errors = [];
try {
  await withBrowser(async (link) => {
    const page = await tab(link, { width: FRAME_W, height: FRAME_H });
    await load(link, page, `${base}/v4/play.html?still`);
    for (let i = 0; i < 100 && !(await evaluate(page, "window.ready === true")); i++) await sleep(100);
    if (!(await evaluate(page, "window.ready === true"))) throw new Error(`the page never became ready: ${page.thrown.join(" | ")}`);
    const length = await evaluate(page, "movieSeconds");
    for (const m of times) {
      if (m > length + 1e-9) break;
      await evaluate(page, `showAt(${m})`);
      await evaluate(page, "new Promise((done) => requestAnimationFrame(() => done(1)))");
      const file = `${name(m)}.png`;
      await shot(page, join(OUT, file));
      written.push({ m, file });
    }
    errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
    const w = 320, h = 180;
    for (let i = 0; i < written.length; i += PER_SHEET) {
      const g = written.slice(i, i + PER_SHEET), rows = Math.ceil(g.length / ACROSS);
      const cells = g.map((f) => `<div style="position:relative"><img src="/out/${f.file}" width=${w} height=${h}><span style="position:absolute;left:2px;top:1px;background:#ff0;font:bold 10px sans-serif">${f.m.toFixed(2)}</span></div>`).join("");
      const sheet = `sheet-${name(g[0].m)}-${name(g[g.length - 1].m)}`;
      writeFileSync(join(OUT, `${sheet}.html`), `<html><body style="margin:0;display:grid;grid-template-columns:repeat(${ACROSS},${w}px);background:#000">${cells}</body></html>`);
      const sheetTab = await tab(link, { width: Math.round(ACROSS * w), height: Math.round(rows * h) });
      await load(link, sheetTab, `${base}/out/${sheet}.html`);
      await shot(sheetTab, join(OUT, `${sheet}.png`));
    }
  });
} finally {
  server.close();
}
console.log(`frames: ${written.length} frames from ${from} to ${to} s, every ${step}, into ${OUT}; ${Math.ceil(written.length / PER_SHEET)} contact sheets${errors.length ? `; page errors: ${errors.join(" | ")}` : "; no page errors"}`);
process.exit(errors.length || written.length === 0 ? 1 : 0);
