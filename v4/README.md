# v4: every frame leads to the next

v4 shoots the card the way a set does. A scene is not animated; it is
simulated: four actors and a cameraman each perceive the world, choose
and move, one frame at a time, following a call sheet. The scene runs
once, every frame is stored, and the player only reads the stored frames.
The first scene is 1a, the arrival: from the truck on the street to the
tree set down halfway across the lawn.

The story it films is in [../docs/story/](../docs/story/README.md).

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
| `holdsTree(me, tree)` | optional: its hands' pose numbers on the tree it holds, written in step 6 |

**A view** is what the actor perceives this frame: `{ t, world, decided,
heard, heardSoFar, saw }`. **A decision** is plain data the sim applies in
step 5: `walk` `{ speed, heading }`, `gait`, `pose` (targets for its pose
numbers), `poseRates` (for this frame, in place of the actor's own), `posture`, `look`, `door` (a push on the door), `grip` (take or
move a hold on the tree: props/tree_carry.mjs), `release`, `drive`, `leap`, `dismount`, `sounds`, `events`,
and `done` (the direction is finished) with `keep` (this frame's decision
still stands). Tasks may also note what the actor knows (`me.at`,
`me.down`, `me.attention`) and remember within a direction (`mem`).

An actor's parts are its own small modules in a folder of its name
(`actors/dog/`, `actors/cat/`, `actors/wife/`, `actors/husband/`), each one solving one
problem or modelling one thing.

## The call sheet

A scene (`scenes/arrival.mjs`) is a call sheet: for each actor, a list of
directions `{ do, cue, react, ... }`, each a task, perhaps waiting on a
cue the actor must perceive (the wife waits for the engine to cut). Cues
are sounds and events in the world ("the truck stops", "the dog darts",
"the tree is off the truck"), or the world's real geometry (the door's
panel clear of the dog's way out), never a time. Each direction ends when
it is true in the world, and the scene takes its natural length. Its
continuity (`scenes/arrival_continuity.mjs`) is where everything is at
"action" and at "cut", for the next scene.

## The crew

The camera is a body too: on a tripod (`crew/tripod.mjs`) whose pan, tilt
and zoom are eased axes, rates that change within limits and can always
brake on their target. The operator (`crew/operator.mjs`) is an actor of
the crew: he perceives the set, follows his own call sheet's cues, and
says where the frame's edges go.

## Drawing

Drawing reads plain numbers from a stored frame (places, headings, pose
numbers) and nothing else: no story, no timing. `draw/draw.mjs` draws one
frame through one camera; everything in it pushes primitives with their
depths (`draw/polygons.mjs` builds them), and `draw.mjs` paints them far to
near.

**All four actors are 3-D models**, rigs in the world projected through
the camera, true from every angle; they twist, lean, and use their
limbs. They are built from shared parts:

- **a body that bends in the middle** (`world/spine.mjs`): the dog's and
  cat's spines, the robots' waists;
- **one quadruped** for the dog and the cat: a skeleton
  (`world/quadruped.mjs`), a rig and a painter (`draw/quadruped/`), each
  animal saying only what is his own (shapes, head, colours, eyes, tail,
  gait);
- **the robots** (`draw/robot/`): v1's robot given depth.

v4 stands alone: the little it kept from the earlier versions (v1's
robot, its walk, the tree and the truck) lives in v4's own modules.

