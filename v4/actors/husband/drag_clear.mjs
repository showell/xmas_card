// The drag kept clear of the truck, checked frame by frame (a plan that
// breaks one stops with an error naming where). In the truck's frame
// (truck at the origin facing north), metres; END is the bed's rear end.
//
//   clearOfBed(tree, END)               coming off, the tree is over the bed or its end, its
//                                       underside above the floor
//   clearOfTruck(tree, hips, feet, END) dragging, his feet and hips are CLEAR outside its
//                                       footprint, the tree outside it too

import { LENGTH, radiusOf, pointAt } from "../../props/tree.mjs";
import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { CLEAR } from "../../props/truck.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";

export function clearOfBed(tr, END) {
  for (let st = 0; st <= LENGTH; st += 0.05) {
    const p = pointAt(tr, st);
    if (p[2] >= END - 0.02 && Math.abs(p[0]) < TRUCK.bedHalfWidth && p[1] - radiusOf(st) < TRUCK.bedFloor - 0.01) throw new Error(`[drag plan] coming off, the tree goes into the bed's end at ${p.map((v) => v.toFixed(2))}`);
  }
}

export function clearOfTruck(tr, hips, feet, END) {
  const inside = ([x, z], m) => Math.abs(x) < HALF_WIDTH + m && z > END - m && z < TRUCK.wheelToBumper + m;
  for (const p of [hips, ...feet]) if (inside(p, CLEAR)) throw new Error(`[drag plan] dragging, he comes within ${CLEAR} m of the truck at ${p.map((v) => v.toFixed(2))}`);
  for (let st = 0; st <= LENGTH; st += 0.05) { const p = pointAt(tr, st); if (inside([p[0], p[2]], radiusOf(st))) throw new Error(`[drag plan] dragging, the tree touches the truck at ${p.map((v) => v.toFixed(2))}`); }
}
