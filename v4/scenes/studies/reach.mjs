// A study of a robot's reach (world/robot_reach.mjs), outside the story:
// the truck parked as in scene 1a, six small parcels in its bed, near the
// tailgate, at its sides and deep by the cab. He clears them one by one:
// for each, of the spots he could stand at (behind the tailgate in line
// with it, or beside the bed at either side, opposite it, his legs clear
// of the truck), he takes the one needing the least bend, bends just as his reach
// needs, picks it up, holds it out to his side and drops it on the ground
// (actors/robot/handles.mjs). Watched in tools/watch.html?study=reach.

import * as husband from "../../actors/husband.mjs";
import { SCALE } from "../../actors/husband/size.mjs";
import { picksUpAndDrops } from "../../actors/robot/handles.mjs";
import { inBed } from "../../props/parcels.mjs";
import { WHEEL_AHEAD } from "../../props/truck_art.mjs";
import { walkingReachAhead, standingHalfWidth } from "../../actors/husband/clearance.mjs";
import { CONTACT } from "../../world/boxes.mjs";
import { PLAN } from "../../world/plan.mjs";
import { onTheGround, halfWidthAt, wheelAt, UNDERSIDE, SIZE } from "../../props/truck.mjs";
import { WIDE, start as tripodStart } from "../../crew/tripod.mjs";

const ASKEW = 0.15;
export const name = "a robot's reach (study)";
export const camera = WIDE;

// Where they lie, in the truck's frame (metres right of its middle line,
// forward of its middle; the bed runs from -2.2, its open end, to 0), their
// sizes and colours.
const PARCELS = [
  [[0.0, -1.95], 0.2, "#d9a441"], [[-0.55, -1.9], 0.15, "#4a8fd4"], [[0.5, -1.2], 0.2, "#6fb35a"],
  [[-0.5, -0.9], 0.25, "#c45c8e"], [[0.0, -0.35], 0.2, "#e07a3a"], [[0.55, -0.3], 0.15, "#8a6fd0"],
];
// Walking up to the truck, he stops with his striding legs just clear of
// it: his middle as far out as his legs reach ahead walking, and contact
// clearance (husband/clearance.mjs, world/boxes.mjs CONTACT); his toes may
// go under its body (UNDERSIDE), not under a wheel.
const atTheTruck = (me, above) => walkingReachAhead(me, above) + CONTACT;

// Where he could stand to reach a parcel: behind the tailgate, facing along
// the truck; or beside the bed at either side, facing in.
function spotsFor(world, p) {
  const t = world.truck, c = Math.cos(t.heading), s = Math.sin(t.heading), mx = t.x - s * WHEEL_AHEAD, mz = t.z - c * WHEEL_AHEAD;
  const dx = p.x - mx, dz = p.z - mz, right = dx * c - dz * s, forward = dx * s + dz * c;
  const me = world.actors.husband, at = (r, f) => [mx + r * c + f * s, mz - r * s + f * c];
  // Along each side, opposite it and a step or two either way (where the
  // truck may be narrower: no wheel); behind it, in line and a step aside.
  const half = standingHalfWidth(me), spots = [];
  // What he may brace on: behind it, the bed floor's back edge; beside it, that side's top rim.
  const at3 = (r, y, f) => [mx + r * c + f * s, y, mz - r * s + f * c], B = SIZE.bedHalfWidth;
  const backEdge = [at3(-B, SIZE.bedFloor, -2.2), at3(B, SIZE.bedFloor, -2.2)], rim = (side) => [at3(side * 0.9, SIZE.bedWallTop, -2.2), at3(side * 0.9, SIZE.bedWallTop, 0)];
  for (const d of [-0.3, 0, 0.3]) spots.push({ at: at(right + d, -2.2 - atTheTruck(me, UNDERSIDE)), heading: t.heading, brace: backEdge });
  for (const d of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const wheel = wheelAt(forward + d, half), side = halfWidthAt(forward + d, half) + atTheTruck(me, wheel ? 0 : UNDERSIDE);
    spots.push({ at: at(-side, forward + d), heading: t.heading + Math.PI / 2, brace: rim(-1), over: [rim(-1)] }, { at: at(side, forward + d), heading: t.heading - Math.PI / 2, brace: rim(1), over: [rim(1)] });
  }
  return spots;
}

const body = { k: SCALE, strong: 1 };
export const cast = {
  husband: {
    ...husband, SCALE, STRONG: 1,
    tasks: { ...husband.tasks, "picks up and drops": picksUpAndDrops({ body, pace: 1.5, gait: husband.gait, spotsFor, solidsFor: (w) => onTheGround(w.truck) }) },
    standing: (me) => ({ walk: { speed: 0, heading: me.heading } }),
    steps: PARCELS.map((_, i) => ({ do: "picks up and drops", thing: i })),
  },
};
export const crew = {};

export function start() {
  const [x, z] = PLAN.park, truck = { x, z, heading: ASKEW, speed: 0, curvature: 0 };
  return {
    truck, tree: null, parcels: PARCELS.map(([at, size, color]) => inBed(truck, at, size, color)),
    door: { angle: 0, omega: 0, push: 0 }, camera: tripodStart(), crew: {},
    actors: { husband: { ...husband.start([x - 1.0, z - 6.5, ASKEW]), riding: false } },
  };
}

export const primary = () => "husband";

// Cut a second after he has done everything and every parcel lies still.
export function over(world) {
  const h = world.actors.husband, settled = h.step >= cast.husband.steps.length && world.parcels.every((p) => p.resting) && Math.abs(h.speed) < 0.02;
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}

export const endState = (world) => ({ scene: name, parcels: world.parcels.map((p) => [p.x, p.z]) });