**The art never shows a thing wrong; it refuses.** A pose it can't draw
truly yet (a robot lying down, steaming, cross) throws, loud, rather than
being approximated.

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
| `world/` | the lot (`plan.mjs`: the house and the exterior placed together, the truck's parking and the story's spots), the lot as actors use it (`places.mjs`: rooms, walks, walls), the frame loop (`sim.mjs`) and its `clock`; bodies: a walker (`body.mjs`), a body in the air (`flight.mjs`), a body that bends (`spine.mjs`), a quadruped's skeleton (`quadruped.mjs`), pose numbers easing (`ease.mjs`), blending shapes (`blend.mjs`), a robot's body (`robot_body.mjs`: sizes, hips and shoulders, its upper body's frame); a seeded random (`random.mjs`); hearing a sound start (`hearing.mjs`); geometry: points and headings (`ground.mjs`), `numbers`, segments (`segments.mjs`) and ways round obstacles (`ways.mjs`) |
| `pace/` | how fast to go: `braking` (the fastest that still stops in time), `follow_path` (along points, face first), `turning` (how a turn slows a body; when a turn is done), `eased_axis` (an axis that eases in and out), `eased_move` (a point along a straight line, easing in and out) |
| `look/` | aiming a head, eye or lens: `focus` (where the one looked at is), `predict` (where someone is headed), `aim` (yaw and tilt at a point), `turn_toward` (at a bounded rate), `away_cheat` (never straight away from the camera) |
| `actors/` | the four actors and their parts: `dog/` (size, poses, skeleton, gaits, owner, neck and gaze, what he watches, the dart out, lying down, lying watching, attention, which paw steps next, a paw step, standing up, turning on his feet, standing watching, keeping by his owner, what is in his way, where beside him), `cat/` (shapes, skeleton, pose numbers, head aim, watching, at rest, the jump down), `wife/` (her door tasks, her eyes on the dog), `husband/` (his size, his hands on what he holds, his glances, scene 1a's hoist plan; and the pull study's plans: `footwork` (fitted steps from the cab door into the reach), `pull_plan` (the pull's two poses and his rebuilt physique), `slide_off_plan` (backing up with it, letting go, the tree tipping over the bed's edge)) |
| `props/` | the `tree` (its sizes, falling, resting), `tree_carry` (where it lies in the bed and trails after hands, held, and the rules for carrying it) and its look (`tree_art`), the `truck`, its sizes (`truck_size`, for its body and its look alike; a truck may carry its own, as the study's lifted truck does), its look (`truck_art`, its boxes for its sizes) and `truck_turn` (how it is driven in) |
| `house/` | the house (`house.mjs`) composed of its rooms, `front_door`, `windows`, `roof` and `lights`; how the front door swings (`door_opening.mjs`) and coasts (`door_coast.mjs`) |
| `outside/` | the exterior (`exterior.mjs`): `yard`, `road`, `sidewalk`, `driveway`, `walkway`, `hedges`, `neighbours`, `firs` |
| `crew/` | camera 1: the `tripod` and its `operator` |
| `scenes/` | each scene's call sheet and its continuity; `studies/`, one piece of action worked out away from the story, decoupled from it (Steve: "studies are meant to be one-time studies that are decoupled from bigger work"): `tree_pull`, the tree off the truck, played straight from its plans |
| `draw/` | a frame through a camera (`draw.mjs`); the actors' figures (`figures.mjs`, all four; the house asks for the cat's, seen through his window): `robot/` (`build`: sizes, colours and what it can draw; `rig`, its limbs reaching by `reach`; `figure`), `quadruped/` (`rig`, `figure`, and `eyes`: which face the camera), `dog/` and `cat/` (their parts, rig and figure, the dog's trot and eyes); helpers (`polygons`, `wall_tiles`, `colour`, `shapes`, `faces_camera`); the depth order by construction (docs/depth-order.md): `hulls` (boxes round what is drawn), `cover_order` (who covers whom, by geometry; throws when it can't say), `group` (the husband, his truck and the tree as one group in that order; so far only the studies draw with it) |
| `tests/` | invariants: the story's sizes (`story`), the scene's continuity, cues and physics (`arrival`), the camera (`camera`), each model's art (`dog_art`, `robot_art`, `cat_art`), the painter's truck rule (`painting`), the cover order (`cover_order`) |
| `tools/` | looking and checking (below); `shoot` and `chromium` take the browser tools' pictures, `server` serves v4 to them |

## Rules learned on the opening scene

**The world**

- **Size things to the story first.** Every dimension serves a constraint
  the story sets: the tree is taller than the front door (2.1 m) and
  shorter than the ceiling (2.6 to 3.0 m); the husband is big (about
  2.1 m); the walk from the parked truck to the doorstep is about 7 m (6 to 8).
  State each as a test in `tests/story.test.mjs`.
- **Plan the yard as carefully as the house.** The action is on the lawn
  and the driveway: where the truck parks, where the tree is set down,
  where the dog lies, all within one wide frame.
- **The outside matches the inside.** The house front is drawn from the
  same plan as the rooms: one storey, an attic we never see, a garage
  with a garage door, every room reachable through a door.
- **Long things are drawn in strips.** The painter sorts each primitive by
  one depth, so walls are drawn in one-metre tiles, hedges in sections,
  roof slopes in strips sorted at their eaves.
- **What an actor holds is painted among his parts.** A figure is sorted
  as one piece; the tree he holds is painted with his limbs (as the truck
  paints its load), or an arm round it could never show over it.

**The physics**

- **Bodies do only what the animal can.** A cat twists in the air as he
  leaps; he never spins round on the sill. A dog turns on his feet before
  he lies down, and lying, never turns on the ground: his neck turns
  first; past a lazy turn he rises onto his front paws and shuffles them,
  his spine bending; at its limit the outside hind paw steps; as his owner
  gets far off he stands up on all fours. A planted paw never slides; his
  body turns only while a paw is in the air.
- **Carried things are held at their centre of gravity.** A tree's sits
  toward its butt. He is right-handed: he carries it tucked under his
  right arm (his arm outside it, the forearm under it, the netting
  squeezed against his ribs), where it hides only his torso. The tree is
  seen whole, and his face (for his reactions) and his legs (for his
  motion) always show. He unloads it as a big, strong, graceful man does
  (his trouble comes later, with the mesh). His footwork is unconscious
  and sure: he walks round the truck's corner in one curve so his feet land
  square at the tailgate, bending in as they do, and from there to the
  drop he twists and leans instead of shuffling (no turn on the spot over
  0.3 radians). He grabs its tip with his strong hand and nudges it over
  so it swings round on its butt; takes it in both hands further up and
  yanks, stepping back, so it slides on in its mesh till its centre of
  gravity is just inside the bed's end (real friction; he lets go just so
  fast); leans in once more from where he stands, hooks his arm over it,
  and in one fluid move lifts it clear as he backs it straight out, before
  he turns. He carries it on one curve, into his mark. Held in the bed, it trails after his
  hands like a trailer. He sets it down facing east, so it comes down on
  his south side and his eyes go down to it, toward the camera's side.
