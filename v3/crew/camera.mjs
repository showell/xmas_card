// The camera crew (architecture.md, layer 3; roles.md, the camera crew).
// camera(shot, world, pane, plan) gives a position, an aim and a lens for one
// pane at one story moment, composed for the pane's shape: a camera with
// half the screen shoots a half-screen frame. It follows the action by
// reading where its subjects are in the snapshot, world(t). It never moves
// the world and knows nothing of the edit.
//
// A shot is data:
//
//   { camera: "tripod"            on a room's south wall, its back almost to it, looking north;
//                                 still between its deliberate yaws: its framing is fixed (hold)
//           | "handheld"          the exterior cameraman, at the robot's height, a slow breath of drift
//           | "aerial"            the roof off, high above, its top edge north
//           | "over the shoulder" just behind subjects[0], looking past him at `looksAt`
//     room?: "living room",       a tripod's room (the layout reads it too: the kitchen is the left pane)
//     stand?: [x, y, z],          a tripod outside the rooms' south walls: where it stands and how high
//                                 (the establishing wide from the neighbour's upstairs window)
//     subjects: ["robot", ...],   what it frames: actors, props or fixtures of the snapshot
//     hold?: { point: [x, z], widthMetres }   a tripod's fixed framing, named by the director,
//          | { box: { x0, x1, y0, y1, z0, z1 } }   or its subjects' extent over the shot's whole
//                                 span, computed once (tripodHold; the screen settles it)
//     looksAt?: [x, z],           over the shoulder: where his attention is
//     framing: "wide" | "medium" | "close",
//     heading?: "north" | "west" | "south",  where it points; north unless the shot names an exception
//     why?: "...",                why an exception (required with a heading other than north)
//     standDegrees?: 25,          handheld: stand off-axis, swung round the subjects (positive: from the west,
//                                 looking a little east of north; negative: from the east)
//     pitchDegrees?: 40,          handheld: looking down at its subjects at this angle, from as far
//                                 (shots.md 7: the cameraman looks down at him lying in the bag)
//     moves?: [ { kind: "yaw", from, to, degrees }      story seconds; turns the aim (positive: east)
//             | { kind: "tighten", from, to, factor }   the lens narrows by `factor` (2: twice as tight)
//             | { kind: "fall", at, seconds }           the knocked-over cameraman: down, rolled, aim up
//             | { kind: "step", from, to, standDegrees?, framing?, pitchDegrees? }   the handheld
//                                 steps to a new stand, framing or pitch, smoothly, within one take
//             ] }
//
//   camera(...) -> { position: [x, y, z], aim: [x, y, z], fovDegrees (horizontal), rollRadians, aspect }
//
// Points are [x, y, z]: x east, y up, z north (projection.mjs). The pane is
// { rect: { w, h } } in screen fractions (layout.mjs) or { aspect }.
//
// The crew's checks (checkFraming) read a shot, a snapshot, its camera and
// the floor plan: the compass, no first-person shot, every subject whole in
// frame, every other character the camera can see whole in frame or wholly
// out of it (never cut off at the edge), and every character in frame tall
// enough to read. The one allowance: while a named yaw or tighten is under
// way, a character the shot doesn't frame may cross the frame's edge on its
// way out (shot 1's cat, the first to leave the frame); once the move ends,
// it is whole in frame or wholly out again.

import { boxOnScreen, project } from "./projection.mjs";

export const SCREEN_ASPECT = 16 / 9;

// Heights the crew frames to (metres): the cast (v1's figures at 100 pixels
// to the metre) and a default for a prop.
export const FIGURE_HEIGHT_METRES = { robot: 1.45, wife: 1.45, dog: 0.6, cat: 0.32 };
export const FIGURE_HALF_WIDTH_METRES = { robot: 0.35, wife: 0.35, dog: 0.45, cat: 0.3 };
const PROP_HEIGHT_METRES = 0.4, PROP_HALF_WIDTH_METRES = 0.3;

