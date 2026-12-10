// cutcheck.mjs loads the card in headless Chromium and checks the cut's
// held frame: the shot at CARD.cut.end must be one drawn in the 3D world
// (a ported shot), not the old side-on drawing, since that frame is what
// holds on screen before the "to be continued" card. Exits 1 if not.
//
//   node tools/cutcheck.mjs <card folder>
import { withBrowser, tab, load, evaluate } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";

const [dir] = process.argv.slice(2);
if (!dir) {
  console.error("usage: cutcheck.mjs <card folder>");
  process.exit(2);
}
let result = null;
await withBrowser(async (link) => {
  const page = await tab(link, { width: 960, height: 540 });
  await load(link, page, `file://${dir}/index.html`);
  result = await evaluate(page, `(() => {
    const shot = Scene1.shotAt(CARD.cut.end);
    return { end: CARD.cut.end, name: shot.name, ported: shot.view !== "side" };
  })()`);
});
console.log(`cut.end ${result.end}: shot "${result.name}" ${result.ported ? "is" : "is NOT"} in the world`);
process.exit(result.ported ? 0 : 1);
