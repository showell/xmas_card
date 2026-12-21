// Cues for a call sheet's directions (world/directions.mjs): what the
// actor must have perceived (world/perceive.mjs) before the direction
// starts.
//
//   heard(sound) -> cue   he has heard it, so far
//   saw(event) -> cue     he has seen it, so far

export const heard = (sound) => (v) => v.heardSoFar.includes(sound);
export const saw = (event) => (v) => v.saw.includes(event);
