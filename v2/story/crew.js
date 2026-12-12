// The crew (story-plan.md section 4): a real crew on the map, invisible.
// Each operator has one camera and stands at a named position; a shot is
// an operator at a position with an aim and a lens. Between positions an
// operator walks a set-up, only while not live, at 1.0 m/s on the story
// clock plus 3 s. The director sits in his chair throughout. All are real
// entities, so a later stinger can reveal them.
//
// Positions are [x, y, z] metres: y is the camera's height. An operator's
// body stands under it (engine/crew.js gives its box).
"use strict";

Story.crew = {
  positions: {
    "window": [6.0, 5.6, -15.8],            // the upstairs front window across the street
    "east lawn corner": [21.0, 1.35, 9.0],  // inside the east hedge, outside 1a's wide frame
    "lawn east": [15.83, 1.35, 7.35],        // the front yard east of the path
    "east lawn north": [21.0, 1.2, 12.0],   // inside the east hedge, outside 1a's wide frame
    "path east": [19.25, 1.3, 11.78],        // east of the front path, near the house
    // Indoors. Each indoor operator stays out of the others' frames: the
    // walls hide F, and D's frames keep their right edge west of G, who
    // stands against the east wall north of D.
    "corner": [19.5, 1.65, 16.3],           // the living room's south-east corner, south of the bookshelf: it sees the front window's sill and the tree's corner both
    "fireside": [19.75, 0.6, 19.2],          // between the bookshelf and the fireplace, south enough that the cat on the armchair stays west of everyone by the rug
    "kitchen corner": [11.1, 1.5, 21.0],    // the kitchen's south-east corner
    "sofa west": [15.2, 1.9, 16.4],         // the living room's south wall, west of the sofa: the ending's other angle (scene 8), out of D's frames
  },
  // Each operator: the rig, where they stand when the card starts, and
  // whether they work outdoors (the outdoor crew never goes indoors).
  operators: {
    A: { rig: "tripod", start: "window", outdoors: true },
    B: { rig: "handheld", start: "east lawn corner", outdoors: true },
    C: { rig: "handheld", start: "east lawn north", outdoors: true },
    D: { rig: "tripod", start: "corner", outdoors: false },
    G: { rig: "low rig", start: "fireside", outdoors: false },
    F: { rig: "tripod", start: "kitchen corner", outdoors: false },
  },
  // The director's chair: video village on the pavement, [x, y, z].
  chair: [17.5, 0, 4.9],
  // Set-ups: an operator's walk to a new position, leaving at an anchor
  // (an event or a mark, on the story clock), along `via` (floor points,
  // [x, z]) if a straight line would cross a hedge or a wall.
  setups: [
    { operator: "B", to: "lawn east", leaves: { with: "1.1", plus: 0.9 }, why: "B crosses the lawn just ahead of 1a's narrowing frame edge" },
    { operator: "C", to: "path east", leaves: { with: "1.1", plus: 1.0 }, why: "C moves up beside the path just ahead of 1a's narrowing frame edge" },
    { operator: "G", to: "sofa west", leaves: { with: "7.6", plus: 0.5 }, via: [[19.3, 19.4], [15.3, 17.2]], why: "G crosses the room in the skip of his walk to the armchair (7.6), so no frame of D's sees the walk" },
  ],
};
