// The dog's skeleton in his poses, in his own frame: [forward, up, side]
// in metres, side positive to his right. Spheres [forward, up, radius] for
// the body; the neck's pivot, where his head turns; legs [forward, up]
// joint by joint (root to paw), at `apart` to each side; the tail, base to
// tip. Standing and lying blend by `pose.down`; lying and propped (up on
// his front legs, his back legs still folded) by `pose.rise`; sitting is
// its own.
//
// His spine bends: his hips face `heading`, his shoulders `heading + bend`,
// turned about the middle of his back (SPINE). His hind end (hips, hind
// legs, tail) goes with his hips; his front end (chest, withers, neck,
// front legs) with his shoulders.
//
// One home for where his parts are: his neck (neck.mjs) aims from the
// pivot here, his turn (twist.mjs) plants his paws where this says, and
// his drawing (draw/dog/rig.mjs) puts his parts here.

export const POSES = {
  stand: {
    hip: [-0.2, 0.42, 0.115], mid: [-0.02, 0.43, 0.12], chest: [0.15, 0.44, 0.135], withers: [0.24, 0.5, 0.08], pivot: [0.27, 0.52],
    front: [[0.15, 0.4], [0.16, 0.24], [0.17, 0.02]], frontApart: 0.075,
    hind: [[-0.2, 0.4], [-0.13, 0.25], [-0.25, 0.12], [-0.22, 0.02]], hindApart: 0.08,
    tail: [[-0.31, 0.46], [-0.42, 0.48], [-0.5, 0.43], [-0.54, 0.35]],
  },
  // Lying, a sphinx: the body low, forelegs out along the ground, the hind
  // legs folded beside the haunches, the head up.
  lying: {
    hip: [-0.18, 0.14, 0.125], mid: [-0.01, 0.15, 0.125], chest: [0.14, 0.18, 0.13], withers: [0.2, 0.25, 0.08], pivot: [0.22, 0.27],
    front: [[0.13, 0.12], [0.12, 0.04], [0.38, 0.03]], frontApart: 0.075,
    hind: [[-0.18, 0.15], [-0.02, 0.07], [-0.22, 0.04], [-0.1, 0.025]], hindApart: 0.14,
    tail: [[-0.3, 0.13], [-0.42, 0.06], [-0.53, 0.03], [-0.62, 0.04]],
  },
  // Propped: from the sphinx he pushes up on straight front legs, his front
  // paws where they lay, his chest up over them; his hind end stays down.
  propped: {
    hip: [-0.18, 0.14, 0.125], mid: [0.0, 0.24, 0.12], chest: [0.17, 0.35, 0.13], withers: [0.23, 0.44, 0.08], pivot: [0.28, 0.5],
    front: [[0.2, 0.33], [0.29, 0.17], [0.38, 0.03]], frontApart: 0.075,
    hind: [[-0.18, 0.15], [-0.02, 0.07], [-0.22, 0.04], [-0.1, 0.025]], hindApart: 0.14,
    tail: [[-0.3, 0.13], [-0.42, 0.06], [-0.53, 0.03], [-0.62, 0.04]],
  },
  // Sitting: haunches down, front legs straight, chest up.
  sit: {
    hip: [-0.14, 0.17, 0.13], mid: [-0.04, 0.27, 0.12], chest: [0.1, 0.38, 0.13], withers: [0.16, 0.48, 0.08], pivot: [0.19, 0.51],
    front: [[0.12, 0.36], [0.15, 0.2], [0.17, 0.02]], frontApart: 0.075,
    hind: [[-0.14, 0.15], [0.02, 0.08], [-0.18, 0.03], [-0.02, 0.025]], hindApart: 0.13,
    tail: [[-0.25, 0.06], [-0.36, 0.03], [-0.45, 0.02], [-0.52, 0.04]],
  },
};
// Where his spine bends: the middle of his back, this far forward of his hips' origin.
export const SPINE = -0.02;
// Which end each part goes with.
const FRONT = new Set(["chest", "withers", "pivot", "front"]);
export const endOf = (part) => (FRONT.has(part) ? "front" : part === "mid" ? "mid" : "hind");
// His four legs, by name: [which, side].
export const LEGS = { "front-left": ["front", -1], "front-right": ["front", 1], "hind-left": ["hind", -1], "hind-right": ["hind", 1] };

const lerp = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => {
  if (typeof a === "number") return lerp(a, b, k);
  return a.map((v, i) => blend(v, b[i], k));
};
// How far down he is: `pose.down`, or else his posture's.
const downOf = (o) => o.pose.down ?? (o.posture === "lying" ? 1 : 0);
// The pose a dog `o` is in: sitting; or standing blended toward lying, and
// lying toward propped.
export function poseOf(o) {
  if (o.posture === "sit") return POSES.sit;
  const down = downOf(o), rise = o.pose.rise ?? 0, out = {};
  for (const k of Object.keys(POSES.stand)) {
    const base = blend(POSES.stand[k], POSES.lying[k], down);
    out[k] = rise > 0 ? blend(base, POSES.propped[k], rise) : base;
  }
  return out;
}
// Where his neck pivots, [forward, up], in the pose he is in.
export const neckPivotOf = (o) => poseOf(o).pivot;

// His shoulders' heading.
export const shouldersOf = (o) => o.heading + (o.bend ?? 0);
// A point of his, [forward, up, side] in his own frame, in the world
// [x, y, z]: with his hips (`end` "hind"), his shoulders ("front"), or the
// middle of his back, halfway between ("mid").
export function bodyPoint(o, f, u, s, end) {
  const b = o.bend ?? 0;
  if (end === "hind" || b === 0) {
    const h = o.heading, fw = [Math.sin(h), Math.cos(h)];
    return [o.x + fw[0] * f + fw[1] * s, u, o.z + fw[1] * f - fw[0] * s];
  }
  const h = o.heading, j = [o.x + Math.sin(h) * SPINE, o.z + Math.cos(h) * SPINE];
  const t = h + (end === "mid" ? b / 2 : b), fw = [Math.sin(t), Math.cos(t)], g = f - SPINE;
  return [j[0] + fw[0] * g + fw[1] * s, u, j[1] + fw[1] * g - fw[0] * s];
}
// Where his neck pivots, in the world.
export const neckPivotAt = (o) => { const [f, u] = neckPivotOf(o); return bodyPoint(o, f, u, 0, "front"); };
// Where a paw rests, [x, z], in the pose he is in.
export function pawRest(o, leg) {
  const [which, side] = LEGS[leg], P = poseOf(o), pts = P[which], [f, u] = pts[pts.length - 1];
  const p = bodyPoint(o, f, u, side * P[`${which}Apart`], which);
  return [p[0], p[2]];
}