// Camera heights (roles.md, the crew 3): inside, a little below her eye
// level; outside, the robot's height; the aerial far up.
export const CAMERA_HEIGHT_METRES = { tripod: 1.3, handheld: 1.45, "over the shoulder": 1.35, aerial: 14 };
// The width of floor a framing shows across its subjects, at least, and the
// margin it leaves round them.
const FRAMING = { wide: { minimum: 6, margin: 1.5 }, medium: { minimum: 2.6, margin: 1.3 }, close: { minimum: 1.1, margin: 1.15 } };
// The handheld's lens (horizontal, for a 16:9 frame); the distance follows.
const HANDHELD_FOV = 50;
// How far from north a "generally north" camera may point, and from its named exception.
export const COMPASS_SLACK_DEGREES = 60;
// No first-person shot: the lens stays this far from every actor's head.
export const FIRST_PERSON_METRES = 0.6;
// The widest lens the crew uses; a shot that needs more is a staging question.
export const WIDEST_LENS_DEGREES = 110;
// Legible: a character in frame stands at least this share of the frame's
// height for each metre of its height (the robot, 1.45 m: 8%).
export const LEGIBLE_SHARE_PER_METRE = 0.055;
// v1's roofless aerial (script.js, the cutaway): from high in the south,
// pitched about 42 degrees down, a 60-degree lens; figures stand up enough
// to read.
const AERIAL = { pitchDegrees: 42, fovDegrees: 60 };
// An explicit hold's height: the floor to a little over head height.
const HOLD_HEIGHT_METRES = 1.7;
const HEADINGS = { north: 0, east: 90, south: 180, west: -90 };

export class CrewError extends Error {
  constructor(message) {
    super(`[camera crew] ${message}`);
    this.name = "CrewError";
    this.role = "camera crew";
  }
}
const fail = (message) => { throw new CrewError(message); };

const smooth = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
const rad = (d) => (d * Math.PI) / 180;
const dirOf = (deg) => [Math.sin(rad(deg)), Math.cos(rad(deg))];
export const paneAspect = (pane) => pane.aspect ?? (pane.rect.w * SCREEN_ASPECT) / pane.rect.h;

// A figure's body states the crew sizes by (the robot's body machine): down
// (falling, lying, toppled), a lying body's extent: as long as he is tall,
// along the ground from his feet, low; sitting, half his height.
const DOWN_BODY = /thrown back|flung back|lying|toppled/;
const DOWN_HEIGHT_METRES = 0.5, DOWN_LENGTH_METRES = 1.5, DOWN_HALF_METRES = 0.35;

// A subject's box in the world: where it is, how high and wide; a figure's
// by its body state, standing, sitting or down.
export function subjectBox(world, name) {
  const o = world.objects.get(name);
  if (!o) fail(`the shot frames "${name}", which isn't in the world`);
  const [x, z] = o.place.point, h0 = o.place.heightMetres ?? 0;
  const body = o.kind === "actors" ? o.states?.[`${name} body`] ?? "" : "";
  if (DOWN_BODY.test(body) || /sitting/.test(body)) {
    // Down, he lies from his feet back along the ground (whichever way the
    // drawing lays him, the box round his feet holds him); sitting, he is
    // half as tall.
    const sitting = /sitting/.test(body), full = FIGURE_HEIGHT_METRES[name] ?? 1;
    const reach = sitting ? 0.6 : DOWN_LENGTH_METRES, half = sitting ? 0.4 : DOWN_HALF_METRES;
    const tall = DOWN_BODY.test(body) ? DOWN_HEIGHT_METRES : full * 0.65;
    // His feet's end to his head's, along the ground behind him, as wide as `half` each side.
    const f = o.facingRadians ?? 0, d = [Math.sin(f), Math.cos(f)], s = [d[1], -d[0]], xs = [], zs = [];
    for (const along of [0.15, -reach]) for (const side of [-half, half]) { xs.push(x + d[0] * along + s[0] * side); zs.push(z + d[1] * along + s[1] * side); }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: h0, y1: h0 + tall, z0: Math.min(...zs), z1: Math.max(...zs) };
  }
  const tall = o.kind === "actors" ? FIGURE_HEIGHT_METRES[name] ?? 1 : PROP_HEIGHT_METRES;
  const half = o.kind === "actors" ? FIGURE_HALF_WIDTH_METRES[name] ?? 0.4 : PROP_HALF_WIDTH_METRES;
  return { x0: x - half, x1: x + half, y0: h0, y1: h0 + tall, z0: z - half, z1: z + half };
}

