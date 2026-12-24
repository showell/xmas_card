// She feeds the cat (Steve 12-23: "she is in the process of walking from the
// fridge to the counter with cat food in her hand. The cat food bowl should
// already be on the counter. She efficiently opens the cat food tin and
// plops it into the cat bowl"): the tin in her left hand, she walks on to
// her place at the counter and faces it; there, holding the tin up over the
// worktop, she takes its tab and peels the lid back and off ("she opens the
// tin"), lays the lid down, brings the tin over the bowl and tips it: the
// food drops out (props/food.mjs). She sets the tin down by the bowls and her
// hands go down. A job (job.mjs): she walks on carrying the tin (handles.mjs
// CARRY), and her handwork is planned whole once she stands there; its pace
// is her hands' own. Metres.
//
//   feedsCat(gait) -> tasks
//     "feeds the cat" { marks: { stance [x, z], facing, bowl (world.bowls' name), holdAt, lidAt, tinAt, edge } }
//       holdAt: where her left hand holds the tin open; lidAt, tinAt: where the lid and the tin
//       are set down, on the worktop (their middles); edge: { y, z }, the worktop's top and its
//       front edge (a hand done on the worktop draws back off it before it drops)

import { leap } from "../../world/flight.mjs";
import { add } from "../../world/vectors.mjs";
import { inside } from "../../props/bowl.mjs";
import { inHand, mouthOf, onTop, GRIP } from "../../props/tin.mjs";
import { toWorld, restOf, STANDING_BEND } from "./hands.mjs";
import { job } from "./job.mjs";
import { CARRY } from "./handles.mjs";
import { SET } from "./things.mjs";


// Tipped this far (radians), its mouth down over the bowl, the food lets go of it.
const TIPPED = 2.3, LETS_GO = 1.7;
// Her eyes on her hands' work.
const LOOK = 0.45;

const tinIn = (hand, extra = {}) => ({ at: inHand(hand), tilt: 0, toward: 0, open: false, ...extra });
// The hand that holds a tin whose middle is at `c`, upright.
const holding = (c) => [c[0], c[1] + GRIP, c[2]];


export const feedsCat = (gait) => ({
  "feeds the cat": job(gait, (me, view, s) => {
    const m = s.marks, toward = m.facing, bowl = view.world.bowls[m.bowl];
    return {
      stance: m.stance, facing: m.facing,
      carry: (me2) => { const L = toWorld(me2, CARRY[0]); return { hands: [L, restOf(me2, STANDING_BEND)[1]], tin: tinIn(L) }; },
      moves: () => {
        const tab = add(onTop(tinIn(m.holdAt)), [0, 0.005, -0.03]);
        let tilt = 0, open = false;
        // A hand drawing back off the worktop, over its edge.
        const off = (h) => [h[0], m.edge.y + 0.1, m.edge.z - 0.08];
        const tin = (h) => ({ at: inHand(h[0]), tilt, toward, open });
        // Over the bowl: the tin's mouth, tipped, just above the bowl's middle.
        const over = holding(add(inside(bowl), [0, 0.14, -0.03]));
        return [
          // The tin up over the worktop; her right hand to its tab.
          { left: m.holdAt, right: tab, headTilt: LOOK, during: (u, h) => ({ tin: tin(h) }) },
          // She peels the lid back and off: it comes with her hand.
          { right: add(tab, [0, 0.07, -0.07]), seconds: 0.3, during: (u, h) => ({ tin: tin(h), lid: { at: add(h[1], [0, -0.005, 0.03]), flat: false } }), at: (h) => { open = true; return { tin: tin(h), events: [{ name: "she opens the tin" }] }; } },
          // The lid down on the worktop.
          { right: add(m.lidAt, [0, SET, 0]), during: (u, h) => ({ tin: tin(h), lid: { at: add(h[1], [0, -0.02, 0]), flat: false } }), at: () => ({ lid: { at: m.lidAt, flat: true } }) },
          // Her right hand back off the worktop and down; the tin over the bowl.
          { left: over, right: off(m.lidAt), during: (u, h) => ({ tin: tin(h) }) },
          { left: over, right: "rest", during: (u, h) => ({ tin: tin(h) }) },
          // She tips it: past LETS_GO the food drops out, into the bowl.
          { left: over, seconds: 0.35, during: (u, h) => {
            const was = tilt; tilt = TIPPED * u;
            const t = tin(h), plop = was < LETS_GO && tilt >= LETS_GO ? { plop: dropFrom(mouthOf(t), bowl, m.bowl) } : {};
            return { tin: t, ...plop };
          } },
          // A beat, then upright again over the bowl, and down by the bowls.
          { left: over, seconds: 0.15, during: (u, h) => ({ tin: tin(h) }) },
          { left: over, seconds: 0.3, during: (u, h) => { tilt = TIPPED * (1 - u); return { tin: tin(h) }; } },
          { left: add(holding(m.tinAt), [0, SET - GRIP - 0.02, 0]), during: (u, h) => ({ tin: tin(h) }) },
          // Her left hand off it, back off the worktop, and down.
          { left: off(m.tinAt), at: () => ({ tin: { at: m.tinAt, tilt: 0, toward, open: true } }) },
          { left: "rest", right: "rest", bend: STANDING_BEND, headTilt: 0.1 },
        ];
      },
    };
  }),
});

// The food let go from the tin's mouth at `from`: it falls into the bowl (world/flight.mjs leap).
function dropFrom(from, bowl, into) {
  const to = inside(bowl), fly = leap([from[0], from[2]], from[1], [to[0], to[2]], 0, to[1]);
  return { x: from[0], y: from[1], z: from[2], flight: fly, into };
}
