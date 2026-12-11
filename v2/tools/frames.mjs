// frames.mjs loads the v2 card (v2/index.html) in headless Chromium and
// saves a frame every STEP movie seconds, with the caption strip (the shot,
// its operator, both clocks, what it claims to show), as <out>/<movie
// seconds>.png; then contact sheets of 16 frames (4 by 4) as
// <out>/sheet-<first>-<last>.png. It fails on any console error or uncaught
// exception in the page. The browser is roc-apps' tools/chromium.mjs.
//
//   node v2/tools/frames.mjs <out folder> [from to]
//
// With `from` and `to` (movie seconds), only the frames between them.
import { withBrowser, tab, load, shot, evaluate } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Movie seconds between frames, and frames per contact sheet (a square).
const STEP = 0.5, PER_SHEET = 16, ACROSS = 4;
const V2 = join(dirname(fileURLToPath(import.meta.url)), "..");
const [outDir, from = "0", to = "Infinity"] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: frames.mjs <out folder> [from to]");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const name = (m) => m.toFixed(1).padStart(5, "0");
let errors = [], written = [];
await withBrowser(async (link) => {
  const page = await tab(link, { width: 960, height: 540 });
  await load(link, page, `file://${V2}/index.html`);
  const length = await evaluate(page, "movieLength");
  for (let k = Math.ceil(Number(from) / STEP); k * STEP <= Math.min(length, Number(to)); k++) {
    const m = k * STEP;
    const title = await evaluate(page, `showAt(${m})`);
    await evaluate(page, "new Promise((done) => requestAnimationFrame(() => done(1)))");
    await shot(page, join(outDir, `${name(m)}.png`));
    written.push({ m, title });
  }
  errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
  // The contact sheets: each frame a quarter wide, its movie second in the corner.
  const w = 960 / ACROSS, h = 540 / ACROSS;
  for (let i = 0; i < written.length; i += PER_SHEET) {
    const g = written.slice(i, i + PER_SHEET);
    const cells = g.map((f) => `<div style="position:relative"><img src="file://${join(outDir, name(f.m) + ".png")}" width=${w} height=${h}><span style="position:absolute;left:2px;top:1px;background:#ff0;font:bold 11px sans-serif">${f.m.toFixed(1)} ${f.title}</span></div>`).join("");
    const base = `sheet-${name(g[0].m)}-${name(g[g.length - 1].m)}`;
    writeFileSync(join(outDir, `${base}.html`), `<html><body style="margin:0;display:grid;grid-template-columns:repeat(${ACROSS},${w}px);background:#000">${cells}</body></html>`);
    await load(link, page, `file://${join(outDir, base + ".html")}`);
    await shot(page, join(outDir, `${base}.png`));
  }
});
console.log(`frames: ${written.length} frames every ${STEP} movie s into ${outDir}, ${Math.ceil(written.length / PER_SHEET)} contact sheets${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
process.exit(errors.length ? 1 : 0);
