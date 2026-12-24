// The holiday photo on the living room's west wall (furniture/photo.mjs, placed by
// house/furnishings.mjs): its invariants, in the director's words (Steve 12-24).
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN } from "../world/plan.mjs";
import { KINDS } from "../house/furnishings.mjs";
import { slabs, THICK } from "../house/slabs.mjs";
import { apart } from "../world/boxes.mjs";
import { project } from "../crew/projection.mjs";
import { rig } from "../world/robot_rig.mjs";
import { PHYSIQUE, STANDING_HIP } from "../actors/husband/lifting_body.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { blocks, pictureAt, paint } from "../furniture/photo.mjs";

const L = PLAN.living, photo = PLAN.hangings.find((p) => p.kind === "photo");
const [frame] = blocks(photo), pts = frame.solid.pts;
const span = (k) => Math.max(...pts.map((q) => q[k])) - Math.min(...pts.map((q) => q[k]));
// His torso as his rig draws it: its height and its width, metres.
const torso = rig({ x: 0, z: 0, heading: 0 }, { physique: PHYSIQUE, hip: STANDING_HIP }, SCALE).torso;
const TORSO = [(torso.height * SCALE) / 100, (PHYSIQUE.width * SCALE) / 100];
// The west wall's face, into the room.
const FACE = L.x0 + THICK / 2;
const grid = [0, 0.25, 0.5, 0.75, 1].flatMap((a) => [0, 0.25, 0.5, 0.75, 1].map((b) => [a, b]));

test("Steve: \"The photo will be on the west wall of the living room... roughly the dimensions of the husband's torso, but landscape\", then \"about 2.5x bigger in both dimensions ... about halfway between the door and the back wall ... roughly 1.9m above the ground\": hung flat on the west wall, halfway from the arch to the back wall, 2.5 times his torso, wider than tall, the picture in the wall's plane", () => {
  assert.ok(photo, "no photo hangs in the living room");
  // On the west wall: its back just clear of the wall's face, flat against it, between the arch and the back corner.
  const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[2]);
  assert.ok(Math.min(...xs) > FACE && Math.min(...xs) - FACE < 0.02, "it doesn't hang against the west wall's face");
  assert.ok(Math.max(...xs) - Math.min(...xs) < 0.05, "it stands out from the wall: a photo hangs flat");
  assert.ok(Math.min(...zs) > PLAN.openings.arch.b && Math.max(...zs) < L.z1 - THICK / 2, "it isn't on the west wall between the arch and the back corner");
  for (const s of slabs(PLAN)) assert.ok(apart(frame.solid, s.solid), `it passes into ${s.name}`);
  for (const p of PLAN.furniture.filter((q) => KINDS[q.kind].blocks)) for (const b of KINDS[p.kind].blocks(p)) assert.ok(apart(frame.solid, b.solid), `it passes into the ${p.name}`);
  // (Halfway, within a tenth of a metre, from the arch's north end to the back wall.)
  const middle = (Math.min(...zs) + Math.max(...zs)) / 2, half = (PLAN.openings.arch.b + L.z1) / 2;
  assert.ok(Math.abs(middle - half) < 0.1, `its middle is at z ${middle.toFixed(2)}, halfway is ${half.toFixed(2)}`);
  // Landscape, and about 2.5 times his torso: its long side 2.5 times his torso's longer, its short side its shorter (15%).
  const across = span(2), tall = span(1);
  assert.ok(across > tall, "it isn't landscape");
  assert.ok(Math.abs(across / (2.5 * Math.max(...TORSO)) - 1) < 0.15 && Math.abs(tall / (2.5 * Math.min(...TORSO)) - 1) < 0.15, `${across.toFixed(2)} by ${tall.toFixed(2)} m isn't about 2.5 times his torso, ${TORSO.map((v) => v.toFixed(2)).join(" by ")} m`);
  // Its middle roughly 1.9 m up (1.8 to 2.0 m).
  const mid = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  assert.ok(mid > 1.8 && mid < 2.0, `its middle is ${mid.toFixed(2)} m up`);
  // The picture in the wall's plane: every point of it on the frame's front face, inside the frame.
  const at = pictureAt(photo), front = Math.max(...xs);
  for (const [a, b] of grid) {
    const q = at(a, b);
    assert.ok(Math.abs(q[0] - front) < 1e-9, `the picture's point ${a}, ${b} is off the frame's face`);
    assert.ok(q[1] > Math.min(...pts.map((p) => p[1])) && q[1] < Math.max(...pts.map((p) => p[1])) && q[2] > Math.min(...zs) && q[2] < Math.max(...zs), `the picture's point ${a}, ${b} is outside the frame`);
  }
});

// A canvas that only counts what is filled.
const counting = () => { const c = { fills: 0 }; for (const m of ["beginPath", "moveTo", "lineTo", "closePath", "stroke", "save", "restore", "arc"]) c[m] = () => {}; c.fill = () => { c.fills++; }; return c; };

test("Steve: \"The photo should obviously project the right way for any camera angle\": from anywhere in the room before it, its left is on the left and its top on top; from behind the wall, no picture", () => {
  const at = pictureAt(photo), mid = at(0.5, 0.5);
  for (const [dx, dz, dy] of [[1, 0, 0], [2, -1.5, 0.4], [2, 1.5, -0.4], [4, -3, 0.5], [4, 1.8, -0.8], [0.6, 0.4, 0]]) {
    const cam = project({ position: [mid[0] + dx, mid[1] + dy, mid[2] + dz], aim: mid, fovDegrees: 50 }, 1600, 900);
    const [o, a, b] = [at(0, 0), at(1, 0), at(0, 1)].map(cam.project);
    assert.ok(a.x > o.x && b.y < o.y, `seen from ${dx}, ${dy}, ${dz} off it, the picture is mirrored or upside down`);
    const ctx = counting(); paint(ctx, cam, photo);
    assert.ok(ctx.fills > 20, "seen from before it, the picture isn't painted");
  }
  // From the hall, behind the wall: its frame's faces at most, never the picture.
  const cam = project({ position: [L.x0 - 1.2, 1.6, mid[2] + 0.5], aim: [L.x0 + 2, 1.5, mid[2]], fovDegrees: 50 }, 1600, 900);
  const ctx = counting(); paint(ctx, cam, photo);
  assert.ok(ctx.fills <= 3, "seen from behind, the picture is painted");
});
