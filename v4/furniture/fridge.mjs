// The fridge: a tall white box, the freezer's door above and the fridge's
// below, each with its handle on its front (near its left edge, as it
// faces). The fridge's door is hinged down its right edge, away from its
// handle, and swings out (`angle`: 0 shut, radians open); ajar, the light
// inside shows in the gap. Its inside is never drawn: it is only ever ajar.
// The cabinet and the freezer's door stand still; the fridge's door moves
// (house/fridge_door.mjs has it in the world). Metres; it faces `heading`.
//
//   SIZE                         its width, height and depth (its doors' fronts at its front)
//   blocks(p) -> [block]         the cabinet, the freezer's door and its handle; p { at [x, z], heading }
//   door(p, angle) -> [block]    the fridge's door and its handle, open `angle` (the same blocks for the
//                                same angle, so the painter's order works a still door out once)
//   handleAt(p, angle, y) -> [x, y, z]   a hand holding its door's handle at height `y`: round the bar's
//                                outside, its middle a little in front of the bar (HOLD)
//   paintDoor(ctx, cam, p, angle)   the light in the gap, if it is open, then the door and its handle
//   paintLight(ctx, cam, p, angle)  open, the light from the gap on the floor before it
//   colourOf(name) -> hex        a block's colour, by its name

import { block, upright, paintBlocks } from "../draw/block.mjs";
import { screenPoly, fillPoly } from "../draw/polygons.mjs";

export const SIZE = { across: 0.75, tall: 1.7, deep: 0.7 };
const COLOURS = { body: "#e9edf0", "freezer door": "#e9edf0", "fridge door": "#e9edf0", "upper handle": "#9aa3ab", "lower handle": "#9aa3ab" };
// The light inside, seen in the gap; and on the floor, out to SPILL metres from the gap, fainter.
const LIGHT = "#fff4c4", ON_FLOOR = "rgba(255, 244, 196, 0.45)", SPILL = 1.2;
// The handles: on its front, near its left edge (as it faces), one each for the freezer and the fridge below.
const HANDLE = { across: 0.03, deep: 0.04, from: 0.08 };
// The doors: their thickness; the fridge's door up from the floor to just under the freezer's, a
// hair between them.
const DOOR = { thick: 0.05, lift: 0.02, split: 1.1, hair: 0.01 };
// The handles' spans, up from the floor: the freezer's, and the fridge's below it.
const UPPER = [1.25, 0.3], LOWER = [0.55, 0.45];
// A hand round a handle has its middle this far in front of the bar's front, metres.
const HOLD = 0.04;

const axes = (heading) => ({ f: [Math.sin(heading), 0, Math.cos(heading)], r: [Math.cos(heading), 0, -Math.sin(heading)] });
// A point `side` right of its middle, `y` up, `ahead` in front of its middle.
const at3 = ({ at, heading }, side, y, ahead) => { const { f, r } = axes(heading); return [at[0] + r[0] * side + f[0] * ahead, y, at[1] + r[2] * side + f[2] * ahead]; };

export function blocks(p) {
  const T = DOOR.thick, h = at3(p, -SIZE.across / 2 + HANDLE.from, 0, SIZE.deep / 2 + HANDLE.deep / 2), back = at3(p, 0, 0, -T / 2), top = at3(p, 0, 0, SIZE.deep / 2 - T / 2);
  return [
    block("body", upright([back[0], back[2]], 0, p.heading, [SIZE.across, SIZE.tall, SIZE.deep - T])),
    block("freezer door", upright([top[0], top[2]], DOOR.split, p.heading, [SIZE.across, SIZE.tall - DOOR.split, T])),
    block("upper handle", upright([h[0], h[2]], UPPER[0], p.heading, [HANDLE.across, UPPER[1], HANDLE.deep])),
  ];
}

// Its door open `angle`: the hinge down its right edge, on its front; along the door from the hinge
// toward the handle (e), and out of its front (n), both level.
function doorFrame(p, angle) {
  const { f, r } = axes(p.heading), hinge = at3(p, SIZE.across / 2, 0, SIZE.deep / 2);
  const e = [0, 1, 2].map((k) => -r[k] * Math.cos(angle) + f[k] * Math.sin(angle)), n = [0, 1, 2].map((k) => f[k] * Math.cos(angle) + r[k] * Math.sin(angle));
  const point = (along, y, out) => [0, 1, 2].map((k) => hinge[k] + e[k] * along + n[k] * out + (k === 1 ? y : 0));
  return { e, n, point };
}

const made = new WeakMap();
export function door(p, angle) {
  const kept = made.get(p) ?? (made.set(p, new Map()), made.get(p));
  if (kept.has(angle)) return kept.get(angle);
  const { e, n, point } = doorFrame(p, angle), up = [0, 1, 0], T = DOOR.thick, tall = DOOR.split - DOOR.hair - DOOR.lift;
  const out = [
    block("fridge door", { c: point(SIZE.across / 2, DOOR.lift + tall / 2, -T / 2), u: [e, up, n], h: [SIZE.across / 2, tall / 2, T / 2] }),
    block("lower handle", { c: point(SIZE.across - HANDLE.from, LOWER[0] + LOWER[1] / 2, HANDLE.deep / 2), u: [e, up, n], h: [HANDLE.across / 2, LOWER[1] / 2, HANDLE.deep / 2] }),
  ];
  kept.set(angle, out);
  return out;
}

export const handleAt = (p, angle, y) => doorFrame(p, angle).point(SIZE.across - HANDLE.from, y, HANDLE.deep + HOLD);

export function paintDoor(ctx, cam, p, angle) {
  // (Open, the light inside, on the cabinet's front behind the door: only the gap shows it.)
  if (angle > 0) {
    const T = DOOR.thick, a = SIZE.across / 2, y0 = DOOR.lift, y1 = DOOR.split - DOOR.hair;
    const q = screenPoly(cam, [at3(p, -a, y0, SIZE.deep / 2 - T), at3(p, a, y0, SIZE.deep / 2 - T), at3(p, a, y1, SIZE.deep / 2 - T), at3(p, -a, y1, SIZE.deep / 2 - T)]);
    if (q) fillPoly(ctx, q, LIGHT);
  }
  paintBlocks(ctx, cam, door(p, angle), colourOf);
}

// (The light leaves through the gap between the door's free edge and the cabinet's, spreading
// between the door's way and the cabinet's front: a wedge on the floor as wide as the door is open.)
export function paintLight(ctx, cam, p, angle) {
  if (!(angle > 0)) return;
  const { r } = axes(p.heading), { e, point } = doorFrame(p, angle), y = 0.001;
  const corner = at3(p, -SIZE.across / 2, y, SIZE.deep / 2 - DOOR.thick), edge = point(SIZE.across, y, -DOOR.thick);
  const q = screenPoly(cam, [corner, [corner[0] - r[0] * SPILL, y, corner[2] - r[2] * SPILL], [edge[0] + e[0] * SPILL, y, edge[2] + e[2] * SPILL], edge]);
  if (q) fillPoly(ctx, q, ON_FLOOR);
}

export const colourOf = (n) => COLOURS[n];
