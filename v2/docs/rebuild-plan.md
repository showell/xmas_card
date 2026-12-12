# The rebuild by role: the plan

**Superseded (12-12):** the card is being rewritten from scratch in `v3/`
([architecture](../../v3/docs/architecture.md)). This plan is kept as v2's
record and a source to crib from.

This plan rebuilds the v2 card around the roles on the set
([roles.md](../../v3/docs/roles.md)) and the agreed cast ([characters.md](../../v3/docs/characters.md)).
Those two docs are the source of truth, in that order. Where they are
silent on staging, v1's staging (script.js at the repo's root) is the base,
as characters.md says. Where story-plan.md or engine-design.md differ from
them, they win, and the last slice brings the other two into line.

## Where the rebuild stands

Slice 1 was started and is paused. Its commits run from d1bd010 to
6ff5801. It built the director's controller, the computed cameras, the edit
list and the supervisor's runner by role, and it staged the lawn up to the
door being opened (events 1.1 to 1.39). The card plays scene 1 only.

`node v2/supervisor/check.mjs` at 002f494 (the docs since 6ff5801 changed no
code) reports 4 errors and 0 warnings, all on the lawn:

| owner | rule | the error |
|---|---|---|
| director | covered | 1.5: the dog 44 per cent covered by the wife (shot 1c) |
| director | covered | 1.28: the netting (the bag) 52 per cent covered by the robot (shot 1i) |
| director | covered | 1.28: the scissors 96 per cent covered by the robot (shot 1i) |
| crew | size | 1c: the dog at 13 per cent of the frame's height from movie 4.70, under the 20 per cent asked |

The story was finished after slice 1 paused, and it moved scene 1's end:
the doorway now belongs to scene 1 (see "The scenes" below). So scene 1's
staging is not done at 0 errors on today's events; it also stages the
doorway.

**Slice 1's later staging work is parked** on the branch
`v2-slice1-parked` (73a3d75). It is kept as reference, not as a base:
the staging waits until the story's machines and events are rewritten to
[machines.md](../../v3/docs/machines.md) (slices 2 and 3 in section f), and then
starts again from those events. What v2 itself holds of slice 1 (the
controller, the computed cameras, the edit list, the runner by role)
stays.

**The order from here** (section f): the machines design (done:
[machines.md](../../v3/docs/machines.md)); then the engine's mechanism gaps
(machines.md section 9), with a plant per new guard form; then
`story/machines.js` and the events rewritten to the design; and only
then staging, cameras and cuts, scene by scene.

`tools/check.test.mjs` is the old plant file. It edits scenes 1 and 2 as
written and was never rebuilt, so it is not a gate until the per-role plants
replace it.

## The scenes

The story no longer fits v2's eight scenes. v2 split the outdoors into two
scenes, the lawn and the doorway; characters.md runs them as one action
("right after the first sproing he opens the front door"), and v1 played
them as one scene. So the outdoors is one scene again, and the card has
seven.

| scene | what happens (characters.md) | today's event file (v2) | v1 |
|---|---|---|---|
| 1 Outdoors | home with the tree, the first sproing, the doorway, the second sproing, in with the tree (mishaps 1 and 2) | story/scene1.js and story/scene2.js | scene 1 |
| 2 The tree indoors | the bow pulled, the tree propped with books, the cat to the armchair (mishap 3) | story/scene3.js | scene 2 |
| 3 The static charge | the shuffling, the star, the pink one, eight up, the zap, seven peeled back (mishap 4) | story/scene4.js | scene 3 |
| 4 The patient re-hang | the side table, eleven up, the first split screen with the kitchen (mishap 5) | story/scene5.js | scene 3, end |
| 5 The turkey and the strike | the call, the aerial walk, his hasty opening of the oven, the cat's strike, the walk back (mishap 6) | story/scene6.js | scene 4 |
| 6 Trusting the cat | the wreck, the glance at the cat, the lecture (mishap 7, to her hand) | story/scene7.js | scene 4, end, and 5 |
| 7 The ending | the clue, the bolt, the bone, the smile, the pink one hung (her beats 5 and 6) | story/scene8.js | scene 5 and 6 |

How the files follow the new numbers is decided under "Open questions".

## The pipeline in one picture

```
story/ (the script: events, who does what and why)
   │
   ▼
director/   controller: story time + staging + the shot plan (per beat)
   │
   ▼
actors/ + set/   the world over time: poses, props, the floor plan
   │
   ▼
crew/       per take, per frame: camera position, aim, lens (computed)
   │
   ▼
editor/     the edit list: which take or panes at each movie second
   │
   ▼
render/     draws a frame; sound/ lays its lettering over it

supervisor/ checks every stage and names the role that owns each error
```

Each stage reads only the stages above it, and none of them changes what a
stage above decided. When a stage can't do its job with what it was given,
it raises an error routed to the owning role. It never patches around the
problem.

## (a) Every module and check, by role

Legend: **keep** (moves only, if at all), **rewrite** (same job, new shape),
**split** (its parts go to two roles), **delete**. The status column says
whether the module exists today: **built** (done in slice 1, perhaps only
for scene 1), **moved** (moved, unchanged), or **to do**.

