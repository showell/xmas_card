// The story's constraints on the world, as invariants. Every size and place
// is chosen to satisfy these; change a size and these say whether the story
// still holds. They check the plan, not any picture: the shades and the
// cat's sill; the tree taller than the front door and shorter than the
// ceiling; the husband big but through the door; the tree's centre of
// gravity toward its butt; the truck parked about 7 m from the doorstep, wholly on the
// driveway, the tree set down halfway on the lawn; one storey; every room
// reached from the hall; a walk from the oven to the door; the hedges; and
// the establishing wide holding the house, the driveway and the action.
// Metres.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN } from "../world/plan.mjs";
import { roomAt, walkBetween } from "../world/places.mjs";
import { dist } from "../world/ground.mjs";
import * as house from "../house/house.mjs";
import { OPENING_HEIGHT } from "../house/slabs.mjs";
import * as truck from "../props/truck.mjs";
import { LENGTH, TREE_HALF, CG_FROM_BASE } from "../props/tree.mjs";
import { HEIGHT as HUSBAND_HEIGHT } from "../actors/husband.mjs";
import { WIDE as camera } from "../scenes/truck_arrival_marks.mjs";
import { project } from "../crew/projection.mjs";

const door = PLAN.door, ceiling = house.SIZE.ceiling;

test("the shades: the bedroom's is shut; the cat's sill is in the living room's window (its shade clears him: camera.test.mjs)", () => {
  const [bed, living] = PLAN.windows;
  assert.ok(bed.x1 < door.a && living.x0 > door.b, "the bedroom window is west of the door, the cat's east of it");
  assert.equal(bed.shade, 1);
  assert.ok(living.x0 <= PLAN.spots.sill[0] && PLAN.spots.sill[0] <= living.x1, "the cat's sill is in the living room's window");
});

test("the tree is taller than the front door and shorter than the ceiling", () => {
  assert.ok(LENGTH > door.height, `tree ${LENGTH} m, door ${door.height} m`);
  assert.ok(LENGTH < ceiling, `tree ${LENGTH} m, ceiling ${ceiling} m`);
});

test("the husband is big (to his antenna's tip, actors/husband/size.mjs), and still fits through the front door, the arch and the kitchen doorway (scene to-the-kitchen)", () => {
  assert.ok(HUSBAND_HEIGHT >= 2.0, `he is ${HUSBAND_HEIGHT} m`);
  assert.ok(HUSBAND_HEIGHT < door.height, `he is ${HUSBAND_HEIGHT} m, the door ${door.height} m`);
  for (const [way, h] of Object.entries(OPENING_HEIGHT)) assert.ok(HUSBAND_HEIGHT < h, `he is ${HUSBAND_HEIGHT} m, the ${way} ${h} m`);
});

test("the tree's centre of gravity is toward its butt (how it rides the bed, slides off it and drops: props/tree_in_bed, husband/slide_off_plan, props/tree_drops)", () => {
  assert.ok(CG_FROM_BASE > 0.25 * LENGTH && CG_FROM_BASE < TREE_HALF, `${CG_FROM_BASE} m from its base`);
});

test("the parked truck is about 7 m from the doorstep, and the tree is set down halfway, on the lawn", () => {
  const walk = dist(PLAN.park, PLAN.spots.doorstep);
  assert.ok(walk > 6 && walk < 8, `the truck is ${walk.toFixed(2)} m from the doorstep`);
  assert.equal(roomAt(PLAN.spots.halfway), "lawn");
});

test("the parked truck lies wholly on the driveway, short of the garage door", () => {
  const front = PLAN.park[1] + truck.SIZE.wheelToBumper, rear = PLAN.park[1] - truck.SIZE.wheelToTailgate;
  assert.ok(front < PLAN.garage.box.z0, "its bumper is short of the garage door");
  assert.ok(rear > PLAN.exterior.kerb, "its tailgate is off the sidewalk");
  assert.equal(roomAt(PLAN.park), "driveway");
});

test("one storey: every window and door fits under the eaves, and the garage door in the garage", () => {
  for (const w of PLAN.windows) assert.ok(w.y1 < PLAN.eaves);
  assert.ok(door.height < PLAN.eaves);
  const g = PLAN.garage;
  assert.ok(g.door.a > g.box.x0 && g.door.b < g.box.x1);
});

test("every room is reached from the hall: a door, a doorway or an arch on the hall's walls", () => {
  const hall = PLAN.hall, onHall = (o) => o.x === hall.x0 || o.x === hall.x1 || o.z === hall.z0;
  const ways = { bedroom: PLAN.doors.bedroom, bathroom: PLAN.doors.bathroom, kitchen: PLAN.openings.kitchen, "living room": PLAN.openings.arch };
  for (const [room, way] of Object.entries(ways)) {
    assert.ok(onHall(way), `${room}'s way in is on the hall`);
    const r = PLAN.rooms[room], [lo, hi] = way.x !== undefined ? [r.z0, r.z1] : [r.x0, r.x1];
    assert.ok(way.a >= lo && way.b <= hi, `${room}'s way in is in its own wall`);
  }
  assert.ok(onHall(PLAN.openings.front), "the front door opens into the hall");
});

test("she can walk from the oven to the front door", () => {
  assert.ok(walkBetween("by the oven", "at the door").length > 2);
});

test("the hedges stand on the ground, from the kerb back past the front of the house", () => {
  for (const h of PLAN.exterior.hedges) {
    assert.equal(h.z0, PLAN.exterior.kerb);
    assert.ok(h.z1 > PLAN.F);
    assert.ok(h.height > 0);
  }
});

test("the establishing wide holds the whole house, the driveway and all the action", () => {
  const lens = project(camera, 1600, 900), H = PLAN.house, top = PLAN.eaves + house.SIZE.roofRise;
  const corners = [[H.x0, 0, PLAN.F], [H.x1, 0, PLAN.F], [H.x0, top, (H.z0 + H.z1) / 2], [H.x1, top, (H.z0 + H.z1) / 2],
    [PLAN.garage.box.x0, 0, PLAN.exterior.kerb], [PLAN.garage.box.x1, 0, PLAN.exterior.kerb],
    ...["tailgate", "halfway", "doorstep"].map((s) => [PLAN.spots[s][0], 0, PLAN.spots[s][1]])];
  for (const c of corners) {
    const p = lens.project(c);
    assert.ok(p && p.x >= 0 && p.x <= 1600 && p.y >= 0 && p.y <= 900, `[${c.map((v) => v.toFixed(1))}] is out of frame`);
  }
});
