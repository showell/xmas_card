// frames.mjs loads the card in headless Chromium and saves the frame at
// each second given, as <out folder>/<name>.png, the name given before a colon or
// else the second. It plays the whole story (`index.html?full`), so it
// renders seconds past CARD.cut too; up to the cut the frames are the same. It fails on any console error or uncaught exception. The
// browser is roc-apps' tools/chromium.mjs.
//
//   node tools/frames.mjs <card folder> <out folder> [<name>:]<second>...
import { withBrowser, tab, load, shot, evaluate } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";

const [dir, outDir, ...seconds] = process.argv.slice(2);
if (!dir || !outDir || !seconds.length) {
  console.error("usage: frames.mjs <card folder> <out folder> [<name>:]<second>...");
  process.exit(2);
}

let errors = [];
await withBrowser(async (link) => {
  const page = await tab(link, { width: 960, height: 540 });
  await load(link, page, `file://${dir}/index.html?full`);
  for (const arg of seconds) {
    const [label, s] = arg.includes(":") ? arg.split(":") : [null, arg];
    await evaluate(page, `Scene1.showMap = ${String(label && label.includes("map"))}`);
    const title = await evaluate(page, `showAt(${Number(s)})`);
    await evaluate(page, "new Promise((done) => requestAnimationFrame(() => done(1)))");
    const out = `${outDir}/${label || Number(s).toFixed(1).padStart(4, "0") + "s"}.png`;
    await shot(page, out);
    console.log(`${out}: ${title}`);
  }
  errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
});
if (errors.length) {
  console.error(`frames: page errors: ${errors.join(" | ")}`);
  process.exit(1);
}