// A tripod's hold as a box: the director's point and width, or the settled
// extent itself.
function holdBox(hold) {
  if (hold.box) return hold.box;
  const ok = Array.isArray(hold.point) && hold.point.length === 2 && hold.widthMetres > 0;
  if (!ok) fail(`a hold is { point: [x, z], widthMetres } or { box }, got ${JSON.stringify(hold)}`);
  const [x, z] = hold.point, half = hold.widthMetres / 2;
  return { x0: x - half, x1: x + half, y0: 0, y1: HOLD_HEIGHT_METRES, z0: z - 0.5, z1: z + 0.5 };
}

// A tripod's hold over its whole span: its subjects' extent across every
// snapshot the shot is on screen for, computed once. Rooms as subjects are
// the whole room.
export function tripodHold(shot, worlds, plan) {
  if (shot.camera !== "tripod") fail("only a tripod holds a fixed framing");
  if (worlds.length === 0) fail(`the tripod "${shot.name ?? shot.room}" is never on screen, so it has no span to hold`);
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const w of worlds) for (const s of shot.subjects) {
    const b = plan.rooms.has(s) ? { ...plan.rooms.get(s), y0: 0, y1: 2.6 } : subjectBox(w, s);
    for (const k of ["x0", "y0", "z0"]) box[k] = Math.min(box[k], b[k]);
    for (const k of ["x1", "y1", "z1"]) box[k] = Math.max(box[k], b[k]);
  }
  return { box };
}

// The subjects' extent seen along a heading: across (left to right), along
// (near to far), and up; and their middle.
function extent(boxes, deg) {
  const [dx, dz] = dirOf(deg), across = [dz, -dx];
  let a0 = Infinity, a1 = -Infinity, n0 = Infinity, n1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const b of boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) {
    const a = x * across[0] + z * across[1], n = x * dx + z * dz;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); n0 = Math.min(n0, n); n1 = Math.max(n1, n);
  }
  for (const b of boxes) { y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1); }
  const am = (a0 + a1) / 2, nm = (n0 + n1) / 2;
  return { width: a1 - a0, near: n0, far: n1, y0, y1, middle: [am * across[0] + nm * dx, am * across[1] + nm * dz] };
}

// The horizontal field of view, from a camera fixed at `position` aiming
// at `aim`, that takes in every box with the framing's margin, in a frame of
// `aspect`, showing at least the framing's minimum width at the aim.
function fitLens(position, aim, boxes, aspect, framing) {
  const f = FRAMING[framing] ?? fail(`a framing is wide, medium or close, got ${JSON.stringify(framing)}`);
  const probe = project({ position, aim, fovDegrees: 90 }, 2, 2);
  let tH = 0, tV = 0;
  for (const b of boxes) for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
    const v = probe.view([x, y, z]);
    if (v[2] <= 0.1) fail(`a subject is behind the camera at [${position.map((q) => q.toFixed(1))}]: a staging question for the director`);
    tH = Math.max(tH, Math.abs(v[0] / v[2])); tV = Math.max(tV, Math.abs(v[1] / v[2]));
  }
  const distance = Math.hypot(...aim.map((q, i) => q - position[i]));
  // The minimum is the full frame's width; a narrower pane shows the same
  // height, so its share of the width.
  const t = Math.max(tH * f.margin, tV * f.margin * aspect, (f.minimum / 2 / distance) * Math.min(1, aspect / SCREEN_ASPECT));
  return (2 * Math.atan(t) * 180) / Math.PI;
}

