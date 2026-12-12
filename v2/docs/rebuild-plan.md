# The rebuild by role: the plan

This plan rebuilds the v2 card around the roles on the set
([roles.md](roles.md)) and the agreed cast ([characters.md](characters.md)).
Those two docs are the source of truth. Where story-plan.md or
engine-design.md differ from them, they win, and the last slice brings the
other two into line.

The starting state is branch v2 at fed972d. check.mjs reports 87 errors and
4 warnings. check.test.mjs fails 8 plants and then crashes. This plan
treats that as a starting point, not a target to patch: most of the errors
come from hand-placed cameras, which the new design removes.

The sections follow the brief: (a) the modules by role, (b) the director's
shot plan and the editor's edit list, with scene 1 as the example, (c) the
story changes, (d) the current errors by owning role, (e) the checks with
no traced source, and (f) the build slices.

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
**split** (its parts go to two roles), **delete**.

The new folders are role names: `director/`, `editor/`, `crew/`,
`actors/`, `set/`, `sound/`, `supervisor/`, plus `story/` (the script),
`render/` (the renderer) and `showrunner/` (director's mode, the
showrunner's tool). Every move is a proposal that needs a yes before it
happens.

### The director

| now | becomes | what changes |
|---|---|---|
| (none) | `director/controller.js` **new** | Reads the events, the beats, the floor plan and the director's staging, and writes the shot plan (section b). It checks the director's principles on the plan. |
| (none) | `director/staging/scene1.js` .. `scene8.js` **new** | The director's authored choices per beat: marks, facings, shot type, subject, side of the line, movement, coverage and reasons. They come out of the scene files' `shots`, and out of the events' `path` and `from`. |
| `engine/events.js` | **split**: the format and lint stay with the script (`story/format.js`); the time solver goes to `director/story_time.js` | Timing belongs to the director (principle 13). |
| `story/beats.js` | `director/beats.js`, **keep** | A beat is the unit of the shot plan, so every beat names its action. |
| `engine/floorplan.js` marks | marks move to `set/`; the director names marks, it doesn't define them | |

### The editor

| now | becomes | what changes |
|---|---|---|
| `engine/clock.js` | `editor/clock.js`, **keep** | Story time and movie time, holds and skips. |
| each scene's `holds` | `editor/cuts/scene1.js` .. `scene8.js` **move** | Holds, skips and the take chosen for each beat, each with its reason. Times are anchored, never written. |
| `engine/crew.js`: which shot is live, split panes opening and closing | `editor/edit_list.js` **rewrite** | The edit list (section b). |
| `engine/movie.js` | `editor/movie.js`, **keep** | Assembles the edit list, the tail and the title card. |

### The camera crew

| now | becomes | what changes |
|---|---|---|
| `engine/crew.js`: camera, aim, fov, follow, track, move | `crew/cameras.js` **rewrite** | Positions are computed, not written. From the shot type, the subject, the side of the line and the movement, the crew solves position, height, aim and lens on every frame, so that the subject is centred and sized for its shot type. A shot it can't frame becomes an error to the director. One declared shake, the first sproing, is the only allowed jolt. |
| `engine/camera.js` | `crew/projection.js`, **keep** | world.js's projection, held to it by camera.test.mjs. |
| `story/crew.js` (the list of establishing wides) | **delete** | The shot type in the plan replaces it. |
| the `camera`, `aim` and `fov` numbers in scene files | **delete** | |

### The actors

| now | becomes | what changes |
|---|---|---|
| `engine/laws.js` | `actors/laws.js`, **keep** | Gait and timing. Props' laws (the spring, the swing) go to `set/laws.js`. |
| `engine/mood.js` | `actors/mood.js`, **rewrite** | Only the three moods characters.md gives: hasty, frustrated and resourceful. sheepish and content go. |
| `engine/poses.js`, `art/gestures.js` | `actors/poses.js`, `actors/gestures.js`, **keep** | |
| `engine/gaze.js` | `actors/gaze.js`, **keep** | The pets watch the action. The cat faces it at all times. |
| `art/figures.js` | **split**: characters to `actors/figures.js`, props to `set/figures.js` | |
| `story/faces.js` | `actors/faces.js`, **rewrite** | A mild smile only at a revelation and at the pat of the cat. The big smile once, at the end. |
| `story/machines.js` (the characters) | `story/cast.js` | The cast's traits, tempos and starting marks. |
| `art/STUBS.md`, `tools/stubs.mjs` | `actors/`, **keep** | Stubs with captions are allowed (showrunner principle 2), and listed. |

### Set and props

| now | becomes | what changes |
|---|---|---|
| `engine/floorplan.js` | `set/floorplan.js`, **keep** | The one floor plan: marks, rooms, walls, the sill, the furniture. |
| `engine/stage.js` | `set/stage.js`, **keep** | Every thing's box at a story second, shared by the art and the checks. |
| `art/props.js` | `set/props.js`, **rewrite parts** | Adds the pine needle (in place of the glitter), the star, the house lights and more detailed books. Ornaments roll instead of shattering. |
| `engine/adapter.js` | `set/world_seam.js`, **keep** | The one seam to the old card's world.js. |
| `engine/machines.js` | `core/machines.js`, **keep** | The state-machine mechanism shared by actors and props. It has no role of its own. |
| `story/machines.js` (the props) | `story/props.js` | |

### Sound

| now | becomes | what changes |
|---|---|---|
| events' `sounds`, render.js's lettering pass | `sound/track.js` **new** | A track of sound events, each derived from a story event and landing on its frame. The lettering renders the track. |
| `story/lettering.js` | `sound/lettering.js`, **keep** | The allow-list of words. |

### The script supervisor

| now | becomes | what changes |
|---|---|---|
| `tools/check.mjs` | `supervisor/check.mjs` **rewrite** | One run (no cut runs). Every error names its owning role and is reported as `ROLE rule: moment, shot: message`, ranked. |
| the lane-1 checks in check.mjs | `supervisor/script.mjs` (anchors, kinds and reasons, moves, problems, carry-over), `supervisor/set.mjs` (doors, walls, continuity of places, props) | |
| `tools/camera_checks.mjs` | `supervisor/crew.mjs` (shows, framing, size, camera moves, camera place), `supervisor/director.mjs` (line, covered, blocking, two seconds), `supervisor/editor.mjs` (holds, skips, coverage) | |
| `tools/art_checks.mjs` | `supervisor/actors.mjs` (faces, gaze, startle, gait), `supervisor/sound.mjs` (lettering, words) | framing and size move to crew.mjs. Blocking moves to director.mjs. |
| `tools/check.test.mjs` | `supervisor/plants/<role>.test.mjs` **rewrite** | One plant per check, beside a near miss, per role. The current file fails 8 plants and crashes, and it edits scenes 1 and 2 as written, so it is rebuilt with each slice rather than repaired. |
| `tools/laws.test.mjs`, `tools/camera.test.mjs` | **keep** | |
| `engine/screenplay.js`, `tools/beats.mjs`, `tools/events.mjs` | `supervisor/`, **keep** | The beat sheet is generated from the code (supervisor principle 6). It now reads the shot plan and the edit list. |

### The renderer and the showrunner's tool

| now | becomes |
|---|---|
| `engine/render.js`, `player.js`, `index.html`, `scripts.js`, `tools/load.mjs`, `tools/frames.mjs` | `render/` and `tools/`, **keep** |
| `director.js` (director's mode) | `showrunner/directors_mode.js`, **rewrite parts**. It reads the shot plan and the edit list, so a comment names the camera, the shot type and the reason, correct by construction. The name `director.js` is freed for the role. |
| `tools/directorcheck.mjs` | **keep** |

### Deleted outright

- The blame gag: its events, holds and shot parts, and the optional-group
  mechanism that exists only for it (`optional`, `whenCut`, `orElse`, and
  check.mjs's second run). This deletion alone removes 42 of the 87 errors,
  which are the cut run's repeats.
- `story/crew.js`, the hand-placed camera numbers, and the checks listed in
  section (e).

## (b) The shot plan and the edit list

### The shot plan: the director's output

The director's staging is written per beat. The controller resolves it
against the events and the floor plan into the shot plan. Each beat gives:

```js
{ beat: "the first sproing",       // a beat in director/beats.js
  starts: { with: "1.28" },        // an anchor, as now; never seconds
  action: "the snip cuts; the tree springs open and throws him back",
  owner: "robot",                  // the one action that owns the frame (principle 2)
  payoff: true,                    // payoffs are held; setups are brisk (principle 3)
  marks: {                         // where each character is in this beat, and why
    robot: { at: "snip spot", facing: "tree", why: "the knot is at the bundle's middle" },
    dog:   { at: "watch", facing: "robot", why: "witness: near him, out of his way" },
    cat:   { at: "sill", facing: "lawn", why: "on the sill watching them, seen through the front window" },
    wife:  { at: "kitchen", offstage: true } },
  line: "lawn",                    // the scene's line, defined once per scene (below)
  shots: [                         // the coverage the editor will need; the first is the main take
    { take: "A", type: "close-up", subject: ["robot", "tree"], side: "south",
      height: "eye", movement: "still",
      shake: { on: "1.30#hit", why: "he is thrown back into the cameraman: the one jolt in the card" },
      why: "the sproing lands in the viewer's face" },
    { take: "B", type: "two-shot", subject: ["robot", "dog"], side: "south",
      movement: "pan",
      why: "the dog's startle, and his staying, for the cut on his look" } ],
  reason: "the payoff of the knot: the hasty unwrap backfires" }
```

The line is defined once per scene and holds across its cuts:

```js
lines: { lawn: { from: "tailgate", to: "front door", cameras: "south",
                 why: "the truck stays left and the door right" } }
```

The fields are:

- **Shot types:** `establishing`, `wide`, `two-shot`, `close-up`,
  `tracking` and `split`, as principle 10 lists them. Each type gives the
  crew its framing target. `wide` keeps every character the beat names
  whole in frame. `two-shot` and `group` fill 40 to 75 per cent of the
  width. A `close-up` holds its subject at half the frame's height or
  more. `establishing` sets no character size at all.
- **Movement:** `still`, `pan`, `dolly`, `track` or `crane`. The crew
  eases each one in and out. `shake` exists only as the declared jolt above.
- **Coverage:** every take that the editor's cuts name must exist here, or
  the editor raises an error to the director. Simultaneous rooms are one
  beat with a take per room, on the shared story clock (principle 12).

What the controller checks (director principles 1 to 13): a beat with no
owner or no reason; a character facing away from the action, except in a
named glance; a mark whose move has no motive; a character standing in the
line of sight to the owner's action; a take on the wrong side of the line;
a `split` while the viewer knows no more than the characters (each split
names what the viewer knows); and a close-up or cutaway with no reason.

### The edit list: the editor's output

The editor's cuts are written per beat. Times are computed from anchors.

```js
{ beat: "the first sproing",
  cuts: [ { take: "A", from: { with: "1.28" } },
          { take: "B", from: { with: "1.31" }, on: "look",
            why: "cut on the dog's startled look" } ],
  holds: [ { after: "1.29", for: 1.0, rate: 0, why: "the open tree" } ],
  why: "a payoff: the snip and the knock get their two seconds" }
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
front door (east). All cameras are south of it, so the truck is always on
the left, the door on the right, and the robot left of the dog.

| beat | starts | owner | action | marks and facings | main take | other coverage | reason |
|---|---|---|---|---|---|---|---|
| Home with the tree | 1.1 | robot | the truck pulls in, in the snow | robot in the cab; cat on the sill facing the street; dog in the hall; wife in the kitchen | A: **establishing**, across the street, eye level, slow **pan** with the truck. The house with its string of lights, the cat in the front window. | none | where we are (setup, brisk) |
| The dog let out | 1.3 | wife | she opens the door, the dog trots out, and she shuts it on the snow | wife at the threshold facing the dog, then the door; dog trotting to the path | A: **wide**, from the lawn's south edge, holding the truck and the door together, **still** | B: **wide**, nearer the door, for her shut and shiver if A reads small | setup. One frame replaces today's split: the viewer knows nothing they don't (principle 10) |
| The greeting | 1.9 | robot | he carries the bundle in a brisk stride; the dog bounds up; he sets it down and pats him | robot on the carry path facing the house, then at the lawn spot facing the dog; dog at greet facing robot | A: **two-shot**, slow **pan** | B: **wide** of the carry, so the editor can cut its middle | the relationship (a two-shot). The pat is held |
| The knot | 1.16 | robot | tugs, scissors from his chest hatch, two failed snips, steam | robot at the snip spot facing the bundle; dog at watch facing robot; cat on the sill behind | A: **two-shot**, **still** | none | setup of the knock, brisk. The dog's worry reads in the same frame |
| The first sproing | 1.28 | robot | the dull scissors cut on the third snip; the tree springs open and throws him back into the cameraman | as above | A: **close-up** over his shoulder on the bagged tree, 1.2 m behind him, eye level, **still**, then the declared **shake** on 1.30's hit, decaying over about 0.6 s | B: **two-shot** of robot and dog from further south, **pan**: the dog's startle, and that he stays | payoff: held. The knock is the card's one jolt (roles.md, the crew's exception) |
| Dazed | 1.33 | robot | he sits up dazed under stars and gapes at the opened tree | robot sitting facing the tree; dog at watch facing robot | B continues: **two-shot** | none | let the beat sink in, held |
| The door | 1.35 | robot | he looks at the house, runs to the door, shoves it open, runs back | robot on the run path facing the door and then the tree; dog's head follows | A: **wide**, slow **pan** with his run | none | sets up scene 2's doorway |

The editor's cuts for the first sproing are A from 1.28, then B on the
dog's startled look (1.31). The hold freezes the open tree for a second.
Then B runs through the daze. The two seconds check counts A and B
together.

## (c) The story changes characters.md needs, scene by scene

### Scene 1: outdoors

1. **The first sproing knocks the cameraman.** A close take, the declared
   shake, and B's coverage for the dog (section b).
2. **The cat on the living-room window sill**, watching the lawn, framed in
   the establishing shot and the lawn's two-shots through the glass
   (`throughWindow` exists). He faces the action at all times.
3. **The dull scissors cut after a couple of failed snips.** The bent
   blades, the toss and the trip to the truck for the shears go. This is
   question 1 below, because scene 2's magnetism comes from the shears.
4. **Simple house lights**: one plain string along the front of the house,
   in the set. world.js draws none today.
5. **The split screen at the door goes** (principle 10). One wide frame
   holds the truck and the door.
6. Naming: the bag and its twine, as roles.md names them. The netting and
   its knot are renamed to match.

### Scene 2: the doorway

1. **The second sproing tangles him** in the bag himself (now 2.20 and
   2.21). The dog startles visibly, then runs inside (2.21s and 2.22). That
   already exists, and the startle check holds it. Where the second sproing
   falls is question 2.
2. If question 1 drops the shears, the magnetism goes on to pull the
   scissors up off the lawn (2.16a and 2.16b).
3. He re-bags the tree, gets it through, and heels the door shut with his
   arms full (2.30 and 2.31). This exists already.

### Scene 3: indoors

1. **The trip over the dog is cut.** All of the blame gag goes (section a,
   deleted).
2. **The cat moves from the sill to the chair** almost as soon as the tree
   comes in (today it moves at 3.9, off screen). He moves on screen, early,
   and from then on watches the decorating from the chair.
3. **The books prop the tree from the side it leans toward**: a slightly
   uneven stack of two or three books against the stand on the lean side,
   in place of wedges under the stand. Their art shows spines, covers and
   page edges. The lean-the-other-way beat can stay, as long as each book
   goes on the side the tree is leaning toward.
4. The dog watches the decorating from his rug.

### Scene 4: magnetism

1. **Three snaps, and one is the pink ornament**, which snaps onto his
   back and stays there until the ending. Today the pink catches on his
   back in scene 5 (5.10). That moves here.
2. **The star snaps onto his antenna**, a quiet sight gag he never
   notices. It stays for the rest of the card. The star and the antenna
   are both new.
3. **He turns the magnetism down on the panel on his left forearm.** Today
   he turns it off. After the fix there are no more magnetic gags. Why the
   pink and the star stay put is question 4.

### Scene 5: the re-hang and the kitchen

1. The re-hang is slow and frustrating, and the split screen opens on it.
   It does already.
2. **The wife stays in the kitchen**: something out of the fridge, a
   check on the steaming oven, the pan too heavy, the call. She asks for
   help only for muscle.
3. The cat never sleeps or fakes sleep. "The cat lifts his head" becomes a
   turn of the head: he was already watching.

### Scene 6: the turkey and the strike

1. **The strike is quick, about four seconds**, while he is in the kitchen
   with the turkey. The cat knocks the ornaments off the high hooks in
   quick succession and settles back into his innocent pose on the chair.
   The swipes timed to kitchen noises go, and so do the climb to the
   treetop and the smug pose (6.13b, 6.18).
2. **The ornaments roll to the dog's paws.** They don't shatter, and they
   stay there (set principle 4).
3. **The dog is a stunned witness.** He doesn't pad over to them, whine
   toward the kitchen or cower on his rug (6.8, 6.12a, 6.13a go). He
   stands, stunned, and the ornaments come to him.
4. **No ornament on the dog's ear** (6.16 and 6.17 go).
5. **A pine needle on the cat's paw replaces the glitter** (6.7). It is
   small and true.
6. **She hands him the mitts** (today she pulls them onto his hands).
7. **He carries the turkey with exaggerated care, and a tracking shot
   follows him from the kitchen to the living room.** Today he carries it
   to the counter and she carves it there. Where it ends up is question 3.
8. The dog reacts a little to the smell as the turkey comes in.

### Scene 7: trusting the cat

1. He walks in with the turkey on the wreck, sets it down, and gives the
   innocent-looking cat an approving pat with a mild smile.
2. He lectures the dog sternly. He isn't a fool and isn't out to punish;
   he trusts the cat too much. The evidence is the ornaments at the dog's
   paws. The stray ornament and the ornament on the dog's ear go.
3. The cat's sidelong glance at the dog goes. The con is stillness: the
   more he does nothing on screen, the better it works.
4. Today the cat comes down from the tree at the CLANK. That goes: he is
   already back on the chair.

### Scene 8: the ending

1. She walks in on the lecture and stops it.
2. **The clue, underplayed**: her eyes go from the empty high hooks to the
   pine needle on the cat's paw. The cat follows her eyes to his paw, sees
   that she knows, and bolts. Her determined step toward the armchair goes.
3. She gives the dog the first slice and pets him. Unhooking an ornament
   from his ear goes.
4. His one big smile comes as he pets the dog. As he does, she plucks the
   pink ornament off his back and hangs it on the tree (only the pink; the
   green goes).
5. **The final image**: the robot, the wife and the dog; the dog with his
   turkey; the robot smiling and petting him; the pink ornament back on
   the tree; the star still on his antenna. The cat is gone. There is no
   family photo.
6. His moods: the ending stays within the three moods. His acceptance and
   his smile are face and gesture events, not new moods.

## (d) The 87 errors, by owning role

The run at fed972d is 45 errors on the whole card plus 42 on the run with
the blame gag cut. The cut run repeats the whole run, less three errors
from shots 3a2 and 3a3. **Deleting the optional group removes those 42.** The 45
from the whole run break down as follows.

| owner | count | the errors | under the new design |
|---|---|---|---|
| **crew** (aim and lens) | 32 | framing (16): 1a, 1b, 1b2, 1f, 2a2 and 2h (cut at the edge), 2b, 2e, 3a2, 3a3, 3c, 3c3, 5c, 6a/kitchen (robot at 103 per cent), 7c (the dog cut at the edge), 8a (the wife at minus 6 per cent). size (13): 1a2, 1b2 (span), 1b3, 1e, 1f, 2a, 2d, 3a2, 3a3, 5c, 6a/kitchen, 6b/kitchen, 8a. shows (2): 7a/hall robot, 8a wife. covered (1): 8.2, the wife outside the frame | **Gone by construction.** The crew solves aim and lens from the subject's boxes on every frame, so centring and size are outputs, not hand-tuned numbers. The size targets are set by shot type, so an establishing wide is no longer held to a close shot's size. |
| **director** (staging) | 11 | the cat too small in a pane (6): 6a, 6b, 6b2 and 7a in the living room, 7c, 8b3, at 8 to 14 per cent. 3a: the dog at 82 per cent, and the group spanning 76 per cent (2). 3.4: the dog covered by the robot. 6.2: the cat covered by the dog. 8b3: the cat covered by the armchair | **Staging decisions.** The cat high in the tree and the dog on the floor can't share a half pane at size, which is roles.md's own example. The director gives the strike two takes, the cat at the high hooks and the ornaments rolling to the dog's paws, and the editor cuts between them on the motion. 3.4 and 6.2: someone stands in the line of sight, so the director moves a mark (principle 4). 8b3: the take goes on the chair's open side of the line. 3a: a wide by type, which also passes the size check. |
| **story changes** (section c) | 2 | 5.10: the pink covered by the purple on the tree. 6.16: the green on the dog's ear covered by the tree | **Gone.** The pink snaps onto his back in scene 4, and no ornament lands on the dog's ear. |

The 4 warnings are 2 repeated twice: hand timing on 1.2 (the bark 2 s
after the truck) and 1.10 (1.55 s). Both are the **director's**. Each gets
an anchor on a mark of the truck's or the carry's law (the engine off; the
dog's line of sight to him), not a hand-written `plus`.

## (e) Every check against its source

These trace to roles.md or characters.md and are kept:

| check | source |
|---|---|
| anchors, moves, kinds and reasons, problems, carry-over | supervisor principles 2, 4 and 5 |
| doors, walls, continuity, overlap, camera place (as a camera never inside a solid thing) | set principles 1 and 3, actors principle 4, crew principle 1 |
| hand timing | editor: times are computed, never guessed; supervisor principle 6 |
| line | director 9, editor 5, crew 7 |
| covered, blocking | director 4 |
| two seconds | director 3, editor 2 |
| shows, framing, size (re-based on shot type) | crew 2 |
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

**These have no traced source and are dropped:**

1. **cover**: the cat's swipes on kitchen noises. It is untraced, and it
   contradicts the four-second strike.
2. **off screen**: a state change while no shot shows it. It is untraced,
   and for story beats it duplicates the two seconds check.
3. **The establishing-wides list and its cap of 3** (`Story.crew.wides`,
   `MOST_WIDES`, `WIDE_HEIGHT`). They contradict director principle 7
   (wides are the default). Size by shot type replaces them.
4. **The stub-caption refusal** (in lettering). It contradicts showrunner
   principle 2: stubs with captions beat storyboards.
5. **At most one cry in the card** (in lettering). It is untraced.
6. **smiles** (no smile before 8.11; only `content` may smile). It
   contradicts the mild smiles at a revelation and at the pat, and faces
   already covers the rule correctly.
7. **traits: a hot oven left open over 5 s by her**. It is untraced.
8. **The `MOTIVE_REACH` and `LOOK_REACH` distances in blocking** stay only
   as the measure of principle 4. The rule is "every move has a motive";
   the distances are craft and may be tuned, never loosened to pass.

**New checks the roles call for:** split screens (only while the viewer
knows more: director 10, editor 8); missing coverage (the editor's error
to the director); the one shake (crew); props that remember (set 4: the
star, the pink ornament, the ornaments at the paws); each character knows
only what he could know (supervisor 3); and every error names its owning
role (supervisor 9).

## (f) The build slices

Each slice is one branch off v2, with its own acceptance test. The
orchestrator runs the gate. During the rebuild, the card plays only the
scenes converted so far; the published card is untouched until the last
slice.

| # | slice | builds | acceptance test |
|---|---|---|---|
| 1 | **The director's controller and scene 1** | `director/controller.js`, `director/story_time.js`, `director/staging/scene1.js`; the minimum of `crew/cameras.js` (computed framing for still, pan, close-up, two-shot, wide and establishing, plus the shake) and `editor/edit_list.js` (cuts and holds, no splits yet); scene 1's story changes (section c, scene 1); the supervisor's runner with owners. The dropped checks go, and so does the blame gag's cut run. | check.mjs over scene 1: 0 errors, and every message names its role. A plant per new check (director, crew, editor), each beside a near miss. The frames.mjs sheet for scene 1 is looked at: the cat in the window, the house lights, and three consecutive frames showing the knock. The beat sheet prints scene 1's shot plan. |
| 2 | Scene 2 | its staging, cuts and story changes; the crew's tracking and dolly | as slice 1, for scenes 1 and 2; the dog's startle on screen before he flees |
| 3 | Scene 3 | the cat to the chair early; the books on the lean side, in detail | as slice 1, for scenes 1 to 3; a close sheet of the books |
| 4 | Scenes 4 and 5 | the three snaps with the pink and the star; the forearm panel; splits in the edit list (opening, closing, which side holds the eye); the wife's kitchen | as slice 1, for scenes 1 to 5; the split check's plant; props that remember (the star, the pink ornament) |
| 5 | Scene 6 | the four-second strike in two takes; ornaments rolling to the paws; the pine needle; the turkey's tracking shot | as slice 1, for scenes 1 to 6; no take shows the cat under its size for its type |
| 6 | Scenes 7 and 8 | the pat, the lecture, the clue, the bolt, the final image | the whole card at 0 errors; a cold review as a first-time viewer and as a comic director |
| 7 | Sound and the showrunner's tools | `sound/track.js`; director's mode and the beat sheet read the shot plan and the edit list | a comment saved in director's mode names the camera, the shot type and the reason from the plan; directorcheck.mjs passes |
| 8 | Retire the old path | old crew.js, the scenes' `shots` and `holds`, old checks and tests; story-plan.md and engine-design.md brought into line with this doc, roles.md and characters.md | no file reads the old shot format; every doc agrees with roles.md |

## Questions for the showrunner (each with a lean)

**Settled:** question 1 and the magnetism. The scissors cut on the third
snip and the shears detour goes. The pull is static electricity, built up
indoors by his frustrated stomping on the rug; it is never foreshadowed
outdoors, and a static zap on something grounded ends it (characters.md,
the robot's mishaps 1 and 3). So scene 2 has no magnetism and no shears,
the forearm panel in section (c), scene 4, is replaced by the zap, and
question 4's lean (both caught by physics) now follows from it.
Question 2 is settled too: the second sproing stays at the re-bag by the
front door, where the tree springs open and entwines him.

1. **The scissors or the shears?** characters.md has the dull scissors cut
   the twine after a couple of failed snips. Today they bend, and he
   fetches pruning shears from the truck, which also sets up why his
   magnetism goes on in scene 2. *Lean: the scissors cut on the third
   snip; the shears detour goes; in scene 2 the magnetism pulls the
   dropped scissors up off the lawn.*
2. **Where is the second sproing?** characters.md lists it under the
   unwrapping. Today it comes during the re-bag at the door, where the bag
   traps him and the dog flees. *Lean: keep it at the re-bag.*
3. **Where does the turkey go?** He carries it with the tracking shot from
   the kitchen to the living room. *Lean: onto the living-room table. He
   sets it down, then sees the wreck. She comes in with the knife and a
   plate at the lecture and carves the dog's first slice there.*
4. **Why do the pink ornament and the star stay on after the magnetism is
   down?** Nothing magnetic may happen after the fix. *Lean: the pink's
   hook caught on a bolt on his back as it snapped on, and the star is
   impaled on his antenna. Both stay by physics, not by magnetism.*
