// The tree carried: lying in the truck's bed (riding it, or worked round
// and drawn out along its floor), or held in a carrier's hands; and the rules for carrying it,
// which whoever carries it follows. The tree itself (its sizes, its state,
// falling and resting, how it looks) is tree.mjs's.
//
//   grip: { station, hold, turn, pitch, contacts }: his hands' centre is on
//     the tree's axis `station` metres from its base, at `hold` [forward,
//     up, side] metres in his own frame (side positive to his right; up
//     from the ground); the tree's heading is `turn` radians from his, and
//     its tip end `pitch` radians lower than its base; `contacts` is how
//     his hands are on it (actors/husband/hands.mjs). The tree is placed
//     from it; his hands are placed on it (actors/husband/hands.mjs), so the
//     two agree by construction.
//
// A carrier's decision holds or lets go of it (applyHold, in the sim's step
// 5): `grip` ({ by, at, onBed }) sets `held` and the grip, and, unless
// `onBed`, lifts it out of the bed; `release` clears `held` (still in the
// bed, it slides on along itself as fast as it was going, `slide`, till
// friction stops it; else it falls, and he lets go of it there only
// standing still). This module places the tree, in step 6.
//
//   inWorld(me, [f, u, s]) -> [x, y, z]       a point of his own frame in the world
//   inFrame(me, [x, y, z]) -> [f, u, s]       a world point in his own frame
//   gripWhereItIs(tree, me, station, contacts) -> grip  the grip that holds it just where it is
//   bedSupport(truck) -> supportAt(x, z)      what it lies on in or behind the bed (tree.mjs)
//   stationNearest(tree, [x, y, z]) -> metres the station of its axis nearest a point
//   cgInside(tree, truck) -> metres           how far inside the bed's end its centre of
//                                             gravity lies, along the truck
//   STOWED                                    its place in the bed as it rides: { back, side, turn }
//   SLIDE_DECEL                               how fast friction slows it sliding on the bed, m/s/s
//   slidesOn(tree) -> metres                  how much further it slides, let go
//   slidBy(tree, metres) -> tree              where it would lie slid that far out along itself
//   offTruck(tree, truck) -> boolean          every part of it clear of the truck
//   tailgateSpot(truck, right, standBack?) -> [x, z]   where he stands to take it from
//                                             the bed, standBack behind its end (he works his out from his body)
//   besideMiddle(tree, truck, right) -> [x, z]  where he stands to lift it, beside its middle
//   CG_AHEAD                                  drawn out, how far ahead of him there its centre of gravity is
//   tailgate(park) -> [x, z]                  that spot behind a truck parked nose north at `park`
//   applyHold(world, me, decision)            a carrier's grip or release; writes world.tree
//   carryTree(world)                          the frame's step 6; writes world.tree
//
// The rules for carrying it:
//   - Take hold of it where it is: the grip is wherever it lies from the
//     hands, so nothing jumps.
//   - Work it round in the bed and draw it out at a slant only so far that
//     it still lies there safely: its centre of gravity EDGE_MARGIN inside
//     the bed's end (let go sliding, it must stop there by itself). Held in
//     the bed, it trails after the hands like a trailer: the hands take the
//     grip's point where they go, and the rest follows along the line from
//     there back to its butt.
//   - Lift it at its centre of gravity, clear of the bed's floor, and back
//     it straight out of the bed before turning with it.
//   - Carry it at its centre of gravity, close against the body.
//   - Set it down: lower it, tipped as it will lie, till it touches the
//     ground, before letting go.
//   - Anyone not carrying it keeps clear of it, along its whole length,
//     further while it is held or falling, less once it lies still (the
//     dog: actors/dog/in_his_way.mjs).

import { DT } from "../world/clock.mjs";
import { dirOf, wrap } from "../world/ground.mjs";
import { segmentHitsBox } from "../world/segments.mjs";
import { clearance } from "../world/ways.mjs";
import { TREE_HALF, CG_FROM_BASE, BED_BEHIND_WHEEL, WIDEST, pointAt, ends, restOn } from "./tree.mjs";
import { SIZE as TRUCK, footprint } from "./truck.mjs";
import { sizeOf } from "./truck_size.mjs";

