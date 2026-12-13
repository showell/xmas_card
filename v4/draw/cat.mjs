// The cat, in v1's flat art (v3's Pets.cat) stood up in the world, turned
// to whichever side of him the camera sees: lying, or up with his back
// arched (`rise`); leaping, the art's keyed leap at its phase (`leap`),
// blended in from the arch as he gathers. His pose numbers:
// actors/cat/poses.mjs.
//
//   catFigure(cam, o, t) -> { d, draw(ctx) }, a figure for the painter

import { Pets } from "../../v3/draw/art/pets.mjs";
import { standUp } from "./stand_up.mjs";

export function catFigure(cam, o, t) {
  const side = Math.sin(o.heading) * cam.r[0] + Math.cos(o.heading) * cam.r[2], p = o.pose, leap = p.leap ?? 0;
  const body = leap > 0 ? { pose: "leap", u: leap, to: "arch", k: Math.max(0, 1 - leap / 0.12) } : { pose: "lie", to: "arch", k: p.rise ?? 0 };
  return { d: cam.depth([o.x, o.y, o.z]), draw: (ctx) => { ctx.save(); if (standUp(ctx, cam, [o.x, o.y, o.z])) Pets.cat(ctx, 0, 0, t, { ...body, eye: p.eye, flick: p.flick, twitch: p.twitch, nod: p.nod, look: p.look * (side >= 0 ? 1 : -1), facing: side >= 0 ? 1 : -1 }); ctx.restore(); } };
}
