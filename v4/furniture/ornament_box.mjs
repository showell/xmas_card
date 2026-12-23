// The box of ornaments, open: twelve glass balls (one of them pink) in it,
// and the star on top of them. One block (its hull); painted as its sides,
// its dark inside, and the ornaments seen in it. Metres; it faces
// `heading`.
//
//   SIZE                   its width, height and depth
//   ORNAMENTS              the twelve balls' colours, in the box's order (the pink one is the only pink)
//   blocks(p) -> [block]   p { at [x, z], heading }
//   ballAt(p, i) -> [x, y, z]   ball i's middle, lying in the box (props/ornament.mjs)
//   paint(ctx, cam, p, taken?)   taken: the indices of the balls out of the box (a Set; none if not given)
//   spots(p) -> { "the ornament box": [x, z] }

import { block, upright, paintBlock } from "../draw/block.mjs";
import { screenPoly, fillPoly, faces } from "../draw/polygons.mjs";
import { paint as paintBall } from "../props/ornament.mjs";

export const SIZE = { width: 0.5, height: 0.2, depth: 0.36 };
export const ORNAMENTS = ["#c0392b", "#d4ac0d", "#2e86c1", "#f4a6c6", "#27ae60", "#c0392b", "#8e44ad", "#d4ac0d", "#2e86c1", "#e67e22", "#27ae60", "#bdc3c7"];
const CARD = "#c9a26b", INSIDE = "#3d2b1a", STAR = "#f7d54a";

export const blocks = ({ at, heading }) => [block("box", upright(at, 0, heading, [SIZE.width, SIZE.height, SIZE.depth]))];

// A point `s` to its right of its middle, `d` ahead, `y` up.
const pointOf = (p) => { const f = [Math.sin(p.heading), 0, Math.cos(p.heading)], r = [Math.cos(p.heading), 0, -Math.sin(p.heading)]; return (s, d, y) => [p.at[0] + r[0] * s + f[0] * d, y, p.at[1] + r[2] * s + f[2] * d]; };
const W2 = SIZE.width / 2 - 0.015, D2 = SIZE.depth / 2 - 0.015;
// The balls in rows of four, lying in the box just below its top.
export const ballAt = (p, i) => pointOf(p)(-W2 + 0.07 + (i % 4) * ((2 * W2 - 0.14) / 3), -D2 + 0.07 + Math.floor(i / 4) * ((2 * D2 - 0.14) / 2), SIZE.height - 0.03);

export function paint(ctx, cam, p, taken = new Set()) {
  const [b] = blocks(p);
  const sides = { ...b, faces: b.faces.filter((f) => f.normal[1] < 0.5) };
  paintBlock(ctx, cam, sides, CARD);
  const at = pointOf(p), top = SIZE.height;
  if (!faces(cam, [0, 1, 0], at(0, 0, top))) return;
  const hole = screenPoly(cam, [at(-W2, -D2, top), at(W2, -D2, top), at(W2, D2, top), at(-W2, D2, top)]);
  if (hole) fillPoly(ctx, hole, INSIDE);
  // The balls still in it, far ones first; the star lying on them.
  const balls = ORNAMENTS.map((c, i) => ({ c, p: ballAt(p, i), i })).filter((b) => !taken.has(b.i));
  balls.sort((q, w) => cam.depth(w.p) - cam.depth(q.p));
  for (const ball of balls) paintBall(ctx, cam, ball.p, ball.c);
  const star = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, k = i % 2 ? 0.035 : 0.085; return at(Math.sin(a) * k, Math.cos(a) * k, top + 0.02); });
  const sp = screenPoly(cam, star);
  if (sp) fillPoly(ctx, sp, STAR, "#b8901a");
}
export const spots = ({ at }) => ({ "the ornament box": at });
