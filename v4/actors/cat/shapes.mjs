// The cat's body shapes, in his own frame: [forward, up, side] in metres,
// side positive to his right, up from what he stands on. Spheres
// [forward, up, radius] for the body; the neck's pivot; legs [forward, up]
// joint by joint (root to paw), at `apart` to each side; the tail, base to
// tip, [forward, up, side]. A small cat: about 45 cm nose to rump.
//
//   lie      on the sill, a loaf: legs tucked under, tail curled round his side
//   arch     up on his feet, his back a little arched, tail up
//   crouch   gathered to spring (and landed): low, hind legs coiled
//   stretch  in the air: front legs reaching ahead, hind legs trailing
//   prowl    hunting (Steve 12-24: "a little sleeker ... stretch out its body more ... even lower to
//            the ground ... like a lion in the savannah"): long and low, his head forward and low, his
//            front elbows bent, his hind legs coiled, his tail low and straight back
//
// How they blend is his skeleton's (skeleton.mjs).
//
//   SHAPES: { lie, arch, crouch, stretch, prowl }, each
//     { hip, mid, chest, pivot, front, frontApart, hind, hindApart, tail }

export const SHAPES = {
  lie: {
    hip: [-0.12, 0.075, 0.075], mid: [-0.02, 0.085, 0.08], chest: [0.08, 0.09, 0.075], pivot: [0.12, 0.13],
    front: [[0.08, 0.06], [0.11, 0.025], [0.15, 0.015]], frontApart: 0.04,
    hind: [[-0.12, 0.07], [-0.05, 0.035], [-0.12, 0.02], [-0.06, 0.015]], hindApart: 0.06,
    tail: [[-0.18, 0.06, 0], [-0.24, 0.035, 0.04], [-0.24, 0.025, 0.1], [-0.16, 0.025, 0.13]],
  },
  arch: {
    hip: [-0.11, 0.2, 0.07], mid: [-0.01, 0.25, 0.075], chest: [0.09, 0.2, 0.072], pivot: [0.13, 0.25],
    front: [[0.09, 0.17], [0.1, 0.08], [0.1, 0.012]], frontApart: 0.04,
    hind: [[-0.12, 0.18], [-0.08, 0.1], [-0.13, 0.05], [-0.12, 0.012]], hindApart: 0.045,
    tail: [[-0.18, 0.21, 0], [-0.24, 0.27, 0], [-0.27, 0.34, 0], [-0.25, 0.4, 0]],
  },
  crouch: {
    hip: [-0.1, 0.1, 0.075], mid: [0.0, 0.11, 0.075], chest: [0.09, 0.12, 0.072], pivot: [0.13, 0.16],
    front: [[0.09, 0.1], [0.12, 0.05], [0.13, 0.012]], frontApart: 0.04,
    hind: [[-0.11, 0.09], [-0.02, 0.06], [-0.12, 0.03], [-0.07, 0.012]], hindApart: 0.05,
    tail: [[-0.17, 0.1, 0], [-0.25, 0.08, 0], [-0.32, 0.07, 0], [-0.38, 0.08, 0]],
  },
  stretch: {
    hip: [-0.13, 0.13, 0.065], mid: [-0.01, 0.14, 0.07], chest: [0.11, 0.14, 0.068], pivot: [0.16, 0.17],
    front: [[0.11, 0.12], [0.2, 0.07], [0.27, 0.04]], frontApart: 0.035,
    hind: [[-0.13, 0.12], [-0.2, 0.08], [-0.28, 0.06], [-0.34, 0.05]], hindApart: 0.04,
    tail: [[-0.2, 0.13, 0], [-0.28, 0.13, 0], [-0.36, 0.14, 0], [-0.43, 0.16, 0]],
  },
  prowl: {
    hip: [-0.15, 0.095, 0.066], mid: [-0.02, 0.09, 0.07], chest: [0.12, 0.095, 0.068], pivot: [0.18, 0.12],
    front: [[0.12, 0.085], [0.08, 0.045], [0.15, 0.012]], frontApart: 0.045,
    hind: [[-0.15, 0.09], [-0.08, 0.055], [-0.16, 0.03], [-0.12, 0.012]], hindApart: 0.05,
    tail: [[-0.21, 0.09, 0], [-0.29, 0.075, 0], [-0.37, 0.065, 0], [-0.45, 0.065, 0]],
  },
};
