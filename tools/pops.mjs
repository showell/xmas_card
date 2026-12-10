// pops.mjs loads the card in headless Chromium and steps scene 1 through
// the cut a frame (1/60 s) at a time, measuring how far each part moves
// between frames: his feet, hands, hips and head, the tree's base and tip,
// and the camera. It prints every frame where a part moves more than the
// limit (a pop), the worst moves overall, and how far a planted foot slid.
//
//   node tools/pops.mjs <card folder> [limit in pixels per frame, default 12]
import { withBrowser, tab, load, evaluate } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";

const [dir, limitArg] = process.argv.slice(2);
if (!dir) {
  console.error("usage: pops.mjs <card folder> [limit]");
  process.exit(2);
}
const limit = Number(limitArg || 12);

let report = null;
await withBrowser(async (link) => {
  const page = await tab(link, { width: 960, height: 540 });
  await load(link, page, `file://${dir}/index.html`);
  report = await evaluate(page, `(() => {
    const G = GROUND, end = CARD.cut ? CARD.cut.end : CARD.scene1.end;
    const parts = (s) => {
      const J = Robot.joints(s.pose, G), w = (p) => Robot.localToWorld(s.pose, G, p);
      return {
        farFoot: w(J.legs[0].end), nearFoot: w(J.legs[1].end), farHand: w(J.arms[0].end), nearHand: w(J.arms[1].end),
        hip: w(J.hip), head: w(J.neck), base: s.base, tip: s.tip, cam: { x: s.cam, y: 0 },
      };
    };
    const pops = [], worst = {};
    let slide = { d: 0, t: 0 };
    let prev = parts(Scene1.at(0));
    for (let i = 1; i <= Math.round(end * 60); i++) {
      const t = i / 60, now = parts(Scene1.at(t));
      for (const k of Object.keys(now)) {
        const d = Math.hypot(now[k].x - prev[k].x, now[k].y - prev[k].y);
        if (!worst[k] || d > worst[k].d) worst[k] = { d: +d.toFixed(1), t: +t.toFixed(3) };
        if (d > ${limit}) pops.push(k + " " + d.toFixed(1) + "px at " + t.toFixed(3) + " (" + CARD.beatAt(t).title + ")");
      }
      // A foot on the ground in both frames should not move.
      for (const k of ["farFoot", "nearFoot"]) {
        if (now[k].y >= G - 0.5 && prev[k].y >= G - 0.5) {
          const d = Math.abs(now[k].x - prev[k].x);
          if (d > slide.d) slide = { d: +d.toFixed(2), t: +t.toFixed(3), k };
        }
      }
      prev = now;
    }
    return { pops, worst, slide };
  })()`);
});
for (const p of report.pops) console.log("POP " + p);
console.log("worst per part: " + JSON.stringify(report.worst));
console.log("worst planted-foot slide: " + JSON.stringify(report.slide));
console.log(`${report.pops.length} pops over ${limit}px a frame`);
