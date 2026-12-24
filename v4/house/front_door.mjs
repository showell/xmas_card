// The front door: centred in the hall's front wall, hinged on its west jamb,
// it swings in (its swing: door_opening.mjs). Here: its size, where it is,
// where people stand to use it, and how the doorway looks from outside.
// Metres; x east, z north, y up.
//
//   SIZE                                   width, height, and how far it swings (degrees)
//   place(hall, hallWidth, F) -> { door, opening, spots }
//      door: { a, b, mid, z, width, height, hinge, stopRadians }, a..b its span along x
//   draw(prims, cam, door, angle, inside) -> doorway   the doorway, its door at `angle` radians,
//                                          an object for the cover order; its frame, and the
//                                          front step, a pad of ground, into `prims`
//   STEP                                   the front step's sizes

import { poly, centre, clipTo } from "../draw/polygons.mjs";
import { TRIM } from "./palette.mjs";
import { box } from "../world/boxes.mjs";
import { sub3 } from "../world/vectors.mjs";

export const SIZE = { width: 1.0, height: 2.2, swingDegrees: 95 };

// The door in the front wall (z = F) of a hall `hallWidth` wide.
export function place(hall, hallWidth, F) {
  const door = { a: hall.x0 + (hallWidth - SIZE.width) / 2, z: F, width: SIZE.width, height: SIZE.height };
  door.b = door.a + door.width;
  door.mid = (door.a + door.b) / 2;
  door.hinge = [door.a, F];
  door.stopRadians = (SIZE.swingDegrees * Math.PI) / 180;
  const spots = {
    doorstep: [door.mid, F - 0.7],
    "inside the doorway": [door.mid - 0.15, F + 0.3],
    // Where she opens it and shuts it: on the knob's side, beside the jamb,
    // out of its swing, facing out; her right hand reaches the knob.
    "at the door": [door.b - 0.05, F + 0.88],
    // His way through the doorway, clear of its east jamb.
    "in the doorway": [door.b - 0.35, F],
    // Where she steps out to look: two steps from her spot, through the
    // doorway, out on the front step.
    "out on the step": [door.b - 0.32, F - 0.2],
  };
  return { door, opening: { name: "front doorway", z: F, a: door.a, b: door.b }, spots };
}

// The doorway from outdoors. The doorway itself is an object for the cover
// order (docs/depth-order.md), so whoever steps out through it is ordered
// against it by geometry, never by one distance each: all clipped to its
// opening, the dark hall, `inside` (the painter's items for the figures
// standing just inside), and the door on its hinge at its angle, swung in,
// sorted far to near among them; its hull, what stands in the hall behind
// the opening: the hall's far end and the door's panel (the hall's floor
// is ground, as the lawn is: what stands on it takes no order against it;
// the dark side of the opening is shading, with the hall running on east of
// it, so nothing stands there). The door frame, its three boards on the
// wall's face, is still painted by its distance, among the wall. The front
// step is a flat pad on the ground before the doorway, painted with the
// ground, under all that stands on it: the world's ground is level, so
// whoever steps out onto it stands on it. The wreath shows while the door is
// open less than 0.6 radians.
//
// It pushes the frame and the step into `prims` and returns the doorway,
// { name, d, draw(ctx), pieces, inside }, `inside` the names of the figures it draws.
export function draw(prims, cam, d, angle, inside) {
  const z = d.z, H = d.height, open = [[d.a, 0, z], [d.b, 0, z], [d.b, H, z], [d.a, H, z]];
  const a = angle, [hx, hz] = d.hinge, ex = hx + Math.cos(a) * d.width, ez = hz + Math.sin(a) * d.width;
  const panel = [[hx, 0, hz + 0.02], [ex, 0, ez + 0.02], [ex, H - 0.05, ez + 0.02], [hx, H - 0.05, hz + 0.02]];
  const far = [[d.a - 3, 0, z + 3], [d.b + 3, 0, z + 3], [d.b + 3, 4, z + 3], [d.a - 3, 4, z + 3]], side = [[d.b, 0, z], [d.b, 0, z + 1], [d.b, H, z + 1], [d.b, H, z]];
  const mid = cam.depth([d.mid, 1.05, z]);
  const doorway = { name: "front doorway", inside: inside.map((it) => it.name), d: mid + 0.05, pieces: [flat(far), flat(panel)], draw: (ctx) => {
    ctx.save();
    if (clipTo(ctx, cam, open)) {
      poly(cam, far, "#1f1610")(ctx);
      poly(cam, side, "#3a2a1e")(ctx);
      poly(cam, [[d.a - 3, 0, z], [d.b + 3, 0, z], [d.b + 3, 0, z + 3], [d.a - 3, 0, z + 3]], "#4a3626")(ctx);
      const items = [...inside, { d: cam.depth(centre(panel)), draw: (c) => { poly(cam, panel, a > 0.02 ? "#33190f" : "#7a3b2a", "#24110a")(c); if (a < 0.6) wreath(c, cam, [(hx + ex) / 2, 1.5, (hz + ez) / 2 - 0.02]); } }];
      items.sort((p, q) => q.d - p.d);
      for (const it of items) it.draw(ctx);
    }
    ctx.restore();
  } };
  const fz = z - 0.03, boards = [[[d.a - 0.1, 0, fz], [d.a, 0, fz], [d.a, H + 0.1, fz], [d.a - 0.1, H + 0.1, fz]],
    [[d.b, 0, fz], [d.b + 0.1, 0, fz], [d.b + 0.1, H + 0.1, fz], [d.b, H + 0.1, fz]],
    [[d.a - 0.1, H, fz], [d.b + 0.1, H, fz], [d.b + 0.1, H + 0.12, fz], [d.a - 0.1, H + 0.12, fz]]];
  prims.push({ name: "door frame", d: mid - 0.05, draw: (ctx) => { for (const q of boards) poly(cam, q, TRIM, "#c8bfae")(ctx); } });
  const step = [[d.a - STEP.beyond, z - STEP.out], [d.b + STEP.beyond, z - STEP.out], [d.b + STEP.beyond, z], [d.a - STEP.beyond, z]];
  prims.push({ name: "front step", d: Infinity, draw: poly(cam, step.map(([x, sz]) => [x, 0, sz]), "#b9b3a8", "rgba(0,0,0,0.25)") });
  return doorway;
}

// The front step: how far it reaches out from the wall, and past the doorway each side, metres.
export const STEP = { out: 0.3, beyond: 0.15 };

// A flat rectangle's solid, its four corners [x, y, z] in order round it, a
// hair thick (THIN, metres) behind it along its normal.
const THIN = 0.004;
function flat(q, deep = THIN) {
  const u0 = unit(sub3(q[1], q[0])), u1 = unit(sub3(q[3], q[0])), n = [u0[1] * u1[2] - u0[2] * u1[1], u0[2] * u1[0] - u0[0] * u1[2], u0[0] * u1[1] - u0[1] * u1[0]];
  const c = centre(q).map((v, i) => v + (n[i] * deep) / 2);
  return box(c, [u0, u1, n], [Math.hypot(...sub3(q[1], q[0])) / 2, Math.hypot(...sub3(q[3], q[0])) / 2, deep / 2]);
}
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

// The wreath on the door's outer face: a green ring 0.2 m tall with a red
// bow below it, centred at `at`.
function wreath(ctx, cam, at) {
  const p = cam.project(at); if (!p) return;
  const r = (cam.F * 0.2) / cam.view(at)[2];
  ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
}
