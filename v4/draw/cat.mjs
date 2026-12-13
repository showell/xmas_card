// The cat, in v1's flat art (v3's Pets.cat) stood up in the world, turned
// to whichever side of him the camera sees: lying, or up with his back
// arched (`rise`); leaping, the art's keyed leap at its phase (`leap`),
// blended in from the arch as he gathers. His pose numbers:
// actors/cat/poses.mjs.
//
//   catFigure(cam, o, t) -> { d, draw(ctx) }, a figure for the painter

import { Pets } from "../../v3/draw/art/pets.mjs";
import { standUp } from "./stand_up.mjs";
import { SIZE as WINDOW } from "../house/windows.mjs";

const SILL = WINDOW.sill;

// The art shows him side on only: seen at all (above the sill, in the
// window), he must be turned at least this side-on to us, or the drawing
// refuses rather than show him wrong.
const SIDE_ON = 0.5, HEIGHT = 0.35;

export function catFigure(cam, o, t) {
  const side = Math.sin(o.heading) * cam.r[0] + Math.cos(o.heading) * cam.r[2], p = o.pose, leap = p.leap ?? 0;
  if (o.y + HEIGHT > SILL && Math.abs(side) < SIDE_ON) throw new Error(`[cat] seen in the window turned ${side.toFixed(2)} side-on; the art draws him only side on`);
  const body = leap > 0 ? { pose: "leap", u: leap, to: "arch", k: Math.max(0, 1 - leap / 0.12) } : { pose: "lie", to: "arch", k: p.rise ?? 0 };
  return { d: cam.depth([o.x, o.y, o.z]), draw: (ctx) => { ctx.save(); if (standUp(ctx, cam, [o.x, o.y, o.z])) Pets.cat(ctx, 0, 0, t, { ...body, eye: p.eye, flick: p.flick, twitch: p.twitch, nod: p.nod, look: p.look * (side >= 0 ? 1 : -1), facing: side >= 0 ? 1 : -1 }); ctx.restore(); } };
}
