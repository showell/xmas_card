// closeup.mjs: one actor close up, frame by frame, as the scene has them,
// for checking how they move. It serves v4 on a loopback port, opens
// tools/closeup.html in headless Chromium, saves one 1600 by 900 PNG of its
// grid, and exits 1 on any uncaught exception or console error in the page.
// Seconds are sim seconds (from the sim's first frame, not the movie's).
// It imports roc-apps' Chromium driver by its absolute path on the box.
//
//   node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step>
import { withBrowser, tab, load, shot, evaluate, sleep } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { serveFolders } from "./server.mjs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [actor, out, from, to, step] = process.argv.slice(2);
if (!["dog", "cat", "wife", "husband"].includes(actor) || !out || !(Number(step) > 0)) { console.error("usage: node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step>"); process.exit(2); }
const server = await serveFolders({ "/v4/": join(ROOT, "v4") });
let errors = [];
try {
  await withBrowser(async (link) => {
    const page = await tab(link, { width: 1600, height: 900 });
    await load(link, page, `${server.base}/v4/tools/closeup.html?actor=${actor}&from=${from}&to=${to}&step=${step}`);
    for (let i = 0; i < 100 && !(await evaluate(page, "window.ready === true")); i++) await sleep(100);
    await shot(page, resolve(out));
    errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
  });
} finally {
  server.close();
}
console.log(`${actor} close-up: ${resolve(out)}${errors.length ? `; page errors: ${errors.join(" | ")}` : "; no page errors"}`);
process.exit(errors.length ? 1 : 0);
