# The card, v2: the engine design

The engine that runs [story-plan.md](story-plan.md). No engine code exists
yet; this page says what the modules are, how they fit, what they reuse
from the old card, and the order to build them in, each lane with its
acceptance test.

The principle: **the code is the script.** The story lives in event files
written in plain words. Everything else (start times, poses, the camera
at a given frame, the beat sheet, the screenplay text) is worked out from
them, and the checks fail the build when the script breaks its own rules.

## 1. Where it lives and how it loads

Everything new is under `v2/`. Nothing at the repo's root changes; the old
card stays as the reference.

```
v2/
  index.html            the v2 page (open it beside the old card's index.html)
  docs/                 this page and the story plan
  engine/               the modules below, plain scripts (no build step)
  story/                one events file per scene, the crew, the shots, the holds
  art/props.js          drawing helpers copied from the old story modules
  tools/                beats.mjs, frames.mjs, check.mjs (and its parts)
```

`v2/index.html` loads, in order: the old card's art modules by relative
path (`../motion.js`, `../robot.js`, `../tree.js`, `../pets.js`,
`../world.js`, `../scene1.js` for its drawing helpers and `GROUND`), then
`engine/adapter.js` (below), then the v2 engine, the story files, and the
v2 player. It does **not** load the old `script.js`, `indoors.js`,
`player.js`, `director.js` or `welcome.js`. Like the old card it is plain
scripts with globals, so it opens from the file system and from the
published site with no build. When v2 is published, it goes to its own
path beside the old card; the old card's URL is untouched.

### What is reused, and how

| old file | v2 use | how |
|---|---|---|
| `motion.js` | easing, `reach`, `walkFeet`, seeded random | loaded as is |
| `robot.js` | the husband and the wife (her paint and `wife: true`), back view, the dial panel, `spot`, `handAt` | loaded as is; v2's poses module builds the pose objects it takes |
| `pets.js` | the dog and the cat, every named pose | loaded as is |
| `tree.js` | the tree's outline numbers | loaded as is |
| `world.js` | the street, the houses, the rooms, the camera and projection, the painter, `treeFigures`, `stageTransform`, the map | loaded as is, through the adapter |
| `scene1.js` | `GROUND`, and its pure drawing helpers: `shadow`, `tool`, `netting`, `bag`, `bagOn`, `idea`, `hatch`, `puff`, `notes`, `snowfall`, `stars` | loaded as is; v2 calls only those helpers (a check enforces the list) |
| `indoors.js` | `ball`, `hung`, `sprig`, `turkey`, `shards`, `needles`, the mitt, books and towel drawings, the flat-figure placement (`actor`, `toPx`, `lineOf`) | **copied** into `art/props.js` and `engine/stage.js`, each with a comment naming its source; they are private to the old module's closure, so they can't be called |
| `tools/frames.mjs`, `sheet.mjs` | rendering frames | v2's `tools/frames.mjs` is a copy pointed at `v2/index.html`; `sheet.mjs` is used as is |

**The adapter.** `world.js` reads the old story's timing in two places:
`CARD.scene1.parked` (when the truck stops) and the door keys
(`CARD.scene1.wifeOpens`, `wifeShuts`, `openDoor`, `CARD.indoors.doorShut`)
in `World.doorOpen`. v2 defines a small global `CARD` **built from v2's
solved events and nothing else**: `parked` is the end of `truck pulls in`;
the four door keys are the starts of the four front-door events (1.3, 1.7,
1.37, 2.31). Those are exactly the door's four moves in the story plan, so
world.js's door and v2's door machine agree; the adapter's check compares
`World.doorOpen(t)` with the door machine's state at 200 sampled seconds.
If v2 ever needs a door move world.js can't express, the fallback is to
copy `world.js` into `v2/engine/world.js` and take the door state as an
argument; the adapter is the one seam to cut.

**Forbidden.** v2 code never reads `CARD.scene1`, `CARD.indoors`,
`CARD.shots`, `CARD.holds` or `CARD.beats`, and never calls
`Scene1.moment`, `Scene1.at`, `Scene1.dogAt`, `Scene1.greet`,
`Scene1.unwrap`, `Scene1.doorway`, `Scene1.draw`, `Scene1.figure` or
anything on `Indoors`. `tools/check.mjs` greps `v2/engine` and `v2/story`
for those names (the adapter is the one file allowed to write `CARD`).

