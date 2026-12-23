// She calls someone from where she stands (Steve 12-23: she "says 'Honey,
// please help me with the oven!'"): she turns to face the way she calls
// (`facing`: toward him, through the wall), both hands up cupped round her
// mouth, and says it, her mouth working (`mouth`, open and shut SYLLABLES
// times a second): her words in a speech bubble (draw/speech.mjs) as long as
// they take to say (a beat, and PER_WORD a word), heard all through the house
// ("she calls him", loud). Then her hands come down. Seconds.
//
//   calls(gait) -> tasks
//     "calls" { words, facing, sound }   sound: the name it is heard by ("she calls him")

import { turnedTo } from "../../pace/turning.mjs";
import { DT } from "../../world/clock.mjs";
import { toWorld, handsPose, restOf, STANDING_BEND, PLANNED } from "./hands.mjs";
import { handPlan } from "./hand_plan.mjs";

const BEAT = 0.5, PER_WORD = 0.3;
// Her hands cupped round her mouth, each a little to its side and forward: [forward, up, right] of
// her, metres; her mouth opening and shutting this often a second, saying it.
const CUPPED = [[0.15, 1.12, -0.07], [0.15, 1.12, 0.07]], SYLLABLES = 4;

export const sayingTime = (words) => BEAT + PER_WORD * words.split(/\s+/).length;

export const calls = () => ({
  calls(me, view, s, mem) {
    if (!mem.facing) {
      if (!turnedTo(me, s.facing, 0.03, 0.1)) return { walk: { speed: 0, heading: s.facing }, pose: { hands: 0, lean: 0, hip: 52, headTilt: 0 }, poseRates: PLANNED };
      mem.facing = true;
    }
    if (!mem.frames) {
      const rest = restOf(me, STANDING_BEND), says = sayingTime(s.words);
      const cupped = CUPPED.map((p) => toWorld(me, p));
      let k = 0;
      mem.frames = handPlan(me, { hands: rest, bend: STANDING_BEND, headTilt: 0 }, [
        { left: cupped[0], right: cupped[1], headTilt: -0.1, at: () => ({ says: { words: s.words, by: "wife" }, sounds: [{ name: s.sound, at: [me.x, me.z], loud: true }], events: [{ name: s.sound }] }) },
        { left: cupped[0], right: cupped[1], seconds: says, bend: STANDING_BEND, during: () => ({ mouth: Math.abs(Math.sin(Math.PI * SYLLABLES * DT * k++)) }) },
        { left: "rest", right: "rest", bend: STANDING_BEND, headTilt: 0, during: () => ({ mouth: 0 }), at: () => ({ says: { off: true } }) },
      ]);
      mem.k = 0;
    }
    const f = mem.frames[mem.k++], last = mem.k >= mem.frames.length;
    const { hands, bend, headTilt, events, sounds, mouth, ...things } = f;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...(last ? { hands: 0 } : handsPose(me, hands)), ...bend, headTilt, mouth: mouth ?? 0 }, poseRates: PLANNED, ...things, events: events ?? [], sounds: sounds ?? [], done: last, keep: last };
  },
});
