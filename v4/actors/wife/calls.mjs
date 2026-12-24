// She calls someone from where she stands (Steve 12-24: "Honey, please come
// help me take the turkey out of the oven!"): she turns to face the way she
// calls (`facing`: toward him, through the wall), raises both hands all the
// way up and cups them round her mouth, a megaphone (Steve 12-24), and says it, her mouth working (`mouth`, open and shut SYLLABLES
// times a second): her words in a speech bubble (draw/speech.mjs) as long as
// they take to say (a beat, and PER_WORD a word), heard all through the house
// ("she calls him", loud). Then her hands come down. Seconds.
//
//   calls(gait) -> tasks
//     "calls" { words, facing, sound }   sound: the name it is heard by ("she calls him")

import { DT } from "../../world/clock.mjs";
import { toWorld, STANDING_BEND } from "./hands.mjs";
import { job } from "./job.mjs";

const BEAT = 0.5, PER_WORD = 0.3;
// Her hands cupped round her mouth, each just to its side and forward of her face (her mouth is
// 1.39 m up and 0.15 m forward of her: draw/robot/head.mjs, at her scale): [forward, up, right] of
// her, metres; her mouth opening and shutting this often a second, saying it.
const CUPPED = [[0.18, 1.37, -0.075], [0.18, 1.37, 0.075]], SYLLABLES = 4;

export const sayingTime = (words) => BEAT + PER_WORD * words.split(/\s+/).length;

export const calls = (gait) => ({
  calls: job(gait, (me, view, s) => ({
    facing: s.facing,
    moves: (me2) => {
      const cupped = CUPPED.map((p) => toWorld(me2, p));
      let k = 0;
      return [
        { left: cupped[0], right: cupped[1], headTilt: -0.1, at: () => ({ says: { words: s.words, by: "wife" }, sounds: [{ name: s.sound, at: [me2.x, me2.z], loud: true }], events: [{ name: s.sound }] }) },
        { left: cupped[0], right: cupped[1], seconds: sayingTime(s.words), bend: STANDING_BEND, during: () => ({ mouth: Math.abs(Math.sin(Math.PI * SYLLABLES * DT * k++)) }) },
        { left: "rest", right: "rest", bend: STANDING_BEND, headTilt: 0, during: () => ({ mouth: 0 }), at: () => ({ says: { off: true } }) },
      ];
    },
  })),
});
