// Every dimension of the house and its lot, in one place. Everything else
// (the rooms, the walls and their openings, the front's windows and doors,
// the lot and its hedges, where the truck parks, where the actors stand,
// the camera's aim) is derived from DIMENSIONS by plan(). To try a size,
// change a number here.
//
// Metres; x east, z north, y up. The street runs east-west; the lot is
// north of it. Read west to east, the house is one rectangle under one
// gable roof: an attached garage (its own lower roof), then a wing with the
// bedroom at the front, the bathroom behind it and the kitchen at the back,
// then the hall with the front door, then the living room. The bedroom,
// the bathroom and the basement stairs each have a door off the hall. One storey, high ceilings, a basement under
// it (its stairs behind a door at the hall's north end), an attic we never see.

export const DIMENSIONS = {
  kerb: 5.6,                 // the pavement's north edge; the lawn runs from here
  front: 16,                 // the house's front wall
  depth: 10,                 // front wall to back wall
  ceiling: 3.0,              // high ceilings
  roofRise: 3.2,             // eaves to ridge (the ridge runs east-west)
  garage: { x0: 2.6, width: 3.6, depth: 6.5, wallHeight: 2.7, roofRise: 1.4, doorWidth: 2.8, doorHeight: 2.2 },
  wing: { width: 5.0, kitchenDepth: 5.0, bathDepth: 1.6, windowWidth: 1.6 },
  innerDoor: { width: 0.8, height: 2.1 },
  hall: { width: 2.0 },
  living: { width: 5.6, windowWidth: 1.6, windowFromWest: 0.9 },
  frontDoor: { width: 1.0, height: 2.2, swingDegrees: 95 },
  window: { sill: 0.9, height: 1.4 },
  yard: { west: 1.6, east: 2.6, hedgeWidth: 0.9, hedgeHeight: 1.3, hedgeBack: 8 },
  truck: { gapToGarage: 1.0, lane: 2.0, turnRadius: 3.5 },
};

