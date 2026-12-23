// The editor, the crew's last role: the cut. Scenes are shot out of order
// (Steve 12-22: "we want every scene to have a little name, and we want to
// be able to quickly assemble videos by putting scenes in sequence"), so
// the order the card plays them in lives here, once, by their names
// (scenes/index.mjs). Each scene plays from the frame its camera rolls;
// between two scenes, the first fades to black and the next fades in.
//
//   CUT            the card's scenes, by name, in the order they play
//   FADE           seconds of each fade, to black and from it
//   rushes(scene, opts?) -> clip, shot as it plays (world/sim.mjs shoot, opts its: { playback }):
//                  { name, dt, take, first, frames, shootTo(u), seconds, ends }: the frames from the
//                  first its camera rolls (scene.rolling), as far as shot; shootTo(u) shoots on till
//                  clip second u is shot, or the scene is cut; seconds once cut; ends, the second
//                  it will be cut at, once the director has it (a second ahead, as he holds it)
//   movie(scene, opts?) -> clip   the rushes shot whole (the tools)
//   reel(clips)    -> { clips, seconds(), shot() }: clips ({ name, frames, dt, seconds, ... }, or
//                  rushes) end to end; seconds() its length once every clip is cut; shot() the
//                  reel seconds shot so far
//   at(reel, m)    -> { clip, frame, black }: what shows at reel second m, shooting on to it if
//                  need be; black is how far faded (0 clear, 1 black)

import { shoot } from "../world/sim.mjs";
import { lens } from "./tripod.mjs";
import { project } from "./projection.mjs";

export const CUT = ["truck-arrival", "entering-house", "decorating"];
export const FADE = 0.75;

export function rushes(scene, opts) {
  const take = shoot(scene, opts), clip = { name: scene.name, dt: take.dt, take, first: undefined, frames: [], seconds: undefined, ends: undefined };
  const roll = (f) => {
    if (clip.first === undefined && scene.rolling(f, project(lens(f.camera), 1600, 900))) clip.first = take.frames.length - 1;
    if (clip.first !== undefined) clip.frames.push(f);
  };
  roll(take.frames[0]);
  clip.shootTo = (u) => {
    const i = Math.round(u / clip.dt);
    while (clip.seconds === undefined && (clip.first === undefined || clip.frames.length <= i)) {
      roll(take.next());
      if (take.done && clip.first === undefined) throw new Error(`[editor] ${scene.name}: the camera never rolls`);
      if (take.done) clip.seconds = (clip.frames.length - 1) * clip.dt;
      clip.ends = clip.seconds ?? (take.cutFrame === undefined || clip.first === undefined ? undefined : (take.cutFrame - clip.first) * clip.dt);
    }
    return clip;
  };
  return clip;
}

export const movie = (scene, opts) => rushes(scene, opts).shootTo(Infinity);

export function reel(clips) {
  const seconds = () => (clips.every((c) => c.seconds !== undefined) ? clips.reduce((s, c) => s + c.seconds, 0) : undefined);
  const shot = () => clips.reduce((s, c) => s + (c.seconds ?? Math.max(0, c.frames.length - 1) * c.dt), 0);
  return { clips, seconds, shot };
}

export function at(r, m) {
  let start = 0;
  for (let i = 0; ; i++) {
    const clip = r.clips[i], last = i === r.clips.length - 1;
    clip.shootTo?.(m - start);
    if (!last && clip.seconds !== undefined && m >= start + clip.seconds) { start += clip.seconds; continue; }
    const u = Math.max(0, clip.seconds === undefined ? m - start : Math.min(clip.seconds, m - start));
    const frame = clip.frames[Math.min(clip.frames.length - 1, Math.round(u / clip.dt))];
    const ends = clip.ends ?? clip.seconds, fadesIn = i > 0, fadesOut = !last && ends !== undefined;
    const black = Math.max(0, fadesIn ? 1 - u / FADE : 0, fadesOut ? 1 - (ends - u) / FADE : 0);
    return { clip, frame, black };
  }
}
