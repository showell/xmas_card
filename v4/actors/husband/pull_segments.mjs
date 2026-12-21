// The pull and the slide-off (pull_plan.mjs, slide_off_plan.mjs) as
// segments, pose to pose, for his routine (tree_routine.mjs): he settles
// into the reach, pulls, holds, backs up with it (a step with each foot,
// his front foot first), lets go, and watches it tip and settle (WATCH,
// once it has come to rest). The tree in each is lerped pose to pose, or,
// let go, tips as slide_off_plan.mjs has it frame by frame.
//
//   pullSegments(plan, off, placed) -> { segments, dropSeconds }
//     placed(tree): a tree of the plans' frame, in the world (truck_frame.mjs)
//     segments: [{ from, to, seconds, step (of PHASES), tree(u, since) (u the eased share of
//                the segment, since the seconds since he let go), stepping?, leftOff?, letsGo? }]
//     dropSeconds: how long it tips, let go

import { DT } from "../../world/clock.mjs";
import { lerp } from "../../world/milestones.mjs";

// Seconds he watches it lie, once it has come to rest.
const WATCH = 1.2;

export function pullSegments(plan, off, placed) {
  const [a, b] = plan.poses, [dragged, released] = off.poses;
  const between = (s, e) => (u) => placed({ ...s, x: lerp(s.x, e.x, u), y: lerp(s.y, e.y, u), z: lerp(s.z, e.z, u), pitch: lerp(s.pitch ?? 0, e.pitch ?? 0, u) });
  // Let go, it tips: its angle frame by frame (slide_off_plan.mjs), then still.
  const falling = (u, since) => placed(off.tree.at(off.drop[Math.min(off.drop.length - 1, Math.floor(since / DT))]));
  const dropSeconds = off.drop.length * DT;
  const lying = plan.tree.start, pulled = plan.tree.end;
  const segments = [
    { from: a, to: a, seconds: 0.3, step: 1, tree: between(lying, lying) },
    { from: a, to: b, seconds: 1.0, step: 2, tree: between(lying, pulled), leftOff: true },
    { from: b, to: b, seconds: 0.2, step: 2, tree: between(pulled, pulled) },
    { from: b, to: dragged, seconds: 0.9, step: 3, tree: between(pulled, off.tree.dragged), stepping: "front foot first" },
    { from: dragged, to: released, seconds: 0.2, step: 4, tree: falling, letsGo: true },
    { from: released, to: released, seconds: Math.max(0, dropSeconds - 0.2) + WATCH, step: 5, tree: falling },
  ];
  return { segments, dropSeconds };
}
