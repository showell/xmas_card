// The front door: centred in the hall's front wall, hinged on its west jamb,
// it swings in (its swing: door_opening.mjs). Here: its size, where it is,
// where people stand to use it, and how the doorway looks from outside.
// Metres; x east, z north, y up.
//
//   SIZE                                   width, height, and how far it swings (degrees)
//   place(hall, hallWidth, F) -> { door, opening, spots }
//      door: { a, b, mid, z, width, height, hinge, stopRadians }, a..b its span along x
//   draw(prims, cam, door, angle, inside)  the doorway, its door at `angle` radians

import { poly, centre, clipTo } from "../draw/polygons.mjs";
import { TRIM } from "./palette.mjs";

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

// The doorway, all clipped to its opening: the dark hall, `inside` (the
// painter's items for the figures standing just inside), and the door on its
// hinge at its angle, swung in, sorted far to near among them; then its
// frame and the front step. The wreath shows while the door is open less
// than 0.6 radians.
export function draw(prims, cam, d, angle, inside) {
  const z = d.z, H = d.height, open = [[d.a, 0, z], [d.b, 0, z], [d.b, H, z], [d.a, H, z]];
  const a = angle, [hx, hz] = d.hinge, ex = hx + Math.cos(a) * d.width, ez = hz + Math.sin(a) * d.width;
  const panel = [[hx, 0, hz + 0.02], [ex, 0, ez + 0.02], [ex, H - 0.05, ez + 0.02], [hx, H - 0.05, hz + 0.02]];
  const mid = cam.depth([d.mid, 1.05, z]);
  prims.push({ d: mid + 0.05, draw: (ctx) => {
    ctx.save();
    if (clipTo(ctx, cam, open)) {
      poly(cam, [[d.a - 3, 0, z + 3], [d.b + 3, 0, z + 3], [d.b + 3, 4, z + 3], [d.a - 3, 4, z + 3]], "#1f1610")(ctx);
      poly(cam, [[d.b, 0, z], [d.b, 0, z + 1], [d.b, H, z + 1], [d.b, H, z]], "#3a2a1e")(ctx);
      poly(cam, [[d.a - 3, 0, z], [d.b + 3, 0, z], [d.b + 3, 0, z + 3], [d.a - 3, 0, z + 3]], "#4a3626")(ctx);
      const items = [...inside, { d: cam.depth(centre(panel)), draw: (c) => { poly(cam, panel, a > 0.02 ? "#33190f" : "#7a3b2a", "#24110a")(c); if (a < 0.6) wreath(c, cam, [(hx + ex) / 2, 1.5, (hz + ez) / 2 - 0.02]); } }];
      items.sort((p, q) => q.d - p.d);
      for (const it of items) it.draw(ctx);
    }
    ctx.restore();
  } });
  const fz = z - 0.03, frame = [[[d.a - 0.1, 0, fz], [d.a, 0, fz], [d.a, H + 0.1, fz], [d.a - 0.1, H + 0.1, fz]],
    [[d.b, 0, fz], [d.b + 0.1, 0, fz], [d.b + 0.1, H + 0.1, fz], [d.b, H + 0.1, fz]],
    [[d.a - 0.1, H, fz], [d.b + 0.1, H, fz], [d.b + 0.1, H + 0.12, fz], [d.a - 0.1, H + 0.12, fz]]];
  prims.push({ d: mid - 0.05, draw: (ctx) => { for (const q of frame) poly(cam, q, TRIM, "#c8bfae")(ctx); } });
  const step = [[d.a - 0.15, 0.15, z - 0.3], [d.b + 0.15, 0.15, z - 0.3], [d.b + 0.15, 0.15, z], [d.a - 0.15, 0.15, z]];
  prims.push({ d: cam.depth([d.mid, 0.1, z - 0.15]), draw: (ctx) => { poly(cam, step, "#b9b3a8", "rgba(0,0,0,0.25)")(ctx); poly(cam, [[d.a - 0.15, 0, z - 0.3], [d.b + 0.15, 0, z - 0.3], [d.b + 0.15, 0.15, z - 0.3], [d.a - 0.15, 0.15, z - 0.3]], "#a39d92")(ctx); } });
}

// The wreath on the door's outer face: a green ring 0.2 m tall with a red
// bow below it, centred at `at`.
function wreath(ctx, cam, at) {
  const p = cam.project(at); if (!p) return;
  const r = (cam.F * 0.2) / cam.view(at)[2];
  ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.5); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.6, r, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "#d33"; ctx.beginPath(); ctx.arc(p.x, p.y + r, Math.max(1.5, r * 0.25), 0, 7); ctx.fill();
}
