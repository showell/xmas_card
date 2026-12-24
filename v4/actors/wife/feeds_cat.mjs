// She feeds the cat (Steve 12-23: "She efficiently opens the cat food tin
// and plops it into the cat bowl"; 12-24: "have the scene start with her
// left hand on the fridge handle and the fridge slightly ajar ... She should
// have the cat tin in her right hand. Somewhat fluidly she should shut the
// fridge with her left hand while she swings her right hand so that the tin
// is above the bowl"): she stands at the counter's west end, by the fridge,
// her left hand on its door's handle, the door ajar, the tin in her right
// hand. In one move her left hand pushes the door shut ("she shuts the
// fridge") as her right swings the tin over the cat's bowl. She brings it
// in before her, over the worktop, takes its tab with her left hand and
// peels the lid back and off ("she opens the tin"), lays the lid down,
// brings the tin back over the bowl and tips it: the food drops out
// (props/food.mjs). She sets the tin down by the
// bowls and her hands go down. A job (job.mjs) where she stands: her
// handwork is planned whole; its pace is her hands' own. Metres and
// radians.
//
//   feedsCat(gait) -> tasks
//     "feeds the cat" { marks: { stance [x, z], facing, bowl (world.bowls' name), door { ajar, grip },
//       holdAt, lidAt, tinAt, edge } }
//       door: how far the fridge's door is open at "action" (radians), and the height her hand has its
//       handle at; holdAt: where her right hand holds the tin as her left opens it; lidAt, tinAt: where the lid and the tin are set down, on the worktop (their
//       middles); edge: { y, z }, the worktop's top and its front edge (a hand done on the worktop
//       draws back off it before it drops)
//   atTheFridge(me, marks) -> { hands, bend, elbows, tin }   at "action": her hands (the left on the
//       fridge's handle, the right holding the tin), her bend, her elbows (down: the left one out
//       would be behind the door), and the tin (the continuity's start)

import { leap } from "../../world/flight.mjs";
import { add } from "../../world/vectors.mjs";
import { inside } from "../../props/bowl.mjs";
import { inHand, mouthOf, onTop, GRIP } from "../../props/tin.mjs";
import { handleAt } from "../../furniture/fridge.mjs";
import { FRIDGE } from "../../house/fridge_door.mjs";
import { toWorld, bendFor, STANDING_BEND, ELBOWS } from "./hands.mjs";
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
// Her left hand on the fridge's handle, its door open `a`.
const onHandle = (m, a) => handleAt(FRIDGE, a, m.door.grip);

export function atTheFridge(me, m) {
  const hands = [onHandle(m, m.door.ajar), toWorld(me, CARRY[1])];
  return { hands, bend: bendFor(me, hands), elbows: [ELBOWS.down, ELBOWS.down], tin: tinIn(hands[1]) };
}

export const feedsCat = (gait) => ({
  "feeds the cat": job(gait, (me, view, s) => {
    const m = s.marks, toward = m.facing, bowl = view.world.bowls[m.bowl];
    return {
      facing: m.facing,
      carry: (me2) => atTheFridge(me2, m),
      moves: (me2) => {
        let tilt = 0, open = false;
        // A hand drawing back off the worktop, over its edge.
        const off = (h) => [h[0], m.edge.y + 0.1, m.edge.z - 0.08];
        const tin = (h) => ({ at: inHand(h[1]), tilt, toward, open });
        // Over the bowl: the tin's mouth, tipped, just above the bowl's middle.
        const over = holding(add(inside(bowl), [0, 0.14, -0.03]));
        const tab = add(onTop(tinIn(m.holdAt)), [0, 0.005, -0.03]), from = atTheFridge(me2, m).hands[1];
        const ajar = m.door.ajar, door = (a) => ({ fridge: { door: a } });
        return [
          // One move: her left hand pushes the fridge's door shut by its handle, as her right swings
          // the tin over the bowl, its elbow coming out (over the worktop, a low one would dip a forearm
          // into it).
          { elbows: [undefined, ELBOWS.out], path: (u) => [onHandle(m, ajar * (1 - u)), from.map((v, i) => v + (over[i] - v) * u)], headTilt: LOOK,
            during: (u, h) => ({ tin: tin(h), ...door(ajar * (1 - u)) }), at: () => ({ ...door(0), events: [{ name: "she shuts the fridge" }] }) },
          // The tin in before her, over the worktop; her left hand off the handle to its tab, its elbow
          // coming out too.
          { left: tab, right: m.holdAt, elbows: [ELBOWS.out], during: (u, h) => ({ tin: tin(h) }) },
          // She peels the lid back and off: it comes with her hand.
          { left: add(tab, [0, 0.07, -0.07]), seconds: 0.3, during: (u, h) => ({ tin: tin(h), lid: { at: add(h[0], [0, -0.005, 0.03]), flat: false } }), at: (h) => { open = true; return { tin: tin(h), events: [{ name: "she opens the tin" }] }; } },
          // The lid down on the worktop.
          { left: add(m.lidAt, [0, SET, 0]), during: (u, h) => ({ tin: tin(h), lid: { at: add(h[0], [0, -0.02, 0]), flat: false } }), at: () => ({ lid: { at: m.lidAt, flat: true } }) },
          // Her left hand back off the worktop and down; the tin back over the bowl.
          { left: off(m.lidAt), right: over, during: (u, h) => ({ tin: tin(h) }) },
          { left: "rest", right: over, during: (u, h) => ({ tin: tin(h) }) },
          // She tips it: past LETS_GO the food drops out, into the bowl.
          { right: over, seconds: 0.35, during: (u, h) => {
            const was = tilt; tilt = TIPPED * u;
            const t = tin(h), plop = was < LETS_GO && tilt >= LETS_GO ? { plop: dropFrom(mouthOf(t), bowl, m.bowl) } : {};
            return { tin: t, ...plop };
          } },
          // A beat, then upright again over the bowl, and down beside it.
          { right: over, seconds: 0.15, during: (u, h) => ({ tin: tin(h) }) },
          { right: over, seconds: 0.3, during: (u, h) => { tilt = TIPPED * (1 - u); return { tin: tin(h) }; } },
          { right: add(holding(m.tinAt), [0, SET - GRIP - 0.02, 0]), during: (u, h) => ({ tin: tin(h) }) },
          // Her right hand off it, back off the worktop, and down.
          { right: off(m.tinAt), at: () => ({ tin: { at: m.tinAt, tilt: 0, toward, open: true } }) },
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