function checkShot(shot) {
  for (const k of Object.keys(shot)) if (!["camera", "room", "subjects", "looksAt", "framing", "heading", "why", "standDegrees", "pitchDegrees", "moves", "name", "hold", "stand"].includes(k)) fail(`a shot has no field "${k}"`);
  if (shot.pitchDegrees !== undefined && !(shot.camera === "handheld" && shot.pitchDegrees > 0 && shot.pitchDegrees < 80)) fail(`only a handheld pitches down, by 0 to 80 degrees, got ${JSON.stringify(shot.pitchDegrees)}`);
  if (!(shot.camera in CAMERA_HEIGHT_METRES)) fail(`a shot's camera is one of ${Object.keys(CAMERA_HEIGHT_METRES).join(", ")}, got ${JSON.stringify(shot.camera)}`);
  if (!Array.isArray(shot.subjects) || shot.subjects.length === 0) fail("a shot names its subjects");
  const heading = shot.heading ?? "north";
  if (!["north", "west", "south"].includes(heading)) fail(`a shot points north, or west or south when it names why, got ${JSON.stringify(heading)}`);
  if (heading !== "north" && !(typeof shot.why === "string" && shot.why.trim())) fail(`a shot pointing ${heading} says why: the compass's exceptions are named, never casual`);
  if (shot.camera === "tripod" && !shot.room) fail("a tripod stands in a room: the shot names it");
  if (shot.camera === "tripod" && !shot.hold) fail(`the tripod "${shot.name ?? shot.room}" has no hold: a tripod is still between its deliberate yaws, so its framing is fixed (name a point and a width, or settle it over the shot's span with tripodHold)`);
  if (shot.hold && shot.camera !== "tripod") fail("only a tripod holds a fixed framing; the handheld follows its subjects");
  if (shot.stand !== undefined && !(shot.camera === "tripod" && Array.isArray(shot.stand) && shot.stand.length === 3 && shot.stand.every(Number.isFinite))) fail(`only a tripod stands at a named point, [x, y, z], got ${JSON.stringify(shot.stand)}`);
  if (shot.camera === "over the shoulder" && !shot.looksAt) fail("an over-the-shoulder shot names where his attention is (looksAt)");
}

