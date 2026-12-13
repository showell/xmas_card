// closeup.mjs: one actor close up, frame by frame, as the scene has them
// (tools/closeup.html, drawn headless in Chromium, as frames.mjs does):
// for checking how they move. Seconds are sim seconds.
//
//   node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step>
import { withBrowser, tab, load, shot, evaluate, sleep } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { serveFolders } from "../../v3/tools/server.mjs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [actor, out, from, to, step] = process.argv.slice(2);
if (!["dog", "cat", "wife", "husband"].includes(actor) || !out || !(Number(step) > 0)) { console.error("usage: node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step>"); process.exit(2); }
const server = await serveFolders({ "/v3/": join(ROOT, "v3"), "/v4/": join(ROOT, "v4") });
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