## 2. The modules

Each module is one file in `v2/engine/`, one global object, and pure
functions of the story second (or the movie second, for the clocks). No
module keeps state between frames: any frame is drawable on its own,
which is what scrubbing needs.

### map.js: places, marks and paths

- `Map.marks`: the story plan's marks, by name, `[x, z]`.
- `Map.rooms`, `Map.openings`: read from `World.INSIDE` (the rooms, the
  arch and the kitchen door, which are openings with no panel) plus the
  front door (which has a panel, so it is a door machine).
- `Map.path(points)`: a polyline on the floor, with its length.
  `Map.crossings(path)` lists every opening and door it crosses, with the
  fraction along the path where it crosses. The checks use it for the door
  rule; the laws use it for walking.
- `Map.roomAt([x, z])`: the room, or `outdoors`.
- `Map.blocked(path)`: the walls and furniture boxes it passes through (a
  path may not; the check fails).

### machines.js: states and moves

A machine is data: `{ name, states, moves: [[from, to], ...], initial,
final: [...], movers: "actor at it" | "any event" }`. The story plan's
machine table is written out in `story/machines.js`.

- `Machines.check(event, change)`: is `from -> to` an allowed move, and is
  `from` the machine's state when the event starts?
- `Machines.stateAt(machine, story)`: the state at a story second, by
  replaying the solved changes in order. A change takes effect at its
  event's end unless it says `at: "start"`.

### events.js: the event format and the time solver

An event, in `story/scene1.js` and its siblings:

```js
{ id: "wife shuts the door", actor: "wife",
  after: "wife shivers",                       // or with: "...", plus: 0.3
  law: "swing", args: { thing: "front door" },  // or length: 0.6 (written)
  changes: ["front door: open -> shut"],
  reason: "sensible: it's snowing",             // a choice; or reply: true
  story: true,
  problem: null, solves: null,                  // names from the problem list
  heard: null,                                  // "his raised voice down the hall"
  layer: "body",                                // body | head | face | voice
  line: "She shivers at the snow and shuts it." }
```

- **Optional groups.** An event may carry `optional: "<group>"` (the
  story plan's blame gag). An event anchored to an optional event may give
  a fallback anchor, `orElse: { after: "...", plus: 1.0 }`, used when the
  group is cut; a scene file may give `cut: { "<group>": { ...starting
  states... } }` for the states that differ. `Events.solve(all, { cut:
  ["<group>"] })` drops the group; `check.mjs` runs once with every group
  kept and once with each cut, so cutting never breaks the build.

- Only the card's first event has `at: 0`. Every other event has exactly
  one of `after` or `with`, naming an earlier-defined or later-defined
  event by id, with an optional `plus` (story seconds, may be negative for
  `with` but never makes an event start before its anchor's anchor).
- Lengths come from the law (`law` plus `args`) or are written
  (`length`). A law reads the actor's tempo at the event's start.
- **The solver** (`Events.solve(all)`) makes the anchors a graph, sorts
  it (a cycle fails, naming the events in it), and walks it in order,
  setting each event's `start` and `end`. Mood events are ordinary
  events, so the tempo an event reads is the mood machine's state at its
  start, already solved, as long as the mood change is anchored before it
  (the solver fails if a law asks for a tempo at a second whose mood isn't
  yet fixed).
- **Layers.** An actor can do one `body` event at a time; `head`, `face`
  and `voice` events may overlap a body event (a head tilt while sitting,
  whistling while carrying). Two body events of one actor that overlap
  fail.
- `Events.at(actor, story)`: the actor's events whose span holds `story`,
  one per layer, each with `u` (0 to 1 through it). Between events the
  actor is in its idle pose for its current states.
- **Beats** are named runs of events: `story/beats.js` lists each beat as
  `{ title, scene, from: "<first event>", to: "<last event>" }`, so a beat's
  times are worked out too.

### laws.js: closed-form motion

Every law is `law(args, tempo) -> { length, at(u) }`: a length in story
seconds and a function from progress `u` (0 to 1) to the values a pose
needs. No law steps a simulation; `at(u)` is a formula, so any frame is
computed on its own.

| law | what it gives | length from |
|---|---|---|
| `drive` | the truck's point and heading on a cubic curve (world.js's own curve, moved here) | written (3.2) |
| `walk`, `trot`, `run`, `gallop` | a point along a `Map.path`, the facing, and the foot phase | path length / (base speed x tempo); base speeds 1.1, 1.6, 2.6, 4.0 m/s |
| `drag`, `carry` | as `walk`, with the tree's base and tip following | path length / (0.7 or 1.0 x tempo) |
| `swing` | an angle easing from a to b (a door, the tree's lean, an ornament's string) | written, or 0.45 for a door |
| `spring` | a damped spring, `1 - e^(-k u) cos(w u)`, for the tree opening and the sproings | written (0.9) |
| `fall` | a body tipping over about its feet, with a bounce, and a slide back of n metres | written (0.6) |
| `tug` | n pulls that don't move the thing: each a strain and a give, eased | n x 0.55 / tempo |
| `snap` | a creep (accelerating) then a jump to the target in a few frames | 0.25 after the creep |
| `hang` | reach, hook, let go, step back | 1.1 / tempo |
| `climb`, `leap` | the cat's moves, on the old `Pets.cat` keyed poses | path length / speed |

### mood.js: mood and tempo

- `Mood.at(actor, story)`: the robot's mood (the mood machine's state).
  The other characters have one fixed temperament: the wife 1.0, the dog
  1.0, the cat 1.15.
