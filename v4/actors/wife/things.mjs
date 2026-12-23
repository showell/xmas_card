// What she handles in the kitchen, each the same way: where her hand takes
// it (`grip`), where it is in her hand as her hand moves (`inHand`), lying
// where she sets it down (`laid`), and falling from her hand into the bin
// (`dropped`); and the decision that says where it is (world/effects.mjs:
// tin, lid, mitts). Metres.
//
//   THINGS[name] -> { get(world), grip(state) -> hand [x, y, z], inHand(hand, state) -> state,
//                     laid(at [x, y, z] its middle, state) -> state, dropped(hand, onto, state) -> state,
//                     says(state) -> decision }
//     names: "tin", "lid", "left mitt", "right mitt"
//   sayAll([decision]) -> decision   several things' decisions as one (the mitts' lists joined)
//   SET     she lets go of what she sets down this far above where it comes to rest, her forearm
//           clear of the worktop (her limbs are 5 cm thick each side of their middle)
//   overEdge(p, edge) -> [x, y, z]   up over a worktop's front edge on the way to p on it

import { add } from "../../world/vectors.mjs";
import { leap } from "../../world/flight.mjs";
import { inHand as tinInHand, GRIP } from "../../props/tin.mjs";
import { inHand as mittInHand, SIZE as MITT } from "../../props/mitts.mjs";

export const SET = 0.055;
// A hand on its way to `p`, on a worktop, from her side of it: up over its front edge first (`edge`:
// { y, z }, its top and its front, the worktop running east-west before her), so her forearm clears it.
export const overEdge = (p, edge) => [p[0], edge.y + 0.12, edge.z - 0.04];
// Falling from where it is let go, straight down, onto `onto` (a height).
const fall = (at, onto) => leap([at[0], at[2]], at[1], [at[0], at[2]], 0, onto);
const mitt = (i) => ({
  get: (w) => w.mitts[i],
  grip: (m) => add(m.at, [0, MITT.thick / 2 + 0.03, 0]),
  inHand: (hand, m) => ({ ...m, at: mittInHand(hand), held: true }),
  laid: (at, m) => ({ ...m, at, held: false }),
  dropped: (hand, onto, m) => ({ ...m, at: mittInHand(hand), held: false, flight: fall(mittInHand(hand), onto) }),
  says: (m) => ({ mitts: [{ ...m, i }] }),
});

export const THINGS = {
  tin: {
    get: (w) => w.tin,
    grip: (t) => add(t.at, [0, GRIP, 0]),
    inHand: (hand, t) => ({ ...t, at: tinInHand(hand), tilt: 0 }),
    laid: (at, t) => ({ ...t, at, tilt: 0 }),
    dropped: (hand, onto, t) => ({ ...t, at: tinInHand(hand), tilt: 0, flight: fall(tinInHand(hand), onto) }),
    says: (t) => ({ tin: t }),
  },
  lid: {
    get: (w) => w.lid,
    // (Flat on the worktop, it is taken from SET above: her fingers pinch its edge, her forearm clear.)
    grip: (l) => add(l.at, [0, SET, 0]),
    inHand: (hand, l) => ({ ...l, at: add(hand, [0, -SET, 0]), flat: false }),
    laid: (at, l) => ({ ...l, at, flat: true }),
    dropped: (hand, onto, l) => ({ ...l, at: add(hand, [0, -SET, 0]), flat: false, flight: fall(add(hand, [0, -SET, 0]), onto) }),
    says: (l) => ({ lid: l }),
  },
  "left mitt": mitt(0),
  "right mitt": mitt(1),
};

export function sayAll(list) {
  const out = {};
  for (const d of list) for (const [k, v] of Object.entries(d)) out[k] = Array.isArray(v) ? [...(out[k] ?? []), ...v] : v;
  return out;
}
