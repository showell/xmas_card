// The painter's order against the truck, checked on every frame of scene 1a:
// an actor on foot outdoors whom the truck
// overlaps on the pane is painted before it (it covers him) when the line
// on the ground from the camera to his middle crosses its footprint, and
// after it (he covers it) when no such line across his width does. A body
// is a column standing on the ground and the truck a box on it, so between
// them that line decides which is in front. (His width: BODY_HALF either
// side, as props/truck.mjs figure takes it.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import { paintOrder } from "../draw/draw.mjs";
import { project } from "../crew/projection.mjs";
import { lens } from "../crew/tripod.mjs";
import { footprint, figure as truckFigure } from "../props/truck.mjs";
import { segmentHitsBox } from "../world/segments.mjs";
import { isOutdoors } from "../world/places.mjs";
import * as arrival from "../scenes/arrival.mjs";
import { ends } from "../props/tree.mjs";
import { clearance } from "../world/ways.mjs";

const W = 1600, H = 900, BODY_HALF = 0.25;

// A frame no scene happens to hold: him standing beside the truck's
// near (east) side, by its cab, further from the camera than its middle,
// nothing of it between him and the camera. He is painted over it.
test("a body beside the truck's near side, further than its middle, is painted over it", () => {
  const F = run(arrival).frames, f = structuredClone(F[F.length - 1]), t = f.truck;
  const [fx, fz] = [Math.sin(t.heading), Math.cos(t.heading)], right = 1.5, ahead = 0.5;
  Object.assign(f.actors.husband, { x: t.x + fz * right + fx * ahead, z: t.z - fx * right + fz * ahead, heading: Math.PI, speed: 0 });
  const camera = lens(f.camera), cam = project(camera, W, H), h = f.actors.husband, tk = truckFigure(cam, t, () => {});
  assert.ok(cam.depth([h.x, 1, h.z]) > tk.fig.d && tk.overlaps(h) && !tk.hides(h), "the case is set up: further than the truck's middle, overlapping it, not hidden");
  const order = paintOrder(f, camera, W, H).map((p) => p.name);
  assert.ok(order.indexOf("husband") > order.indexOf("truck"), "he is painted under the truck");
});

for (const [label, scene] of [["scene 1a", arrival]]) {
  test(`${label}: an actor the truck overlaps is painted under it exactly when it stands between him and the camera`, () => {
    for (const f of run(scene).frames) {
      const camera = lens(f.camera), cam = project(camera, W, H), fp = footprint(f.truck), C = [cam.C[0], cam.C[2]];
      const order = paintOrder(f, camera, W, H).map((p) => p.name), truckAt = order.indexOf("truck");
      const tk = truckFigure(cam, f.truck, () => {});
      for (const [n, o] of Object.entries(f.actors)) {
        if (n === "cat" || o.riding || !isOutdoors([o.x, o.z]) || !tk.overlaps(o)) continue;
        const dx = o.x - C[0], dz = o.z - C[1], len = Math.hypot(dx, dz), side = [(dz / len) * BODY_HALF, (-dx / len) * BODY_HALF];
        const crosses = (p) => segmentHitsBox(C, p, fp.c, fp.ax, fp.hw, fp.hl);
        const under = order.indexOf(n) < truckAt;
        if (crosses([o.x, o.z])) assert.ok(under, `the truck stands between the camera and the ${n}, but he is painted over it, at ${f.t} s`);
        if (![[o.x, o.z], [o.x + side[0], o.z + side[1]], [o.x - side[0], o.z - side[1]]].some(crosses)) assert.ok(!under, `the ${n} stands in front of the truck, but is painted under it, at ${f.t} s`);
      }
    }
  });
}

// The tree with its butt on the bed and the rest out over the tailgate is
// painted on its own, not inside the truck: what sticks out may lie nearer
// the camera than whoever stands behind the truck (Steve 12-20: at 17.55 s
// it looked to be between his legs). Lying all within the bed, it is the
// truck's.
test("scene 1a: the tree is painted inside the truck exactly while all of it lies within the truck's footprint", () => {
  let out = 0;
  for (const f of run(arrival).frames) {
    if (!f.tree.inBed) continue;
    const box = footprint(f.truck), { base, tip } = ends(f.tree), within = [base, tip].every((p) => clearance([p[0], p[2]], { box, clear: 0 }) < 0);
    const own = paintOrder(f, lens(f.camera), W, H).some((p) => p.name === "tree");
    assert.equal(own, !within, `the tree is painted ${own ? "on its own" : "inside the truck"} at ${f.t} s`);
    if (!within) out++;
  }
  assert.ok(out > 0, "it sticks out of the bed at some point");
});