- `Mood.tempo(actor, story)`: the multiplier the laws read (hasty 1.3,
  frustrated 0.75, resourceful 0.6 rising to 1.0 after its aha, sheepish
  0.8).
- `Mood.manner(actor, story, t)`: what the mood adds to a pose on the
  movie clock `t`: hasty, a jerk and overshoot at each move's ends;
  frustrated, a lower hip, steam (`pose.steam`), a sigh every 2.5 movie
  seconds; resourceful, a still head with a slow tilt; sheepish, the head
  down and the shoulders in.

### poses.js: from states to drawings

For each actor, at a story second and a movie second:

- take the active events (`Events.at`), run each event's law at its `u`,
  and lay them over the idle pose of the actor's current states;
- add the mood's manner;
- return what the old art takes: a `Robot` pose object (x, facing, turn,
  hip, lean, feet, hands, tilt, steam, mood, smile, blink, thumb, palm,
  finger, bang, dial, headTilt, items), a `Pets.dog` or `Pets.cat` option
  set (pose, look, wag, worried, tilt, perk, rise, stride, eye, flick,
  smug, hook), or the tree's `{ base, tip, net, netTip, open }` for
  `World.treeFigures`.

Each named move has one pose function, `poses/<actor>.js`, keyed by event
law and a `does` tag (`"pat"`, `"snip"`, `"facepalm"`), so the art for a
move lives in one place.

### stage.js: flat figures in the world

The old card's method, copied from indoors.js: a figure is a point on the
floor and a facing; `World.stageTransform` turns its flat drawing (pixels
up from `GROUND`) into the camera's perspective at that point; a figure
seen from behind uses `Robot.backView`. Each figure is one painter's
primitive with `at` (its world point), so world.js puts it in the right
room. v2 uses this outdoors too, so scene 1 no longer needs the old
`Scene1.lines` story lines.

### crew.js: operators, positions, shots