The new folders are role names: `director/`, `editor/`, `crew/`,
`actors/`, `set/`, `sound/`, `supervisor/`, plus `story/` (the script),
`render/` (the renderer) and `showrunner/` (director's mode, the
showrunner's tool). Every move not yet made is a proposal that needs a yes
before it happens.

### The director

| now | becomes | status | what changes |
|---|---|---|---|
| (none) | `director/controller.js` **new** | built | Reads the staging against the solved story and writes the shot plan (section b). It checks the director's principles on the plan: owner and reason, shot type and movement, the side of the line, a close-up's reason, the one shake. The split check comes with slice 7. |
| (none) | `director/staging/scene1.js` .. `scene7.js` **new** | scene 1 built through the door opened (1.35); the doorway to do; scenes 2 to 7 to do | The director's authored choices per beat: marks, facings, shot type, subject, side of the line, movement, coverage and reasons. |
| `engine/events.js` | **split**: the format and lint stay with the script (`story/format.js`); the time solver goes to `director/story_time.js` | to do | Timing belongs to the director (principle 13). |
| `story/beats.js` | `director/beats.js`, **keep** | moved | A beat is the unit of the shot plan, so every beat names its action. |
| `engine/floorplan.js` marks | marks move to `set/`; the director names marks, it doesn't define them | to do | |

### The editor

| now | becomes | status | what changes |
|---|---|---|---|
| `engine/clock.js` | `editor/clock.js`, **keep** | moved | Story time and movie time, holds and skips. Its `optional` field goes with the blame gag (slice 3). |
| each scene's `holds` | `editor/cuts/scene1.js` .. `scene7.js` **move** | scene 1 built for the lawn; the rest to do | Holds, skips and the take chosen for each beat, each with its reason. Times are anchored, never written. |
| `engine/crew.js`: which shot is live, split panes opening and closing | `editor/edit_list.js` **rewrite** | built: cuts and holds; splits to do (slice 7) | The edit list (section b). |
| `engine/movie.js` | `editor/movie.js`, **keep** | moved | Assembles the edit list, the tail and the title card. |

### The camera crew

| now | becomes | status | what changes |
|---|---|---|---|
| `engine/crew.js`: camera, aim, fov, follow, track, move | `crew/cameras.js` **rewrite** | built for establishing, wide, two-shot, medium and close-up, still and pan, the declared shake, and `over` and `foreground`; dolly, track, crane and split panes to do | Positions are computed, not written. From the shot type, the subject, the side of the line and the movement, the crew solves position, height, aim and lens on every frame. A shot it can't frame becomes an error to the director (rule `staging`). |
| `engine/camera.js` | `crew/projection.js`, **keep** | moved | world.js's projection, held to it by camera.test.mjs. |
| `story/crew.js` (the list of establishing wides) | **delete** | to do (the file is still there) | The shot type in the plan replaces it. |
| the `camera`, `aim` and `fov` numbers and the `shots` lists in scene files | **delete** | to do (slice 11) | |

### The actors

| now | becomes | status | what changes |
|---|---|---|---|
| `engine/laws.js` | `actors/laws.js`, **keep** | to do | Gait and timing. Props' laws (the spring, the swing, the roll) go to `set/laws.js`. |
| `engine/mood.js` | `actors/mood.js`, **rewrite** | to do | Only the three moods characters.md gives: hasty, frustrated and resourceful. Other moods go. |
| `engine/poses.js`, `art/gestures.js` | `actors/poses.js`, `actors/gestures.js`, **keep** | to do | |
| `engine/gaze.js` | `actors/gaze.js`, **keep** | to do | The pets watch the action. The cat faces it at all times. |
| `art/figures.js` | **split**: characters to `actors/figures.js`, props to `set/figures.js` | to do | |
| `story/faces.js` | `actors/faces.js`, **rewrite** | to do | Mostly neutral; frustration at setbacks; a mild smile at a revelation; his one big smile at the very end. |
| `story/machines.js` (the characters) | `story/cast.js` | to do | The cast's traits, tempos and starting marks; the actors' machines rewritten to [machines.md](../../v3/docs/machines.md) in slice 3. |
| `art/STUBS.md`, `tools/stubs.mjs` | `actors/`, **keep** | to do | Stubs with captions are allowed (showrunner principle 2), and listed. |

### Set and props

| now | becomes | status | what changes |
|---|---|---|---|
| `engine/floorplan.js` | `set/floorplan.js`, **keep** | to do | The one floor plan: marks, rooms, walls, the sill, the furniture. |
| `engine/stage.js` | `set/stage.js`, **keep** | to do (the front window is already a thing) | Every thing's box at a story second, shared by the art and the checks. |
| `art/props.js` | `set/props.js`, **rewrite parts** | the house lights built; the rest to do | Adds the pine needle (in place of the glitter), the star, the dog's bone and its jar, the cat's food, and more detailed books. Ornaments roll instead of shattering. The bag and rope are named as roles.md names them (today "netting" and "twine"), and the rope is shorter after the cut. |
| `engine/adapter.js` | `set/world_seam.js`, **keep** | to do | The one seam to the old card's world.js. |
| `engine/machines.js` | `core/machines.js`, **keep** | to do | The state-machine mechanism shared by actors and props. It has no role of its own. Slice 2 closes the gaps that [machines.md](../../v3/docs/machines.md) section 9 lists (G1 to G16), with `engine/events.js`. |
| `story/machines.js` (the props) | `story/props.js` | to do | Rewritten to [machines.md](../../v3/docs/machines.md) in slice 3. |

### Sound

| now | becomes | status | what changes |
|---|---|---|---|
| events' `sounds`, render.js's lettering pass | `sound/track.js` **new** | to do | A track of sound events, each derived from a story event and landing on its frame. The lettering renders the track. |
| `story/lettering.js` | `sound/lettering.js`, **keep** | to do | The allow-list of words. |

### The script supervisor

| now | becomes | status | what changes |
|---|---|---|---|
| `tools/check.mjs` | `supervisor/check.mjs` **rewrite** | built: one run, every error printed as `ROLE rule: ...` | Still to do: rank the report, and print the moment and the shot on every error. |
| the lane-1 checks in check.mjs | `supervisor/script.mjs`, `supervisor/set.mjs` | to do | |
| `tools/camera_checks.mjs` | `supervisor/crew.mjs`, `supervisor/director.mjs`, `supervisor/editor.mjs` | to do | |
| `tools/art_checks.mjs` | `supervisor/actors.mjs`, `supervisor/sound.mjs` | to do | |
| `tools/check.test.mjs` | `supervisor/plants/<role>.test.mjs` **rewrite** | to do | One plant per check, beside a near miss, per role, rebuilt with each slice rather than repaired. |
| `tools/laws.test.mjs`, `tools/camera.test.mjs` | **keep** | | |
| `engine/screenplay.js`, `tools/beats.mjs`, `tools/events.mjs` | `supervisor/`, **keep** | to do | The beat sheet is generated from the code (supervisor principle 6). It reads the shot plan and the edit list. |

### The renderer and the showrunner's tool

| now | becomes | status |
|---|---|---|
| `engine/render.js`, `player.js`, `index.html`, `scripts.js`, `tools/load.mjs`, `tools/frames.mjs` | `render/` and `tools/`, **keep** | to do |
| `director.js` (director's mode) | `showrunner/directors_mode.js`, **rewrite parts**. It reads the shot plan and the edit list, so a comment names the camera, the shot type and the reason. The name `director.js` sits beside the `director/` folder until then. | to do |
| `tools/directorcheck.mjs` | **keep** | |

### Deleted outright

- The blame gag (the trip over the dog, 3.11 to 3.17): its events, holds
  and shot parts, and the optional-group mechanism that exists only for it
  (`optional`, `whenCut`, `orElse`, `optionalGroups` in check.mjs). The cut
  run is already gone from check.mjs; the events and the mechanism go in
  slice 3.
- The magnetism: the forearm slider and the shears (2.16a to 2.16c, and
  scene 4's panel and snaps). The pull is static electricity now.
- `story/crew.js`, the hand-placed camera numbers, and the checks listed in
  section (e).

## (b) The shot plan and the edit list

### The shot plan: the director's output

The director's staging is written per beat. The controller resolves it
against the events and the floor plan into the shot plan. Each beat gives
(this is the first sproing as `director/staging/scene1.js` has it):

```js
{ beat: "the first sproing",
  starts: { with: "1.28" },        // an anchor, never seconds
  owner: "robot",                  // the one action that owns the frame (principle 2)
  action: "the third snip cuts; the tree springs open and throws him back into the cameraman",
  payoff: true,                    // payoffs are held; setups are brisk (principle 3)
  marks: {                         // where each character is, facing what, and why
    robot: { at: "snip spot", facing: "tree" },
    dog:   { at: "watch", facing: "robot" } },
  line: "lawn",                    // the scene's line, defined once per scene (below)
  shots: [                         // the coverage the editor will need
    { take: "A", type: "close-up", subject: ["tree"], over: "robot", side: "south",
      movement: "still",
      foreground: { what: ["robot"], why: "he falls toward the lens, so his body may crop at the frame's edge" },
      shake: { on: { with: "1.30#impact" }, why: "the one jolt in the card" },
      why: "the sproing lands in the viewer's face" } ],
  reason: "the payoff of the knot: the hasty unwrap backfires" }
```

The line is defined once per scene and holds across its cuts:

```js
lines: { lawn: { from: "tailgate", to: "doorstep", cameras: "south",
                 why: "the truck stays left and the door right" } }
```

The fields are:

- **Shot types:** `establishing`, `wide`, `two-shot`, `medium`, `close-up`,
  `tracking` and `split`. The first five are built. Each type gives the
  crew its framing target: a wide keeps its subjects whole; a two-shot
  sizes its characters, not its props; a medium and a close-up fill the
  frame with their subject; an establishing shot sets no character size.
- **Movement:** `still` and `pan` are built; `dolly`, `track` and `crane`
  come when a scene needs them. The crew eases each one in and out.
  `shake` exists only as the declared jolt above.
- **Coverage:** every take that the editor's cuts name must exist here, or
  the editor raises an error to the director. Simultaneous rooms are one
  beat with a take per room, on the shared story clock (principle 12).

What the controller checks (director principles 1 to 13): a beat with no
owner or no reason; a character facing away from the action, except in a
named glance; a mark whose move has no motive; a character standing in the
line of sight to the owner's action; a take on the wrong side of the line;
a close-up or cutaway with no reason; and a `split` whose panes don't each
name the action that makes their place matter. The viewer is always
omniscient, so a split may show two places whenever both matter (director
10, editor 8).

### The edit list: the editor's output

The editor's cuts are written per beat. Times are computed from anchors.

```js
{ beat: "the first sproing",
  cuts: [ { take: "A", from: { with: "1.29" }, why: "cut on the spring's motion; the snip plays in the two-shot" } ],
  holds: [ { with: "1.30#impact", for: 1.0, rate: 0.35, why: "the knock, slowed so the jolt reads" } ],
  why: "a payoff, held" }
```

Resolved, the edit list is the movie's timeline. Each entry covers a span
of movie seconds:

```js
{ movie: [24.0, 26.1],            // computed
  story: [27.3, 28.9], rate: 1,   // computed; a hold shows as rate < 1
  view: { take: "1.sproing/A" }   // or panes: [{ take, rect: [0, 0.5] }, ...], eye: "left"
  transition: "cut",              // or "fade", "split opens", "split closes"
  on: "motion",                   // what the cut lands on
  why: "..." }
```

### Scene 1 in this format

The line for scene 1 runs along the lawn from the tailgate (west) to the
doorstep (east). All cameras are south of it, so the truck is always on the
left and the door on the right.

Through the whole scene the cat is on the living-room window sill, facing
the action, seen through the glass. The wife is in the kitchen, off stage,
from the moment she shuts the door (1.7b). The dog watches until the second
sproing, never looking away for more than a moment.

The first seven beats are staged in `director/staging/scene1.js`. The rest
are to stage. For them, the coverage column gives v1's shots (script.js),
which are the staging base; the director turns them into shot types and
the crew computes them.

| beat | starts | owner | action | marks and facings | coverage | reason |
|---|---|---|---|---|---|---|
| Home with the tree | 1.1 | robot | the truck pulls in, in the snow | robot in the cab; cat on the sill facing the truck; dog in the hall; wife in the kitchen | staged. A: **establishing**, slow **pan**: the house with its lights, the cat in the front window, the truck. B: **medium** cut-in to the cat on the sill | where we are (setup, brisk) |
| The dog let out | 1.3 | wife | she opens the door, the dog trots out, she shivers at the snow and shuts it | wife at the threshold facing the dog; dog on the path; robot at the tailgate | staged. A: **wide**, **still**: the door, the wife and the dog | setup: she lets the dog out to meet him. The establishing shot already gave the truck's place, so one frame serves |
| The greeting | 1.9 | robot | he carries the bundle without effort; the dog bounds up; he sets it down and pats him | robot at the lawn spot facing the dog; dog at greet facing him | staged. A: **two-shot**, **pan**. B: **wide**, **pan**, so the editor can cut the carry's middle | the relationship; the pat is held |
| The knot | 1.16 | robot | he tugs at the rope, takes the dull scissors from the hatch on his chest, snips twice and fails, and fumes | robot at the snip spot facing the tree; dog at watch facing him; cat on the sill facing him | staged. A: **two-shot**, **still**. B: **medium** on the struggle | the setup that earns the sproing |
| The first sproing | 1.28 | robot | the third snip cuts; he drops the scissors on the lawn, where they stay; the tree springs open; the bag pops off onto the ground and the rope lies where you'd expect; he is thrown back into the cameraman | as above | staged. A: **close-up** over him on the bagged tree, **still**, his body the declared foreground, the declared **shake** on 1.30's impact | payoff, held. The card's one jolt (roles.md, the crew's exception) |
| Dazed | 1.33 | robot | he sits up dazed under stars and looks up at the opened tree | robot at bowled facing the tree; dog at watch facing him | staged. A: **two-shot**, **pan** | let the beat sink in, held |
| The door opened | 1.35 | robot | he looks at the house, runs to the door, shoves it open from the latch side and runs back; the door stays open for the rest of the scene | robot at the latch side facing the door; dog at watch facing him | staged. A: **wide**, **pan** with his run. B: **wide**, **still**, the shove and the door both whole | he expects simply to push the tree through |
| The doorway | 2.1 | robot | he drags the opened tree to the door; it jams, wider than the door; three shoves; it springs back; steam and a stomp; a charge; it flings him flat (v1) | robot at the push spot facing the door; the dog follows and sits by the house to watch (v1) | to stage. v1: a wide from the lawn south-west of the door, the jam and the dog in view; a close-up of his face and the steam, held; the wide again for the charge and the fling | his haste fails; frustration after a setback |
| The first revelation | 2.10 | robot | he sits up, looks over at the bag and rope on the ground, then at the stuck tree; the idea in a thought bubble; "aha"; his hand over his face (v1) | robot facing the bag, then the tree; dog watching him | to stage. v1: a two-shot on his turn; over his shoulder to the bag, the lens narrowing; a wide with room for the bubble; a push-in (**dolly**) to the aha; a **close-up** of the hand over his face, held | a revelation, so a close-up (director 10); his mild smile |
| The second sproing | 2.16 | robot | he gathers the bag and rope, pulls the tree back and re-bags it carelessly, letting go for a thumbs-up before he has tied it (v2's 2.19); it springs open again and the bag lands on him, entwining him; the dog startles visibly, then runs inside through the open door | robot at the bag spot; dog by the house facing him, then fleeing | to stage. v1: a **wide**, side on from west of the front step, holding the whole tree, him and the open door | the comedy payoff; the startle comes before the flight (actors 3) |
| Entwined | 2.23 | robot | two stiff hops, he topples like a log, blinks, and wriggles free (v1) | robot at the bag spot | to stage. v1: a **close-up** looking down on him from beside the step | held, so the hops and the blink read |
| The careful re-bag | 2.27 | robot | he studies the tree, re-bags it carefully and ties the rope, shorter now but it still ties, as a bow (scene 2 has him pull "his own bow") | robot at the bag middle | to stage. v1: the same side-on wide as the careless re-bag | the right way reads against the wrong one; resourceful, slow and deliberate |
| In with the tree | 2.30 | robot | he carries the tree through the door and heels the door shut with his arms full | robot through the door | to stage. v1: the wide from the lawn south-west of the door, the same view as the failed shoves; the heel kick slowed | the payoff of the doorway |

v1's side-on camera west of the front step sits close to the lawn's line.
The crew checks its side; if it can't stay south, that is a staging error
to the director.

The editor's cuts for the first sproing are A from 1.29, cut on the
spring's motion (the third snip plays in the knot's two-shot), with the
knock slowed so the jolt reads, then the daze. The two-second check counts
the beat across its takes.

## (c) The story changes, scene by scene

Each scene lists what characters.md asks for that today's v2 events don't
yet do. Where an item names a v2 event, it is today's. Slice 3 makes
these changes in the events and machines, all scenes at once, from
[machines.md](../../v3/docs/machines.md); each scene's staging slice then stages them.

### Scene 1: outdoors (today's scenes 1 and 2)

1. **Done in slice 1:** the scissors cut on the third snip (the shears
   detour is gone); the first sproing knocks the cameraman (the close take
   and the shake); the cat on the window sill, seen through the glass; the
   house lights, one simple string he hung himself; one wide frame for the
   dog let out, with no split.
2. **The bag and the rope** replace "netting" and "twine" everywhere, as
   characters.md and roles.md name them. At the first sproing the bag pops
   off onto the ground and the rope lies on the ground right where you'd
   expect. The scissors stay on the lawn where he dropped them.
3. **The magnetism goes from the doorway:** the forearm slider and the
   shears flying up into his palm (2.16a to 2.16c). He simply gathers the
   bag and rope (2.16).
4. **The careless re-bag and the second sproing** stay (2.18 to 2.22): the
   bag lands on him and entwines him, and the dog startles visibly and runs
   inside through the open door. The first sproing doesn't send the dog
   off (1.31 and 1.32 already have him startle and stay).
5. **The careful re-bag ties the rope, shorter now, as a bow** (2.29 ties a
   knot today). The rope's length after the cut is a prop state.
6. The door, opened at 1.37a, stays open until he heels it shut at 2.31.
   That already holds.

### Scene 2: the tree indoors (today's scene 3)

1. **The trip over the dog is cut**, with all of the blame gag (section a,
   deleted).
2. **One pull on his own bow** pops the rope and bag off in the living room,
   where there is space, and the tree opens there. Today he snips the
   netting at arm's length (3.5). The bag and rope stay on the floor, out
   of shot.
3. **The stand is already set up in the corner.** She set it up, and that is
   not shown.
4. **The books come from the shelf** (today from the side table, 3.22) and
   prop the tree from the side it leans toward: a slightly uneven stack
   whose art shows spines, covers and page edges, in place of wedges under
   the stand. v1's beat where it leans the other way can stay, as long as
   each book goes on the side the tree is leaning toward.
5. **The cat moves from the sill to the armchair almost as soon as the tree
   comes in.** Today he moves at the indoor sproing (3.9 to 3.9c). From then
   on he watches from the armchair, which stands a real distance from the
   tree. The move plays on screen, briefly, in a wide, at a reasonable speed: agile and aware, his full speed kept back.
6. **The dog lies near the tree** and watches.
7. **No decorating in this scene.** Today he hangs four ornaments here
   (3.30); the decorating starts in scene 3, from the box across the room.

### Scene 3: the static charge (today's scene 4)

1. **The box of twelve ornaments, with the star on top of them, sits across
   the room**, and he never moves it closer, so he shuffles back and forth
   across the rug again and again in his haste.
2. **He puts the star on top**, and among the ornaments he hangs **the pink
   one, the only pink one, with a small moment of its own.**
3. **A short shot of his feet shuffling on the rug, crackling**, comes just
   before the static shows. The static is never foreshadowed outdoors and
   needs no switch or cord.
4. **With eight up, the static kicks in:** the first ornament drifts toward
   him (a close-up, director 7), then all eight zap to him at once, the
   pink one among them, and the star leaves the treetop for his antenna, a
   quiet sight gag he doesn't notice. The treetop stays bare for the rest
   of the card, and he never looks up.
5. **The zap is a setback, so he is frustrated** (slow and heavy) until
   the revelation of scene 4.
6. **He walks back to the box and peels seven off into it**, each snapping
   off with a little resistance. The pink one stays: its hook is caught on
   his back, out of his sight, and we see his back as it swings and stays.
7. **After this there are no more static gags.** The forearm panel, the
   slider, the magnets and the three snaps all go.

### Scene 4: the patient re-hang (today's scene 5)

1. **His revelation:** he made the job far harder by not thinking first. He
   carries the little side table from beside the armchair to beside the
   tree, puts the box on it, and stops rushing. The box sits next to the
   tree from then on.
2. **He hangs them patiently, the high branches last**, up to the eleventh,
   and steps back satisfied. Then the turkey call comes (scene 5). His mood
   is resourceful: slow and deliberate. Today's re-hang is slow and
   frustrating; that changes.
3. **The split screen first opens here**, on the shared clock: the real
   passage of time as he hangs them, while the kitchen entertains the
   viewer. The stretch is subtle, calm and unhurried, and lulls the viewer
   before the climax.
4. **The wife in the kitchen:** she gets on with the cooking and checks the
   oven, which is steaming: she opens it carefully while he is still
   working on the tree, not leaning into the steam and keeping the heat
   (and the smell) in, and closes it again before she calls him. She takes the cat's food out of the
   refrigerator and preps it, grabs the dog's bone from a little jar on the
   counter, and sets both at the end of the counter for later. We never see
   the couple's own meal.
5. **The cat never sleeps or fakes sleep.** He watches from the armchair.
   The dog lies near the tree and watches.

### Scene 5: the turkey and the strike (today's scene 6)

1. **She calls him to lift the turkey**, the card's only spoken line, in a
   speech bubble. It's too heavy for her.
2. **He hears the call at once but pauses a beat** before he walks,
   despite his haste. **His walk toward the kitchen is a high aerial shot
   with the roof off**,
   as in v1, showing the house's geometry (a **crane**).
3. **He hastily opens the oven himself**, leans into the steam and jerks
   back with a quick, sharp hiss of steam, unlike frustration's slow,
   heavy puff. He never touches the hot pan bare-handed. She calmly hands
   him the mitts (today she pulls them onto his hands).
4. **With the mitts on he pulls the turkey out**, and she calmly closes the
   oven door behind him, because his hands are full. **He lifts it easily,
   carries it with exaggerated care to the kitchen counter and sets it
   down.** The turkey stays in the
   kitchen; nobody carves it on screen. He leaves the mitts on the counter.
5. **The strike, in the split screen, about four seconds**, from his
   hasty opening of the oven until the mitts go on. The cat's cue is the
   commotion he hears from the kitchen: the oven door banged open and the
   robot's hiss at the steam. Then the cat springs to the floor,
   runs and goes up the tree (the books hold it steady), knocks the seven
   high ornaments off with great speed, and is back on the armchair in his
   innocent pose. The ornaments roll to the dog's paws and stay there;
   they don't shatter. One "cling" each is heard in the kitchen. Today's
   swipes timed to kitchen noises, the climb to the treetop, the smug pose
   and the ornament on the dog's ear go.
6. **They both hear the clings.** He, busy with the hot pan, steam
   venting, knows only that something happened that he needs to address.
   She already suspects the cat, and glances toward the living room with a raised
   eyebrow and a tiny head shake.
7. **The dog** sniffs a little toward the kitchen at the smell, which
   escapes only at the robot's hasty opening of the oven and takes a
   while to waft to him: a touch of realism, not a story beat. At the
   first ornament he flinches and scoots back a little, then watches the
   rest, stunned. He doesn't pad over, whine or cower.
8. **A pine needle on the cat's paw** replaces the glitter. It is small and
   true.
9. **His walk back is an intimate tracking shot** that follows him all the
   way from the kitchen to the living room (crew 3: low, behind him).
10. **She follows a few beats after him**, once she has picked up the dog's
    bone; the cat's food stays on the counter. Her journey is not tracked.

### Scene 6: trusting the cat (today's scene 7)

1. **He walks in on the knocked-off ornaments** and lets out a frustrated
   sigh. He stares around in disbelief, and the scene is allowed to
   breathe. A brief thought bubble shows him imagining the dog
   knocking the tree.
2. **He glances at the innocent-looking cat**, then turns his frustration on
   the dog: a stern lecture, told in a wagging finger, pointing at the
   ornaments by the dog's paws, and a head shake. He isn't a fool and isn't
   out to punish; he trusts the cat too much. The approving pat for the
   cat and the cat's sidelong glance go.
3. **The cat is already back on the armchair, still.** The con is
   stillness.
4. **The editor cuts so we see her enter just as the lecture gets going.**

### Scene 7: the ending (today's scene 8)

1. **She stops the lecture** with a calm hand on his raised, wagging arm.
2. **The clue, underplayed:** her eyes go from the bare high branches, out
   of a dog's reach, to a single pine needle on the cat's paw, with a brief
   close-up on the paw as her eyes land there. The cat follows her eyes to
   his paw, knows he is caught, and bolts out past her toward the hall. He
   follows her eyes to the paw and sees the cat bolt: his look, then his
   realisation.
3. **She gives the dog his bone.** He accepts his mistake, and his one big
   smile comes as he pets the dog. As he does, she plucks the pink ornament
   off his back and hangs it on the tree.
4. **The final image:** the robot, the wife and the dog in the room; the cat
   gone, his food still on the kitchen counter; the dog with his bone and
   the seven knocked ornaments at his paws; the robot smiling and petting
   him, the star still on his antenna; five ornaments on the tree (the four
   low ones and the pink one) and the treetop bare. There is no family
   photo.
5. **His moods** stay within the three. His acceptance and his smile are
   face and gesture events, not new moods. His mood at the end is left
   open: the showrunner decides it after seeing the whole movie, so no
   slice fixes it.

### The ornaments, counted

The props team and the continuity reviewer hold these (characters.md):

| moment | on the tree | in the box | on him | at the dog's paws |
|---|---|---|---|---|
| start of scene 3 | 0 (the star goes on top) | 12 | 0 | 0 |
| the static kicks in | 8 | 4 | 0 | 0 |
| the zap | 0 (the star to his antenna) | 4 | 8 | 0 |
| he peels seven back | 0 | 11 | the pink one | 0 |
| the turkey call | 11 | 0 | the pink one | 0 |
| after the strike | 4, low | 0 | the pink one | 7 |
| the final image | 5 | 0 | 0 | 7 |

## (d) The errors at the start, by owning role

At fed972d, before slice 1, check.mjs reported 87 errors and 4 warnings: 42
were the blame gag's cut run repeating the whole run, 32 were the crew's
hand-placed aim and lens, 11 were the director's staging, and 2 came from
story details characters.md removed. Slice 1 dropped the cut run, made the
cameras computed and sized by shot type, and moved marks out of the line of
sight, which brought scene 1 to the 4 errors in "Where the rebuild stands".

What carries forward from that analysis:

- **Framing is the crew's output, not a hand-tuned number.** A take the crew
  can't frame at its type's size is a staging error to the director, as
  roles.md's own example says: the cat high in the tree and the dog on the
  floor can't share a half pane at size. So the strike gets more than one
  take, and the editor cuts between them on the motion.
- **Someone covered is a blocking error:** the director moves a mark
  (principle 4). Three of today's four errors are this kind.
- **Hand timing** (a `plus` with no law behind it) is the director's; each
  gets an anchor on a mark of a law.

## (e) Every check against its source

These trace to roles.md or characters.md and are kept:

| check | source |
|---|---|
| anchors, moves, kinds and reasons, problems, carry-over | supervisor principles 2, 4 and 5 |
| doors, walls, continuity, overlap, camera place (a camera never inside a solid thing) | set principles 1 and 4, actors principle 4, crew principle 1 |
| hand timing | editor: times are computed, never guessed; supervisor principle 6 |
| line | director 9, editor 5, crew 7 |
| covered, blocking | director 4 |
| two seconds | director 3, editor 2 |
| shows, framing, size (by shot type) | crew 2 |
| staging (a take the crew can't frame) | the crew's report to the director |
| camera moves (plus the one declared shake) | crew 4 and its exception |
| gaze | director 5; characters.md for the dog and the cat |
| startle | actors 3; characters.md for the dog |
| gait | actors 4 |
| faces | actors 2; characters.md for the robot |
| words, lettering (the allow-list) | sound 1 and 6 |
| privacy (the dog is never named) | characters.md |

Engine checks are kept as engine asserts that fail loudly. They are not
story rules, so they need no trace: adapter, solve, layers, holds in
shots, skips at cuts, doorways, the shot format.

**Dropped, with no traced source.** Slice 1 removed the first six:

1. **cover**: the cat's swipes on kitchen noises. It contradicts the
   four-second strike.
2. **off screen**: a state change while no shot shows it. For story beats it
   duplicates the two seconds check.
3. **The establishing-wides list and its cap of 3.** It contradicts
   director principle 7 (wides are the default). Size by shot type
   replaces it. (`MOST_WIDES` and `WIDE_HEIGHT` are still defined in
   art_checks.mjs; they go with `story/crew.js`.)
4. **The stub-caption refusal.** It contradicts showrunner principle 2.
5. **At most one cry in the card.**
6. **smiles** (no smile before the ending). It contradicts the mild smile
   at a revelation, and faces covers the rule correctly.
7. **traits: a hot oven left open over 5 s by her.** Still to confirm gone
   when scene 4 is converted.
8. **The `MOTIVE_REACH` and `LOOK_REACH` distances in blocking** stay only
   as the measure of principle 4. The rule is "every move has a motive";
   the distances are craft and may be tuned, never loosened to pass.

**New checks the roles call for:**

| check | source | slice |
|---|---|---|
| split screens: each pane names the action that makes its place matter | director 10, editor 8 (the viewer is always omniscient) | 7 |
| missing coverage (the editor's error to the director) | editor, in the code | 4 |
| the one shake | the crew's exception | built (slice 1) |
| props that remember: the opened tree, the star on his antenna, the pink one on his back, the ornaments at the paws | set 5 | 3 (the machines' absorbing states); drawn in 6 and 8 |
| the ornament counts (the table in section c), as queries (machines.md section 7), with the supervisor's checks G14 to G16 on the shared clock | characters.md, the ornaments counted | 2 (the checks), 3 (the queries) |
| solved problems stay solved: no static gags after the zap, no bare hands on the pan | supervisor 5 | 3 |
| each character knows only what he could know: across the two rooms only sound and smell, heard with a reaction beat, smelled after the waft | supervisor 3 | 2 (the perception guards), 3 |
| every error names its owning role | supervisor 9 | built (slice 1) |
| the report is ranked, with the moment and the shot | supervisor 8 | 4 |

## (f) The build slices

Each slice is one branch off v2, with its own acceptance test. The
orchestrator runs the gate. During the rebuild, the card plays only the
scenes converted so far; the published card is untouched until the last
slice.

The order is fixed: the story's machines come before any staging. The
machines design is done ([machines.md](../../v3/docs/machines.md)). Then the engine
gains the mechanism the design needs, then the story's machines and
events are rewritten to the design, and only then are staging, cameras
and cuts built, scene by scene, on those events.

```dot
digraph slices {
  rankdir=LR;
  node [shape=box, fontsize=11]; edge [fontsize=10];
  design [label="machines design\n(done)"];
  gaps [label="2: mechanism gaps"];
  story [label="3: machines\nand events"];
  staging [label="4 to 9: staging,\nscene by scene"];
  rest [label="10, 11: sound,\nretire the old"];
  design -> gaps -> story -> staging -> rest;
}
```

| # | slice | builds | acceptance test |
|---|---|---|---|
| 1 | **The director's controller** (paused) | **Built, on v2:** the controller, `director/staging/scene1.js` and `editor/cuts/scene1.js` through the door opened; `crew/cameras.js` for five shot types, still and pan, and the shake; `editor/edit_list.js` (cuts and holds); the runner with owners; the dropped checks gone. **Parked:** the later staging work, on `v2-slice1-parked` (73a3d75), kept as reference, not as a base. Its open items move to slice 4. | (closed as paused) |
| 2 | **The engine's mechanism gaps** | `engine/machines.js` and `engine/events.js` close the gaps in machines.md section 9: groups and `all`, `none`, `any` (G1); `by` on a move and movers required on props (G2); `final` checked and absorbing (G3); `when` over a set of states (G4); `on` for one act (G5); doors with named open states moved by characters (G7); character-only event actors (G8); the closed inventory and furniture (G9, G10); a list of guards per move (G12); sounds and smells, `heard` with a reaction beat and `smelled` after a waft law with its one named constant (G13); the supervisor's clock checks G14 to G16. No story changes. | A plant per new guard form and per check, each beside a near miss, in `supervisor/plants/`; today's events still build, or each refusal is listed as work for slice 3. |
| 3 | **The story's machines and events, to the design** | `story/machines.js` (as `story/cast.js` and `story/props.js`) rewritten from machines.md: every actor and prop machine, the ornament templates and roster, the oven door's chain, the perceptions across the two rooms. The events of every scene rewritten so the machines move as characters.md says (section c, all scenes): the blame gag and the optional-group mechanism deleted, the magnetism deleted, the oven, the smell and the strike's window as section c's scene 5 has them. | check.mjs's script-supervisor rules (moves, problems, finals, the clock checks) at 0 errors over the whole card; the beat sheet prints machines.md's count table from the queries, and it matches characters.md by eye. |
| 4 | Scene 1 staging (outdoors) | slice 1's open items: the 4 errors, the doorway half of the scene (staging and cuts, starting again from slice 3's events, with the parked branch as reference), the **dolly** for the push-in if the director keeps it, `director/story_time.js`, the ranked report | check.mjs over scene 1: 0 errors, and every message names its role. A plant per new check (director, crew, editor), each beside a near miss. The frames.mjs sheet for scene 1 is looked at: the cat in the window, the house lights, three consecutive frames showing the knock, and the dog's startle on screen before he flees. The beat sheet prints scene 1's shot plan. |
| 5 | Scene 2 staging | its staging and cuts; the bow pull; the books on the lean side, in detail; the cat to the armchair | as slice 4, for scenes 1 and 2; a close sheet of the books |
| 6 | Scene 3 staging | the shuffling and the feet's close shot, the star, the pink one's moment, the drift and the zap, the seven peeled back | as slice 4, for scenes 1 to 3; the star and the pink one drawn where their machines hold them |
| 7 | Scene 4 staging | the side table moved, the patient re-hang to eleven; splits in the edit list (opening, closing, which side holds the eye); the wife's kitchen, her careful oven check, and the pets' food | as slice 4, for scenes 1 to 4; the split check's plant |
| 8 | Scene 5 staging | the call and his pause of a beat; the **crane** for the aerial walk; his hasty opening of the oven and the recoil, the mitts, her closing the oven behind him; the four-second strike in more than one take; the clings; the ornaments rolling to the paws; the pine needle; the **tracking** shot of his walk back; her untracked follow | as slice 4, for scenes 1 to 5; no take shows the cat under its size for its type; four ornaments on the tree and seven at the paws |
| 9 | Scenes 6 and 7 staging | the sigh and the stare, the glance at the cat, the lecture, her entrance, the clue, the bolt, the bone, the smile, the pink one hung, the final image | the whole card at 0 errors; a cold review as a first-time viewer and as a comic director |
| 10 | Sound and the showrunner's tools | `sound/track.js`; director's mode and the beat sheet read the shot plan and the edit list | a comment saved in director's mode names the camera, the shot type and the reason from the plan; directorcheck.mjs passes |
| 11 | Retire the old path | old crew.js, the scenes' `shots` and `holds`, old checks and tests; story-plan.md and engine-design.md brought into line with this doc, roles.md and characters.md | no file reads the old shot format; every doc agrees with roles.md |

## Open questions

**Decided (the orchestrator, file placement):** the director's and the
editor's files take the seven scenes' numbers (`staging/scene1.js` covers
the events of `story/scene1.js` and `story/scene2.js`); the event files and
their ids stay as they are until slice 11, which proposes any renaming.

None are open. The showrunner answered the last two, and characters.md
now says both: the thought bubble of the dog knocking the tree plays,
briefly, in scene 6; and the cat's move from the sill to the armchair
plays on screen, briefly, in a wide, at a reasonable speed that shows him
agile and aware without revealing his full speed.

Settled by characters.md and removed from this list: the scissors (they cut
on the third snip; no shears), the second sproing (at the careless re-bag
by the open door), the turkey (it stays on the kitchen counter; nobody
carves it), and why the pink one and the star stay (the pink one's hook is
caught on his back; the star stays on his antenna; there is no magnetism to
turn off).
