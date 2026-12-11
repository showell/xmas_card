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

- **The house.** The front door opens on a hall that runs north through
  the house. The living room is east of it, through a wide arch by the
  front door: the tree's corner by the back window, the fireplace and the
  bookshelf on the east wall, the armchair (the cat's) against the hall
  wall, the dog's rug in the middle. The kitchen is west of the hall at the
  back, through its own door, so nothing in the living room can be seen
  from it. The study (front, west) stays shut.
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

- `CARD.cut` ends the timeline (a story second; see "Timing pass" for the
  movie's), holds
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
  the beat sheet (`node tools/beats.mjs`) follows by itself.
- Depth by centroid alone fails for long or large things: split them, sort
  the tree by his depth, give stuck-on details a bias.
- A facing flip between moves pops: narrow him (`turn`) through it.

## Timing pass

The rule: a first-time viewer needs about two full seconds on any story
element (a new character, a reveal, a reaction) before the camera moves
on. Below is every shot up to the cut at c675dd5, its story second, its
length on screen and the beat it shows. FLAG marks a shot under 2 s;
"early cut" marks a cut that lands before what it shows has read.

| start | length | shot | beat | flag |
|---|---|---|---|---|
| 0.0 | 5.0 | the neighbour's upstairs window | Home with the tree | |
| 5.0 | 3.7 | at the tailgate | Home / Easy carry | |
| 8.7 | 4.4 | across the lawn | Easy carry | |
| 13.1 | 1.9 | close on the unwrapping | the knot | FLAG |
| 15.0 | 1.2 | the snag, closer | netting on his fingers | FLAG, early cut |
| 16.2 | 1.5 | close on the unwrapping, again | the snag on his antenna | FLAG |
| 17.7 | 0.8 | the dog watches | the yard dog, introduced | FLAG, early cut |
| 18.5 | 1.8 | the scissors, closer | scissors that bend | FLAG |
| 20.3 | 3.6 | close on the unwrapping, last | shears, SNIP, sprung | |
| 23.9 | 0.85 | the dog bolts | the dog bolts indoors | FLAG, early cut |
| 24.75 | 0.95 | back on his feet, close | stars, he gets up | FLAG |
| 25.7 | 2.9 | the door revealed | the doorway | |
| 28.6 | 1.4 | at the door | the wide end jams | FLAG |
| 30.0 | 1.8 | the shoves, from the side | three shoves | FLAG |
| 31.8 | 0.8 | fuming, close | steam and a stomp | FLAG, early cut |
| 32.6 | 1.6 | at the door, wide again | the charge, the strain | FLAG |
| 34.2 | 1.5 | flung | flung off | FLAG |
| 35.7 | 0.7 | back on his feet | he gets up | FLAG |
| 36.4 | 0.5 | he turns to the netting | the penny drops: he looks | FLAG, early cut |
| 36.9 | 1.4 | the netting, over his shoulder | the netting on the lawn | FLAG, early cut |
| 38.3 | 1.1 | he looks at the stuck tree | the stuck tree | FLAG, early cut |
| 39.4 | 3.0 | the idea | the thought bubble | |
| 42.4 | 1.0 | aha (push-in) | 'aha!' | (one move with the next: 2.6) |
| 43.4 | 1.6 | hand to face, held | palm over his eye | |
| 45.0 | 0.8 | scooping up the netting | he scoops it up | FLAG |
| 45.8 | 6.4 | re-bagging, side on | Re-bagging | |
| 52.2 | 3.7 | bagged, close | bagged, over like a log | |
| 55.9 | 3.7 | the smart way, side on | The smart way | |
| 59.6 | 3.0 | in with ease | In with ease | |
| 62.6 | 1.55 | inside: in through the arch | Inside | FLAG |
| 64.15 | 1.7 | a scratch for the dog | the house dog, introduced | FLAG, early cut |
| 65.85 | 0.85 | inside: on to the corner | the drag to the corner | FLAG |
| 66.7 | 0.65 | the snip | it springs open | FLAG, early cut |
| 67.35 | 0.5 | the cat's ear | the cat, introduced | FLAG, early cut |
| 67.85 | 0.55 | thumbs up, the dog looks up | thumbs up | FLAG, early cut |
| 68.4 | 4.35 | standing it up | Standing it up | |
| 72.75 | 2.4 | tsk tsk: at the dog | always blamed | |
| 75.15 | 2.35 | standing it up, again | he sees it was the tree | |
| 77.5 | 2.6 | to the bookshelf | The books | |
| 80.1 | 1.6 | the wedge | the book under the foot | FLAG |
| 81.7 | 4.2 | it leans the other way | facepalm, the second book | |
| 85.9 | 7.55 | decorating | Decorating | |
| 93.45 | 1.56 | the pull, extreme close | the ornament creeps | FLAG |
| 95.01 | 2.9 | clink: from the side | Magnetic | |
| 97.9 | 5.5 | arm's length | Arm's length | |
| 103.4 | 0.8 | clink, on his back | one on his back | FLAG, early cut |
| 104.2 | 0.7 | off to the box | he doesn't notice | FLAG |
| 104.9 | 2.8 | the call | The call | |
| 107.7 | 8.2 | through the house (cutaway) | Through the house | |
| 115.9 | 5.0 | split: kitchen, living room | Split screen | |
| 120.9 | 7.0 | steam, the leap and the climb | | |
| 127.9 | 5.0 | box in a box | | |
| 132.9 | 2.6 | the swap | | |
| 135.5 | 4.4 | the swap back | | |
| 139.9 | 6.6 | side by side, pushing in | | |
| 146.5 | 2.6 | the ornament on the dog's ear | | |
| 149.1 | 3.1 | the cat on the treetop | | |
| 152.2 | 1.4 | the dash back | the cat dashes back | FLAG |
| 153.6 | 1.3 | footsteps: the hall, the living room | footsteps | FLAG, early cut |
| 154.9 | 2.6 | the fake nap (push-in) | The fake nap | |
| 157.5 | 1.3 | the dog in the wreckage, the cat behind | the frame-up | FLAG, early cut |
| 158.8 | 1.5 | the cat's slit eye, once more | the cat's slit eye | FLAG |
| 160.3 | 1.2 (+1.5 held) | the two-shot, again | the cut's last frame | |

31 of 63 shots are under 2 s; 14 of them are early cuts on a story element.

### The fix: holds, two clocks

- **Two clocks.** Every time in `script.js` is a story second, as before.
  `CARD.holds` is where the movie's clock runs ahead: at story second `at`
  the movie spends `for` seconds while the story runs at `rate` (0 holds
  still). Snow, steam, breathing, tails, blinks and stars run on the movie's
  clock (`s.t`), so a held frame still moves; his head sways a touch in a
  hold (player.js). A hold's `cam` pushes in slowly and stays there to the
  shot's end (`Scene1.live`). `CARD.clockAt(movie)` and `CARD.movieAt(story)`
  convert; the player, the beat strip and `showAt` (so `tools/frames.mjs`)
  take movie seconds. `tools/pops.mjs` steps story seconds, which is right:
  a hold adds no motion of the story's own.
- **Keep a hold's story stretch (`at` to `at + rate * for`) inside its
  shot**, or the cut lands inside the hold.
- **Folded shots:** "back on his feet" (35.7), "on to the corner" (65.85)
  and "off to the box" (104.2) are gone; the shot before runs on. The dog's
  bolt starts at 23.75.
- **Slow the payoff, not the setup.** Hold on the snag, the bend, the
  pause after "snip!"; play snaps, springs and gallops at full speed.
- **A cut can hide a jump** (he teleports at story 45.0 and 104.9, at a
  move's start). Before moving a cut, check the frames either side of the
  old one; pops.mjs doesn't know where the cuts are.
- **The awake, still dog** breathes, drifts his head and blinks every 3.7 s
  on the movie's clock (`Pets.dog`), so a hold on him isn't frozen.

After, on screen (movie seconds per shot; every flagged row):

| start | shot | before | after | how |
|---|---|---|---|---|
| 13.1 | close on the unwrapping | 1.9 | 2.1 | the fumble at half speed for 0.4 s |
| 15.0 | the snag, closer | 1.2 | 2.1 | 0.4 speed, a slight push |
| 16.2 | close, again | 1.5 | 2.67 | the antenna snag (its payoff) at 0.3 speed, then held 0.5 s |
| 17.7 | the dog watches | 0.8 | 2.15 | his head tilt at quarter speed, a push-in |
| 18.5 | the scissors | 1.8 | 2.37 | the bend and the toss at 0.4 speed |
| 23.75 | the dog bolts | 0.85 | 2.1 | starts earlier; held worried 1.1 s, a push; the gallop at full speed |
| 24.75 | back on his feet, close | 0.95 | 2.15 | held dazed, the stars still circling, a push |
| 28.6 | at the door | 1.4 | 2.1 | the push at half speed |
| 30.0 | the shoves | 1.8 | 2.1 | the first shove at half speed |
| 31.8 | fuming, close | 0.8 | 2.1 | held, steam rising, a push-in |
| 32.6 | at the door, wide | 1.6 | 2.08 | the strain at 0.4 speed |
| 34.2 | flung | 1.5 | 2.2 | runs on to 36.4 (the next shot folded) |
| 36.4 | he turns to the netting | 0.5 | 2.07 | the turn itself at 0.3 speed, a push, then held 0.45 s |
| 36.9 | the netting, over his shoulder | 1.4 | 2.12 | 0.4 speed, so its push-in is slower |
| 38.3 | he looks at the stuck tree | 1.1 | 1.5 | held 0.4 s, a push and a slight tilt up (kept short on purpose: the third look at that tree) |
| 43.4 | hand to face, held | 1.6 | 2.2 | held 0.6 s on the palm |
| 45.0 | scooping up the netting | 0.8 | 2.05 | held 0.5 s crouched, a push, then half speed |
| 62.6 | in through the arch | 1.55 | 2.05 | half speed |
| 64.15 | a scratch for the dog | 1.7 | 2.55 | runs on to 66.7 (the next shot folded) |
| 66.7 | the snip | 0.65 | 2.06 | the reach at 0.4 speed; held 1.05 s on "snip!"; the spring at full speed |
| 67.35 | the cat's ear | 0.5 | 2.42 | a fifth speed and a push-in: asleep, one ear flick (about 1.5 s), his tail curling |
| 67.85 | thumbs up, the dog looks up | 0.55 | 2.05 | quarter speed |
| 80.1 | the wedge | 1.6 | 2.08 | 0.4 speed |
| 93.45 | the pull | 1.56 | 2.06 | the creep at half speed |
| 103.4 | clink, on his back | 0.8 | 2.5 | held a second, a push; runs on to the call |
| 152.2 | the dash back | 1.4 | 2.04 | 0.6 speed, the pan with it |
| 153.6 | footsteps | 1.3 | 2.1 | half speed |
| 157.5 | the two-shot | 1.3 | 2.3 | held, a push; the dog breathes, his head drifts, he blinks |
| 158.8 | the cat's slit eye | 1.5 | 2.2 | held, a slight push, the tail curling |

The holds add 24.3 s: the cut lands at movie second 185.8 (was 161.5),
and the card ends at 189.8 (was 165.5). Still short on purpose: the
stuck-tree look, 1.5 s. Still loose: the clink on his back runs on about
0.8 s after he walks out (the armchair, the cat asleep); starting the call
earlier would show him jump at story 104.9.

The cat's tail: curled asleep or faking it, its tip curls up in front of
his nose and back down, a 5 s round on the movie's clock (`curledCat`).

## Scene 1, the dog as witness (the plan)

The dog is the lawn sequence's second character. He comes out to meet
the tree, he is why the bundle goes down on the lawn (the robot stops to
greet him), and then he watches every gag for us until the tree springs
and he bolts. The camera rule: the camera follows the story, so the two
of them share the frame unless the story needs them apart. Story seconds
below are the new ones; 4.0 s of greeting goes in at the old 13.1 (the
start of the unwrapping), and everything after it moves +4.0.

| story | shot | the dog | why this framing | on screen |
|---|---|---|---|---|
| 0.0-5.5 | the neighbour's upstairs window (runs 0.5 s longer) | Out of the open front door at 3.7, just after the robot steps out of the cab (3.5); down the front path, stops, tail going, looking at the truck. | The establishing shot: both are introduced in one frame, the truck at left, the door at right. A slower stretch (a hold at half speed) gives the dog his two seconds. | about 6.0 |
| 5.5-8.7 | at the tailgate | Out of frame. | The lugging is a closer shot on the robot and the bundle; the owner allows the dog out of frame here. | 3.2 |
| 8.7-13.1 | across the lawn | Trots across the lawn from the path to meet him (9.1-12.4). The robot stops whistling and smiles at 11.6 and sets the bundle down (12.5). | Wide, with the door behind: the dog's whole approach and the robot's reaction read in one frame. | 4.4 |
| 13.1-19.0 | close on the lawn: "hi, buddy" and the start of the unwrapping (one shot) | Stands in front of him, just beyond the bundle; the robot crouches and pats his head ("hi, buddy!"), the dog's tail wags hard and his ears perk; he trots off to a spot a safe metre or so away and sits; the robot turns back to the bundle and starts on it right there. At the tugs, a head tilt. | The greeting is the cause of everything that follows, so it plays in one unbroken two-shot; the old close camera, aimed between them. | 5.9 + 0.2 |
| 19.0-20.2 | the snag, closer | Sitting, behind and right; tilts his head the other way at the snagged fingers. | Re-aimed so he stays in the back of the frame. | 2.1 |
| 20.2-21.7 | close, again | The antenna snag: he gets up, ears up. | The two-shot again. | 2.67 |
| 21.7-22.5 | the dog reacts (was "the dog watches") | A step back, a worried brow, a long head tilt (the old quarter-speed hold). | Now a low two-shot from his side: the dog large in front, the robot behind him, fighting the netting. | 2.15 |
| 22.5-24.3 | the scissors, closer | Sits again; his head follows the bent scissors over the robot's shoulder. | Re-aimed to keep him in. | 2.37 |
| 24.3-27.75 | close on the unwrapping, last | Ears down, worried, at the fuming; his head follows the robot as he runs past for the shears; at SNIP he's up on his feet. | The two-shot. | 3.45 |
| 27.75-28.75 | the dog bolts | The tree bursts and bowls the robot toward him: held worried, then the gallop to the door and in. | Re-framed from the lawn's west side so the sprawled robot, the tree and the door are all in: the bolt reads as a reaction to the robot's fall. | 2.1 |

After the bolt the dog is indoors (the existing shots from "back on his
feet" on are unchanged, moved +4.0).

The rules kept: at least 2 s on screen per story beat; the holds land on
payoffs (the pat, the head tilts, the bolt's held worry), not setups; the
dog is never a statue (he breathes, blinks, his head drifts, his tail
wags or tucks), and his moves are small: tilts, ears, one step back, a
sit. Depth: he stays north of the bundle (behind it from every camera on
the south side of the line), out of the truck and the house.

Built (branch scene1-dog): `Scene1.greet` and `greetKeys` (the new beat,
CARD.scene1 `greet`), `Scene1.dogAt` rewritten as above (his spots are
points on the lawn's line pushed north: GREET, WATCH; his reactions are
keyed to the unwrapping's own keys through `uAt`), and `dogFigure`
narrows him through a turn and lifts him for the startled hop. Pets.dog
takes `perk`, `rise` and `stride`. The close two-shot is
[11.2, 1.35, 7.9] looking at [9.0, 0.5, 11.6]; "the dog reacts" and "the
dog bolts" have new cameras. Scene 1 now ends at story 66.6, movie 81.4
(was 76.4); the cut lands at movie 206.4. Still rough: in the
establishing shot the dog is small (about 15 px); the sit-to-gallop at
the bolt switches pose in a frame (as before); his head follows the
scissors by a nod only (the flat dog can't turn his head sideways).

## Handoff: round 4, finished (the card lane, r16)

All of round 4 is built (see git log, f42c0fc to the docs commit). The
ending (scenes 5-6) is not; the owner decides when. Times below are
today's; the timeline grew 5.5 s this round (cut at 161.5).

- **The magnetic gag, three snaps (92.9-97.9).** He leans in to hang the
  orange one; close on the red one (ORN 0) on its branch, his shoulder at
  the frame's edge (93.8): it trembles, leans toward his chest on its
  string, holds; SNAP (94.95), a few frames with speed lines, a cut to the
  side with a white flash, a shake, CLINK!. From the side the purple one
  (ORN 3) leans and snaps onto his head (95.55), the blue (ORN 2) onto his
  belly (95.8); he looks down, peels them off, "...magnetic.". Data:
  `CARD.indoors.pull`, `snaps`; indoors.js `SNAP`, `PULL`, `hangAt` (the
  lean is toward the spot on him, in the world), `s.flash`, `s.shake`.
  Ornaments now hang from hooks on strings, and seen close (ball radius
  over 12 px) needled sprigs mark every ornament's branch (`sprig`).
- **Loyal, loved, always blamed.** The drag in stops by the sleeping dog
  (`K.scratch`, `PAST_DOG`): he turns, crouches and scratches his head; the
  dog's tail thumps, still asleep (Pets.dog `thump`); a shot from the back
  corner (64.15). At the first lean he has turned to show the dog, thumbs
  up (`K.showDog`); the tree leans at the dog, who scoots; he wags a finger
  (`K.wag`, Robot `finger`, "tsk tsk!", shot 73.75); the dog's head hangs;
  then he turns and sees it was the tree, "!" (`K.sees`).
- **Review items, all done:** the dog's ear hangs down the side of his
  head by its weight (the head's nod mostly undone) and the bauble hangs
  from its tip on a wire hook; glass shards (angular, a glint, the cap and
  its loop), three skitter to his paws; the wreck spot moved 0.6 m to his
  rug (`WRECK`) and the two-shot is low from the corner, fov 24 (the cat
  about 125 px, the whole dog); fir twigs over the cat's feet in the tree
  (`needles`); the dash back full frame (152.2, a pan); soft shadows under
  the pets; the cat's paws as single mitts.

After the cold review (89b4675 to 3435499): peeled ornaments stay in his
far hand; the caption is on a white card; the pull creeps for 1.5 s
from 93.45, accelerating, its branch bending toward him and springing
back, his chest panel in frame; snaps at 94.95, 95.5, 96.0 with a glance
down at each, the purple on his brow (Robot spot "brow"); one CLINK!
style; the thumbs-up aimed at the dog (the tsk camera from 72.75); the
yard dog's head-tilt insert at 17.7 and a gallop bolt at 23.85 (Pets.dog
"gallop"), clipped to the door opening as he goes in; needled boughs
all over the tree up close (`BOUGHS`); bigger shards at the dog's paws.

Still rough: the purple on his brow doesn't turn with his head's tilt
(Robot.spot ignores headTilt); CLINK! can still touch the red ornament
in the side shot; the gallop's gathered pose is stiff; up close the
boughs poke past the tree's outline (it reads as a fir, but it's busy).
Scratch tools for probing world points are easy to rebuild (Indoors
exports ORN, onTree, standFor, toWorld for them).

## Round 3: blame, the box, the magnetism panel

- **Always blamed, foreshadowed (story 72.1-79.1).** The old beat (the tree
  leans at the dog, he wags a finger at the dog) didn't say why he'd blame
  the dog. Now the viewer sees the real cause and he doesn't: admiring the
  tree, he backs across the room and his heel knocks the ornament box
  (`K.bump`); one ornament jumps out and rolls to the resting dog's paws;
  the dog's head comes up to look at it; he turns, sees the dog with the
  ornament, and wags a finger, "tsk tsk!"; the dog's head hangs. Behind him
  the tree leans at the dog, who scoots off his rug (guilty, from where he
  stands); he turns, "!", and dashes to catch the tree. It reads without
  words: we saw his heel do it. The loose ornament stays by the rug until
  the decorating (`BUMP`, `STRAY_C`).
- **The box is open** (`boxPrim`): the ornaments not yet taken show in it,
  so he plainly takes them out of it, and it's empty when he sets it aside.
- **The realisation lingers:** a held look down at himself (1.2 s, a
  push), then "...magnetic." held 0.9 s.
- **He turns his magnetism down (story 100.9, `K.dial`), tight on his
  forearm:** a panel on his near forearm (`Robot.dialPanel`): a magnet, three
  amber bars, a slider and an amber light. His far hand draws the slider
  down; the bars go out one by one and the light dims; held 0.6 s. Down, not
  off: one ornament still leaps onto his back later. The peeled ornaments
  stick to his belly meanwhile, to free his hands.
- **The re-hang is quick:** the arm's-length hangs play at double speed
  (a hold with rate 2).
- Times after story 75.1 moved +3.0 s and after the old 97.9 +2.4 s; the
  scratch shift kept every data list in step (beats, shots, indoors keys,
  holds, the cut).

## Round 3: the turkey stretch, one split-screen grammar (the plan)

Story seconds. The old stretch switched layouts five times and cut between
the rooms; now it follows one grammar, and the kitchen and the living room
never cut against each other.

| story | shot | what it does |
|---|---|---|
| 121.3-127.4 | split, side by side: kitchen left, living room right | Two rooms, two things going on; the kitchen has the action, so the eye goes there. She points him at the oven and hands him the mitts; the oven opens and steams (123.3). In the calm living room the dog lifts his head and sniffs toward the kitchen, nose working, ears up (124.0-126.2): a reaction to the turkey. Then the cat wakes and stretches (125.8). |
| 127.4-133.0 | the cat takes the frame, the kitchen a box at the left | His trick starts (the crouch, the leap, the climb): his pane grows to full frame, the kitchen shrinks to an inset at the left (0.7 s); the camera pans with him from the chair to the tree. The inset keeps the fogged groping going. |
| 133.0-151.9 | the mischief: the kitchen box closes | The inset shrinks to nothing (0.5 s); the living room alone, a slow push-in as he knocks them off one by one. |
| 151.9-156.0 | the dog's ear, close; the cat on the treetop | The last one lands on the dog's ear; the cat, pleased. |
| 156.0-164.5 | fade (0.7 s) back to the kitchen | The last heave, CLANG, she wipes his fogged eye, the turkey on the counter, and he sets off, simmering. She is busy throughout: points, hands the mitts, fans the steam, coaches each heave with her fists. |
| 164.5-166.8 | following him, low, from behind (`follow`, `followCam`) | Out of the kitchen and up the hall, steam rising, fists clenched, clank clank. |
| 166.8-172.1 | the dash back; the fake nap | The cat hears him, dashes back to the armchair, settles smug. |
| 172.1-174.3 | following him into the living room | The camera comes through the arch behind him: the tree, the dog in the wreckage. |
| 174.3-177.2 (cut) | the cat's slit eye; the two-shot | The slit eye watching him; the dog in the wreckage, the smug cat behind. |

The kitchen events after the mischief moved +6 s (CLANG at 156.8) so they
play after the fade; the cat's dash, the fake nap and the end moved with
them. Followed from behind, he is drawn from behind (`Robot.backView`, below).

Round 3 fixes: he is drawn from behind (`Robot.backView`, square on to
the camera: the back of his head, the antenna, a vented back panel with
the ornament on it, fists, steam) wherever a move sets `pose.fromBehind`
(the walk home) and the camera is behind him; elsewhere he keeps his side
view, so no hand gag is lost and he never flips mid-shot. His hand pinches
the panel's slider. The knocked-out ornament stays by the dog's rug to the
end, among the wreckage. The arm's-length hangs: two shown, then a cut and
a `skip` (CARD.holds) to the last. The dog's sniff is a bigger lift with
"sniff sniff". The beat sheet's times are the movie's (`node tools/beats.mjs`).

## Round 3 review fixes (story seconds)

- Re-hung ornaments no longer keep the magnetic pull after their snap (it
  stretched their strings toward him: a red one floating in mid-air).
- The push-in tilts up with the cat; the dog close-up (155.75) looks low
  enough that the green ornament drops into frame onto his ear; a wide of
  the dog and the cat on the treetop (157.5) pushes in to the cat, held.
- The wife: she points, walks over with the mitts and puts them in his
  hands, fans the steam with both arms, pumps her fists at the heaves,
  cheers the CLANG, then steps in face to face to wipe his eye. CLANG and
  everything after it moved +1.2 s, so two heaves play after the fade.
- The blame gag is shot from his side (77.2), so the box sits beside his
  heel; the knock and the dog's hung head are held (CARD.holds).
- He leaves the kitchen in one low shot from behind (167.75): he walks
  away from the camera and round into the hall. In the back view he bobs,
  his shoulders dip, his fists swing and his shoulders hunch; the back of
  his head has vent slots and corner bolts, nothing like a face. `fov` is
  horizontal: the follow shots use 80.

## Round 5: the story review (branch story-r5)

Story seconds below are today's; `node tools/beats.mjs` has the movie's.

- **The front door has one state function**, `World.doorOpen(story)`:
  shut at the start; his wife opens it to let the dog out and shuts it
  against the snow (CARD.scene1 `wifeOpens`, `wifeShuts`; she is drawn
  through the opening, `Scene1.wifeFigure`); he opens it for the tree
  (`openDoor`) and it stays open until it swings shut behind him
  (`indoors.doorShut`). It swings in 95 degrees, so it reads open from
  the lawn.
- **A new beat, "Door open" (29.7-39.2):** up from the snow he runs to
  the shut door, shoves it open, and hurries back for the tree (keys
  `toDoor`, `openDoor`, `doorBack`; a skip at each cut over part of the
  run). Every time from the old 30.8 on moved +8.4 s.
- **The dog stays outside** until the re-bag's SPROING
  (`Scene1.rebagSproing`): he watches the door opened, sits by the
  house for the doorway gag (`DOORSIDE`), south of the tree for the
  re-bag (`BAGSIDE`), and gallops in through the open door. Indoors he
  is curled on his rug, uneasy, and dozes off under the scratch.
- **The unwrapping, per the director's note:** no netting snag. He takes
  scissors from a hatch in his chest (`s.hatch`, `Scene1.hatch`), two
  slow snips fail, a puff of steam; three hard snips and the dull blades
  bend; a bigger puff.
- **The magnetism goes all the way off.** The test: the orange one (in
  his hand through the snaps, so it never hangs unpulled) is hung up
  close, it stays, a thumbs-up (`rehang`, `rehangs`, `thumbs`); the rest
  quickly (`REHANG`), the last one crouched under the pink one (ORN 7),
  which hooks onto a bolt on his back as he rises (`rise`, `snag`).
- He leaves the kitchen pleased and whistling and steams only at the
  wreckage; the mitts go down on the counter; the dog whines toward the
  kitchen; the cat aims the last ornament.

After the round-5 cold review (c1e93d3 to 709b1f9):

- The front door hangs on its **west** hinge (`World.doorPanel`), so from
  the cameras west of the door the doorway reads open, dark hall and all.
- **He shuts it himself:** just inside with the tree, a heel kick back
  (`CARD.indoors.doorShut` is the moment it lands); he's drawn through the
  opening less the swinging panel until it's shut.
- The opening's hold narrows the lens in on the door (a hold's `cam`
  with `look` and `fov`) for his wife: out goes the dog, a shiver, shut.
- The pink ornament: he turns his back to the tree, squeezes along under
  the branches (`squeeze`), straightens (`up`), and his bolt rises into
  its hook (`snag`); Robot.spot "bolt" and "back". Times from 124.8 on
  moved +1.0.
- The cat's aim has its own two-shot ("the last one, aimed", `aimSpot`,
  `DOG_EAR`). Scissors redrawn; the dog's turns never thinner than 0.6;
  "aha!" via `pose.bang` as words.

Tools for this round lived in the lane's scratch folder: a time shift
for script.js (every story time at or after a second, moved), a strip
renderer, and a probe that loads the scripts in Node to print where
things are.
## Camera pass: prefer the wide (the director's standing note)

Times are movie seconds; the cut still lands at 227.7.

- **The opening holds wide for 8.8 s** (was 6.8 plus a 2 s tailgate
  shot, now folded in): the lens narrows from 46 to 25 degrees over the
  first 4.5 story seconds, centred between the truck and the front door,
  so his wife letting the dog out and his sliding the bundle out of the
  bed both play with him in frame. The hold at story 2.9 lost its `cam`.
- **Scene 1, the dog kept in:** the side-on shoves folded into "at the
  door"; "flung" folded into "at the door, wide again" (fov 74); "he
  turns to the netting" and "scooping up the netting" re-aimed;
  "he looks at the stuck tree" and "the idea" merged into one wide.
- **The living room: the robot, the dog and the cat share every frame**
  but the ornament pull, the clink and the magnetism panel. The cat's
  ear close-up and the thumbs-up are one wide; the clink shot ends at
  the peel and "...magnetic." plays wide; the wedge, the bookshelf, the
  lean, the decorating, the test and the hook are re-aimed or moved to
  an existing spot (the arch corner, the standing-it-up camera, the
  clink camera turned west).
- **The ending:** the dash back and the fake nap keep the dog in; the
  slit eye is shot from behind the armchair with him and the dog beyond;
  the last frame is over his shoulder (the ornament on his back) at the
  dog and the cat.
- Split screens: all three are the kitchen and the living room at once.

