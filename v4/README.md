# v4: every frame leads to the next

v4 shoots the card the way a set does. A scene is not animated; it is
simulated: four actors and a cameraman each perceive the world, choose
and move, one frame at a time, following a call sheet. The scene runs
once, as it plays, a frame at a time and no frame ahead of the one shown
(the editor's rushes); every frame is kept, so the player can go back. Its
slider counts frames, so it knows each scene's length before shooting it:
`crew/lengths.mjs`, written offline by `tools/lengths.mjs` (a test fails when
a scene's length has changed since).
Every scene has a little name, a slug it gives itself (its `name`), and
scenes are shot out of order; the editor's cut (`crew/editor.mjs`) puts
them in sequence. The first, `truck-arrival` (`scenes/truck_arrival.mjs`): from
the truck on the street to the tree set down halfway across the lawn.
Then `entering-house` (`scenes/entering_house.mjs`), the first indoors: he drags
the tree in, sets it by the stand and pulls his bow, and it springs open.
Then `decorating` (`scenes/decorating.mjs`), after a fade (the tree already up
in its stand): he hangs all twelve ornaments, to and fro between the box and the
tree, the dog's eyes following each one. After the second the screen splits:
`kitchen` (`scenes/kitchen.mjs`) in the left half, where his wife feeds the cat,
clears up and wipes the counter, sees to the oven and, once he is done, calls
him; he turns toward the arch. No half of a split is ever still
(`tests/split.test.mjs`). Then `to-the-kitchen` (`scenes/to_the_kitchen.mjs`),
cut straight in, no fade: the living room full screen again, he hurries out
through the arch, up the hall and into the kitchen, and the operator, off his
tripod, follows him by hand; it ends on her holding out the mitts. Then `the-oven`
(`scenes/the_oven.mjs`), after a fade, from the kitchen's south-west corner: at
the oven, he steps back, yanks it open bare-handed and leans over it; she backs
out of his way; the steam jets into his face and he lunges away from it, his
head first, twisting toward us, down onto his hands, while she steps the way
he goes to catch him; up to his hands on his knees, he catches his breath and
slowly straightens; she holds out the mitts,
and he takes both and puts them on, clumsily, one tucked under his arm.

To add a scene to the card: export its `name` from its call sheet, list
its module in `scenes/index.mjs`, and give the name its place in the
editor's `CUT`. Between two scenes the cut fades through black, unless the
second is cut straight in (its `fade` false). A scene cut straight in starts
from the last frame of the one before (its continuity runs it), on its clock
(the continuity's `t`), and an actor carried over keeps her place in her
directions.

The story it films is in [../docs/story/](../docs/story/README.md). To make a
new scene, start from [docs/scene-template.md](docs/scene-template.md):
`truck-arrival` taken apart, layer by layer, as a checklist.

This file is the paradigm. Read it first; then any module can be read on
its own: each one's header says what it models or solves, and what it
exports.

## The frame

Every frame (`world/sim.mjs`), in this order:

1. **Free objects move** on their momentum from the last frame (the door
   swinging, the tree falling).
2. **Carried objects wait** for their actor.
3. **Actors perceive** the world: what moved in step 1, everyone else where
   they were, the last frame's sounds and events, and the choices already
   made this frame. A sound is heard on the same side of the front wall
   (or anywhere, if loud: the truck stopping); an event is seen by
   everyone (the dog is out the door).
4. **Actors choose**: the scene's primary first, then the rest by rank
   (wife, husband, cat, dog).
5. **Actors move.** A position moves by the last frame's velocity; this
   frame's acceleration changes the velocity, which shows only in the next
   frame (`world/body.mjs`). A body that moves by its limbs (the dog
   stepping round) moves by them now. A body can change its mind in a
   frame, but not where it is.
   Then the crew perceive the set and work the camera (carried things
   still where they were).
6. **Carried objects follow** their actor, and a rider his vehicle.

What an actor does in a frame, others perceive in the next: a sound made
at frame *n* is heard at *n + 1*.

## Actors

An actor module (`actors/husband.mjs`, `wife.mjs`, `dog.mjs`, `cat.mjs`)
exports:

| export | what it is |
|---|---|
| `name` | its name in the world |
| `start(...)` | its state at "action": place, heading, speed, pose numbers, and what it knows |
| `gait` | its body's limits: `{ accel, decel, yawRate, yawAccel }` |
| `poseRates` | how fast each pose number may change, a second |
| `tasks` | what it knows how to do: `name(me, view, step, mem) -> decision` |
| `standing(me, view)` | its standing orders, when no direction is under way |
| `movesLimbs(me, t)` | optional: moves a body that moves by its limbs, in step 5 |

**A view** is what the actor perceives this frame: `{ t, world, decided,
heard, heardSoFar, saw }`. **A decision** is plain data the sim applies in
step 5: `walk` `{ speed, heading }`, `gait`, `pose` (targets for its pose
numbers), `poseRates` (for this frame, in place of the actor's own), `posture`, `look`, `door` (a push on the door), `placed` (his body and pose, from his plan) and `tree` (the tree, from his plan), `drive`, `leap`, `dismount`, `sounds`, `events`,
and `done` (the direction is finished) with `keep` (this frame's decision
still stands). Tasks may also note what the actor knows (`me.at`,
`me.down`, `me.attention`) and remember within a direction (`mem`).

An actor's parts are its own small modules in a folder of its name
(`actors/dog/`, `actors/cat/`, `actors/wife/`, `actors/husband/`), each one solving one
problem or modelling one thing.

## The call sheet

A scene (`scenes/truck_arrival.mjs`) is a call sheet: for each actor, a list of
directions `{ do, cue, react, ... }`, each a task, perhaps waiting on a
cue the actor must perceive (the wife waits for the engine to cut). Cues
are sounds and events in the world ("the truck stops", "the dog darts",
"the tree is off the truck"), or the world's real geometry (the door's
panel clear of the dog's way out), never a time. Each direction ends when
it is true in the world, and the scene takes its natural length.

**Every actor gets marks and cues, the pets too;** the rest is his
nature. The dog's direction is a spot on the lawn to lie down in; how he
trots there, lies down and watches his owner is just the dog being a dog.

**Retakes.** At each event, some things should already have happened
naturally; if one hasn't, the director calls "Cut! Re-take!". The call
sheet's `retakes` lists them by event, in the director's words (when the
tree is off the truck, the dog lies on his mark), and the sim checks them
the frame the event happens, stopping the take with the event, the time
and what was expected. An expectation states what the story needs (lying
down, on his mark, the door shut), never a time, an exact position or a
coincidence: if the director wouldn't call a retake over it, it isn't one.
Tests keep the invariants that hold every frame.

Its continuity (`scenes/truck_arrival_continuity.mjs`) is where everything is at
"action" and at "cut", for the next scene.

## The crew

The camera is a body too: on a tripod (`crew/tripod.mjs`) whose pan, tilt
and zoom are eased axes, rates that change within limits and can always
brake on their target. The operator (`crew/operator.mjs`) is an actor of
the crew: he perceives the set, follows his own call sheet's cues, and
says where he wants his frame: one behaviour for every scene, `frames`
(what he keeps, what he leaves out, how tight, how unhurried; see
`docs/scene-template.md`, "One operator, one behaviour"), and one more for the
one scene that needs it, `follows on foot` (`crew/operator/on_foot.mjs`): off
the tripod, after his subject along the way he went, the camera shaking in his
hands, more as he hurries. The lens (`crew/projection.mjs`) is one
pinhole camera that the crew's checks and the drawing share, so what the
operator frames is what is drawn.

## Drawing

Drawing reads plain numbers from a stored frame (places, headings, pose
numbers) and nothing else: no story, no timing. `draw/draw.mjs` draws one
frame through one camera.

**All four actors are 3-D models**, rigs in the world projected through
the camera, true from every angle; they twist, lean, and use their
limbs. They are built from shared parts:

- **a body that bends in the middle** (`world/spine.mjs`): the dog's and
  cat's spines, the robots' waists;
- **one quadruped** for the dog and the cat: a skeleton
  (`world/quadruped.mjs`), a rig (`world/quadruped_rig.mjs`) and a painter (`draw/quadruped/`), each
  animal saying only what is his own (shapes, head, colours, eyes, tail,
  gait);
- **the robots** (`draw/robot/`): v1's robot given depth.

v4 stands alone: the little it kept from the earlier versions (v1's
robot, its walk, the tree and the truck) lives in v4's own modules.

**Depth order by construction** ([docs/depth-order.md](docs/depth-order.md)).
What is outdoors is painted in groups (the husband with his truck and the
tree, the dog, the wife), each part of the husband's group an object with
a convex hull: geometry says who covers whom, and a frame that can't be
ordered stops with an error naming the pieces (`draw/group.mjs`,
`draw/groups.mjs`, `draw/cover_order.mjs`, hulls from `world/hulls.mjs`).
The background (the house, the exterior) is still painted far to near,
each primitive with one depth (`draw/polygons.mjs`); the groups take their
places among it by depth.

## Conventions

- **Places:** metres; x east, z north, y up. The street runs east and
  west along z = 0; the lot is north of it, the house's front wall at
  `PLAN.F`.
- **Headings:** radians, the direction `[sin h, cos h]`: 0 north, π/2
  east. A heading's turn rate is `yaw`.
- **A body's own frame:** `[forward, up, side]`, side positive to its
  right. The robots' art units are v1's: 100 to the metre, times their
  scale.
- **Comments** say what a thing is or does, in plain sentences; a module's
  header says what it models or solves and what it exports.

## The layout

Every thing in the world is its own small module, and a composite places
its parts: a part owns its own sizes, its composite owns where it goes. A
module that has a place exports `place(...)` (plain numbers) and, if it
is seen, `draw(prims, cam, ...)`. To try a size, change it in the module
of the thing that has it.

| Folder | What it holds |
|---|---|
| `world/` | **the lot:** `plan` (the house and the exterior placed together, the truck's parking, the story's spots), `places` (rooms, walks and walls, as actors use them). **The frame loop:** `sim`, its `clock`, what an actor perceives (`perceive`), following directions (`directions`), a decision applied (`apply`) and what it does to the scene's objects (`effects`: the scene lists the ones it takes), carried things following (`carry`), the director's `retakes`, a direction's `cues` (a later direction may `interrupts` the one under way), a split screen's partner playing in step in the same house, heard here (`next_room`), `hearing` (a sound starting), `random` (seeded). **Bodies:** a walker (`body`), a body in the air (`flight`), one that bends (`spine`), a quadruped's skeleton (`quadruped`) and rig (`quadruped_rig`), each object's hull, for the painter's order and the solids (`hulls`), a robot's body (`robot_body`), its skeleton (`robot_rig`; his arms alone, `armsOf`), its pose from its actor's numbers (`robot_pose`), its walk (`robot_walk`) and each robot's scale by name (`robot_scale`), a limb of two bones (`limb`), feet planted or stepping (`footing`), pose numbers easing (`ease`), blended shapes (`blend`), moving through a few key poses (`milestones`). **Solids:** convex shapes (`boxes`) and the world kept solid with them (`solids`). **Geometry:** points and headings (`ground`), `vectors`, a body's own frame (`body_frame`), `numbers`, segments (`segments`), obstacles and keeping clear of them (`obstacles`), ways round them (`ways`: straight, round a corner or two, through any number of points `via_many`, or `across_the_floor` of a crowded room). **Indoors:** the house's solids (`solids_indoors`: walls, the door, the furniture, by the same hulls), the actors' bodies, one list for the painter and the solids (`bodies_indoors`) |
| `pace/` | how fast to go: `braking` (the fastest that still stops in time), `follow_path` (along points, face first), `corners` (slowing into a corner, the more the sharper), `turning` (how a turn slows a body; when a turn is done), `eased_axis` (an axis that eases in and out) |
| `look/` | aiming a head, eye or lens: `focus` (where the one looked at is), `predict` (where someone is headed), `aim` (yaw and tilt at a point), `turn_toward` (at a bounded rate), `away_cheat` (never straight away from the camera) |
| `actors/` | the four actors, each with a folder of his parts. `dog/`: his size, poses and skeleton, gaits, owner, neck and gaze, what he watches and his attention, the dart out, lying down and lying watching, standing up and standing watching, turning on his feet, paw steps, keeping by his owner, what is in his way, his rig, head parts and trot (`rig`, `parts`, `trot`). `cat/`: shapes, skeleton, poses, head aim, watching, at rest, the jump down, his rig, head parts and stride (`rig`, `parts`, `stride`). `wife/`: her door tasks, her eyes on the dog. `husband/`: his size, which hand is his strong one (`handed`), glances; his body's limits and the director's `quick` (`limits`), his lifting body and its trig (`lifting_body`); his routine for the tree (`tree_routine`: placed where the truck stands by `truck_frame`, the pull as `pull_segments`, his arms by `routine_arms`, the drag at any pace by `drag_frame_at`, its phases in seconds by `phases`, shared with the bring-in routine), played as his directions (`plays`), from its plans (`footwork`, `pull_plan`, `slide_off_plan`, `drag_plan`, the drag's phases `drag_take_hold`, `drag_back_up`, `drag_along`, `drag_let_go`, with `drag_stance`, `drag_clear`, `trailing_tree` and `walk_along`). Indoors (scene entering-house): `husband/bring_in/`, his routine for bringing the tree in (`routine`, played by `plays`, its phases `walks`, `sets_down`, `pulls_bow`, what is in his way `in_the_way`), and the drag along any way, steered round a jamb (`drag_way`; `trailing_tree` steered). Decorating (scene decorating): `husband/decorate/`, his routine (`routine`: ornament after ornament, box to tree and back, nothing timed: his `limits` HURRYING make its pace; his right arm `arm`, his bends one after another `bends`), played by `plays`; reaching for anything (`reach`: where he may stand nearest it, the least bend that gets his hand there, how long a bend takes); a hurried walk from stance to stance, landing turned into the task (`walk_to`). The oven (scene the-oven): in, the door yanked open, a peer in till the steam is at his face, and the recoil (`opens_oven`); the mitts taken and put on (`mitts_on`); both on one way of making a plan's frames (`plan_frames`). Both indoor routines take his body and speed from a plan's frame by `pose_from` (his stance by `stance_pose`, shared with `tree_routine`). The cat dashes (`walks`) and `jumps_up`, and keeps an eye on someone, coy if told (`cat/watches`); the wife shuts the front door from inside (`wife/shuts_inside`), and works in the kitchen (scene kitchen): her hands at any point, the least bend that reaches them (`wife/hands`), her handwork planned whole and paced by her hands (`wife/hand_plan`), a job at one place (`wife/job`), the things she handles and how (`wife/things`, `wife/handles`: picks up, puts down, throws away, carries to, backs to, holds out, lets go, watches), feeding the cat (`wife/feeds_cat`), wiping the counter till the timer (`wife/wipes`), seeing to the oven (`wife/sees_to_oven`), calling him (`wife/calls`); the dog `flinches`, and follows what his owner holds with his eyes (`dog/watches`) |
| `props/` | the `tree` (sizes, its axis, how it lies on its supports), `tree_drops` (let go by its butt, it turns on its tip to the ground), `tree_in_bed` (what it lies on in the bed, riding the truck), `tree_art`; the `truck`, `truck_size` (for its body and its look alike; a truck may carry its own, as the study's lifted truck does), `truck_art`, `truck_turn` (how it is driven in); the tree springing open, its bow pulled (`tree_spread`, how its tiers spread; `tree_springs`), the `bag` off it, and the `bow`, pulled off and tossed aside (`bow_art`, how it is drawn tied); in the kitchen, the pets' `bowl`s, the cat's food `tin` and its lid, the `food` dropping from it, the oven `mitts`, a `cloth`, and the oven's `steam` (soft: `draw/cover_order` paints it among the solids by distance); the tree stood up in its stand (`tree` inStand, rimAt); an `ornament` (a glass ball on its hook, held or hung) |
| `house/` | the house (`house`) composed of its rooms, `front_door`, `windows`, `roof`, `lights` and `palette`; how the front door swings (`door_opening`) and coasts (`door_coast`); the living room's furniture, placed (`furnishings`, one line a piece; its `KINDS` the kitchen's too); the kitchen (`kitchen`, its fixtures along the north wall: fridge, counter, oven, counter) and its oven at work, its door and timer (`oven_works`), and its fridge's door as it stands (`fridge_door`); the house as slabs (`slabs`: each wall's blocks round its openings, and the front door's panel, one geometry for the indoor picture and the sim) |
| `furniture/` | each piece of the living room's furniture, and the kitchen's fixtures (the `fridge` and its door, hinged, its light showing ajar, a run of `counter`, the `oven` and its door, the `bin`): its sizes and look, built of blocks (`draw/block.mjs`: its hull and its paint, one geometry), placed by `house/furnishings`: the tree `stand`, the `bookshelf`, the `armchair`, the `side_table`, the `ornament_box`; what hangs on a wall, the holiday `photo` on the west wall (its picture `photo_art`), placed among `house/furnishings`' hangings; and what lies flat on the floor, painted with it, no hull: the `rug`, the `dog_bed` |
| `outside/` | the exterior (`exterior`): `yard`, `road`, `sidewalk`, `driveway`, `walkway`, `hedges`, `neighbours`, `firs` |
| `crew/` | the `tripod`, set up anywhere (`setUp`; its head quicker indoors, `INDOORS`, quicker still in his hands, `HANDHELD`, its `shake`), and the lens (`projection`); the `operator`, one for every scene, one behaviour, `frames`, in `operator/` (what he keeps, also keeps once seen, and leaves out, as `subjects`; his frame `fit` through the lens), and `on_foot`, the camera off its tripod; whether points are in the picture (`in_picture`); the `editor`, whose cut plays the scenes in order, by name, and splits the screen where a scene's call sheet says (`split`: scene decorating's, scene kitchen in the left half, `draw/split`) |
| `scenes/` | each scene's call sheet and its continuity; scene truck-arrival's marks on the lot (`truck_arrival_marks`) and how far she opens the door (`truck_arrival_door`); scene entering-house, the tree comes in (`entering_house`, its `entering_house_continuity` and `entering_house_marks`); scene decorating, the twelve ornaments and the split screen (`decorating`, its `decorating_continuity` and `decorating_marks`: the tree in its stand, where each ornament goes, where he may stand, the pets, the camera); scene kitchen, the turkey's call, the split screen's left half beside decorating (`kitchen`, its `kitchen_continuity` and `kitchen_marks`: the bowls, her places, the timer, the camera); scene to-the-kitchen, the call answered (`to_the_kitchen`, its `to_the_kitchen_continuity`, which runs decorating and the kitchen to the cut, and `to_the_kitchen_marks`: his way, what the operator keeps); scene the-oven, his haste at the oven (`the_oven`, its `the_oven_continuity` and `the_oven_marks`: where he stands, how wide he opens it, where she backs to, the camera); the scenes by name, for the player, the tools and the editor (`index`) |
| `draw/` | a frame through a camera (`draw`); the actors' figures (`figures`, all four; the house asks for the cat's, seen through his window): `robot/` (`build`, `figure` drawn with its `pen` from its `limbs`, `torso` and `head`, on `world/robot_rig`), `quadruped/`, `dog/` and `cat/`; helpers (`polygons`, `wall_tiles`, `colour`, `shapes`, `faces_camera`); depth order by construction: `cover_order` (on `world/hulls`), `group` (the husband, truck and tree), `groups` (the frame's groups outdoors); the falling `snow`; the `sky`, painted first outdoors and in; indoors (`indoors`): the outdoors through the doorway and windows (`outdoors_through`), the floors and ceilings (`room_surfaces`), then every slab, piece of furniture, body and the tree in the cover order; a block, one geometry for a hull and its paint (`block`); the husband part by part for the cover order (`his_parts`); the kitchen's work in the cover order, and the buzz and what is said over it (`kitchen`, `speech`); a scene drawn into a split screen's left half (`split`) |
| `tests/` | invariants: the story's sizes (`story`), the scene's continuity, cues and physics (`truck_arrival`), the camera (`camera`), each model's art (`dog_art`, `robot_art`, `cat_art`), every frame in the cover order and a body beside the truck (`painting`), the cover order (`cover_order`), the dog's nature in a scene of its own, with no truck, tree or door (`dog_anywhere`), scene entering-house (`entering_house`), scene decorating (`decorating`), scene to-the-kitchen (`to_the_kitchen`), scene the-oven (`the_oven`), the editor's cut (`editor`), a decision's effect the scene doesn't list (`effects`), the holiday photo on the wall (`photo`) |
| `tools/` | looking and checking (below); `shoot` and `chromium` take the browser tools' pictures, `server` serves v4 to them |

## The rules

What the opening scene taught, most of it in Steve's words as director.
Each rule holds for every scene after it.

### The world

- **Size things to the story first.** Every dimension serves a constraint
  the story sets: the tree is taller than the front door (2.2 m) and
  shorter than the ceiling (2.6 to 3.0 m); the husband is big (about
  2.1 m to his antenna's tip, his head about 1.8 m; Steve 12-23: keep him
  as drawn); the walk from the parked truck to the doorstep is about 7 m (6 to 8).
  Each is a test in `tests/story.test.mjs`.
- **Plan the yard as carefully as the house.** The action is on the lawn
  and the driveway: where the truck parks, where the tree is set down,
  where the dog lies, all within one wide frame.
- **The outside matches the inside.** The house front is drawn from the
  same plan as the rooms: one storey, an attic we never see, a garage
  with a garage door, every room reachable through a door.
- **The world is solid.** Nothing outdoors passes into anything: each
  frame the sim checks every piece by its hull (`world/solids.mjs`) and
  stops the scene on a collision, naming the two pieces. No body on foot
  comes within a foot's breadth of the truck's footprint (`truck.mjs`
  `CLEAR`); only getting out of the cab is a body inside it, moving out.
  The spots round the truck move with it (it parks a little askew), and
  so do his plans for the tree, worked in the truck's frame.

### The physics

- **Bodies do only what the animal can.** A cat twists in the air as he
  leaps; he never spins round on the sill. A dog turns on his feet before
  he lies down, and lying, never turns on the ground: his neck turns
  first; past a lazy turn he rises onto his front paws and shuffles them,
  his spine bending; at its limit the outside hind paw steps; as his owner
  gets far off he stands up on all fours. A planted paw never slides; his
  body turns only while a paw is in the air. A dog may dart out, then
  slow. Check every new move against what the animal and the art can
  really do before showing it.
- **Robots may bend human physics, a little.** Steve: "industrial robots
  often have extendible arms... they can change their hand attachments for
  easier grabbing. We want to stay mostly faithful to human physics where
  we can, but don't treat constraints as totally rigid." Prefer a small
  robot liberty (a forearm that extends, a hand attachment) to a
  contortion or a failed scene; keep comfortable reach human-sized. Robots
  swivel their heads more easily than humans: her head watches, and her
  body needn't turn.
- **Don't overthink the physics; give him coordination.** Steve: "He is big
  and strong" and "You are not giving him enough hand-eye coordination. He
  can do a lot in one motion." The husband is graceful: he blends motions
  (walks into position while turning, nudges then grabs without moving his
  feet, glances without shuffling). Approximate physics is fine; the viewer
  shouldn't study it. Reach is a couple of trig lines
  (`husband/pull_plan.mjs`), never rehearsals or searches: "Don't
  overengineer"; "you don't have to obsess about his center of balance if
  you just brace with the left".
- **His footwork is an athlete's,** unconscious and sure. Steps are planned
  whole, fitted to the way (round up and shorten); he pivots on one foot
  up to 120 degrees; he turns and goes forward, never side-steps; backing
  up, his front foot goes first; the last step lands straight into the
  task ("we step and almost fall into a task"). Steve: "less shuffling of
  the feet and more twisting": from the tailgate to the drop he twists and
  leans instead (no turn on the spot over 0.3 radians). A turn takes the
  short way, but out of a reach he turns the way the reach twisted him
  (a right-handed reach brings his right shoulder forward, so he carries
  on round to his left), where a turn is near a full about-turn
  (`walk_along` NEAR_REVERSAL; `reach` unwinds). Steve: "We plan our
  movements efficiently and use our momentum when leaning to carry us
  through a fairly graceful rotation."
- **He is strong, and the tree is heavy.** Both are true (the story's
  characters.md). He gets it off the truck and drags it, and about halfway
  across the lawn he drops it to take a break. A tree's centre of gravity
  sits toward its butt. The tree is seen whole, and his face (for his
  reactions) and his legs (for his motion) always show. Scene truck-arrival plays his routine for the tree
  (`husband/tree_routine.mjs`), phase by phase, as his directions.
- **Hands are where the thing held is, by construction.** The grip says
  where on the tree his hands are; the tree is placed from the grip, and
  his hands from the tree, every frame. Nobody keeps two sets of numbers
  in step. Every pose's numbers come from the same body the drawing uses.
- **An arm goes round what it holds, never through it.** Each elbow goes
  out the way its hand holds the thing; an arm reaching across his middle
  comes forward instead. A hand lets go before what it held can pin it
  against him.
- **A door is pulled by its knob, and coasts.** Whoever opens it stands
  clear of its swing. Let go, it coasts against its hinge's friction to a
  definite rest, and only slows; someone who knows the door flicks it just
  hard enough to coast to the angle she wants.
- **Pace is the director's.** "We want the story to move." A direction may
  carry `quick` (so many times his usual quickness: speeds times it,
  accelerations times its square, so every move keeps its shape); his
  routine for the tree goes at its plans' pace. The physics of a thing (the yank's strength, from the tree's
  friction) is never his pace. The director calls cut a beat (the scene's
  `hold`) after the scene settles, as the scene says what settled is:
  truck-arrival's on his sigh, the camera still easing (Steve 12-24).

### The acting

- **One event leads to the next.** Every cue is an explicit sound or event
  (the engine cuts, she opens, the dog has room, he goes), and each
  reaction is tested to follow its cue within a reaction time.
- **Know which sync points matter.** Steve: "You should always understand
  which synchronization points are important and which are coincidental."
  The important ones are causal: a cue and its reaction, or one thing that
  must be seen before another (the cat seen getting up before the camera
  clips him). The coincidental ones (where the husband happens to be when
  the dog arrives) are free, and a test never pins one: behaviours are
  generic, and tests check their invariants. Steve, on a test that did:
  "His ability to follow the owner should just work generically."
- **Script only what the camera sees.** Actors start where the on-camera
  action needs them; nothing is orchestrated out of sight. Steve: "Don't
  overcomplicate things that happen off camera."
- **Introduce a character within physics.** She may open the door mostly
  hidden, then step or lean out into view.
- **The actors never see the camera.** Their eyes go to what they would
  look at (the dog at his owner, and the tree as it goes down; the husband
  at the tree, the dog, the sidewalk and down the road), and a test holds
  that no gaze comes within 20 degrees of the camera.
- **We see him, not his back.** Steve: "He should very rarely look away
  from the camera... We should usually see him at least in profile. He
  should never stare directly at the camera either." Mostly realistic: his
  body faces the way he walks, and the director has him glance at the dog
  or look a bit toward the sidewalk, plausible, and we see his face:
  "People generally face the direction they're walking in, but they can
  turn their head toward the rest of the world."
- **Snappy, not hurried.** Reactions come the frame after their cue; the
  bodies still move at the speeds their bodies allow. Cues test the real
  geometry, never a stand-in.
- **Practised moves are the efficient ones.** She flicks the door ten
  degrees and lets it swing; the dog, waiting with his side to the front
  wall and his snout at the jamb, darts the instant there is room; she
  steps out behind him, squares up to look out, steps back in without
  turning, and pulls the door shut by its outer knob. Nobody is in
  anybody's way.
- **Actors perceive and predict.** The dog sees his owner, the truck and
  the tree, where they will be a moment on, and finds his way round them;
  he turns for where his owner is headed, so he rises once and steps no
  more than he needs.

### The watcher

**The dog's gaze is the number one invariant** (Steve: "It can't look away
from the owner!!!!! That is the number one invariant... correct by
construction and an assertion. Our gaze follows the dog's gaze."). From
three feet out the door to the end he looks at his owner (and, as it goes
down, the tree), every frame: his gaze is his own, his body turns to keep
it within his neck's reach, and the sim throws if it ever couldn't. The
only exception is running out of the house. He never faces the camera:
he is the observer, and his routes and turns stay side-on or away. One eye
always shows: his gaze never comes within `AWAY` of straight away from the
camera, and when neither eye faces us the near one peeks over his crown.

### The picture

- **The art never shows a thing wrong; it refuses.** A pose it can't draw
  truly yet (a robot lying down, steaming, cross) throws, loud, rather than
  being approximated.
- **What covers what is geometry's.** The truck, the tree and each of his
  limbs are objects ordered by the planes between their hulls, so an arm
  over the tree and the tree over his legs both show; a stated rule only
  where geometry can't speak (two limbs at a joint; getting out of the
  cab, inside its box: the side the camera sees it from decides). The
  background still sorts by one depth a primitive, so long things there
  are drawn in strips: walls in one-metre tiles, hedges in sections, roof
  slopes in strips sorted at their eaves (`tests/painting.test.mjs`).
- **Look at consecutive frames wherever something moves.** A contact sheet
  of one frame a second hides a snap between two frames.
- **Check the exact thing asked for, large, from the scene's camera.**
  Steve: "Did you see one frame where the tree is tucked under his arm?"
  State the relationship as numbers (the elbow outside the tree, below the
  shoulder) and a test, then look at full-size frames, from every camera.

## How we work

- **Follow each direction literally, and test it before showing.** Steve:
  "I asked you to let the dog out as soon as the truck pulls in. Without
  that direction followed, the rest of the camerawork makes no sense."
  Every cue he gives ("as soon as X, Y") becomes a test that Y follows X.
- **Never hand over half-finished work.** Steve: "don't have me review half
  finished work, please." Before a "watch this" link, every direction is
  met and tested, and the frames round every cue have been looked at.
- **Stop and ask while problem-solving.** Steve: "Please continue to stop
  to ask me questions when you get into problem-solving." A fix that needs
  a judgment call (a timing, a geometry choice, a workaround) is laid out
  as a reading and one question, with a lean, before it is built. An hour
  spent tuning millimetre margins is the sign to stop and ask.
- **Correct by construction, failing fast.** Steve: "We should have code
  that's correct by construction? It's supposed to be a simulation." The
  world refuses impossible states (the sim stops when a body walks into
  the truck) rather than the drawing coping; a planner computes its answer
  by simulating what will really happen (the yank) rather than a formula
  plus a margin; a number is never nudged to fix an order or a miss. Two
  margins failing in a row is the sign to rebuild the piece.
- **Tests are invariants, never fingerprints.** No test compares pixels or
  replays a frame; each states something that must be true of the story or
  the physics. When behaviour changes on purpose, the test is rewritten to
  state the new rule, not loosened. Every bound in a test traces to the
  director or to a stated reason, and a test on a motion that was never
  right is debt, not a guard.
- **Refactors are byte-identical.** `tools/record.mjs` hashes every frame's
  world and drawing, for any scene by its name; a refactor writes the same
  file. Scene truck-arrival is the final cut (Steve, 12-13), so its record guards it,
  and each later scene's record guards its refactors the same way.
- **Every frame in its thirtieth of a second.** The card shoots each frame as it
  plays (Steve 12-23: "rendering frames in real time with no head start"), so
  the sim and the painter share 33 ms a frame, and the player names on the dev
  console every frame it had to skip. At playback the costly checks are off
  (the world's solidity: the tests and tools run them); the cheap ones stay. A
  missed frame is chased to its cause by measuring (the frame's sim and paint
  times, then a profile), and fixed in general and exactly, the records
  byte-identical: what doesn't change is worked out once (the cover order's
  answer for boxes kept from frame to frame, the netted tree's radii along its
  length), a question is asked of the cheapest thing that knows its answer (a
  routine's phase, of its plans' state, not of a whole pose), and whole things
  are decided before their pieces (the cover order's objects parted by a
  plane: docs/depth-order.md). A plan made mid-scene, once what it needs is
  known (his tree routine, once the truck has parked), must be quick: it holds
  up the frame it is made in.
- **Tiny modules.** Each module solves one problem or models one thing,
  so it can be read alone, and shared code makes the rest (one spine, one
  quadruped), never a second copy.

## How to build a motion

The tree pull taught it (Steve, 12-13 and 12-14).

1. **Isolate it in a study**, decoupled from the scene: "studies are meant
   to be one-time studies that are decoupled from bigger work." A study
   lives in `scenes/studies/`; it may change the props and the body (the
   lifted truck; his human proportions with cartoon charm) without
   touching the scene. The study's own code is throwaway; its physics
   modules are kept, and go into the scene as tasks on the call sheet,
   cued by events and checked by retakes. Once the scene plays it, the
   study is retired, its page and deployment too (Steve: "We can always
   resurrect key pieces from git"); the tree pull study went 12-20.
2. **Start from an ideal stance, then work outward:** the pull before the
   walk-in.
3. **Do the math first:** a few key poses by quick trig ("humans do basic
   spatial planning"), shown on a plan page (the pull's was `pull_plan.html`), then LERP
   between them ("you CAN get away with lots of LERPing";
   `world/milestones.mjs`). Every frame's elbow is solved from the real
   shoulder, so arms are whole in every frame.
4. **Get it wrong quickly** rather than build a lot and miss the basics.
5. **Comedy over feats.** When a move fights the body, change the move:
   the cradle was dropped for a drag ("Let's have him drag the tree
   instead").

## Running it

From the repo's root:

    node --test v4/tests/*.test.mjs
    node v4/tools/run.mjs 1 [scene]               # a scene as text, a line a second (truck-arrival if none)
    node v4/tools/frames.mjs <out> 0 47 1 [scene] # PNGs and contact sheets (reel seconds), of the cut or one scene by name
    node v4/tools/closeup.mjs dog <out.png> 24.4 27.6 0.1 [scene]   # one actor close up, frame by frame (sim seconds)
    node v4/tools/dog_sheet.mjs <out.png>         # the dog's turnaround
    node v4/tools/robot_sheet.mjs <out.png>       # the robots' turnaround
    node v4/tools/record.mjs <out file> [scene] [pixels]  # every frame hashed, for refactors (truck-arrival if none); pixels: the picture at every cue
    node v4/tools/bundle.mjs <out folder>          # the page and card.js, its modules in one script, as deployed

To open `play.html` (the cut; `?scene=entering-house` for one scene, no fades), serve the v4 folder over http (ES modules don't load
from `file://`); the card needs nothing outside the v4 folder. Deployed, its
modules are one script, `card.js` (`tools/bundle.mjs`: no cycles among them, and
imports and exports of the forms its header lists; `tests/bundle.test.mjs`). The browser
tools (frames, closeup, the sheets) take their pictures through
`tools/shoot.mjs`, which drives headless Chromium with `tools/chromium.mjs`
(a copy of roc-apps' driver, kept on purpose). Chromium itself is
Playwright's build, found where `PLAYWRIGHT_BROWSERS_PATH` says.
