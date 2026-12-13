// The tree carried: lying in the truck's bed (riding it, or slid along its
// floor), or held in a carrier's hands; and the rules for carrying it,
// which whoever carries it follows. The tree itself (its sizes, its state,
// falling and resting, how it looks) is tree.mjs's.
//
//   grip: { station, hold, turn }: his hands' centre is on the tree's axis
//     `station` metres from its base, at `hold` [forward, up, side] metres
//     in his own frame (side positive to his right; up from the ground),
//     and the tree's heading is `turn` radians from his. The tree is placed
//     from it; his hands are placed on it (actors/husband/hands.mjs), so the
//     two agree by construction.
//
// A carrier's decision holds or lets go of it (applyHold, in the sim's step
// 5): `grip` ({ by, at, onBed }) sets `held` and the grip, and, unless
// `onBed`, lifts it out of the bed; `release` clears `held` (still in the
// bed, it lies there; else it falls). He lets go only standing still: the
// tree keeps no momentum of his. This module places the tree, in step 6.
//
//   inWorld(me, [f, u, s]) -> [x, y, z]       a point of his own frame in the world
//   inFrame(me, [x, y, z]) -> [f, u, s]       a world point in his own frame
//   gripWhereItIs(tree, me, station) -> grip  the grip that holds it just where it is
//   stationNearest(tree, [x, y, z]) -> metres the station of its axis nearest a point
//   balanceSlid() -> metres                   how far it is slid when its centre of
//                                             gravity is EDGE_MARGIN inside the bed's end
//   offTruck(tree, truck) -> boolean          every part of it clear of the truck
//   tailgateSpot(truck, right) -> [x, z]      where he stands to take it from the bed
//   tailgate(park) -> [x, z]                  that spot behind a truck parked nose north at `park`
//   SET_DOWN                                  setting it down: { y, rate }
//   applyHold(world, me, decision)            a carrier's grip or release; writes world.tree
//   carryTree(world)                          the frame's step 6; writes world.tree
//
// The rules for carrying it:
//   - Take hold of it where it is: the grip is wherever it lies from the
//     hands, so nothing jumps.
//   - Draw it out along the bed only so far that it still lies there
//     safely: its centre of gravity EDGE_MARGIN inside the bed's end.
//   - Lift it at its centre of gravity, clear of the bed's floor, and back
//     it straight out of the bed before turning with it.
//   - Carry it at its centre of gravity, close against the body.
//   - Set it down: lower it to SET_DOWN.y (metres, at SET_DOWN.rate m/s)
//     before letting go.
//   - Anyone not carrying it keeps clear of it, along its whole length,
//     further while it is held or falling, less once it lies still (the
//     dog: actors/dog/in_his_way.mjs).

import { dirOf, wrap } from "../world/ground.mjs";
import { segmentHitsBox } from "../world/segments.mjs";
import { TREE_HALF, CG_FROM_BASE, BED_BEHIND_WHEEL, BED_Y, WIDEST, pointAt, ends } from "./tree.mjs";
import { SIZE as TRUCK, footprint } from "./truck.mjs";

// Drawn out, its centre of gravity stays this far inside the bed's end, metres.
export const EDGE_MARGIN = 0.15;
// At the tailgate he stands this far behind the bed's end, metres.
const STAND_BACK = 0.3;
export const SET_DOWN = { y: 0.32, rate: 0.45 };

export function inWorld(me, [f, u, s]) {
  const [dx, dz] = dirOf(me.heading);
  return [me.x + dx * f + dz * s, u, me.z + dz * f - dx * s];
}
export function inFrame(me, [x, y, z]) {
  const [dx, dz] = dirOf(me.heading), rx = x - me.x, rz = z - me.z;
  return [rx * dx + rz * dz, y, rx * dz - rz * dx];
}

export const gripWhereItIs = (tree, me, station) => ({ station, hold: inFrame(me, pointAt(tree, station)), turn: wrap(tree.heading - me.heading) });

export function stationNearest(tree, [x, , z]) {
  const [dx, dz] = dirOf(tree.heading);
  return TREE_HALF - ((x - tree.x) * dx + (z - tree.z) * dz);
}

export const balanceSlid = () => TRUCK.wheelToTailgate - EDGE_MARGIN + (TREE_HALF - CG_FROM_BASE) - BED_BEHIND_WHEEL;

// Clear of the truck: its axis, widened by its widest tier and a little,
// misses the truck's footprint.
export function offTruck(tree, truck) {
  const { base, tip } = ends(tree), fp = footprint(truck), R = WIDEST + 0.05;
  return !segmentHitsBox([base[0], base[2]], [tip[0], tip[2]], fp.c, fp.ax, fp.hw + R, fp.hl + R);
}

export function tailgateSpot(truck, right) {
  const [dx, dz] = dirOf(truck.heading), back = TRUCK.wheelToTailgate + STAND_BACK;
  return [truck.x - dx * back + dz * right, truck.z - dz * back - dx * right];
}
export const tailgate = (park) => tailgateSpot({ x: park[0], z: park[1], heading: 0 }, 0);

export function applyHold(world, me, d) {
  if (d.grip) Object.assign(world.tree, { held: d.grip.by, inBed: d.grip.onBed ? world.tree.inBed : false, grip: d.grip.at });
  if (d.release) {
    if (Math.abs(me.speed) > 0.05) throw new Error(`[tree] let go at ${me.speed.toFixed(2)} m/s: the tree would keep his momentum`);
    world.tree.held = null; world.tree.vy = 0;
  }
}

// Step 6 of the frame: in the bed it lies level on the floor, riding the
// truck, slid back `slid` metres, or as far as his hands slide it; held, it
// is placed by its grip from its carrier as he now stands.
export function carryTree(world) {
  const tr = world.tree;
  if (tr.inBed) {
    const t = world.truck, [dx, dz] = dirOf(t.heading);
    if (tr.held) {
      const h = inWorld(world.actors[tr.held], tr.grip.hold), behind = (t.x - h[0]) * dx + (t.z - h[2]) * dz;
      tr.slid = behind + (TREE_HALF - tr.grip.station) - BED_BEHIND_WHEEL;
    }
    const back = BED_BEHIND_WHEEL + (tr.slid ?? 0);
    tr.x = t.x - dx * back; tr.z = t.z - dz * back; tr.y = BED_Y; tr.heading = t.heading;
  } else if (tr.held) {
    const r = world.actors[tr.held], g = tr.grip, h = inWorld(r, g.hold), heading = r.heading + g.turn;
    const [dx, dz] = dirOf(heading), k = TREE_HALF - g.station;
    tr.x = h[0] - dx * k; tr.z = h[2] - dz * k; tr.y = h[1]; tr.heading = heading;
  }
}