// Where a camera stands and looks, before its moves.
function placed(shot, world, aspect, plan) {
  // A room as a subject is the whole room, to its ceiling.
  const boxes = shot.subjects.map((s) => (plan.rooms.has(s) ? { ...plan.rooms.get(s), y0: 0, y1: 2.6 } : subjectBox(world, s)));
  const heading = HEADINGS[shot.heading ?? "north"];
  const height = CAMERA_HEIGHT_METRES[shot.camera];
  if (shot.camera === "tripod") {
    const room = plan.rooms.get(shot.room) ?? fail(`the tripod's room "${shot.room}" isn't on the floor plan`);
    // Its back almost to the south wall, in the middle of it; it aims at its
    // subjects and its lens takes them in.
    // Its framing is the hold, the same at every story second: no
    // following, no zoom pumping.
    const at = shot.stand ? [shot.stand[0], shot.stand[2]] : [(room.x0 + room.x1) / 2, room.z0 + 0.15];
    const held = [holdBox(shot.hold)];
    const e = extent(held, 0), aim = [e.middle[0], (e.y0 + e.y1) / 2, e.middle[1]];
    const position = [at[0], shot.stand ? shot.stand[1] : height, at[1]];
    return { position, aim, fovDegrees: fitLens(position, aim, held, aspect, shot.framing) };
  }
  if (shot.camera === "aerial") {
    // The roof off: high over the subjects' middle, a little south, looking
    // down and north, so north is the frame's top.
    const e = extent(boxes, 0), pitch = rad(AERIAL.pitchDegrees), fov = AERIAL.fovDegrees;
    // Far enough back for the subjects' width, and for their depth, which
    // the pitch shortens on screen.
    const span = Math.max(e.width, (e.far - e.near) * Math.sin(pitch) * aspect, FRAMING[shot.framing ?? "wide"].minimum) * 1.2;
    const distance = span / 2 / Math.tan(rad(fov) / 2);
    const aim = [e.middle[0], 0, e.middle[1]];
    return { position: [aim[0], distance * Math.sin(pitch), aim[2] - distance * Math.cos(pitch)], aim, fovDegrees: fov };
  }
  if (shot.camera === "over the shoulder") {
    // Just behind him and to one side, looking past him at what holds his
    // attention; never through his eyes.
    const b = boxes[0], me = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], [lx, lz] = shot.looksAt;
    const d = Math.hypot(lx - me[0], lz - me[1]) || 1, ux = (lx - me[0]) / d, uz = (lz - me[1]) / d;
    const pos = [me[0] - ux * 2.6 - uz * 0.7, height, me[1] - uz * 2.6 + ux * 0.7];
    const aim = [me[0] + (lx - me[0]) * 0.5, 0.6, me[1] + (lz - me[1]) * 0.5];
    // He is the near foreground, to one side; the lens takes him in with
    // what he looks at beyond him.
    return { position: pos, aim, fovDegrees: fitLens(pos, aim, boxes, aspect, shot.framing) };
  }
  // Handheld: south of the subjects (or swung round them by standDegrees),
  // as far back as its lens needs to frame them.
  const deg = heading + (shot.standDegrees ?? 0);
  const e = extent(boxes, deg), [dx, dz] = dirOf(deg);
  const f = (typeof shot.framing === "object" ? shot.framing : FRAMING[shot.framing]) ?? fail(`a framing is wide, medium or close, got ${JSON.stringify(shot.framing)}`);
  // The lens keeps its vertical angle whatever the pane's shape: a half
  // pane is the full frame's middle, so the camera steps back for the width.
  const tH = Math.tan(rad(HANDHELD_FOV) / 2) * Math.min(1, aspect / SCREEN_ASPECT), tV = tH / aspect;
  const w = Math.max(e.width * f.margin, f.minimum), h = (e.y1 - e.y0) * f.margin;
  const distance = Math.max(w / 2 / tH, h / 2 / tV) + (e.far - e.near) / 2;
  const mid = e.middle, across = [dz, -dx], am = mid[0] * across[0] + mid[1] * across[1];
  // Far enough back that a near subject is whole too: subjects spread in
  // depth (a stand swung round them) grow toward the camera.
  let nm = (e.near + e.far) / 2 - distance;
  const aim = [mid[0], (e.y0 + e.y1) / 2, mid[1]];
  const at = (n) => [am * across[0] + n * dx, height, am * across[1] + n * dz];
  const fits = (position, margin) => {
    const probe = project({ position, aim, fovDegrees: 90 }, 2, 2);
    for (const b of boxes) for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
      const v = probe.view([x, y, z]);
      if (v[2] <= 0.1 || Math.abs(v[0] / v[2]) > tH / margin || Math.abs(v[1] / v[2]) > tV / margin) return false;
    }
    return true;
  };
  let pos;
  if (shot.pitchDegrees) {
    // Looking down at the pitch: from the aim back along the stand's
    // bearing and up, stepping back until its subjects fit with the
    // framing's margin, and showing at least its minimum width.
    const p = rad(shot.pitchDegrees), down = (D) => [aim[0] - dx * D * Math.cos(p), aim[1] + D * Math.sin(p), aim[2] - dz * D * Math.cos(p)];
    let D = Math.max(1, f.minimum / 2 / tH);
    while (D < 30 && !fits(down(D), f.margin)) D += 0.1;
    pos = down(D);
  } else {
    for (let i = 0; i < 40 && !fits(at(nm), 1.06); i++) nm -= 0.25;
    pos = at(nm);
  }
  return { position: pos, aim, fovDegrees: (2 * Math.atan(tH) * 180) / Math.PI };
}

