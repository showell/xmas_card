# v4: every frame leads to the next

v4 shoots the card the way a set does: one scene at a time, each run once,
frame by frame, and stored. Its first scene is 1a, the arrival: from the
truck on the street to the tree set down halfway across the lawn.

## The frame

Every frame (`world/sim.mjs`), in this order:

1. Free objects move on their momentum from the last frame (the door
   swinging, the tree falling).
2. Carried objects wait for their actor.
3. Actors perceive the world: what moved in step 1, everyone else where they
   were, the last frame's sounds and events, and the choices already made
   this frame. A sound is heard on the same side of the front wall (or
   anywhere, if loud: the truck stopping); an event is seen by everyone
   (the dog is out the door).
4. Actors choose: the scene's primary first, then the rest by rank (wife,
   husband, cat, dog).
5. Actors move. A position moves by the last frame's velocity; this frame's
   acceleration changes the velocity, which shows only in the next frame
   (`world/body.mjs`); a body that moves by its limbs (the dog stepping
   round) moves by them now, never while it chooses. A body can change its
   mind in a frame, but not where it is.
6. Carried objects move with their actor, and a rider with his vehicle.

## The call sheet

A scene (`scenes/arrival.mjs`) is a call sheet. For each actor it lists the
directions, each perhaps waiting on a cue the actor must perceive (the wife
waits for the engine to cut). It also lists the standing orders (the dog
goes to his owner and keeps clear of the tree; the cat watches from the
sill until he jumps down, then idles on the floor). It sets no times. Each direction ends when it is true in the world,
and the scene takes its natural length. Its last frame is saved as the next
scene's starting state, for continuity.

## The layout

Every thing in the world is its own small module, and a composite places
its parts: a part owns its own sizes, its composite owns where it goes.
A module that has a place exports `place(...)` (plain numbers) and, if it
is seen, `draw(prims, cam, ...)`; an actor exports `start`, `gait`,
`tasks` and `standing`. To try a size, change it in the module of the
thing that has it.