- **The truck is solid, and painted truly.** No body on foot comes within
  a foot's breadth of its footprint (truck.mjs CLEAR); only getting out of
  the cab is a body inside it, moving out. The sim stops on any step
  further in, so a bad path fails loudly instead of drawing him through
  it. The spots round it move with it (it parks a little askew). Against
  the painter, a body is a column and the truck a box on the ground: the
  truck covers a body exactly when the line on the ground from the camera
  to it crosses the footprint; else the body, where they overlap, covers
  the truck (tests/painting.test.mjs). That is one pair done by hand; the
  general design, hulls and a "who covers whom" graph for every object,
  is docs/depth-order.md (being built).
- **Pace is the director's.** A direction may carry `quick` (so many times
  his usual quickness: speeds times it, accelerations times its square, so
  every move keeps its shape); scene 1a's ZIPPY runs him from the cab to
  the drop, and the hoist's own BRISK on top. The yank's strength is the
  tree's physics, not his pace. The director calls cut only once the
  camera has framed its last mark too.
- **An arm goes round what it holds, never through it.** Each elbow goes
  out the way its hand holds the thing; an arm reaching across his middle
  comes forward instead. A hand lets go before what it held can pin it
  against him.
- **Hands are where the thing held is, by construction.** The grip says
  where on the tree his hands are; the tree is placed from the grip, and
  his hands from the tree, every frame. Nobody keeps two sets of numbers
  in step.
- **A door is pulled by its knob, and coasts.** Whoever opens it stands
  clear of its swing. Let go, it coasts against its hinge's friction to a
  definite rest, and only slows; someone who knows the door flicks it just
  hard enough to coast to the angle she wants.

**The acting**

- **One event leads to the next.** Every cue is an explicit sound or event,
  and each reaction is tested to follow its cue. Know which sync points
  matter (the cat must be seen getting up before the camera clips him) and
  which are coincidental.
- **The actors never see the camera.** Their eyes go to what they would
  look at (the dog at his owner, and the tree as it goes down; the husband
  at the tree, the dog and down the road), and a test holds that no gaze
  comes within 20 degrees of the camera.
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
- **Script only what the camera sees.** Actors start where the on-camera
  action needs them; nothing is orchestrated out of sight.

**The watcher**

- **The dog is the watcher.** Our gaze follows his. From three feet out
  the door to the end he looks at his owner (and, as it goes down, the
  tree), every frame: his gaze is his own, his body turns to keep it
  within his neck's reach, and the sim throws if it ever couldn't. He
  never faces the camera. One eye always shows: his gaze never comes
  within `AWAY` of straight away from the camera, and when neither eye
  faces us the near one peeks over his crown.

**The picture**

- **The art never shows a thing wrong; it refuses** (see Drawing).
- **Look at consecutive frames wherever something moves.** A contact sheet
  of one frame a second hides a snap between two frames.

## How we work

- **Tests are invariants, never fingerprints.** No test compares pixels or
  replays a frame; each states something that must be true of the story or
  the physics. When behaviour changes on purpose, the test is rewritten to
  state the new rule, not loosened. Every bound in a test traces to the
  director or to a stated reason.
- **Refactors are byte-identical.** `tools/record.mjs` hashes every frame's
  world and drawing; a refactor writes the same file.
- **Tiny modules.** Each module solves one problem or models one thing,
  so it can be read alone, and shared code makes the rest (one spine, one
  quadruped), never a second copy.

## Running it

From the repo's root:

    node --test v4/tests/*.test.mjs
    node v4/tools/run.mjs 1                       # the scene as text, a line a second
    node v4/tools/frames.mjs <out> 0 47 1         # PNGs and contact sheets (movie seconds)
    node v4/tools/closeup.mjs dog <out.png> 24.4 27.6 0.1   # one actor close up, frame by frame (sim seconds)
    node v4/tools/dog_sheet.mjs <out.png>         # the dog's turnaround
    node v4/tools/robot_sheet.mjs <out.png>       # the robots' turnaround
    node v4/tools/study.mjs tree_pull <out.png> 0 7 0.5   # a study from three sides (its seconds)

`study.html?study=tree_pull` plays a study as a movie (camera 1 first, the
scene's tripod; frames the group's order refuses show the refusal in red),
and `pull_plan.html` draws the pull's two poses with their numbers.
    node v4/tools/record.mjs <out file>           # every frame hashed, for refactors

To open `play.html`, serve the v4 folder over http (ES modules don't load
from `file://`); the card needs nothing outside the v4 folder. The browser
tools (frames, closeup, the sheets) take their pictures through
`tools/shoot.mjs`, which drives headless Chromium with `tools/chromium.mjs`
(a copy of roc-apps' driver, kept on purpose). Chromium itself is
Playwright's build, found where `PLAYWRIGHT_BROWSERS_PATH` says.
