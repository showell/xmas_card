// The figure of one actor, by name: the dog and the cat from their rigs
// (dog/figure.mjs, cat/figure.mjs), the husband and the wife from the
// robot's (robot/figure.mjs), each seen truly from every angle. The house
// asks for the cat's, since he is seen through his window. A figure
// reads only its actor's numbers: position, heading, speed, odometer and
// pose; the dog also his posture, gaze and what he looks at. A robot's actor
// numbers become a pose for his rig (world/robot_pose.mjs); a pose the robot
// can't show truly is refused (robot/build.mjs canDraw), never drawn wrong.
//
//   figure(cam, name, o, t) -> { d, draw(ctx), name }   cam a projected
//                              camera (crew/projection.mjs); o the actor's
//                              stored numbers; t the frame's time (seconds)

import { robotPose } from "../world/robot_pose.mjs";
import { dogFigure } from "./dog/figure.mjs";
import { catFigure } from "./cat/figure.mjs";
import { robotFigure } from "./robot/figure.mjs";
import { COLOURS, WIFE, canDraw } from "./robot/build.mjs";
import { SCALE as HUSBAND_SCALE } from "../actors/husband/size.mjs";

export function figure(cam, name, o, t) {
  if (name === "dog") return { ...dogFigure(cam, o, t), name };
  if (name === "cat") return { ...catFigure(cam, o, t), name };
  const k = name === "husband" ? HUSBAND_SCALE : 1, pose = robotPose(name, o, k);
  canDraw(name, pose);
  const look = { k, ...(name === "wife" ? { ...WIFE, wife: true } : COLOURS) };
  return { ...robotFigure(cam, o, pose, look), name };
}
