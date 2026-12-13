// robot_sheet.mjs: the robots' turnaround as a 1600 by 900 PNG, for looking
// at their art. It serves v4 on a loopback port, opens tools/robot_sheet.html
// in headless Chromium, saves the page, and exits 1 on any uncaught
// exception or console error in it. It imports roc-apps' Chromium driver by
// its absolute path on the box.
//
//   node v4/tools/robot_sheet.mjs <out.png>
import { withBrowser, tab, load, shot, evaluate, sleep } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { serveFolders } from "./server.mjs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = process.argv[2];
if (!out) { console.error("usage: node v4/tools/robot_sheet.mjs <out.png>"); process.exit(2); }
const server = await serveFolders({ "/v4/": join(ROOT, "v4") });
let errors = [];
try {
  await withBrowser(async (link) => {
    const page = await tab(link, { width: 1600, height: 900 });
    await load(link, page, `${server.base}/v4/tools/robot_sheet.html`);
    for (let i = 0; i < 50 && !(await evaluate(page, "window.ready === true")); i++) await sleep(100);
    await shot(page, resolve(out));
    errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
  });
} finally {
  server.close();
}
console.log(`robot sheet: ${resolve(out)}${errors.length ? `; page errors: ${errors.join(" | ")}` : "; no page errors"}`);
process.exit(errors.length ? 1 : 0);
