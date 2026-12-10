# Porting scenes 2 to 6 into the world: a handoff

Scene 1 (the truck, the netting, the doorway, the penny drop, the re-bag)
is drawn in one 3D world, and so is the inside of the house (`indoors.js`).
The old side-on drawings are gone. This note says how the world works and
what to watch for in the scenes still to come.

## The world (`world.js`)

- **One model, as data.** Metres: x east, y up, z north. The street runs
  east-west; his house is on the north side (garage, driveway, lawn, front
  path, the front door at x 12.6 on the facade at z 16); hedges on both
  property lines; neighbours on both sides of the street; the truck is a
  rigid body (`truckPose(story)`) parked nose first in the driveway. The map
  at the top of `world.js` and the M key (or `?map`) show it all.
- **Cameras are data** in `script.js` (`CARD.shots`): a start second, `pos`,
  `at`, `fov`. An optional `camTo` eases the camera's fields over the shot
  (arrays too), for a push-in. A shot with `view: "side"` uses the old
  side-on drawing (only after the cut, now).
- **One painter, two layers.** `World.render` draws the sky and the flat
  ground, then the buildings' layer (houses, garage, hedges, firs, the
  doorway's inside and frame, any part of the tree that is inside), then
  everything in front (truck, step, him, the tree, the netting), each layer
  far to near. The action is always in front of the house fronts, so a wall
  never paints over it. Big faces are split (walls in metre squares) so
  figures sort against the right part. Use bias (`face(..., bias)`) for
  things stuck on a wall (windows, the door frame), never per-shot hacks.
- **The tree has volume** (`World.treeFigures`): tiers of a cone, each the
  outline of its two rims as seen; netting pulls covered tiers tight, `open`
  springs the rest. At the door, tiers that don't fit the opening bunch back
  along the trunk; the part through the doorway is its own figure inside.
  It sorts as one figure (pass `depth`), just behind him, so he's always on
  one side of it.

## The inside (`world.js`, `World.INSIDE`)

- **Rooms as data.** The ground floor of his house: rooms that tile its
  footprint (the hall, the living room, the kitchen, the study), each a
  box of walls `CEIL` (2.6 m) high; openings between them (the front door,
  the arch, the kitchen door); windows and the study's shut door painted on
  the walls; rugs; furniture, each piece a few boxes; the tree's spot. The
  plan is drawn at the top of the INSIDE data, and the map (M) shows it in
  any inside shot.
- **An inside shot** is one whose camera is in a room below the ceiling,
  or one marked `cutaway: true` (the roof and upstairs off, a doll's house
  from above). His house's outside is not drawn in either.
- **The painter goes room by room.** A room is convex, so its own walls
  never hide each other: each room is its ceiling, floor and walls (the
  room side only), then its furniture and figures far to near. Rooms go far
  to near, the camera's own room last, so a room seen through an opening
  is painted first and the wall round the opening over it. Outdoors beyond
  the house is painted before the rooms (it shows through the front door
  and round a cutaway), outdoors nearer than the house after them.
- **A figure says where it is**: a prim's `at`, a world point, puts it in
  the room that holds that point (or outdoors); one without `at` goes in
  the camera's room. A figure in a doorway belongs to one room or the
  other, so keep him short of the opening's plane when the wall beside it
  is in view.
- No snow falls in an inside shot.

## Indoors (`indoors.js`)

- **Actors on the floor plan.** Everyone indoors is a point on the floor,
  the way he faces, and a pixel x that grows with how far he has walked
  (`actor`, `walk`, `pathWalk`, `stand`), drawn flat like scene 1. A world
  point he reaches for goes into his plane's pixels with `toPx`.
- **Moves are code per phase**, timed by CARD.indoors; the tree (`onTree`,
  the ornaments `ORN`), the pets (Pets drawn flat), the kitchen things.
- **A split screen** is a shot with `panes`: each pane a camera and a rect
  (easing from `rect` to `rectTo` over `rectFor`), painted into its own
  canvas; `under` is a shot painted beneath (the cutaway the panes slide
  in over). Box in a box is a full pane and a small one.

## The story in the world (`scene1.js`)

- **Moves are written side on**, in pixels along a story line (100 to the
  metre, y up from `GROUND`), by `Scene1.moment(t)` and keyframes (the
  unwrapping). `Scene1.at(t)` fades out jumps at move boundaries.
- **Lines lay the moves into the world**: `Scene1.lines.driveway` (south
  down the truck) until he turns with the bundle, then `toDoor`, two legs:
  across the lawn to a point 3.5 m out from the door (pixel 1550), then
  straight at it (pixel 1900). `dirAt(px)` says which way the line runs.
- **His own line** (`robotLine`) is the story's line moved aside where he
  isn't on it: by the truck's side, behind the bundle with the shears,
  east of the stuck tree after the fling, west of it for the re-bag. Move
  him with offsets here, never by editing the story's pixels.
- **He is a flat figure** drawn through `World.stageTransform`: the plane's
  own perspective at his point, kept at least 0.6 as wide as tall when seen
  edge on. `faceDir` (a world direction) overrides which way he faces on
  screen: use it for eyelines (he looks at the netting, at the tree).
- **Robot looks**: moods `calm`, `strain`, `cross`, `puzzled`, `aha`,
  `glum`; `smile`, `blink`, `droop`, `palm`, `thumb`, `bang`. Lying flat,
  `Robot.lyingLift` rests him on the ground whatever the tilt.

## The cut and the tools

- `CARD.cut` ends the timeline (now 53.4 s, him bagged like a log), holds
  the frame, then the card. `tools/cutcheck.mjs` fails if the shot at
  `cut.end` isn't a world shot. Keep it passing when you move the cut.
- `tools/frames.mjs <card> <out> name:second...` renders frames (a name
  with "map" turns the map on). Name each round's frames afresh: the
  browser caches images by path, so reused names show old frames in
  contact sheets.
- `tools/sheet.mjs <frames> <out> <prefix> <names...>` makes 2x2 contact
  sheets; `tools/pops.mjs` reports frame-to-frame jumps and foot slides.

## Pitfalls we hit

- A shot that crosses the line flips him on screen; keep the cameras of a
  sequence on one side of his line (the map shows them).
- A cut at the exact second a phase starts shows that phase's first frame:
  put `cut.end` inside the beat you mean to hold.
- Retiming cascades: scene 2's times (`CARD.scene2`), scene 3's shift
  (`scene3Shift`) and the beat table all move with scene 1's end; and
  `script.md`'s times follow `script.js`.
- Depth by centroid alone fails for long or large things: split them, sort
  the tree by his depth, give stuck-on details a bias.
- A facing flip between moves pops: narrow him (`turn`) through it.
