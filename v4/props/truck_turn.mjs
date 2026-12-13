// How the truck is driven in: east to west along the street's north lane,
// a right turn into the driveway, and up it to where it parks. The way in is
// a path of points every quarter metre; the driver steers by pure pursuit
// (for a point a little way ahead along it), slows for the turn, and brakes
// to stop on his spot.
//
// The API, all a caller needs:
//   WAY_IN                      the path, [x, z] points
//   TOP_SPEED                   how fast he comes along the street
//   steer(truck, mem) -> { speed, curvature, parked }
// `mem` is the driver's memory for this drive (start it as {}).

import { headingTo, wrap, dist } from "../world/ground.mjs";
import { NORTH_LANE } from "../outside/road.mjs";
import { PLAN } from "../world/plan.mjs";

export const SIZE = { turnRadius: 3.5, startX: 40, step: 0.25 };
// His pace: every speed is PACE times the first cut's. He's in a hurry to
// finish his chore, so he comes in hot and brakes hard (BRAKING, m/s/s,
// within what the truck can do: truck.mjs LIMITS.decel).
const PACE = 1.44;
export const TOP_SPEED = 5 * PACE;
const TURN_SPEED = 2.4 * PACE, SLOW_BEFORE_TURN = 9, BRAKING = 4.5;

function wayIn(park, lane, R) {
  const x = park[0], out = [];
  for (let px = SIZE.startX; px > x + R; px -= SIZE.step) out.push([px, lane]);
  for (let a = 0; a <= Math.PI / 2 + 1e-9; a += SIZE.step / R) out.push([x + R - R * Math.sin(a), lane + R - R * Math.cos(a)]);
  for (let z = lane + R + SIZE.step; z <= park[1] + 1e-9; z += SIZE.step) out.push([x, z]);
  return out;
}

export const WAY_IN = wayIn(PLAN.park, NORTH_LANE, SIZE.turnRadius);
// Where the turn starts and ends along it.
const ARC = [WAY_IN.findIndex((p) => p[0] <= PLAN.park[0] + SIZE.turnRadius), WAY_IN.findIndex((p) => p[1] >= NORTH_LANE + SIZE.turnRadius)];

export function steer(t, mem) {
  const here = [t.x, t.z];
  mem.i = mem.i ?? 0;
  while (mem.i < WAY_IN.length - 1 && dist(here, WAY_IN[mem.i + 1]) < dist(here, WAY_IN[mem.i])) mem.i++;
  const L = 2.0 + 0.5 * t.speed;
  let j = mem.i;
  while (j < WAY_IN.length - 1 && dist(here, WAY_IN[j]) < L) j++;
  const alpha = wrap(headingTo(here, WAY_IN[j]) - t.heading);
  // How far is left to the parking spot: along the path, and on the
  // driveway, signed along it, so a truck past its spot is told to stop.
  const end = WAY_IN[WAY_IN.length - 1];
  const rest = mem.i > ARC[1] ? end[1] - t.z : (WAY_IN.length - 1 - mem.i) * SIZE.step + dist(here, WAY_IN[mem.i]);
  const toTurn = (ARC[0] - mem.i) * SIZE.step;
  let speed = Math.min(TOP_SPEED, Math.sqrt(2 * BRAKING * Math.max(0, rest - 0.02)));
  if (mem.i < ARC[1] && toTurn < SLOW_BEFORE_TURN) speed = Math.min(speed, TURN_SPEED);
  return { speed: rest < 0.03 ? 0 : speed, curvature: (2 * Math.sin(alpha)) / L, parked: rest < 0.1 && t.speed < 0.01 };
}
