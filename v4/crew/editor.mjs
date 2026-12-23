// The editor, the crew's last role: the cut. Scenes are shot out of order
// (Steve 12-22: "we want every scene to have a little name, and we want to
// be able to quickly assemble videos by putting scenes in sequence"), so
// the order the card plays them in lives here, once, by their names
// (scenes/index.mjs). Each scene plays from the frame its camera rolls;
// between two scenes, the first fades to black and the next fades in.
//
//   CUT            the card's scenes, by name, in the order they play
//   FADE           seconds of each fade, to black and from it
//   movie(scene, opts?) -> { take, first, frames, dt, seconds }: the scene run (world/sim.mjs,
//                  opts its run's: { playback }) and its movie, the frames from the first its
//                  camera rolls (scene.rolling)
//   reel(clips)    -> { clips, seconds }: clips ({ name, frames, dt, seconds, ... }) end to end,
//                  each given its start, the reel second it begins
//   at(reel, m)    -> { clip, frame, black }: what shows at reel second m; black is how far
//                  faded (0 clear, 1 black)

import { run } from "../world/sim.mjs";
import { lens } from "./tripod.mjs";
import { project } from "./projection.mjs";

export const CUT = ["truck-arrival", "entering-house", "decorating"];
export const FADE = 0.75;

export function movie(scene, opts) {
  const take = run(scene, opts);
  const first = take.frames.findIndex((f) => scene.rolling(f, project(lens(f.camera), 1600, 900)));
  if (first < 0) throw new Error(`[editor] ${scene.name}: the camera never rolls`);
  const frames = take.frames.slice(first);
  return { take, first, frames, dt: take.dt, seconds: (frames.length - 1) * take.dt };
}

export function reel(clips) {
  let start = 0;
  const laid = clips.map((c) => { const l = { ...c, start }; start += c.seconds; return l; });
  return { clips: laid, seconds: start };
}

export function at(r, m) {
  const i = Math.max(0, r.clips.findLastIndex((c) => c.start <= m)), clip = r.clips[i];
  const u = Math.max(0, Math.min(clip.seconds, m - clip.start));
  const frame = clip.frames[Math.min(clip.frames.length - 1, Math.round(u / clip.dt))];
  const fadesIn = i > 0, fadesOut = i < r.clips.length - 1;
  const black = Math.max(0, fadesIn ? 1 - u / FADE : 0, fadesOut ? 1 - (clip.seconds - u) / FADE : 0);
  return { clip, frame, black };
}