- `story/crew.js`: the operators and their named positions (the story
  plan's crew table), the director's chair.
- `story/shots.js`: each shot as `{ name, from: "<event>", plus,
  operator, position, aim, fov, dolly?, aimTo?, fovTo?, technique, why,
  shows: [...] }`; a split as `{ panes: [left, right], ... }` with each
  pane its own operator; `closes: "left"` for a pane closing.
- `Crew.cameraAt(movie)`: the shot on screen, and for it (or each pane) a
  camera `{ pos, at, fov }`, its moves eased over the shot. The shot's
  start is its anchor event's start plus `plus`, converted to the movie
  clock.
- `Crew.whereAt(operator, story)`: where an operator is, including the
  set-up walks between positions (worked out from when they last and
  next go live), so the map can show the crew and the stinger can reveal
  them later.

### clock.js: the two clocks

The old `CARD.clockAt` and `CARD.movieAt`, ported, with one change: each
hold's `at` is resolved from its event anchor after the solver runs. Holds
are `{ from: "<event>", plus, for, rate, cam }` or `{ end: "<event>", ... }`,
and skips are `{ from, plus, skip }`.

### render.js: a frame

`Render.frame(ctx, movie, W, H)`:

1. the clock gives the story second;
2. the crew gives the camera (or the panes);
3. for each camera: `World.render(ctx, s, cam, W, H, figures)`, where
   `figures` pushes every actor (stage.js) and prop (art/props.js), the
   tree (`World.treeFigures`), speech and sound bubbles, and outdoors the
   snow (`Scene1.snowfall`);
4. a split paints each pane into its own canvas and lays them side by
   side, left and right as the map is; a white rule between them;
5. a flash or shake from a `snap` or a fall's impact.

### The player and director's mode

`v2/player.js` is a small copy of the old player's timeline, controls and
frame loop, reading `Clock` and `Render`. Director's mode is a later lane:
it shows, for the frame on screen, the beat, the shot's words, the hold,
the screenplay text of the beat (below), and the note box, and it posts
notes in the old card's JSON-line shape so the notes pipeline needn't
change. Ordinary viewers see none of it.

## 3. The checks

`node v2/tools/check.mjs` runs them all and fails on any error; warnings
print but pass. It loads the v2 scripts in Node's `vm` the way the old
`tools/card.mjs` loads `script.js` (no browser needed), except the shows
check, which needs the camera math only, not drawing.

| check | fails when | kind |
|---|---|---|
| anchors | an event has no anchor, two anchors, an unknown anchor, or the anchors make a cycle | error |
| moves | a change isn't an allowed move, or its `from` isn't the machine's state then | error |
| doors | a path crosses the front door (or the fridge or oven door, for a reach) while it is shut; a door moves with no actor standing at it | error |
| walls | a path passes through a wall or furniture | error |
| choices | a choice has no `reason`, or its trait isn't one of the actor's two | error |
| replies | a `reply` isn't anchored to another actor's event | error |
| traits | per-trait rules (a hasty move at tempo under 1, a sensible wife who leaves a hot oven open over 5 s) | warning |
| problems | a `solves` with no earlier `problem`; a problem never solved; a later change that undoes a fix (after `magnetism: on -> off`, any `-> stuck to him`) | error |
| off screen | a prop or character changes state while no shot shows it, and the event has no `heard` | error |
| two seconds | a `story: true` event has under 2 movie seconds in shots whose `shows` include its actor | error |
| shows | a shot's `shows` item is out of frame (its world point outside the picture, or behind the camera) at the shot's start, middle or end | error |
| layers | an actor has two overlapping body events | error |
| crew | an operator is live in two places at once, or a set-up walk doesn't fit (1.0 m/s plus 3 s), or crosses a shut door | error |
| crew in the way | an operator stands within 0.4 m of an actor's path while the actor walks it | warning |
| carry-over | a machine ends one scene in a state different from the state the next scene's file declares it starts in | error |
| adapter | `World.doorOpen` disagrees with the door machine | error |
| forbidden | v2 code names an old timing table or story function (section 1) | error |
| privacy | an event, a line, a beat or a doc in v2 contains a name from a deny list kept outside the repo, or names the dog | error |

The carry-over check needs each scene file to declare its starting
states (`starts: { "front door": "open", ... }`); scene 1 declares every
machine's initial state.

## 4. The tools

| tool | what it does | the old card's equivalent |
|---|---|---|
| `v2/tools/beats.mjs` | prints the beat sheet: each beat with its movie and story seconds, its screenplay text, then its shots with their words (operator and position, aim, lens, technique, why, shows) and lengths on screen, and the holds | `tools/beats.mjs` |
| `v2/tools/screenplay.mjs` | prints only the screenplay text, scene headings and beats, as the story plan's section 9 shows it | (none) |
| `v2/tools/events.mjs` | prints the solved event table (start, end, actor, changes) and each machine's state timeline | (none) |
| `v2/tools/frames.mjs` | renders frames at movie seconds with headless Chromium; a name with `map` shows the map with the crew; a name with `plan` shows the floor plan with marks and paths | `tools/frames.mjs` |
| `v2/tools/check.mjs` | the checks above | `shotcheck.mjs`, `cutcheck.mjs`, `directorcheck.mjs` |

**The screenplay generator** (in `engine/screenplay.js`, used by both the
tools and director's mode): for each beat, the scene heading from where
its actors are (outdoors: `EXT.` and the place; a room: `INT.` and the
room; a split: both rooms and `SPLIT SCREEN`); for each shot that starts
in the beat, an `ON` line or the pane names (`LEFT, THE KITCHEN:`); then
each event's `line`, in start order, with the actor's role in capitals
the first time it appears in the card (`the WIFE`, `the DOG`). Replies on
the head and face layers are folded into the sentence of the event they
answer when their `line` is empty. The check `privacy` runs over its
output.

## 5. The lanes, in order

Each lane is one branch off `v2`, one brief, and an acceptance test the
orchestrator runs before merging. Every lane keeps `check.mjs` green.

| # | lane | builds | acceptance test |
|---|---|---|---|
| 1 | The skeleton | `index.html`, the adapter, `map.js`, `machines.js`, `events.js` (format and solver), `clock.js`, `story/machines.js`, scene 1's events file, `check.mjs` with anchors, moves, doors, choices, replies, problems, carry-over (scene 1 only), adapter and forbidden; `events.mjs` | `check.mjs` passes on scene 1; a planted error of each kind (a cycle, an illegal move, a path through the shut door, a choice with no reason) fails with a message naming the event; `events.mjs` prints scene 1's table |
| 2 | Laws and moods | `laws.js`, `mood.js`, with unit tests in `v2/tools/laws.test.mjs` | every law: `at(0)` and `at(1)` are its ends, `at` is continuous (no jump over 5% between u steps of 0.01), and the same `u` gives the same answer twice; tempo changes a hasty walk's length by 1/1.3 |
| 3 | Scene 1 drawn | `stage.js`, `poses.js` for the robot, dog, wife and tree, `art/props.js`, `render.js`, `crew.js`, `story/crew.js`, scene 1's shots and holds, the player | `frames.mjs` renders a strip of scene 1 every 0.5 movie seconds; the shows and two-seconds checks pass; a cold reviewer as the story camera and the first-time viewer (docs/review-personas.md) says PUBLISH AS WIP for scene 1 |
| 4 | Scene 2 | its events, shots, holds; the netting's states drawn (`Scene1.bag`, `bagOn`, `netting`) | as lane 3, for scene 2, plus the comic director persona |
| 5 | Indoors: scenes 3 and 4 | their events, the cat's poses, the box, books and ornaments; the ornament close-up | as lane 3, plus the story logic persona over the blame gag and the magnetism (the problems check proves no magnetic gag after the fix) |
| 6 | The split: scenes 5 and 6 | panes in `render.js` and `crew.js`, the kitchen props (fridge door, oven door, mitts, the pan), the noise-timed swipes | as lane 3, plus the camera persona on the split's grammar: the kitchen always left, the walk west reads in one screen direction |
| 7 | Scenes 7 and 8 | the framing and the ending, the cat's escape path through the arch | as lane 3 for the whole card; the character persona on every choice |
| 8 | Tools for directors | `beats.mjs`, `screenplay.mjs`, director's mode on v2, the privacy check | the screenplay printed matches the story plan's section 9 in substance (a reviewer reads both); `directorcheck`'s rules hold for v2's director's mode |

Lanes 1 and 2 can run in parallel; every lane after them is serial, since
each scene's carry-over depends on the one before.

## 6. Risks

| risk | what we do |
|---|---|
| world.js is shared with the old card, which another lane is editing | v2 pins nothing: it loads `../world.js` live. A change there that breaks v2 shows up in v2's `check.mjs` and frames. If the old card's edits become frequent, v2 copies world.js (the adapter's fallback). |
| flat figures turn edge on in some v2 cameras | the old `stageTransform` keeps them at least 0.6 wide; the shows check catches a figure out of frame, and lane reviews catch thin ones |
| a split pane at half width makes the pets small | the panes' operators are close (E at `sofa` is about 7 m from the tree; lane 6 may move E to `rug south` for the mischief, a set-up change during the kitchen-only beats) |
| the solver's anchors cascade: a longer walk moves everything after it | that is the point (no drift); the beat sheet shows the new times, and holds and shots move with their events |
