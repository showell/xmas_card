// His plans for the tree are worked with the truck at the origin facing
// north (x east, z north, y up; pull_plan.mjs); this places them where the
// truck is parked, and brings a place in the world into the plans' frame.
//
//   parkedFrame(park) -> { point, flat, tree, toPlans }   park: { x, z, heading }
//     point([x, y, z]) -> [x, y, z]   a point of the plans' frame, in the world
//     flat([x, z]) -> [x, y, z]       the same, on the ground
//     tree(tr) -> tree                a tree of the plans' frame, in the world (its butt in
//                                     the bed, as the plans have it till the drag)
//     toPlans([x, z]) -> [x, z]       a place in the world, in the plans' frame

export function parkedFrame(park) {
  const c = Math.cos(park.heading), sn = Math.sin(park.heading);
  const point = ([x, y, z]) => [park.x + x * c + z * sn, y, park.z - x * sn + z * c];
  const flat = ([x, z]) => point([x, 0, z]);
  const tree = (tr) => { const [x, y, z] = point([tr.x, tr.y, tr.z]); return { ...tr, x, y, z, heading: tr.heading + park.heading, inBed: true, held: null, grip: null, vy: 0, resting: true }; };
  const toPlans = ([x, z]) => { const dx = x - park.x, dz = z - park.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
  return { point, flat, tree, toPlans };
}
