// A four-legged animal's skeleton, whatever the animal: his shape (from his
// own `shapeOf`: spheres [forward, up, radius] for his body, the neck's
// `pivot`, legs `front` and `hind` joint by joint at `frontApart` and
// `hindApart` to each side, his tail) on a body that bends in the middle
// (spine.mjs) at `spineAt`, up from what he stands on (`o.y`, if he is up
// on something). His front parts (`front`: their names) go with his
// shoulders, his `mid` halfway, the rest with his hips.
//
// Metres. A body `o` is { x, z, heading, bend, y? } (spine.mjs).
//
//   LEGS   leg name -> [which ("front" or "hind"), side (-1 left, +1 right)]
//   quadruped({ shapeOf, spineAt, front }) -> { LEGS, partPoint, neckPivotAt, pawRest }
//     partPoint(o, part, f, u, s) -> [x, y, z]
//     neckPivotAt(o) -> [x, y, z]
//     pawRest(o, leg) -> [x, z]

import { bodyPoint } from "./spine.mjs";

// His four legs, by name: [which, side].
export const LEGS = { "front-left": ["front", -1], "front-right": ["front", 1], "hind-left": ["hind", -1], "hind-right": ["hind", 1] };

export function quadruped({ shapeOf, spineAt, front }) {
  const FRONT = new Set(front);
  const endOf = (part) => (FRONT.has(part) ? "front" : part === "mid" ? "mid" : "hind");
  // A point of his part `part` (a key of his shape), [forward, up, side] in
  // his own frame, in the world [x, y, z].
  const partPoint = (o, part, f, u, s) => bodyPoint(o, f, o.y ? o.y + u : u, s, endOf(part), spineAt);
  // Where his neck pivots, in the world, in the shape he is in.
  const neckPivotAt = (o) => { const [f, u] = shapeOf(o).pivot; return partPoint(o, "pivot", f, u, 0); };
  // Where a paw rests, [x, z], in the shape he is in.
  function pawRest(o, leg) {
    const [which, side] = LEGS[leg], P = shapeOf(o), pts = P[which], [f, u] = pts[pts.length - 1];
    const p = partPoint(o, which, f, u, side * P[`${which}Apart`]);
    return [p[0], p[2]];
  }
  return { LEGS, partPoint, neckPivotAt, pawRest };
}
