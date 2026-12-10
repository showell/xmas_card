// poses.mjs renders tools/poses.html (every pose of the cat and the dog,
// large) to <out file> with headless Chromium, to judge the pets' drawing
// apart from the story. It fails on any console error or uncaught exception.
//
//   node tools/poses.mjs <card folder> <out file>
import { withBrowser, tab, load, shot } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";

const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error("usage: poses.mjs <card folder> <out file>");
  process.exit(2);
}
let errors = [];
await withBrowser(async (link) => {
  const page = await tab(link, { width: 1600, height: 1680 });
  await load(link, page, `file://${dir}/tools/poses.html`);
  await shot(page, out);
  errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
});
if (errors.length) {
  console.error(`poses: page errors: ${errors.join(" | ")}`);
  process.exit(1);
}
console.log(out);
