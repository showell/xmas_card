// The card's floor plan, cribbed from v1's world.js (x east, z north, metres):
// the street runs east-west; the house is north of it, x 6 to 20, z 16 to
// 26; the lawn lies between them, and the driveway west of the lawn, where
// the truck parks nose north. The front door is in the house's south face
// (x 12.1 to 13.1, 1.0 m wide); the hall runs north from it; the living room
// is east of the hall through a wide arch near the front, and runs longer
// north-south; the kitchen is west of the hall at the back, through its own
// door, so nothing in the living room is seen from the kitchen. The tree
// stands in the living room's north-east corner; the armchair stands 4 m
// west of it.
//
//   z 26 +-----------------+------+-------------------------+
//        | kitchen  [oven] |      |  living room   [tree]   |
//        |    [counter] door hall |  [armchair]             |
//   20.5 +-----------------+      |                 [shelf] |
//                          |      arch                      |
//   z 16 +--driveway-+-----+-door-+-------sill--------------+
//        |  [truck]  |           lawn                       |
//   z 5.6+--mouth----+--------------------------------------+
//        |                       street                     |
//   z -4 +--------------------------------------------------+
//       x 0.5      x 3.6       x 12.1 x 13.6              x 21.5
//
// Why the driveway is a room of its own: the world gives each of an actor's
// place states a room (physics.mjs placeRegion). The robot is on the street
// (driving in), in the cab (parked) and outdoors (on the lawn); three rooms
// let each state hold its whole room, so he may stand anywhere on the lawn.
//
// Heights (2.5D): the tree stand is 0.4 m, its branches above it; the
// treetop at 1.85 m is within his hands' 1.9 m reach for the star; the high
// hooks (1.3 to 1.65 m) are far above the dog's mouth (0.45 m) and within
// the cat's paw from his perch in the lower branches (1.2 m); the low hooks
// sit at 0.6 to 0.85 m, visibly low.

const HOOK_X = [18.1, 18.3, 18.5, 18.7];

// Each ornament's hooks: its first-pass hook, and its re-hang hook (high
// for the peeled seven, low for the four; machines.md 6.4 Rule D).
function ornamentMarks() {
  const marks = {};
  const firstPass = ["gold", "silver", "white", "pink", "green", "red", "purple", "blue"];
  firstPass.forEach((c, i) => { marks[`${c} first hook`] = [17.95 + 0.12 * i, 23.75, 1.0 + 0.06 * (i % 4)]; });
  const high = ["gold", "silver", "white", "green", "red", "purple", "blue"];
  high.forEach((c, i) => { marks[`${c} high hook`] = [18.15 + 0.08 * i, 23.85, 1.3 + 0.05 * i]; });
  ["orange", "teal", "bronze", "cream"].forEach((c, i) => { marks[`${c} low hook`] = [HOOK_X[i], 23.75, 0.6 + 0.08 * (i % 2)]; });
  marks["pink's last hook"] = [18.0, 23.8, 0.85];     // she hangs it low, at her reach (Q4)
  return marks;
}