export function plan(D = DIMENSIONS) {
  const F = D.front, B = D.front + D.depth;
  // West to east along the front.
  const garage = { x0: D.garage.x0, x1: D.garage.x0 + D.garage.width, z0: F, z1: F + D.garage.depth };
  const wing = { x0: garage.x1, x1: garage.x1 + D.wing.width };
  const hall = { x0: wing.x1, x1: wing.x1 + D.hall.width, z0: F, z1: B };
  const living = { x0: hall.x1, x1: hall.x1 + D.living.width, z0: F, z1: B };
  const house = { x0: wing.x0, x1: living.x1, z0: F, z1: B };
  const kitchen = { x0: wing.x0, x1: wing.x1, z0: B - D.wing.kitchenDepth, z1: B };
  const bathroom = { x0: wing.x0, x1: wing.x1, z0: B - D.wing.kitchenDepth - D.wing.bathDepth, z1: B - D.wing.kitchenDepth };
  const bedroom = { x0: wing.x0, x1: wing.x1, z0: F, z1: bathroom.z0 };
  const eaves = D.ceiling + 0.3;

  // The lot: hedges west and east, back past the garage.
  const hedgeW = { x0: garage.x0 - D.yard.west - D.yard.hedgeWidth, x1: garage.x0 - D.yard.west };
  const hedgeE = { x0: house.x1 + D.yard.east, x1: house.x1 + D.yard.east + D.yard.hedgeWidth };
  const hedges = [hedgeW, hedgeE].map((h) => ({ ...h, z0: D.kerb, z1: F + D.yard.hedgeBack, height: D.yard.hedgeHeight }));
  const driveway = { x0: garage.x0, x1: garage.x1, z0: D.kerb, z1: F };

  // The front door, centred in the hall; hinged on its west jamb, it swings in.
  const door = { a: hall.x0 + (D.hall.width - D.frontDoor.width) / 2, z: F, width: D.frontDoor.width, height: D.frontDoor.height };
  door.b = door.a + door.width;
  door.mid = (door.a + door.b) / 2;
  door.hinge = [door.a, F];
  door.stopRadians = (D.frontDoor.swingDegrees * Math.PI) / 180;

  // Windows in the front wall: the bedroom's, centred; the living room's,
  // near the door, with the cat's sill inside it.
  const win = (x0, w) => ({ x0, x1: x0 + w, y0: D.window.sill, y1: D.window.sill + D.window.height });
  const windows = [
    win(wing.x0 + (D.wing.width - D.wing.windowWidth) / 2, D.wing.windowWidth),
    win(living.x0 + D.living.windowFromWest, D.living.windowWidth),
  ];
  const sillWindow = windows[1];
  const sill = { x0: sillWindow.x0, x1: sillWindow.x1, z0: F, z1: F + 0.45, y: D.window.sill };
  const garageDoor = { a: garage.x0 + (D.garage.width - D.garage.doorWidth) / 2, height: D.garage.doorHeight };
  garageDoor.b = garageDoor.a + D.garage.doorWidth;

  // Openings between rooms (walls along x have `x`, along z have `z`; a, b span the wall).
  const openings = {
    front: { name: "front doorway", z: F, a: door.a, b: door.b },
    arch: { name: "arch", x: hall.x1, a: F + 0.6, b: F + 3.0 },
    kitchen: { name: "kitchen doorway", x: hall.x0, a: kitchen.z0 + 1.6, b: kitchen.z0 + 2.6 },
  };
  // The inside doors, shut unless a scene opens one: in the hall's west
  // wall to the bedroom and the bathroom, and at its north end to the
  // basement stairs.
  const iw = D.innerDoor.width;
  const doors = {
    bedroom: { x: hall.x0, a: bedroom.z1 - 0.3 - iw, b: bedroom.z1 - 0.3, height: D.innerDoor.height },
    bathroom: { x: hall.x0, a: (bathroom.z0 + bathroom.z1 - iw) / 2, b: (bathroom.z0 + bathroom.z1 + iw) / 2, height: D.innerDoor.height },
    basement: { z: B, a: (hall.x0 + hall.x1 - iw) / 2, b: (hall.x0 + hall.x1 + iw) / 2, height: D.innerDoor.height },
  };
  // Walls, each with its gaps; the front doorway's gap is open only while the door is.
  const walls = [
    { z: F, a: house.x0, b: house.x1, gaps: [], door: [door.a, door.b] },
    { z: B, a: house.x0, b: house.x1, gaps: [] },
    { x: house.x1, a: F, b: B, gaps: [] },
    { x: garage.x0, a: F, b: garage.z1, gaps: [] },
    { z: F, a: garage.x0, b: garage.x1, gaps: [] },                 // the garage door, shut
    { z: garage.z1, a: garage.x0, b: garage.x1, gaps: [] },
    { x: garage.x1, a: F, b: garage.z1, gaps: [] },
    { x: house.x0, a: garage.z1, b: B, gaps: [] },
    { x: hall.x0, a: F, b: B, gaps: [[openings.kitchen.a, openings.kitchen.b]] },
    { x: hall.x1, a: F, b: B, gaps: [[openings.arch.a, openings.arch.b]] },
    { z: kitchen.z0, a: wing.x0, b: wing.x1, gaps: [] },
    { z: bathroom.z0, a: wing.x0, b: wing.x1, gaps: [] },
  ];

  // The truck parks nose north on the driveway, a metre short of the garage
  // door. Its wheel (the driver's end) is 1.0 m ahead of its middle and
  // 1.2 m behind its front bumper; the bed runs 3.2 m back from the wheel.
  const truckX = (garage.x0 + garage.x1) / 2;
  const park = [truckX, F - D.truck.gapToGarage - 1.2];
  const rear = park[1] - 3.2;
  const tipZ = park[1] - 2.25 - 1.2;                     // the tree's tip, a little past the tailgate (props/tree.mjs)
  const doorstep = [door.mid, F - 0.7];
  const tailgate = [truckX, tipZ - 0.45];                 // his hands (0.45 ahead) at the tip
  const k = 0.5, halfway = [tailgate[0] + (doorstep[0] - tailgate[0]) * k + 1.0, tailgate[1] + (doorstep[1] - tailgate[1]) * k];

  const spots = {
    seat: [truckX - 0.45, park[1] - 0.2],
    "cab door": [truckX - 1.35, park[1] - 0.2],
    "truck west rear": [truckX - 1.35, rear - 1.0],
    "truck rear": [truckX, rear - 1.1],
    tailgate,
    halfway,
    doorstep,
    "inside the doorway": [door.mid - 0.05, F + 0.3],
    // She opens the door from just behind its knob, stepping back as she
    // pulls, to where the swinging door clears her and she is seen in the
    // doorway, watching the dog go out.
    "at the door": [door.b - 0.2, F + 0.75],
    watching: [door.b - 0.2, F + 1.05],
    // The dog waits on the hinge side, clear of her and of the swing.
    "dog waits": [hall.x0 + 0.35, F + 1.9],
    "hall south": [door.mid + 0.15, F + 2.2],
    "dog's bed": [door.mid + 0.45, F + 3.2],
    "hall north": [door.mid, openings.kitchen.a - 1.0],
    "kitchen doorway, hall side": [hall.x0 + 0.6, (openings.kitchen.a + openings.kitchen.b) / 2],
    "kitchen doorway, kitchen side": [hall.x0 - 0.5, (openings.kitchen.a + openings.kitchen.b) / 2],
    "by the oven": [wing.x0 + 2.4, B - 1.7],
    sill: [(sill.x0 + sill.x1) / 2, F + 0.25],
  };
  const edges = [
    ["seat", "cab door"], ["cab door", "truck west rear"], ["truck west rear", "truck rear"], ["truck rear", "tailgate"],
    ["by the oven", "kitchen doorway, kitchen side"], ["kitchen doorway, kitchen side", "kitchen doorway, hall side"],
    ["kitchen doorway, hall side", "hall north"], ["hall north", "hall south"], ["hall south", "at the door"],
    ["at the door", "watching"], ["watching", "hall south"],
    ["dog's bed", "hall south"], ["dog's bed", "dog waits"], ["hall south", "dog waits"],
    ["dog waits", "inside the doorway"], ["inside the doorway", "doorstep"],
  ];

  // Rooms, for "where is this": outside first by area, then inside.
  const rooms = {
    street: { x0: -40, x1: 60, z0: -4, z1: D.kerb },
    driveway: { x0: hedgeW.x1, x1: garage.x1, z0: D.kerb, z1: F },
    lawn: { x0: garage.x1, x1: hedgeE.x0, z0: D.kerb, z1: F },
    garage, bedroom, bathroom, kitchen, hall, "living room": living,
  };

  // The truck's way in: east to west along the street's north lane, a
  // right turn into the driveway, and up it to where it parks.
  const lane = D.truck.lane, R = D.truck.turnRadius, drive = [];
  for (let x = 40; x > truckX + R; x -= 0.25) drive.push([x, lane]);
  for (let a = 0; a <= Math.PI / 2 + 1e-9; a += 0.25 / R) drive.push([truckX + R - R * Math.sin(a), lane + R - R * Math.cos(a)]);
  for (let z = lane + R + 0.25; z <= park[1] + 1e-9; z += 0.25) drive.push([truckX, z]);

  // The establishing wide: from across the street, aimed at the lot's middle.
  const lotMid = (hedgeW.x0 + hedgeE.x1) / 2;
  const camera = { position: [lotMid - 1.5, 5.6, -15.8], aim: [lotMid, 1.9, F - 2], fovDegrees: 48 };

  return { D, F, B, eaves, garage, wing, hall, living, house, kitchen, bathroom, bedroom, doors, hedges, driveway, door, windows, sill, garageDoor,
    openings, walls, park, drive, spots, edges, rooms, camera };
}

export const PLAN = plan();
