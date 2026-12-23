// The cat's food, out of its tin: a soft lump that drops from the tin's
// mouth into the bowl under it (world/flight.mjs: it falls on the speed
// the tin gave it and gravity) and stays there, the bowl's (props/bowl.mjs
// `food`). A free object while it falls: the sim steps it (step 1), and the
// frame it lands it makes the event "the cat's food plops into its bowl".
// Metres.
//
//   food: { x, y, z, flight, into } or null   in the air; `into`: the bowl's name in world.bowls
//   paint(ctx, cam, food), hull(food) -> box
//   step(world)

import { stepFlight } from "../world/flight.mjs";
import { box } from "../world/boxes.mjs";

const SIZE = 0.03;

export function paint(ctx, cam, f) {
  const q = cam.project([f.x, f.y, f.z]);
  if (!q) return;
  const r = (cam.F * SIZE) / cam.view([f.x, f.y, f.z])[2];
  ctx.fillStyle = "#94563a"; ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 1.2, 0, 0, 7); ctx.fill();
}

export const hull = (f) => box([f.x, f.y, f.z], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [SIZE, SIZE, SIZE]);

export function step(world) {
  const f = world.food;
  if (!f) return;
  const w = { ...f, flight: { ...f.flight } };
  stepFlight(w);
  if (w.flight) { world.food = w; return; }
  world.bowls[f.into] = { ...world.bowls[f.into], food: "cat food" };
  world.food = null;
  world.events.push({ name: "the cat's food plops into its bowl" });
}
