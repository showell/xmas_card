// She feeds the cat (Steve 12-23: "she is in the process of walking from the
// fridge to the counter with cat food in her hand. The cat food bowl should
// already be on the counter. She efficiently opens the cat food tin and
// plops it into the cat bowl"): the tin in her left hand, she walks on to
// her place at the counter and faces it; there, holding the tin up over the
// worktop, she takes its tab and peels the lid back and off ("she opens the
// tin"), lays the lid down, brings the tin over the bowl and tips it: the
// food drops out (props/food.mjs). She sets the tin down by the bowls and her
// hands go down. Her handwork is planned whole once she stands there
// (hand_plan.mjs); its pace is her hands' own. Metres.
//
//   feedsCat(gait) -> tasks
//     "feeds the cat" { marks: { stance [x, z], facing, bowl (world.bowls' name), holdAt, lidAt, tinAt, edge } }
//       holdAt: where her left hand holds the tin open; lidAt, tinAt: where the lid and the tin
//       are set down, on the worktop (their middles); edge: { y, z }, the worktop's top and its
//       front edge (a hand done on the worktop draws back off it before it drops)
//   CARRY        where she carries something in her left hand walking: [forward, up, right] of her

import { followPath } from "../../pace/follow_path.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { leap } from "../../world/flight.mjs";
import { add } from "../../world/vectors.mjs";
import { inside } from "../../props/bowl.mjs";
import { inHand, mouthOf, onTop, GRIP } from "../../props/tin.mjs";
import { toWorld, handsPose, restOf, STANDING_BEND, PLANNED, ELBOWS } from "./hands.mjs";
import { handPlan } from "./hand_plan.mjs";

const WALK = 1.1;
// (Up at her middle, above a worktop's height, so walking up to one her forearm clears it.)
export const CARRY = [0.16, 0.8, -0.12];
// Tipped this far (radians), its mouth down over the bowl, the food lets go of it.
const TIPPED = 2.3, LETS_GO = 1.7;
// Her eyes on her hands' work.
const LOOK = 0.45;

const tinIn = (hand, extra = {}) => ({ at: inHand(hand), tilt: 0, toward: 0, open: false, ...extra });
// The hand that holds a tin whose middle is at `c`, upright.
const holding = (c) => [c[0], c[1] + GRIP, c[2]];
// She lets go of what she sets down this far above where it comes to rest, her forearm clear of the
// worktop (her limbs are 5 cm thick each side of their middle): it drops the last of the way.
const SET = 0.055;

export const feedsCat = (gait) => ({
  "feeds the cat"(me, view, s, mem) {
    const m = s.marks;
    const carried = () => { const L = toWorld(me, CARRY), rest = restOf(me, STANDING_BEND); return { pose: { ...handsPose(me, [L, rest[1]], ELBOWS.down), lean: 0, hip: 52, headTilt: 0.15 }, poseRates: PLANNED, tin: tinIn(L) }; };
    if (!mem.there) {
      const out = followPath(me, [m.stance], mem, WALK, gait);
      if (out.done) mem.there = true;
      else return { walk: out, ...carried() };
    }
    if (!mem.facing) {
      if (!turnedTo(me, m.facing, 0.03, 0.1)) return { walk: { speed: 0, heading: m.facing }, ...carried() };
      mem.facing = true;
    }
    if (!mem.frames) {
      const L0 = toWorld(me, CARRY), R0 = restOf(me, STANDING_BEND)[1];
      const bowl = view.world.bowls[m.bowl], toward = m.facing;
      const tab = add(onTop(tinIn(m.holdAt)), [0, 0.005, -0.03]);
      let tilt = 0, open = false, lid = null;
      // A hand drawing back off the worktop, over its edge.
      const off = (h) => [h[0], m.edge.y + 0.1, m.edge.z - 0.08];
      const tin = (h) => ({ at: inHand(h[0]), tilt, toward, open });
      // Over the bowl: the tin's mouth, tipped, just above the bowl's middle.
      const over = holding(add(inside(bowl), [0, 0.14, -0.03]));
      mem.frames = handPlan(me, { hands: [L0, R0], bend: STANDING_BEND, headTilt: 0.15 }, [
        // The tin up over the worktop; her right hand to its tab.
        { left: m.holdAt, right: tab, headTilt: LOOK, during: (u, h) => ({ tin: tin(h) }) },
        // She peels the lid back and off: it comes with her hand.
        { right: add(tab, [0, 0.07, -0.07]), seconds: 0.3, during: (u, h) => ({ tin: tin(h), lid: { at: add(h[1], [0, -0.005, 0.03]), flat: false } }), at: (h) => { open = true; return { tin: tin(h), events: [{ name: "she opens the tin" }] }; } },
        // The lid down on the worktop.
        { right: add(m.lidAt, [0, SET, 0]), during: (u, h) => ({ tin: tin(h), lid: { at: add(h[1], [0, -0.02, 0]), flat: false } }), at: (h) => { lid = { at: m.lidAt, flat: true }; return { lid }; } },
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
      ]);
      mem.k = 0;
    }
    const f = mem.frames[mem.k++], last = mem.k >= mem.frames.length;
    const { hands, bend, headTilt, events, ...things } = f;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...(last ? { hands: 0 } : handsPose(me, hands)), ...bend, headTilt }, poseRates: PLANNED, ...things, events: events ?? [], done: last, keep: last };
  },
});

// The food let go from the tin's mouth at `from`: it falls into the bowl (world/flight.mjs leap).
function dropFrom(from, bowl, into) {
  const to = inside(bowl), fly = leap([from[0], from[2]], from[1], [to[0], to[2]], 0, to[1]);
  return { x: from[0], y: from[1], z: from[2], flight: fly, into };
}