| Folder | What it holds |
|---|---|
| `world/` | the lot (`plan.mjs`: places the house and the exterior together, the truck's parking and the story's spots), the lot as the actors use it (`places.mjs`: rooms, walks, walls), the frame loop (`sim.mjs`) and its `clock`, how a walker moves (`body.mjs`), a body that bends in the middle (`spine.mjs`: the dog's and cat's spines, the robots' waists), a four-legged animal's skeleton (`quadruped.mjs`), blending shapes (`blend.mjs`), a body in the air (`flight.mjs`), pose numbers easing (`ease.mjs`), hearing a sound start (`hearing.mjs`), points and headings on the ground (`ground.mjs`), `numbers` (clamp, approach), ways round obstacles (`ways.mjs`) and segments on the ground (`segments.mjs`) |
| `pace/` | how fast to go: `braking` (the fastest that still stops, or slows for a corner, in time), `follow_path` (along points, face first), `turning` (how turning slows a body, and when a turn is done) and `eased_axis` (an axis that eases in and out: the tripod's pan, tilt and zoom) |
| `look/` | aiming a head, eye or lens: `focus` (where the one looked at is), `predict` (where someone is headed), `aim` (yaw and tilt at a point, and back), `turn_toward` (at a bounded rate), `away_cheat` (never straight away from the camera). The camera aims through `aim`; the dog's neck uses all four; her head and the cat's through small adapters (`actors/wife/watches_dog.mjs`, `actors/cat/head_aim.mjs`) |
| `house/` | the house (`house.mjs`) composed of `garage`, `bedroom`, `bathroom`, `kitchen`, `hall` (the main corridor), `front_door` and `living_room`, with its `windows`, `roof` and `lights`; how the front door swings (`door_opening.mjs`) |
| `outside/` | the exterior (`exterior.mjs`) composed of the front fixtures, `yard`, `road`, `sidewalk`, `driveway` and `walkway` (up to the door), and `hedges`, `neighbours` and `firs` |
| `actors/` | `husband`, `wife`, `dog`, `cat`: each one's body, what it knows how to do, and its standing orders; their parts in `dog/` (size, poses, pose blending, skeleton, gaits, owner, neck and gaze, what he watches, the dart out, lying down, lying watching, attention, which paw steps next (twist), a paw step, standing up, turning on his feet, standing watching, keeping by his owner, what is in his way, where beside him), `cat/` (his pose numbers, head aim, watching, at rest, the jump down) and `wife/` (her door tasks, her eyes on the dog) |
| `props/` | the `tree` (in the bed, held, falling, and the rules for carrying it), the `truck` (its body, its seat, its look) and `truck_turn` (how it is driven in: the way in and the steering, behind a two-name API) |
| `crew/` | camera 1: the `tripod` (the camera's body: it pans and zooms, smoothly, within its head's limits) and its `operator` (cameraman #1: he watches the set like an actor, follows his call sheet's cues, and sets where the frame's edges go; and when he rolls) |
| `scenes/` | each scene's call sheet (`arrival.mjs`: the directions and their cues, who leads, when to cut) and its continuity (`arrival_continuity.mjs`: where everything is at "action" and at "cut") |
| `draw/` | one stored frame through one camera (`draw.mjs`), each actor's figure (`figures.mjs`): the robots from 3-D rigs in the world, v1's robot given depth, every angle true (`robot/`: `build` (sizes, colours, and what it can draw), `rig`, `figure`; `tools/robot_sheet.mjs` draws their turnaround), the two quadrupeds from one shared model (`quadruped/`: `rig`, `figure`, on `world/quadruped.mjs`), each animal saying only what is his own: the cat (`cat/`: `parts`, `rig`, `figure`, on `actors/cat/skeleton.mjs` and `shapes.mjs`), the dog, every angle but straight at the camera (`dog/`: `parts`, `trot`, `rig`, `eyes`, `figure`, on his skeleton in `actors/dog/skeleton.mjs`; `tools/dog_sheet.mjs` draws his turnaround), and the helpers (`painter.mjs`, `shapes.mjs`, `faces_camera.mjs`, `stand_up.mjs`) |
| `tests/` | the story's invariants on the world (`story.test.mjs`: the tree taller than the door and shorter than the ceiling, the husband big, the frame holding the action) and each scene's continuity and end state |

## Rules learned on the opening scene

- **Size things to the story first.** Every dimension serves a constraint
  the story sets: the tree is taller than the front door (2.1 m) and
  shorter than the ceiling (2.6 to 3.0 m); the husband is big (about
  2.1 m); the walk from the parked truck to the front door is about 8 m.
  Decide such sizes in the modules of the things that have them, and
  state each constraint as a test in `tests/story.test.mjs`.
- **Plan the yard as carefully as the house.** The opening scene's action
  is on the lawn and the driveway: where the truck parks, where the tree is
  set down, where the dog sits, all within one wide frame.
- **The outside matches the inside.** The house front is drawn from the same
  plan as the rooms: one storey (no stairs on camera), an attic we never see, a garage with a garage door, and every room
  reachable through a door.
- **Long things are drawn in strips.** The painter sorts each primitive by
  one depth, so a long hedge, a wall or a roof slope drawn as one polygon
  sorts wrongly against what stands beside it. Walls are drawn in one-metre
  tiles, hedges in one-metre sections, and roof slopes in one-metre strips
  sorted at their eaves.
- **Carried things are held at their centre of gravity.** He carries the
  tree at its middle, under his arm, on the side away from the camera.
- **A door is pulled by its knob, and coasts.** Whoever opens it stands
  clear of its swing, and a test checks that the swing never passes through
  anyone. Let go, it coasts on its momentum against its hinge's friction to
  a definite rest; someone who knows the door (she has let the dog out a
  thousand times) flicks it just hard enough to coast to the angle she
  wants (`house/door_coast.mjs`). Let go, it only slows.
- **Practised moves are the efficient ones.** She flicks the door ten
  degrees and lets it swing; the dog, waiting with his side to the front
  wall and his snout at the jamb, darts the instant there is room; she
  steps out behind him (he is faster than she needs to be), leans out to
  look, steps back in without turning, and pulls the door shut by its outer
  knob. Nobody is in anybody's way.
- **One event leads to the next.** Every cue is an explicit sound or event
  (the engine cutting, the dog clearing the threshold, the dog three feet
  out), and each reaction is tested to follow its cue within a reaction
  time. Know which synchronization points matter (the cat must be seen
  getting up before the camera clips him) and which are coincidental (where
  the husband is when the dog reaches him).
- **Script only what the camera sees.** Actors start where the on-camera
  action needs them (she is already holding the knob); nothing is
  orchestrated out of sight.
- **Actors perceive and anticipate.** The dog sees his owner, the truck and
  the tree, and where his owner and the tree will be a moment on, and
  finds his way round them (`world/ways.mjs`).
- **The dog is the watcher.** Our gaze follows his. From three feet out
  the door to the end he looks at his owner, every frame: his gaze is his
  own (the drawing only shows it), his body turns to keep his owner within
  his neck's reach, the sim throws if it ever couldn't, and a test checks
  every frame. He never faces the camera; he is drawn from a rig in the
  world (`draw/dog/`), so every other angle shows truly, the back of
  his head included. One eye always shows: one cheat keeps his gaze off
  straight-away-from-camera (`AWAY`, `look/away_cheat.mjs`), and when neither eye faces us the
  near one peeks over his crown.
- **Snappy, not hurried.** Reactions come the frame after their cue; she
  opens the door only as far as the dog and her lean need (worked out from
  the geometry, not set); the dog darts. Cues test the real geometry (the
  door's panel against his actual way out), never a stand-in angle.
- **Bodies do only what the animal can.** A cat twists in the air as he
  leaps; he never spins round on the sill. A dog turns on his feet before
  he lies down, and lying, never turns on the ground: his neck turns first;
  past a lazy turn of it he rises onto his front paws and shuffles them,
  his spine bending; when it can bend no more, the hind paw on the outside
  of the turn steps and his hips come round (`actors/dog/twist.mjs`); and
  as his owner gets further off, he gets up on all fours, ready to trot. A
  planted paw never slides, and his body turns only while a paw is in the
  air; the tests hold all of it.
- **Actors predict.** The dog reads where his owner is headed and turns
  for that, so he rises once and steps no more than he needs.
- **The art never shows a thing wrong; it refuses.** All four actors are
  3-D models drawn from rigs in the world, truly from whatever angle the
  camera sees them; they twist (spine, waist), lean, and use their limbs.
  Shared code makes them: one spine, one quadruped for the dog and the
  cat. A pose the art can't draw yet (a robot lying down, steaming, cross)
  is refused, loud, never approximated.
- **Look at consecutive frames wherever something moves.** A contact sheet
  of one frame a second hides a snap between two frames; the continuity
  tests catch the snaps the eye misses.

## Running it

    node --test v4/tests/story.test.mjs v4/tests/arrival.test.mjs v4/tests/camera.test.mjs v4/tests/dog_art.test.mjs v4/tests/robot_art.test.mjs v4/tests/cat_art.test.mjs
    node v4/tools/run.mjs 1                       # the scene as text, a line a second
    node v4/tools/frames.mjs <out> 0 47 1         # PNGs and contact sheets
    node v4/tools/dog_sheet.mjs <out.png>         # the dog's turnaround, close up
    node v4/tools/closeup.mjs dog <out.png> 24.4 27.6 0.1   # one actor in the scene, close up, frame by frame (sim seconds)
    node v4/tools/robot_sheet.mjs <out.png>       # the robots' turnaround
    node v4/tools/record.mjs <out file>           # every frame hashed: a refactor writes the same file

To open `play.html`, serve the lane's root over http, because v4 imports
v3's art.
