// Drawing one stored frame through one camera. It reads plain numbers
// (where each body is, its heading, its pose) and nothing else: no story,
// no timing. The set and the house come from the plan (set.mjs,
// exterior.mjs); the figures are v1's art (figures.mjs); the truck and the
// tree are v1's art through v3's copies.

import { project } from "../../v3/crew/projection.mjs";
import { Tree, truck, treeFigures } from "../../v3/draw/art/props.mjs";
import { isOutdoors } from "../world/house.mjs";
import { ends } from "../props/tree.mjs";
import { setOutside } from "./set.mjs";
import { exterior } from "./exterior.mjs";
import { figure } from "./figures.mjs";

// Does the ground-plane segment p..q cross a rectangle centred at c, with
// its long axis along `ax` (half length hl) and half width hw?
function segmentHitsBox(p, q, c, ax, hw, hl) {
  const local = (v) => { const dx = v[0] - c[0], dz = v[1] - c[1]; return [dx * ax[1] - dz * ax[0], dx * ax[0] + dz * ax[1]]; };
  const a = local(p), b = local(q);
  let t0 = 0, t1 = 1;
  for (const [i, h] of [[0, hw], [1, hl]]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > h) return false; continue; }
    let u = (-h - a[i]) / d, v = (h - a[i]) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

function snow(ctx, W, H, t) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 90; k++) {
    const x = (k * 137.5 + 13 * Math.sin(t * 0.9 + k)) % W, y = (k * 71.3 + 38 * t * (0.6 + (k % 5) * 0.15)) % H;
    ctx.beginPath(); ctx.arc((x + W) % W, y, 1.2 + (k % 3) * 0.7, 0, 7); ctx.fill();
  }
}

// One frame through one camera, W by H.
export function drawFrame(f, camera, ctx, W, H) {
  const cam = project(camera, W, H), t = f.t;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fa9c4"); sky.addColorStop(1, "#dfe7ef");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const prims = [];
  setOutside(prims, cam);
  exterior(prims, cam, f);
  // The truck as one figure, its parts (and the tree, while it lies in the
  // bed) sorted among themselves; a figure the truck stands between the
  // camera and is drawn before it, whatever their middles' distances.
  const tx = f.truck, [sx, sz] = [Math.sin(tx.heading), Math.cos(tx.heading)];
  const truckMid = [tx.x - sx * 1.0, 0.9, tx.z - sz * 1.0], truckParts = [];
  truck(truckParts, cam, [tx.x, tx.z], tx.heading);
  const { base, tip } = ends(f.tree), inBed = f.tree.inBed;
  const treeOpts = { net: 1, open: Tree.wrapped, floorAt: inBed ? (qx, qz) => (Math.hypot(qx - truckMid[0], qz - truckMid[2]) < 2.4 ? 0.57 : 0.02) : () => 0.02 };
  treeFigures(inBed ? truckParts : prims, cam, base, tip, treeOpts);
  truckParts.sort((p, q) => q.d - p.d);
  const truckD = cam.depth(truckMid);
  prims.push({ d: truckD, draw: (ctx) => { for (const p of truckParts) p.draw(ctx); } });
  const behindTruck = (o) => segmentHitsBox([cam.C[0], cam.C[2]], [o.x, o.z], [truckMid[0], truckMid[2]], [sx, sz], 0.95, 2.25);
  for (const [n, o] of Object.entries(f.actors)) {
    if (n === "cat" || o.riding || !isOutdoors([o.x, o.z])) continue;
    const fig = figure(cam, n, o, t);
    if (behindTruck(o)) fig.d = Math.max(fig.d, truckD + 0.5);
    prims.push(fig);
  }
  const grounds = prims.filter((p) => p.d === Infinity), rest = prims.filter((p) => p.d !== Infinity).sort((p, q) => q.d - p.d);
  for (const p of grounds) p.draw(ctx);
  for (const p of rest) p.draw(ctx);
  snow(ctx, W, H, t);
}
