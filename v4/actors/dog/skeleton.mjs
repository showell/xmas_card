// The dog's skeleton in his poses, in his own frame: [forward, up, side]
// in metres, side positive to his right. Spheres [forward, up, radius] for
// the body; the neck's pivot, where his head turns; legs [forward, up]
// joint by joint (root to paw), at `apart` to each side; the tail, base to
// tip. Standing and lying blend by `pose.down`; sitting is its own.
//
// One home for where his parts are: his neck (neck.mjs) aims from the
// pivot here, and his drawing (draw/dog/rig.mjs) puts his parts here.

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
  // Sitting: haunches down, front legs straight, chest up.
  sit: {
    hip: [-0.14, 0.17, 0.13], mid: [-0.04, 0.27, 0.12], chest: [0.1, 0.38, 0.13], withers: [0.16, 0.48, 0.08], pivot: [0.19, 0.51],
    front: [[0.12, 0.36], [0.15, 0.2], [0.17, 0.02]], frontApart: 0.075,
    hind: [[-0.14, 0.15], [0.02, 0.08], [-0.18, 0.03], [-0.02, 0.025]], hindApart: 0.13,
    tail: [[-0.25, 0.06], [-0.36, 0.03], [-0.45, 0.02], [-0.52, 0.04]],
  },
};

const lerp = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => {
  if (typeof a === "number") return lerp(a, b, k);
  return a.map((v, i) => blend(v, b[i], k));
};
// How far down he is: `pose.down`, or else his posture's.
const downOf = (o) => o.pose.down ?? (o.posture === "lying" ? 1 : 0);
// The pose a dog `o` is in: sitting, or standing blended toward lying.
export function poseOf(o) {
  if (o.posture === "sit") return POSES.sit;
  const down = downOf(o), out = {};
  for (const k of Object.keys(POSES.stand)) out[k] = blend(POSES.stand[k], POSES.lying[k], down);
  return out;
}
// Where his neck pivots, [forward, up], in the pose he is in.
export const neckPivotOf = (o) => (o.posture === "sit" ? POSES.sit.pivot : blend(POSES.stand.pivot, POSES.lying.pivot, downOf(o)));