// The handheld's slow breath: a few centimetres and a fraction of a degree,
// a sum of slow sines of the story second; no randomness, so any frame is
// the same however it is reached.
export function drift(t) {
  const s = (p, k) => Math.sin((2 * Math.PI * t) / p + k);
  return { position: [0.03 * s(5.3, 0), 0.015 * s(3.7, 1), 0.02 * s(6.1, 2)], aim: [0.04 * s(4.3, 3), 0.025 * s(5.9, 4), 0] };
}

const turnAbout = (C, A, deg) => {
  const dx = A[0] - C[0], dz = A[2] - C[2], c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return [C[0] + dx * c + dz * s, A[1], C[2] - dx * s + dz * c];
};

export function camera(shot, world, pane, plan) {
  checkShot(shot);
  const aspect = paneAspect(pane), t = world.seconds;
  // Steps: each from the stand and framing before it to its own, smoothly:
  // the stand swings round and the framing's width eases between the two,
  // so every frame on the way is framed as the crew frames.
  let stood = shot;
  for (const mv of shot.moves ?? []) {
    if (mv.kind !== "step") continue;
    if (shot.camera !== "handheld") fail("only the handheld steps");
    if (t <= mv.from) break;
    const k = smooth((t - mv.from) / (mv.to - mv.from)), a = FRAMING[stood.framing] ?? stood.framing, b = FRAMING[mv.framing] ?? a, s0 = stood.standDegrees ?? 0;
    const p0 = stood.pitchDegrees ?? 0;
    stood = { ...stood, standDegrees: s0 + ((mv.standDegrees ?? s0) - s0) * k, pitchDegrees: p0 + ((mv.pitchDegrees ?? p0) - p0) * k,
      framing: { minimum: a.minimum + (b.minimum - a.minimum) * k, margin: a.margin + (b.margin - a.margin) * k } };
  }
  let { position, aim, fovDegrees } = placed(stood, world, aspect, plan);
  let roll = 0;
  if (shot.camera === "handheld") {
    const d = drift(t);
    position = position.map((v, i) => v + d.position[i]);
    aim = aim.map((v, i) => v + d.aim[i]);
  }
  for (const mv of shot.moves ?? []) {
    if (mv.kind === "yaw") aim = turnAbout(position, aim, mv.degrees * smooth((t - mv.from) / (mv.to - mv.from)));
    else if (mv.kind === "tighten") {
      const k = 1 + (mv.factor - 1) * smooth((t - mv.from) / (mv.to - mv.from));
      fovDegrees = (2 * Math.atan(Math.tan(rad(fovDegrees) / 2) / k) * 180) / Math.PI;
    } else if (mv.kind === "fall") {
      // Knocked over: the camera goes down with him, rolling, its aim
      // tipping up to the sky (roles.md: the one exception to smooth movement).
      const u = Math.max(0, Math.min(1, (t - mv.at) / mv.seconds)), e = u * u;
      position = [position[0], position[1] - (position[1] - 0.25) * e, position[2] - 0.4 * e];
      aim = [aim[0], aim[1] + 3 * e, aim[2]];
      roll = 1.2 * e;
    } else if (mv.kind !== "step") fail(`a move is yaw, tighten, fall or step, got ${JSON.stringify(mv.kind)}`);
  }
  return { position, aim, fovDegrees, rollRadians: roll, aspect };
}

// The heading a camera points (degrees from north, positive east).
export const headingOf = (cam) => (Math.atan2(cam.aim[0] - cam.position[0], cam.aim[2] - cam.position[2]) * 180) / Math.PI;

// The room a camera stands in (or, outside every room, the room it looks
// into); null for one above the roofs (over the eaves), which sees every
// room. A handheld raised to look down stays below them.
const ABOVE_THE_ROOFS_METRES = 5;
function cameraRoom(cam, plan) {
  if (cam.position[1] > ABOVE_THE_ROOFS_METRES) return null;
  return plan.roomAt([cam.position[0], cam.position[2]]) ?? plan.roomAt([cam.aim[0], cam.aim[2]]);
}

