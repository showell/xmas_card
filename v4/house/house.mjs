// The house: a one-storey ranch under one gable roof (an attic we never
// see), composed of its rooms. Read west to east: the garage, attached under
// its own lower roof; the wing, with the bedroom at the front, the bathroom
// behind it and the kitchen at the back; the hall, the main corridor, with
// the front door; and the living room. Each room is its own module, with its
// own sizes; this composite places them, and owns what lies between them:
// the walls, the openings, and the walks from spot to spot. Metres; x east,
// z north, y up; the front wall faces south.
//
//   SIZE                         the house's own sizes (depth, ceiling, roof rise, wing width, inner doors)
//   place(x0, F) -> house        every room's box, the door, windows, sill, walls, openings, inner doors,
//                                walks (`edges`), named spots, the living room's furniture, what hangs
//                                on its walls (`hangings`) and the kitchen's fixtures; world/plan.mjs calls it
//   draw(prims, cam, house, { doorAngle, inside, throughWindow }) -> doorway   the house seen
//                                from outside; its doorway comes back as an object for the
//                                cover order (front_door.mjs draw)

import * as garage from "./garage.mjs";
import * as bedroom from "./bedroom.mjs";
import * as bathroom from "./bathroom.mjs";
import * as kitchen from "./kitchen.mjs";
import * as hall from "./hall.mjs";
import * as frontDoor from "./front_door.mjs";
import * as livingRoom from "./living_room.mjs";
import { paintSeenFrom } from "./furnishings.mjs";
import * as windows from "./windows.mjs";
import * as roof from "./roof.mjs";
import * as lights from "./lights.mjs";
import { wallTiles } from "../draw/wall_tiles.mjs";
import { WALL } from "./palette.mjs";

export const SIZE = {
  depth: 10,                 // front wall to back wall
  ceiling: 3.0,              // floor to ceiling; the tree must be shorter
  roofRise: 3.2,             // eaves to ridge (the ridge runs east-west)
  wingWidth: 4.0,            // the bedroom, the bathroom and the kitchen
  innerDoor: { width: 0.8, height: 2.1 },
};

// The house with the garage's west wall at x0 and its front wall at F.
export function place(x0, F) {
  const B = F + SIZE.depth;
  const g = garage.place(x0, F);
  const wing = { x0: g.box.x1, x1: g.box.x1 + SIZE.wingWidth };
  const hallBox = { x0: wing.x1, x1: wing.x1 + hall.SIZE.width, z0: F, z1: B };
  const living = livingRoom.place({ x0: hallBox.x1, x1: hallBox.x1 + livingRoom.SIZE.width, z0: F, z1: B });
  const box = { x0: wing.x0, x1: living.box.x1, z0: F, z1: B };
  const kit = kitchen.place(wing, B);
  const bath = bathroom.place(wing, kit.box.z0, SIZE.innerDoor);
  const bed = bedroom.place({ x0: wing.x0, x1: wing.x1, z0: F, z1: bath.box.z0 }, SIZE.wingWidth, SIZE.innerDoor);
  const fd = frontDoor.place(hallBox, hall.SIZE.width, F);
  const h = hall.place(hallBox, fd.door, kit.doorway);

  const openings = { front: fd.opening, arch: living.arch, kitchen: kit.doorway };
  // The inside doors, shut unless a scene opens one: in the hall's west
  // wall, to the bedroom and the bathroom.
  const doors = { bedroom: bed.door, bathroom: bath.door };
  // Walls, each with its gaps; the front doorway's gap is open only while the door is.
  const walls = [
    { z: F, a: box.x0, b: box.x1, gaps: [], door: [fd.door.a, fd.door.b] },
    { z: B, a: box.x0, b: box.x1, gaps: [] },
    { x: box.x1, a: F, b: B, gaps: [] },
    ...g.walls,
    { x: box.x0, a: g.box.z1, b: B, gaps: [] },
    { x: hallBox.x0, a: F, b: B, gaps: [[kit.doorway.a, kit.doorway.b]] },
    { x: hallBox.x1, a: F, b: B, gaps: [[living.arch.a, living.arch.b]] },
    { z: kit.box.z0, a: wing.x0, b: wing.x1, gaps: [] },
    { z: bath.box.z0, a: wing.x0, b: wing.x1, gaps: [] },
  ];
  // Inside, the walks between spots: from the oven to the front door, and the dog's.
  const edges = [
    ["by the oven", "kitchen doorway, kitchen side"], ["kitchen doorway, kitchen side", "kitchen doorway, hall side"],
    ["kitchen doorway, hall side", "hall north"], ["hall north", "hall south"], ["hall south", "at the door"], ["at the door", "out on the step"],

    ["dog waits", "arch, front end"], ["arch, front end", "inside the doorway"], ["inside the doorway", "doorstep"],
  ];
  return {
    F, B, eaves: SIZE.ceiling + 0.3, box, wing,
    garage: g, bedroom: bed.box, bathroom: bath.box, kitchen: kit.box, hall: hallBox, living: living.box,
    door: fd.door, windows: [bed.window, living.window], backWindows: [living.backWindow], sill: living.sill, furniture: living.furniture.pieces, hangings: living.furniture.hangings, fixtures: kit.fixtures,
    openings, doors, walls, edges,
    spots: { ...fd.spots, ...h.spots, ...kit.spots, ...living.spots },
    rooms: { garage: g.box, bedroom: bed.box, bathroom: bath.box, kitchen: kit.box, hall: hallBox, "living room": living.box },
  };
}

// The house from outside: its front wall with holes for the door and the
// windows, the roof, the windows, the garage, the doorway and the lights.
// `doorAngle` is the front door's swing in radians (0 shut); `inside` is the
// painter's items for the figures just inside the doorway;
// `throughWindow(ctx)` draws whoever is seen through the living room's
// window, below its shade. It returns the doorway, an object for the cover
// order with whoever is outdoors.
export function draw(prims, cam, h, { doorAngle, inside, throughWindow }) {
  const d = h.door;
  const holes = [{ x0: d.a, x1: d.b, y0: 0, y1: d.height }, ...h.windows];
  wallTiles(prims, cam, { z: h.F, x0: h.box.x0, x1: h.box.x1, y1: h.eaves, normal: [0, 0, -1], fill: WALL, holes });
  roof.draw(prims, cam, { x0: h.box.x0, x1: h.box.x1, z0: h.box.z0, z1: h.box.z1, eaves: h.eaves, rise: SIZE.roofRise, wall: WALL });
  windows.draw(prims, cam, h.windows[0], h.F - 0.02);
  // Through the living room's window, below its shade: the room, its furniture (as scene entering-house has it), and the cat.
  windows.draw(prims, cam, h.windows[1], h.F - 0.02, { room: { ...h.living, ceiling: SIZE.ceiling }, inside: (ctx) => { paintSeenFrom(ctx, cam, [...h.furniture, ...h.hangings]); throughWindow?.(ctx); } });
  garage.draw(prims, cam, h.garage);
  const doorway = frontDoor.draw(prims, cam, d, doorAngle, inside);
  lights.draw(prims, cam, h.box, h.eaves, h.F);
  return doorway;
}
