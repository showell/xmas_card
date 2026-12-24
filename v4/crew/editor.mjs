// The editor, the crew's last role: the cut. Scenes are shot out of order
// (Steve 12-22: "we want every scene to have a little name, and we want to
// be able to quickly assemble videos by putting scenes in sequence"), so
// the order the card plays them in lives here, once, by their names
// (scenes/index.mjs). Each scene plays from the frame its camera rolls;
// between two scenes, the first fades to black and the next fades in, unless
// the next is cut straight in (its `fade` false: scene to-the-kitchen, Steve
// 12-24, "the first scene where we don't have a fade").
//
//   CUT            the card's scenes, by name, in the order they play
//   FADE           seconds of each fade, to black and from it
//   rushes(scene, opts?) -> clip, shot as it plays (world/sim.mjs shoot, opts its: { playback }):
//                  { name, dt, take, fade, first, frames, shootTo(u), seconds, ends }: the frames from the
//                  first its camera rolls (scene.rolling), as far as shot; shootTo(u) shoots on till
//                  clip second u is shot, or the scene is cut; seconds once cut; ends, the second
//                  it will be cut at, once the director has it (a second ahead, as he holds it)
//   movie(scene, opts?, scenes?) -> clip   the rushes shot whole (the tools); with `scenes` (by name), a
//                  clip its partner cuts is cut there
//   reel(clips)    -> { clips, seconds() }: clips ({ name, frames, dt, seconds, ... }, or
//                  rushes) end to end; seconds() its length once every clip is cut
//   at(reel, m)    -> { clip, frame, black, partner? }: what shows at reel second m, shooting on to
//                  it if need be; black is how far faded (0 clear, 1 black); partner, once a clip with a
//                  split partner has split, the partner's { clip, frame, place } (draw/split.mjs)
//   partnerOf(split) -> { name, place }   a split's partner scene, by name, and where it shows:
//                  "left" (the picture's left half, the clip in the right) or "inset" (a box in the
//                  clip's picture); `grow`, a box's, 0 .. 1: how far it has grown (its split's `grows`)
//
// A split screen is the director's note to the editor in a scene's call sheet (its `split`:
// { cue, left }, scene decorating's; or { cue, inset }, a box in the picture, scene the-oven's):
// from the frame after the cue is made (as anyone on the set perceives it, its camera too), the
// scene named plays from its start in the left half, or in the box, and holds its last frame once
// it is cut. A box may grow to the split screen's right half (its `grows`: { cue, seconds }, scene
// the-oven's): from the frame the partner makes `cue`, over `seconds`, the picture sliding left as
// it grows (draw/split.mjs). And the partner may cut the clip (its split's `cut`, a cue: scene the-oven's,
// the cat set to pounce): the clip ends on the frame the partner makes it, and the next clip follows,
// however much further its own take runs; a take cut before its partner's cue fails. The player
// gives a clip its partner's rushes as `clip.split`: { cue, clip, place, grows?, cut? }.

import { shoot } from "../world/sim.mjs";
import { lens } from "./tripod.mjs";
import { project } from "./projection.mjs";

export const CUT = ["truck-arrival", "entering-house", "decorating", "to-the-kitchen", "the-oven", "emergency"];
export const FADE = 0.75;

export function rushes(scene, opts) {
  const take = shoot(scene, opts), clip = { name: scene.name, dt: take.dt, take, fade: scene.fade !== false, first: undefined, frames: [], seconds: undefined, ends: undefined };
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

export function movie(scene, opts, scenes) {
  const clip = rushes(scene, opts);
  if (scene.split?.cut && scenes) clip.split = { ...scene.split, clip: rushes(scenes[partnerOf(scene.split).name], opts) };
  clip.shootTo(Infinity);
  if (clip.split) cutByPartner(clip);
  return clip;
}

export const partnerOf = (split) => (split.left ? { name: split.left, place: "left" } : { name: split.inset, place: "inset" });

export function reel(clips) {
  const seconds = () => (clips.every((c) => c.seconds !== undefined) ? clips.reduce((s, c) => s + c.seconds, 0) : undefined);
  return { clips, seconds };
}

// The index in a clip's frames of the first that makes `cue` (frames shot so far), or undefined.
function cuedAt(clip, cue) {
  const s = clip.split;
  for (s.scanned = s.scanned ?? 0; s.at === undefined && s.scanned < clip.frames.length; s.scanned++) if ((clip.frames[s.scanned].events ?? []).some((e) => e.name === cue)) s.at = s.scanned;
  return s.at;
}

// How far a box has grown at its partner's frame k: from the frame that makes the cue, over its seconds.
function grownBy(p, grows, k) {
  const g = p.frames.findIndex((f, i) => i <= k && (f.events ?? []).some((e) => e.name === grows.cue));
  return g < 0 ? 0 : Math.min(1, ((k - g) * p.dt) / grows.seconds);
}

// A clip its partner cuts (its split's `cut`): once the partner, shot alongside every frame of the clip
// shot so far, makes the cue, the clip ends on that frame. A take done before it does fails.
function cutByPartner(clip) {
  const s = clip.split;
  if (!s?.cut || s.cutAt !== undefined) return;
  const cue = cuedAt(clip, s.cue), last = clip.frames.length - 1;
  if (cue !== undefined && last > cue) {
    s.clip.shootTo((last - cue - 1) * s.clip.dt);
    const k = s.clip.frames.findIndex((f, i) => i <= last - cue - 1 && (f.events ?? []).some((e) => e.name === s.cut));
    if (k >= 0) {
      s.cutAt = cue + 1 + k;
      clip.frames.length = s.cutAt + 1;
      clip.seconds = clip.ends = s.cutAt * clip.dt;
      return;
    }
  }
  if (clip.take.done) throw new Error(`[editor] ${clip.name} is cut before its partner's cue "${s.cut}"`);
}

export function at(r, m) {
  let start = 0;
  for (let i = 0; ; i++) {
    const clip = r.clips[i], last = i === r.clips.length - 1;
    clip.shootTo?.(m - start);
    if (clip.split?.cut) cutByPartner(clip);
    if (!last && clip.seconds !== undefined && m >= start + clip.seconds) { start += clip.seconds; continue; }
    const u = Math.max(0, clip.seconds === undefined ? m - start : Math.min(clip.seconds, m - start));
    const frame = clip.frames[Math.min(clip.frames.length - 1, Math.round(u / clip.dt))];
    const ends = clip.ends ?? clip.seconds, fadesIn = i > 0 && clip.fade !== false, fadesOut = !last && ends !== undefined && r.clips[i + 1].fade !== false;
    const black = Math.max(0, fadesIn ? 1 - u / FADE : 0, fadesOut ? 1 - (ends - u) / FADE : 0);
    const k = Math.min(clip.frames.length - 1, Math.round(u / clip.dt)), s = clip.split, cue = s ? cuedAt(clip, s.cue) : undefined;
    if (cue === undefined || k <= cue) return { clip, frame, black };
    const p = s.clip, v = (k - cue - 1) * p.dt;
    p.shootTo(v);
    const pk = Math.min(p.frames.length - 1, Math.round(v / p.dt));
    return { clip, frame, black, partner: { clip: p, frame: p.frames[pk], place: s.place, ...(s.grows ? { grow: grownBy(p, s.grows, pk) } : {}) } };
  }
}
