// camera.js is a copy of world.js's private camera(): this test renders
// through World.render, which returns world.js's own camera, at 20 sample
// cameras (the shots' cameras at their starts and middles, then seeded
// ones), and holds the copy to it: 50 seeded world points each, projected
// within 0.01 px (and the same ones behind the camera).
//   node v2/tools/camera.test.mjs
import { load } from "./load.mjs";

const g = load();
const movie = g.Movie.make(g.Story);
const W = 960, H = 540, TOLERANCE = 0.01, CAMERAS = 20, POINTS = 50;

// A 2D context that draws nothing.
const noop = () => {};
const ctx = new Proxy({}, { get: (t, k) => (k === "createLinearGradient" ? () => ({ addColorStop: noop }) : k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });

const cameras = [];
for (const t of movie.crew.takes) for (const m of [t.shot.movieStart, (t.shot.movieStart + t.shot.movieEnd) / 2]) cameras.push(movie.crew.cameraOf(t, m));
const R = (i) => g.Motion.random(91, i);
for (let i = 0; cameras.length < CAMERAS; i++)
  cameras.push({ pos: [R(i) * 30 - 5, 0.3 + R(i + 100) * 6, R(i + 200) * 30 - 15], at: [R(i + 300) * 20, R(i + 400) * 2, R(i + 500) * 20 + 5], fov: 10 + R(i + 600) * 70 });

let worst = 0, failed = 0;
cameras.slice(0, CAMERAS).forEach((c, k) => {
  const theirs = g.World.render(ctx, { story: 0, t: 0 }, c, W, H, noop), ours = g.Camera.make(c, W, H);
  for (let i = 0; i < POINTS; i++) {
    const p = [R(1000 + k * POINTS + i) * 40 - 10, R(5000 + k * POINTS + i) * 5, R(9000 + k * POINTS + i) * 40 - 10];
    const a = theirs.project(p), b = ours.project(p);
    if (!a !== !b) { failed++; console.log(`FAIL camera ${k}: point ${p.map((v) => v.toFixed(2))} is ${a ? "in front" : "behind"} for world.js, ${b ? "in front" : "behind"} for camera.js`); continue; }
    if (!a) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    worst = Math.max(worst, d);
    if (d > TOLERANCE) { failed++; console.log(`FAIL camera ${k}: point ${p.map((v) => v.toFixed(2))} differs by ${d.toFixed(4)} px`); }
  }
});
console.log(`camera: ${CAMERAS} cameras x ${POINTS} points, worst ${worst.toExponential(2)} px, ${failed} failed`);
process.exit(failed ? 1 : 0);