// The crew's checks on one frame: the compass, no first-person shot, the
// subjects whole in frame, no character the camera can see cut off at the
// frame's edge (roles.md, the crew 2), and every character in frame legible.
// The characters it can see are those in its room (every one, from above);
// walls hide the rest. Throws a CrewError naming what failed.
export function checkFraming(shot, world, cam, plan, { width = 800, inside = 0.98 } = {}) {
  if (!plan || !plan.rooms) fail("checkFraming reads the floor plan: checkFraming(shot, world, camera, plan)");
  const want = HEADINGS[shot.heading ?? "north"];
  let off = headingOf(cam) - want; off = ((off + 540) % 360) - 180;
  if (Math.abs(off) > COMPASS_SLACK_DEGREES) fail(`the camera points ${headingOf(cam).toFixed(0)} degrees from north; the shot says ${shot.heading ?? "north"} (within ${COMPASS_SLACK_DEGREES})`);
  for (const [name, o] of world.objects) {
    if (o.kind !== "actors") continue;
    const [x, z] = o.place.point, head = [x, (o.place.heightMetres ?? 0) + (FIGURE_HEIGHT_METRES[name] ?? 1), z];
    const d = Math.hypot(...cam.position.map((v, i) => v - head[i]));
    if (d < FIRST_PERSON_METRES) fail(`the camera is ${d.toFixed(2)} m from ${name}'s head: a first-person shot, never allowed`);
  }
  if (cam.fovDegrees > WIDEST_LENS_DEGREES) fail(`framing ${shot.subjects.join(", ")} needs a ${cam.fovDegrees.toFixed(0)}-degree lens, wider than ${WIDEST_LENS_DEGREES}: a staging question for the director`);
  const proj = project(cam, width, width / cam.aspect);
  shot.subjects.forEach((s, i) => {
    if (plan.rooms.has(s)) return;
    const seen = boxOnScreen(proj, subjectBox(world, s));
    // Over the shoulder, his shoulder is in the near foreground, partly in frame.
    const shoulder = shot.camera === "over the shoulder" && i === 0;
    if (shoulder ? seen.inside < 0.15 : seen.inside < inside) fail(`${s} is ${(100 * seen.inside).toFixed(0)}% in frame at story ${world.seconds}; the crew keeps every subject whole`);
  });
  const room = cameraRoom(cam, plan);
  const turning = (shot.moves ?? []).some((mv) => (mv.kind === "yaw" || mv.kind === "tighten") && world.seconds >= mv.from && world.seconds <= mv.to);
  for (const [name, o] of world.objects) {
    if (o.kind !== "actors") continue;
    if (room !== null && plan.roomAt(o.place.point) !== room) continue;
    const seen = boxOnScreen(proj, subjectBox(world, name));
    const shoulder = shot.camera === "over the shoulder" && name === shot.subjects[0];
    const leaving = turning && !shot.subjects.includes(name);
    if (!shoulder && !leaving && seen.inside > 0.02 && seen.inside < inside) fail(`${name} is cut off at the frame's edge (${(100 * seen.inside).toFixed(0)}% in frame) at story ${world.seconds}: every character is whole in frame or wholly out of it`);
    if (seen.inside < inside) continue;
    // Legible: the figure's height on screen, foot to head.
    const y = o.place.heightMetres ?? 0, tall = FIGURE_HEIGHT_METRES[name] ?? 1;
    const foot = proj.project([x0(o), y, z0(o)]), top = proj.project([x0(o), y + tall, z0(o)]);
    const share = foot && top ? Math.hypot(foot.x - top.x, foot.y - top.y) / proj.H : 0;
    if (share < LEGIBLE_SHARE_PER_METRE * tall) fail(`${name} stands ${(100 * share).toFixed(1)}% of the frame's height at story ${world.seconds}, too small to read (at least ${(100 * LEGIBLE_SHARE_PER_METRE * tall).toFixed(1)}%)`);
  }
}
const x0 = (o) => o.place.point[0], z0 = (o) => o.place.point[1];

