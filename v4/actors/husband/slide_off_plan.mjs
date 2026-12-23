// After the pull (pull_plan.mjs), the tree slid off the bed and let drop
// (Steve's): he keeps his grip on the netting (a strong grip) and backs
// straight up, two steps, his arm holding its shape, so the tree comes with
// him held level (it is rigid, and he is strong enough to hold its overhang)
// till OFF of its length is past the bed's end (pose 3, dragged). Then he
// lets go (pose 4, his hand opening up off it): the tree tips over the bed's
// rear edge, its tip end swinging down till it meets the ground, its butt
// end lifting in the bed, and it lies there leaning against the back of the
// truck.
//
// The tip is a rigid body turning on the bed's rear edge under gravity, its
// weight CG_FROM_BASE from its butt, the edge `edgeAt` from its butt: as a
// rod of its length on a pivot, its turning is θ'' = g d cos θ / k², d its
// centre of gravity's distance beyond the edge, k² = L²/12 + (L/2 − edgeAt)²
// (about the pivot); stepped frame by frame (DT) from rest till its lowest
// point meets the ground.
//
// Worked in the truck's frame (truck at the origin facing north), metres,
// the tree along the bed's middle line, as pull_plan.mjs.
//
//   planSlideOff(pull) -> { drawn, poses: [dragged, released], tree: { dragged, at(θ) }, drop: [θ per frame], edgeAt }

import { LENGTH, TREE_HALF, CG_FROM_BASE, radiusOf, pointAt, lowest } from "../../props/tree.mjs";
import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { CONTACT } from "../../world/boxes.mjs";
import { DT } from "../../world/clock.mjs";
import { U, F } from "./lifting_body.mjs";
import { twoBone } from "../../world/limb.mjs";
import { add } from "../../world/vectors.mjs";

// The share of the tree's length past the bed's end before it drops (Steve: "80% of the tree is off").
export const OFF = 0.8;
// Letting go, his hand opens up off the netting this far, metres.
const OPEN = 0.1;
const G = 9.8;

// A pose moved by `by` ([x, y, z]): every point of it, and its feet ([x, z]).
function moved(pose, by, name) {
  const p = (q) => add(q, by), out = { ...pose, name };
  for (const k of ["hips", "head"]) out[k] = p(pose[k]);
  for (const k of ["shoulders", "elbows", "hands"]) out[k] = pose[k].map(p);
  out.feet = pose.feet.map(([x, z]) => [x + by[0], z + by[2]]);
  return out;
}

export function planSlideOff(pull) {
  const END = -TRUCK.wheelToTailgate, pulled = pull.tree.end, pose2 = pull.poses[1];
  // The station at the bed's end now, and how far to draw it so OFF of it is past.
  const butt = pointAt(pulled, 0), edgeNow = butt[2] - END, edgeAt = (1 - OFF) * LENGTH, drawn = edgeNow - edgeAt;
  const dragged = { ...pulled, z: pulled.z - drawn };
  // Pose 3: pose 2 backed straight up with it; pose 4: his right hand open, up off the netting.
  const pose3 = moved(pose2, [0, 0, -drawn], "3. dragged");
  // (Its elbow bent the way it was, re-solved for the hand's new place, so the arm keeps its lengths.)
  const open = add(pose3.hands[1], [0, OPEN, 0]), S = pose3.shoulders[1], wasBent = pose3.elbows[1].map((v, i) => v - (S[i] + pose3.hands[1][i]) / 2);
  const pose4 = { ...pose3, name: "4. lets go", hands: [pose3.hands[0], open], elbows: [pose3.elbows[0], twoBone(S, open, U, F, wasBent).joint] };
  // Tipping on the bed's rear edge: the bundle's underside there (as it is held, so tipping starts just
  // where it was), its axis the radius (and touching) above it, square to the axis; the rest along the
  // axis from there.
  const theta0 = dragged.pitch ?? 0, re = radiusOf(edgeAt) + CONTACT, onEdge0 = pointAt(dragged, edgeAt);
  const edge = add(onEdge0, [0, -Math.cos(theta0) * re, Math.sin(theta0) * re]);
  if (Math.abs(edge[1] - TRUCK.bedFloor) > 0.02 || Math.abs(edge[2] - END) > 0.05) throw new Error(`[slide-off plan] the bundle's underside at the bed's end is at ${edge.map((v) => v.toFixed(2))}, not on the edge`);
  const at = (theta) => {
    const u = [0, -Math.sin(theta), -Math.cos(theta)], n = [0, Math.cos(theta), -Math.sin(theta)];
    const onEdge = add(edge, n.map((v) => v * re)), centre = add(onEdge, u.map((v) => v * (TREE_HALF - edgeAt)));
    return { ...pulled, x: centre[0], y: centre[1], z: centre[2], pitch: theta };
  };
  const d = CG_FROM_BASE - edgeAt, k2 = (LENGTH * LENGTH) / 12 + (TREE_HALF - edgeAt) ** 2;
  if (d <= 0) throw new Error("[slide-off plan] its centre of gravity is still over the bed: it would not tip");
  const ground = () => 0, drop = [];
  let theta = theta0, omega = 0;
  for (let i = 0; i < 300; i++) {
    drop.push(theta);
    if (lowest(at(theta), ground) <= 0) break;
    omega += ((G * d * Math.cos(theta)) / k2) * DT;
    theta += omega * DT;
  }
  // It comes to rest where it met the ground: the last angle, its lowest point just on it.
  let lo = drop[drop.length - 2] ?? theta, hi = drop[drop.length - 1];
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lowest(at(m), ground) > 0) lo = m; else hi = m; }
  drop[drop.length - 1] = lo;
  return { drawn, edgeAt, poses: [pose3, pose4], tree: { dragged, at }, drop };
}