export function floorPlan() {
  return {
    rooms: {
      "street": { x0: -20, x1: 25, z0: -4, z1: 5.6 },
      "driveway": { x0: 0.5, x1: 3.6, z0: 5.6, z1: 16 },
      "lawn": { x0: 3.6, x1: 21.5, z0: 5.6, z1: 16 },
      "hall": { x0: 11.6, x1: 13.6, z0: 16, z1: 26 },
      "living room": { x0: 13.6, x1: 20, z0: 16, z1: 26 },
      "kitchen": { x0: 6, x1: 11.6, z0: 20.5, z1: 26 },
    },
    openings: [
      { name: "the driveway's mouth", z: 5.6, a: 0.5, b: 3.6 },
      { name: "the driveway's side", x: 3.6, a: 5.6, b: 16 },
      { name: "the front doorway", z: 16, a: 12.1, b: 13.1, door: "front door" },   // 1.0 m: narrower than the opened tree
      { name: "the arch", x: 13.6, a: 16.6, b: 19.0 },
      { name: "the kitchen doorway", x: 11.6, a: 22.6, b: 23.6 },
    ],
    fixtures: {
      "front window sill": { room: "living room", x0: 14.0, x1: 15.4, z0: 16.0, z1: 16.45, heightMetres: 0.9 },
      "armchair": { room: "living room", x0: 13.8, x1: 14.7, z0: 23.6, z1: 24.8, heightMetres: 0.45 },
      "bookshelf": { room: "living room", x0: 19.62, x1: 20.0, z0: 17.6, z1: 18.9, heightMetres: 1.8 },
      "tree stand": { room: "living room", x0: 18.1, x1: 18.7, z0: 23.9, z1: 24.5, heightMetres: 0.4 },
      "counter": { room: "kitchen", x0: 8.7, x1: 11.0, z0: 25.35, z1: 26.0, heightMetres: 0.9 },
      "oven": { room: "kitchen", x0: 7.9, x1: 8.7, z0: 25.3, z1: 26.0, heightMetres: 0.92, door: "oven door" },
      "fridge": { room: "kitchen", x0: 6.0, x1: 6.75, z0: 21.0, z1: 21.8, heightMetres: 1.9, door: "fridge door" },
      "bone jar": { room: "kitchen", x0: 10.6, x1: 10.75, z0: 25.4, z1: 25.55, heightMetres: 1.0 },
    },
    // The cat perches on the tree's lower branches, as data: nothing flies.
    surfaces: {
      "the tree's lower branches": { room: "living room", x0: 17.9, x1: 18.9, z0: 23.7, z1: 24.7, heightMetres: 1.2 },
    },
    marks: {
      // The street, the driveway and the truck.
      "on the street": [17, -1.8],                 // where the truck comes from, east (v1 truckPose)
      "the turn in": [3.1, 1.2],                   // he angles across the street, so the bed (2.8 m behind) clears the far kerb as he turns in
      "the cab": [3.1, 13.6],                      // the driver's seat, parked
      "the parked truck": [3.1, 13.6, 0.9],        // the truck's own place: its wheel, at his hands' height
      "the cab door": [1.9, 13.6],                 // west of the cab, the driver's side
      "behind the truck": [1.9, 9.9],
      // The lawn.
      "by the tailgate": [3.8, 10.2],              // on the lawn, within reach of the bed
      "halfway": [8.0, 12.5],                      // where he sets the tree down, tired, halfway to the door
      "the tree on the lawn": [8.6, 13.0],         // the bagged tree, and later the bag and the rope where they fell
      "the scissors on the lawn": [8.2, 12.9],     // where he drops them; they stay
      "where the dog greets him": [9.0, 12.1],
      "the dog's watch": [9.9, 12.9],              // where his startle leaps him back to, and where he watches the doorway (near enough for the shoves' medium-wide)
      "the dog's way round": [12.0, 13.2],         // his bolt to the door, round south of the robot at the door
      "the doorstep": [12.6, 15.3],
      "beside the step": [13.4, 15.2],             // east of the doorway, round the tree
      "the push spot": [12.6, 14.0],               // he holds the tree's tip; its base meets the door line
      "the charge spot": [12.6, 10.8],             // 3.2 m back, where the charge starts: a run-up that reads
      "the tree's west side": [11.9, 15.0],        // where he looks along the jammed tree's branches
      "the tree at the door": [12.6, 14.9],        // the opened tree's middle, its base in the doorway
      "by the door": [11.9, 14.4],                 // where he re-bags it, west of the tree
      "the rope by the door": [11.6, 14.6],
      "hopped clear": [11.3, 13.6],                // where two stiff hops take him (he hops facing east, so he lies across the frame)
      "the bag off him": [11.0, 13.3],
      // The hall.
      "at the front door": [12.3, 16.5],           // the wife, inside, at the door
      "inside the front door": [12.9, 16.7],       // the dog before he goes out, and when he bolts in
      "just inside": [12.6, 16.6],                 // where he heels the door shut, arms full
      "the hall's middle": [12.6, 20.0],
      "by the kitchen door": [12.4, 23.1],         // the hall side of the kitchen doorway
      "the cat in the hall": [12.6, 18.6],
      // The living room.
      "on the sill": [14.7, 16.25, 0.9],
      "the floor by the armchair": [15.0, 23.3],
      "on the armchair": [14.25, 24.2, 0.45],
      "in the tree": [18.4, 24.2, 1.2],
      "the rug": [16.1, 22.5],
      "the dog's spot": [16.4, 21.6],
      "near the tree": [17.3, 23.2],
      "the tree set down": [16.6, 21.8],
      "in the stand": [18.4, 24.2, 0.4],
      "the treetop": [18.4, 24.2, 1.85],
      "the medium book on the shelf": [19.81, 18.0, 1.8],
      "the smaller book on the shelf": [19.81, 18.4, 1.8],
      "under the stand's west side": [18.0, 24.2],
      "under the stand's east side": [18.8, 24.2],
      "across the room": [17.0, 19.5],                 // the ornament box, toward the south wall, 4.9 m from the tree
      "beside the armchair": [13.95, 23.15],
      "next to the tree": [19.4, 23.3],
      "the tree's foot": [17.9, 23.4],
      "the pine needle on the tree": [18.4, 23.9, 1.25],
      "the bone by the dog": [17.1, 22.9],
      "the living-room floor by the tree": [16.8, 21.6],
      "by the lecture": [15.8, 22.0],
      ...ornamentMarks(),
      // The kitchen.
      "by the oven": [8.3, 24.6],
      "the kitchen's middle": [9.0, 23.0],
      "the mitts at hand": [9.0, 25.7, 0.9],
      "the mitts on the counter": [9.6, 25.7, 0.9],
      "the turkey on the counter": [10.2, 25.7, 0.9],
      "the cat's food's spot": [10.85, 25.75, 0.9],
      "the bone's spot": [10.9, 25.45, 0.9],
      "in the bone jar": [10.675, 25.475, 1.0],
    },
    // The street, the lawn and the house carry sound to each other only
    // through the front door; inside, the kitchen and the living room hear
    // each other (the call, the commotion, the clings) and the smell drifts
    // from the kitchen (5.1).
    soundReaches: {
      "kitchen": ["hall", "living room"],
      "living room": ["hall", "kitchen"],
      "hall": ["kitchen", "living room"],
    },
    smellReaches: { "kitchen": ["hall", "living room"] },
    outOfSight: [["living room", "kitchen"]],
  };
}