// Drawn out, its centre of gravity stays this far inside the bed's end, metres.
export const EDGE_MARGIN = 0.15;
// At the tailgate he stands this far behind the bed's end, his toes at
// the bumper, metres; drawn out, its centre of gravity is then CG_AHEAD
// metres ahead of him.
const STAND_BACK = 0.15;
export const CG_AHEAD = STAND_BACK + EDGE_MARGIN;

export function inWorld(me, [f, u, s]) {
  const [dx, dz] = dirOf(me.heading);
  return [me.x + dx * f + dz * s, u, me.z + dz * f - dx * s];
}
export function inFrame(me, [x, y, z]) {
  const [dx, dz] = dirOf(me.heading), rx = x - me.x, rz = z - me.z;
  return [rx * dx + rz * dz, y, rx * dz - rz * dx];
}

export const gripWhereItIs = (tree, me, station, contacts) => ({ station, hold: inFrame(me, pointAt(tree, station)), turn: wrap(tree.heading - me.heading), pitch: tree.pitch ?? 0, contacts });

// What the tree lies on, in or behind the truck's bed: the bed's floor
// over the bed, the ground elsewhere.
export function bedSupport(truck) {
  const S = sizeOf(truck);
  const [dx, dz] = dirOf(truck.heading);
  return (x, z) => {
    const rx = x - truck.x, rz = z - truck.z, behind = -(rx * dx + rz * dz), side = rx * dz - rz * dx;
    return behind >= S.wheelToBedFront && behind <= S.wheelToTailgate && Math.abs(side) <= S.bedHalfWidth ? S.bedFloor : 0;
  };
}

export function stationNearest(tree, [x, , z]) {
  const [dx, dz] = dirOf(tree.heading);
  return TREE_HALF - ((x - tree.x) * dx + (z - tree.z) * dz);
}

export function cgInside(tree, truck) {
  const [dx, dz] = dirOf(truck.heading), cg = pointAt(tree, CG_FROM_BASE);
  return TRUCK.wheelToTailgate - ((truck.x - cg[0]) * dx + (truck.z - cg[2]) * dz);
}

// In the bed: its middle `back` metres behind the truck's wheel and `side`
// metres right of its middle line, its heading `turn` radians from the
// truck's. Stowed, its butt against the bed's front wall.
export const STOWED = { back: BED_BEHIND_WHEEL, side: 0, turn: 0 };

// Sliding along the bed's floor, friction slows it: a netted bundle on a
// bed liner, its coefficient of friction about 0.4, times g; m/s/s.
export const SLIDE_DECEL = 0.4 * 9.8;
// Frame by frame, as carryTree slides it.
export function slidesOn(tree) {
  let v = tree.slide ?? 0, d = 0;
  while (v > 0) { d += v * DT; v -= SLIDE_DECEL * DT; }
  return d;
}
// Out along itself, toward its tip: against the way its base points.
export function slidBy(tree, by) {
  const [dx, dz] = dirOf(tree.heading);
  return { ...tree, x: tree.x - dx * by, z: tree.z - dz * by };
}

// Clear of the truck: its axis, widened by its widest tier and a little,
// misses the truck's footprint.
export function offTruck(tree, truck) {
  const { base, tip } = ends(tree), fp = footprint(truck), R = WIDEST + 0.05;
  return !segmentHitsBox([base[0], base[2]], [tip[0], tip[2]], fp.c, fp.ax, fp.hw + R, fp.hl + R);
}

// Where he stands to lift it from the bed: beside its centre of gravity,
// `right` metres to the right of its axis facing its butt (negative: to
// its left), and back along it toward its tip till he is clear of the
// truck (CLEAR_OF_TRUCK: his feet up to the bumper, the bed over his
// knees), metres [x, z].
const CLEAR_OF_TRUCK = 0.2;
export function besideMiddle(tree, truck, right) {
  const cg = pointAt(tree, CG_FROM_BASE), [ux, uz] = dirOf(tree.heading), box = { box: footprint(truck), clear: CLEAR_OF_TRUCK };
  for (let back = 0; back < 1.5; back += 0.02) {
    const p = [cg[0] + uz * right - ux * back, cg[2] - ux * right - uz * back];
    if (clearance(p, box) >= 0) return p;
  }
  throw new Error("[tree] nowhere beside its middle clear of the truck");
}

