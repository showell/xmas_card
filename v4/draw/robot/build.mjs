// The robots' look: their colours, and what the 3-D robot can draw: a
// pose asking for more is refused, loud, rather than drawn wrong. Their
// body's sizes are world/robot_body.mjs's.
//
//   COLOURS, WIFE        { paint, trim, dark }: the husband's and the wife's
//   canDraw(name, pose)  returns nothing; throws if the pose asks for what
//                        the robot can't draw

export const COLOURS = { paint: "#9fb3c8", trim: "#4f6378", dark: "#7a8da3" };
export const WIFE = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5" };

// What v1's art can ask for that the 3-D robot does not draw yet.
const NOT_YET = ["steam", "beam", "mitts", "dial", "finger", "bang", "thumb", "palm", "fog", "blink", "smile", "eyeAt"];

// Refuses a pose it would draw wrong: any NOT_YET part asked for, a mood
// other than "calm", or a tilt (falling or lying).
export function canDraw(name, pose) {
  for (const k of NOT_YET) if (pose[k]) throw new Error(`[robot] the ${name} can't be drawn with "${k}" yet`);
  if (pose.mood && pose.mood !== "calm") throw new Error(`[robot] the ${name} can't be drawn ${pose.mood} yet`);
  if (pose.tilt) throw new Error(`[robot] the ${name} can't be drawn tilted (falling or lying) yet`);
}