export function tailgateSpot(truck, right, standBack = STAND_BACK) {
  const [dx, dz] = dirOf(truck.heading), back = TRUCK.wheelToTailgate + standBack;
  return [truck.x - dx * back + dz * right, truck.z - dz * back - dx * right];
}
export const tailgate = (park) => tailgateSpot({ x: park[0], z: park[1], heading: 0 }, 0);

export function applyHold(world, me, d) {
  if (d.grip) Object.assign(world.tree, { held: d.grip.by, inBed: d.grip.onBed ? world.tree.inBed : false, grip: d.grip.at });
  if (d.release) {
    // In the bed it slides on by its own momentum (carryTree); in the air it would keep his.
    if (!world.tree.inBed && Math.abs(me.speed) > 0.05) throw new Error(`[tree] let go at ${me.speed.toFixed(2)} m/s: the tree would keep his momentum`);
    world.tree.held = null; world.tree.vy = 0;
  }
}

// Step 6 of the frame: in the bed it lies on the floor as it settles
// (tree.mjs restOn), riding the truck where it lies (`bed`), or trailing
// after his hands; held, it is placed by its grip from its carrier as he
// now stands.
export function carryTree(world) {
  const tr = world.tree;
  // Moved by a plan (world/sim.mjs `placed`), it is where the plan put it.
  if (tr.placed) return;
  if (tr.inBed) {
    const t = world.truck, [dx, dz] = dirOf(t.heading), was = [tr.x, tr.z];
    // Let go sliding, it slides on out along itself, slowing.
    if (!tr.held && tr.slide > 0) {
      const by = tr.slide * DT, [hx, hz] = dirOf(tr.heading), b = tr.bed;
      tr.bed = { ...b, back: b.back + (hx * dx + hz * dz) * by, side: b.side - (hx * dz - hz * dx) * by };
      tr.slide = Math.max(0, tr.slide - SLIDE_DECEL * DT);
    }
    if (tr.held) {
      // The grip's point goes to his hands; the rest trails, along the line
      // from his hands back to where its butt was.
      const h = inWorld(world.actors[tr.held], tr.grip.hold), base = pointAt(tr, 0), n = Math.hypot(base[0] - h[0], base[2] - h[2]) || 1;
      const ux = (base[0] - h[0]) / n, uz = (base[2] - h[2]) / n, k = TREE_HALF - tr.grip.station, mx = h[0] - ux * k, mz = h[2] - uz * k;
      const rx = mx - t.x, rz = mz - t.z, turn = wrap(Math.atan2(ux, uz) - t.heading);
      // Its butt can't go through the bed's front wall: it slides back along itself instead.
      const butt = -(rx * dx + rz * dz) - TREE_HALF * Math.cos(turn), into = Math.max(0, TRUCK.wheelToBedFront + 0.02 - butt);
      tr.bed = { back: -(rx * dx + rz * dz) + into, side: rx * dz - rz * dx + into * Math.tan(turn), turn };
    }
    const bed = tr.bed ?? STOWED;
    tr.x = t.x - dx * bed.back + dz * bed.side; tr.z = t.z - dz * bed.back - dx * bed.side; tr.heading = t.heading + bed.turn;
    const rest = restOn(tr, bedSupport(t));
    tr.y = rest.y; tr.pitch = rest.pitch;
    // Held, it is sliding as fast as its middle goes out along it.
    if (tr.held) { const [hx, hz] = dirOf(tr.heading); tr.slide = was[0] === undefined ? 0 : Math.max(0, -((tr.x - was[0]) * hx + (tr.z - was[1]) * hz) / DT); }
  } else if (tr.held) {
    const r = world.actors[tr.held], g = tr.grip, h = inWorld(r, g.hold), heading = r.heading + g.turn, p = g.pitch ?? 0;
    const [dx, dz] = dirOf(heading), k = TREE_HALF - g.station;
    tr.x = h[0] - dx * k * Math.cos(p); tr.z = h[2] - dz * k * Math.cos(p); tr.y = h[1] - k * Math.sin(p); tr.heading = heading; tr.pitch = p;
  }
}
