# The card, v2: the engine design

**Read [roles.md](../../v3/docs/roles.md) first.** The modules are being reorganised by role (director, editor, camera crew, actors, set and props, sound, script supervisor). The director's controller writes a shot plan; the crew, the editor and the checks read it; and every check names the role that owns its errors. Where this doc disagrees with roles.md, roles.md wins.

The engine that runs [story-plan.md](story-plan.md). No engine code exists
yet; this page says what the modules are, how they fit, what they reuse
from the old card, and the order to build them in, each lane with its
acceptance test. Section 8 answers the cold review of the first draft.

The principle: **the code is the script.** The story lives in event files
written in plain words. Everything else (start times, poses, the camera at
a given frame, the beat sheet, the screenplay text) is worked out from
them, and the checks fail the build when the script breaks its own rules.

## 1. Where it lives and how it loads

Everything new is under `v2/`. Nothing at the repo's root changes; the old
card stays as the reference.

```
v2/
  index.html            the v2 page (open it beside the old card's index.html)
  docs/                 this page and the story plan
  engine/               the modules below, plain scripts (no build step)
  story/                machines, one events file per scene, beats, crew, shots, holds
  art/props.js          drawing helpers copied from the old story modules
  tools/                check.mjs, events.mjs, beats.mjs, screenplay.mjs, frames.mjs
```

`v2/index.html` loads, in order: the old card's art modules by relative
path (`../motion.js`, `../robot.js`, `../tree.js`, `../pets.js`,
`../world.js`, `../scene1.js` for its drawing helpers and `GROUND`), then
`engine/adapter.js`, then the v2 engine, the story files, and the v2
player. It never loads the old `script.js`, `indoors.js`, `player.js`,
`director.js` or `welcome.js`. Like the old card it is plain scripts with
globals, so it opens from the file system and from the site with no build.
Published, it goes to its own path beside the old card.

### What is reused, and how

| old file | v2 use | how |
|---|---|---|
| `motion.js` | easing, `reach`, `walkFeet`, seeded random | loaded as is |
| `robot.js` | the husband and the wife (her paint and `wife: true`), the back view, the dial panel, `spot`, `handAt` | loaded as is; v2's poses build the pose objects |
| `pets.js` | the dog and the cat, every named pose | loaded as is |
| `tree.js` | the tree's outline numbers | loaded as is |
| `world.js` | the street, the houses, the rooms, the projection, the painter, `treeFigures`, `stageTransform`, `inTruck`, the map | loaded as is, through the adapter |
| `scene1.js` | `GROUND` and its pure drawing helpers: `shadow`, `tool`, `netting`, `bag`, `bagOn`, `idea`, `hatch`, `puff`, `notes`, `snowfall`, `stars` | loaded as is, behind an allow-list (below) |
| `scene1.js`, the doorway clip | the figure in the doorway seen from outdoors, clipped to the opening less the swinging panel, in the `behind` layer (from `Scene1.draw`'s doorway code and `Scene1.wifeFigure`) | **copied** into `engine/stage.js` as `throughDoor(cam, figure)`, with a comment naming its source |
| `indoors.js` | `ball`, `hung`, `sprig`, `turkey`, `shards`, `needles`, the mitt, books and towel drawings, the flat-figure placement (`actor`, `toPx`, `lineOf`) | **copied** into `art/props.js` and `engine/stage.js`, with source comments, rewritten so nothing reads `CARD`; indoors.js is never loaded |
| world.js's `camera()` | the projection, for the checks in Node | **copied** once into `engine/camera.js`; a test renders through `World.render` (which returns its camera) at 20 sample shots and asserts both cameras project 50 points to within 0.01 px |
| `tools/sheet.mjs` | contact sheets | used as is; v2's `tools/frames.mjs` is a copy pointed at `v2/index.html` |

### The adapter and the allow-lists

world.js reads the old story's timing in two places: `CARD.scene1.parked`
(when the truck stops) and the door keys (`CARD.scene1.wifeOpens`,
`wifeShuts`, `openDoor`, `CARD.indoors.doorShut`) in `World.doorOpen`, which
swings the door for a fixed 0.45 s from each key and can't be overridden.

- In v2 every door move is its own `swing` event of the door (story-plan
  1.3a, 1.7a, 1.37a, 2.31a). The adapter builds the global `CARD` **from
  those events only**: each key is its swing event's start, `parked` is
  the end of 1.1.
- The check `adapter` asserts the front door's swing length is exactly
  0.45, and at each key checks `World.doorOpen` exactly: at the key it is
  at its old end (0 or 1), 0.45 s later at its new end, and the door
  machine's state at the swing's end agrees.
- `CARD` is a frozen Proxy that throws on any key except
  `scene1.{parked, wifeOpens, wifeShuts, openDoor}` and
  `indoors.doorShut`. `Scene1` is wrapped in a Proxy (in the page and in
  check.mjs's vm alike) that allows only `GROUND`'s users and the eleven
  helpers above. A stray read of old timing throws at run time, wherever
  it is written (engine, story, art, player or tools); no grep needed.
- If v2 ever needs a door move world.js can't draw, the fallback is to
  copy world.js into `v2/engine/world.js` with the door state as an
  argument; the adapter is the one seam to cut.

## 2. The modules

Each module is one file in `v2/engine/`, one global object, and pure
functions of the story second (or the movie second, for the clocks). No
module keeps state between frames, so any frame is drawable on its own.

### map.js: places, marks, paths

- `Map.marks`: the story plan's marks, by name, `[x, z]`.
- `Map.rooms`, `Map.openings`: from `World.INSIDE` (the arch and the
  kitchen door are openings with no panel) plus the front door (a door
  machine).
- `Map.path(points)`: a polyline on the floor with its length.
  `Map.crossings(path)`: every opening and door it crosses, with the
  distance along it. `Map.roomAt([x, z])`. `Map.blocked(path)`: walls and
  furniture boxes it passes through.
- `Map.footprint(thing, story)`: the floor area a large prop covers (the
  lying tree: a capsule along its axis, radius up to 1.0 m open), for the
  crew and overlap checks.

### machines.js: states, moves, guards

A machine is data: `{ name, states, moves: [[from, to, { when }?]],
initial, final }`. A guard `when: "magnetism: on"` names another machine's
state at the move's moment. The mood machine's guards are rules over the
event (`own`, `reply to another actor`, `scene 8`). The story plan's
tables are written out in `story/machines.js`.

- `Machines.check(event, change)`: an allowed move, its `from` is the
  state at the event's start, and its guard holds.
- `Machines.stateAt(machine, story)`: the state at a story second. A
  change takes effect at its event's end unless it says `at: "start"` or
  `at: "#mark"`.

### events.js: the format and the time solver

An event:

```js
{ id: "6.7", name: "cat swipes the gold one", actor: "cat",
  with: "6.4#pull4",                         // after/with an event, its #mark or @mark
  plus: 0,                                   // story seconds; over 0.5 warns
  law: "snap", args: { what: "gold" },       // or length: 0.6, fixed: true
  changes: ["gold: hung high -> falling -> smashed", "cat paw: clean -> glittery"],
  reason: "cunning: under cover of the yelp", // one kind: reason | answers | of
  story: true, seen: null,
  problem: null, solves: null, stays: null,  // problems declare stays/until
  heard: null, offscreen: null,              // an off-screen change says which
  optional: null, orElse: null,              // a cuttable group, a fallback anchor
  layer: "body",                             // body | head | face | voice
  line: "On the yelp an ornament smashes; the cat's paw glitters." }
```

- **One anchor.** Only the card's first event has `at: 0`. Every other has
  exactly one of `after` or `with`, naming an event (its start or end), a
  mark its law publishes (`X#pull2`, `X#bang`, `X@arch`, `X@kitchen door`),
  or for `until`, the event that ends a path or a loop early.
- **Marks published by laws.** Each law returns, beside its length, named
  marks: `tug` gives `#pull1..n`; `swing` gives `#bang` at its end; a path
  law gives `@<mark>` and `@<opening>` for each mark or opening it passes
  (from `Map.crossings`) and `@dog`-style contact marks where the story
  plan names one (3.13). Anchors and holds can name any of them, so the
  noise-timed swipes, "when she reaches the arch" and "when his heel meets
  the dog" are computed, never hand-timed.
- **`until`.** A path or loop law with `until: "Y"` ends when Y starts;
  its end point is computed and published (`lawn spot` is the carry's end
  at 1.11; the lecture loops until she takes his arm).
- **Kinds.** Each actor event declares one of `reason` (a choice),
  `answers` (a reply, to another actor's event, independent of its
  anchor), or `of` (a consequence of its own earlier event or a law).
  Prop events are always consequences.
- **The solver** (`Events.solve(all, { cut })`) makes the anchors a graph,
  sorts it (a cycle fails, naming its events), and walks it, setting each
  event's `start`, `end` and published marks. A law reads the actor's
  tempo at its start from the mood machine as solved so far; if the mood
  at that second isn't fixed yet, it fails. `cut` drops optional groups,
  using each `orElse` anchor and the scene file's `cut` starting states.
- **Layers.** One `body` event per actor at a time; `head`, `face` and
  `voice` events may overlap a body event. Two overlapping body events of
  one actor fail.
- `Events.at(actor, story)`: the actor's events whose span holds `story`,
  one per layer, each with `u` from 0 to 1. Between events, the idle pose
  of the actor's current states.
- **Beats** (`story/beats.js`): `{ title, scene, from, to }` runs of events.

### laws.js: closed-form motion

Every law is `law(args, tempo) -> { length, marks, at(u) }`. No law steps a
simulation; `at(u)` is a formula, so any frame is computed on its own.

| law | what it gives | length from | its test (lane 2) |
|---|---|---|---|
| `drive` | the truck's pose, by `World.inTruck` (world.js's curve, not copied), and the robot placed in it | written 3.2 | at(1) is world.js's parked pose |
| `walk`, `trot`, `run`, `gallop` | a point along a `Map.path`, the facing, the foot phase | length / (base speed x tempo); bases 1.1, 1.6, 2.6, 4.0 m/s | ends at the path's ends; position continuous (no jump over 2 cm per 0.01 of u) |
| `drag`, `carry` | as `walk`, with the tree's base and tip | length / (0.7 or 1.0 x tempo) | as walk; the tree keeps its length |
| `swing` | an angle easing from a to b | written; the front door 0.45 | ends; continuous; `#bang` at u 1 |
| `spring` | `1 - e^(-k u) cos(w u)`: the tree opening, the sproings | written 0.9 | at(0) 0, settles within 2% of 1 by u 1 |
| `fall` | a body tipping about its feet, a bounce, a slide back of n m | written 0.6 | ends; the lowest point never below the ground |
| `tug` | n pulls that don't move the thing: each a strain and a give | n x 0.55 / tempo | `#pull1..n` in order; the thing's position constant; the actor's pose continuous |
| `snap` | a creep (accelerating) then a jump to the target in 3 frames | creep written, jump 0.1 | continuous through the creep; a jump only in the last 0.1 |
| `hang` | reach, hook, let go, step back | 1.1 / tempo | ends; `#hook` published |
| `climb`, `leap` | the cat's moves, on `Pets.cat`'s keyed poses | path length / speed | ends; the cat's feet on a branch or the floor at u 0 and 1 |

Written lengths of the robot are divided by his tempo unless `fixed`.

### mood.js: mood and tempo

- `Mood.at(story)`: the robot's mood. The others have a fixed tempo (the
  wife 1.0, the dog 1.0, the cat 1.15).
- `Mood.tempo(story)`: hasty 1.3, frustrated 0.75, resourceful 0.6,
  sheepish 0.8, content 1.0.
- `Mood.manner(story, t)`: what the mood adds to his pose on the movie
  clock: hasty, a jerk and overshoot at each move's ends; frustrated, a
  lower hip, steam, a sigh every 2.5 movie seconds; resourceful, a still
  head with a slow tilt; sheepish, head down; content, upright. Only
  `content` may set `smile` (the check `smiles`).

### poses.js: from states to drawings

For each actor at a story second and a movie second: run each active
event's law at its `u`, lay the results over the idle pose of the actor's
states, add the mood's manner, and return what the old art takes: a
`Robot` pose object, a `Pets.dog` or `Pets.cat` option set, or the tree's
`{ base, tip, net, netTip, open }`. Each named move has one pose function
in `poses/<actor>.js`, keyed by the event's law and a `does` tag.

### stage.js: flat figures in the world

The old card's method, copied from indoors.js: a figure is a floor point
and a facing; `World.stageTransform` turns its flat drawing into the
camera's perspective; a robot seen from behind uses `Robot.backView`.

- **Indoors**, a figure is one primitive with `at`, so world.js's room
  painter puts it in its room.
- **Outdoors**, world.js ignores `at`: a figure goes in `front` or
  `behind` as stage.js chooses. A figure in the doorway or the hall seen
  from outdoors (the wife at the door, the dog barking and going out, the
  dog's bolt, the carry-in and the heel) goes through `throughDoor`: the
  `behind` layer, clipped to the opening less the swinging panel.
- **A carried or dragged tree** sorts at the robot's depth plus 0.05 m
  (just behind him), as the old card does (porting.md), so he is always
  on one side of it; the part through the doorway is its own figure.

### crew.js: free cameras, shots

The cameras are invisible and free, as on a real set (the director,
12-12: "cameramen are effectively invisible... they often shoot half of
the scene at a time"). There are no operators, positions or set-up walks:
each shot places its own camera where it frames its subject best, and a
scene may be covered in separate takes from different sides.

- Each scene's `shots`: `{ id, title, with/after, plus, camera, aim, fov,
  move?, follow?, track?, technique, why, shows, subject?, crosses? }`; a
  split as `{ panes: [...], opens?, closes? }`, each pane a named take
  with its own camera and `at` (its part of the frame's width).
- `move` eases the camera to a new point, aim and lens between two anchors.
- `follow: { who, lag }` aims at the middle of the named characters,
  averaged over `lag` movie seconds either side: the slow pan that keeps
  the action centred, the default way to keep it in the middle without a cut.
- `track: { who, behind | ahead, from?, y, lag }` is a dolly laid along the
  character's own route (so it goes through doorways, never walls),
  smoothed the same way. The robot's march from the kitchen to the living
  room (7a) is one such track.
- `Crew.plan(...).liveAt(movie)`: the shot (or panes) on screen, each a
  camera `{ pos, at, fov }`. A shot's story start is converted with
  `shownAt` semantics (a hold starting at the same instant counts from the
  hold's start). `Crew.rigOf(take)` says a take in words.

### clock.js: the two clocks

The old `CARD.clockAt`, `movieAt` and `shownAt`, ported, with each hold's
`at` resolved from its anchor after the solver runs. Holds are `{ at:
"<event or mark>", plus, for, rate, cam }`; skips are `{ at, skipTo:
"<event or mark>" }`, so the length of a skip is computed. Holds must not
overlap (a check), and `clockAt` asserts they are sorted.

### render.js: a frame

1. The clock gives the story second; the crew gives the camera or panes.
2. For each camera: `World.render(ctx, s, cam, W, H, figures)`, where
   `figures` pushes every actor (stage.js), prop (art/props.js), the tree
   (`World.treeFigures`), the sound-effect lettering and the one speech
   bubble, and outdoors the snow.
3. A split paints each pane into its own canvas, left and right as the
   map is, with a white rule between.
4. A flash or a shake from a `snap` or a fall's impact.

### screenplay.js, the player and director's mode

`engine/screenplay.js` turns events into the screenplay text (section 4).
`v2/player.js` is a small copy of the old player's timeline, controls and
frame loop, reading `Clock` and `Render`. Director's mode is a later lane:
the beat, the shot's words, the hold, the beat's screenplay text and the
note box, posting notes in the old card's JSON-line shape. Ordinary viewers
see none of it.

## 3. The checks

`node v2/tools/check.mjs` runs them all; errors fail, warnings print. It
loads the v2 scripts in Node's `vm` (no browser), with the same Proxies
as the page. It runs once with every optional group kept and once with
each cut.

| check | fails when | kind |
|---|---|---|
| anchors | an event has no anchor, two, an unknown one, or a cycle | error |
| hand timing | a `plus` over 0.5 s | warning |
| moves | a change isn't an allowed move, its `from` isn't the state then, or its guard doesn't hold | error |
| kinds | an actor event declares no kind or two; a choice's trait isn't the actor's; a reply answers its own actor; a prop event isn't a consequence | error |
| doors | a path crosses a door while it is shut; a door swings with no actor at it | error |
| walls | a path passes through a wall or furniture | error |
| continuity | a path law starts somewhere other than where its actor is | error |
| overlap | two actors closer than 0.45 m, or an actor inside a prop's footprint | error |
| traits | per-trait rules (a hasty move at tempo under 1; a hot oven left open over 5 s by her) | warning |
| problems | a `solves` with no earlier `problem`; a problem never solved; a problem's `stays` broken before its `until` | error |
| off screen | a state changes while no live shot shows its actor or prop by projection, and the event has no `heard` or `offscreen` | error |
| two seconds | a `story: true` event isn't readable: its actor (or its `seen`) is on screen, by projection, under 2 movie seconds in all from its start to 1.5 s after its span (at least 2 s) ends; the seconds add up across cuts, a cutaway to it included | error |
| shows | a shot's `shows` item is less than 60% inside the frame (its bounding box from feet to head), at any 0.1-movie-second sample of the shot | error |
| covered (strict) | a `story: true` event's actor (or its `seen`) is more than 40% covered by nearer things (figures, props, furniture, walls) or more than 40% outside its frame or pane, at any 0.2-movie-second sample of its seconds (start to end, at least 2 s), in the view that shows it best; and each stage thing its changes move (the prop the beat is about), from 1 movie second before each change to 1 after. A payoff's actor is always held here, whatever its shot claims | error |
| covered (scenery) | a shot's `shows` item reads (40% covered or cropped at most) in under half of its samples while its view is full: scenery such as the front door while the tree is carried past it need not read every moment, only most of the shot | error |
| line | at a cut, two characters both shots show swap left and right (projected 0.1 s either side), unless the shot says `crosses: "<why>"` | error |
| camera place | a camera within 2 m of the lying tree's axis (inside its branches) | error |
| camera moves | within a take, a camera that jumps (travels over 4 m/s, pans over 60 degrees a second, zooms over 20 degrees a second) or jerks (its travel or its pan changes speed by over 4 m/s or 240 degrees a second, per second); otherwise a free camera may go anywhere | error |
| holds | holds overlap, or a hold's story stretch leaves its shot | error |
| carry-over | a machine ends one scene in a state other than the next scene's declared start | error |
| adapter | the swing length, or `World.doorOpen` at a key, disagrees (section 1) | error |
| smiles | a robot pose sets `smile` before 8.11 | error |
| words | a speech bubble other than 5.8's, or a `line` quoting speech other than it | error |
| privacy | an event, line, beat or doc contains a name from a deny list kept outside the repo, or names the dog | error |
| lettering | a word on screen not on the lettering list (`story/lettering.js`, the one home: each entry its event, key, kind and why); an entry with no event, key or why; a second cry; a spoken line not listed; a gesture's `letters` or `bang`; a pose's "!" or caption | error |
| startle | a pet's flight state (`Story.flights`: the dog's `bolting`, the cat's `fled`) reached from anything but `startled`; a startle not on its cause (within 0.2 s); a flight under 0.5 s after its startle; the startle on screen under 0.5 movie s | error |
| faces | his face away from neutral but at the listed moments (`story/faces.js`): a mild smile outside a `mild` event, the beam before `full`, a frown away from a setback (2.5 s after it) and not a listed cross act | error |
| gaze | on screen and still, the dog (and the cat) faces the action's focus (`engine/gaze.js`) more than 40 degrees off for over 1 movie s; a glance (`glance:`) is at most 0.4 story s | error |
| framing | in a view, the acting character (the thing of the latest story beat under way that the view shows, else of the latest body event; or the shot's written `subject`, a reaction shot's) is centred outside the middle third for over 0.5 movie s, or outside the middle 60% in a group shot (two or more of the characters its take shows in view); with nobody acting, the group's middle outside the middle third; a character who matters (of a beat, or shown) cut by the frame's edge (part in, part out) for over 1 movie s, but in a close-up | error |
| size | the acting character's standing height on screen is under 20% of the frame's height for over 0.5 movie s (15% in an establishing wide on `Story.crew.wides`: at most 3, each with its reason); a group fills under 40% of the frame (its width from leftmost to rightmost, or its height) or spans over 75% of its width, for over 1 movie s | error |
| blocking | a move of his ends more than 2.5 m from anything it or his next two events handle (6 m of what they look at); idle, he hides a beat's thing from the camera for over 1 s | error |
| gait | in a walk, trot, gallop, tiptoe, carry or drag, planted feet slide over 25% of the distance covered (per stance, averaged) | error |

The last eight are the director's rules of 12-12 (silent film, the dog
watches the action, startles before flights, feet that step, a neutral
face, blocking and framing). `tools/art_checks.mjs` runs the ones over
drawn poses, with the drawing scripts loaded in Node (`load({ page: true
})`); check.test.mjs plants each beside a near miss.

The "forbidden" grep of the first draft is gone: the Proxies throw at run
time instead. The two-seconds and off-screen checks use projection, not
the hand-written `shows` lists, so a typo can't pass them.

## 4. The tools

| tool | what it does | the old card's equivalent |
|---|---|---|
| `v2/tools/check.mjs` | the checks | `shotcheck.mjs`, `cutcheck.mjs`, `directorcheck.mjs` |
| `v2/tools/events.mjs` | the solved event table (start, end, actor, kind, changes) and each machine's timeline | (none) |
| `v2/tools/beats.mjs` | the beat sheet: each beat with its movie and story seconds, its screenplay text, its shots with their words (camera, lens, technique, why, shows) and lengths on screen, and the holds; every `plus` over 0.5 s marked | `tools/beats.mjs` |
| `v2/tools/screenplay.mjs` | only the screenplay text, as story-plan.md section 9 shows it | (none) |
| `v2/tools/frames.mjs` | frames at movie seconds with headless Chromium; a name with `map` shows the map with the crew, `plan` the floor plan with marks and paths | `tools/frames.mjs` |

**The screenplay generator** writes, for each beat, a scene heading from
where its actors are (`EXT.` and the place; `INT.` and the room; both
rooms and `SPLIT SCREEN` for a split), an `ON` line or the pane names at
each shot that starts in the beat, then each event's `line` in start
order, with each character's role in capitals the first time it appears.
Replies on the head and face layers with an empty `line` fold into the
sentence they answer. The `words` and `privacy` checks run over its
output.

## 5. The lanes, in order

Each lane is one branch off `v2`, one brief, and an acceptance test the
orchestrator runs before merging. Every lane keeps `check.mjs` green.

| # | lane | builds | acceptance test |
|---|---|---|---|
| 1 | The solver | `map.js`, `machines.js`, `events.js`, `clock.js`, and each law's `length` and `marks` only (not `at`), `Mood.tempo`; `story/machines.js`; scene 1's and scene 2's events; `check.mjs` with anchors, hand timing, moves, kinds, doors, walls, continuity, problems, holds; `events.mjs` | check passes on scenes 1 and 2; a planted error of each kind (a cycle, an illegal move, a failed guard, a path through the shut door, a choice with no reason, a reply to its own event) fails with a message naming the event; `events.mjs` prints scenes 1 and 2 with every `#` and `@` mark resolved |
| 2 | Laws in motion | each law's `at(u)` and `Mood.manner`, with `v2/tools/laws.test.mjs` | each law passes its own test in the table above, and the same `u` gives the same answer twice |
| 3a | The camera plan, without art | `index.html`, the adapter and its Proxies, `camera.js` (and its test against `World.render`), `stage.js` with placeholder figures (boxes the size of each character), `crew.js`, `render.js`, the player; every scene's events, shots and holds (scenes 3 to 8's events as a first pass); the checks shows, line, camera place, camera moves, two seconds, off screen, overlap, carry-over, adapter | every check passes over all eight scenes; frames.mjs renders the placeholder card every 0.5 movie seconds; a cold reviewer as the camera and story-camera personas says the shot plan works on the placeholders |
| 3b | Scene 1 and 2 drawn | `poses.js` for the robot, the dog, the wife and the tree; `art/props.js`; `throughDoor`; the netting states | frames at 1.3, 1.5, 2.22 and 2.31 show the doorway figures clipped right; a cold review (first-time viewer, comic director) says PUBLISH AS WIP for scenes 1 and 2 |
| 4 | Indoors: scenes 3 and 4 | the cat's poses, the box, books, ornaments, the chest plate, the long-lens close-up | as 3b, plus the story-logic persona over the blame gag (kept and cut) and the magnetism |
| 5 | The split: scenes 5 and 6 | panes, the kitchen props (fridge and oven doors, mitts, the pan, the clock), the noise-timed swipes, the glitter | as 3b, plus the camera persona on the split's grammar |
| 6 | Scenes 7 and 8 | the innocent pose, the pat, the lecture loop, the ending | as 3b for the whole card; the character persona on every choice; the smiles and words checks |
| 7 | Tools for directors | `beats.mjs`, `screenplay.mjs`, director's mode on v2 | the screenplay printed matches story-plan.md section 9 in substance (a reviewer reads both); director's mode shows the beat's text only behind the password |

Lanes 1 and 2 can run in parallel (lane 1 needs only lengths and marks).
Lane 3a needs both. The rest are serial, since each scene's carry-over
depends on the one before.

## 6. Risks

| risk | what we do |
|---|---|
| world.js is shared with the old card, which another lane edits | v2 loads `../world.js` live; a change that breaks v2 shows in check.mjs (the camera test, the adapter) and frames. If edits there become frequent, v2 copies world.js (the adapter's fallback). |
| flat figures turn edge on in some cameras | `stageTransform` keeps them at least 0.6 wide; the shows check catches out-of-frame figures; reviews catch thin ones |
| the pets are small in a half-width pane | G is 4.4 to 4.8 m from the tree at fov 44 to 50 (about 110 px per metre in a pane) |
| `Scene1.idea` assumes a 960-pixel frame | the thought bubble (2.13) is drawn only in a full frame; the check `shows` runs at 960 there |
| a longer walk moves everything after it | that is the point (no drift); holds, skips and shots move with their anchors, and the beat sheet shows the new times |

## 7. The geometry behind the shot plan

The shot table in story-plan.md section 7 was checked with a throwaway
script (`build:scratch/xmas-v2/geo2.mjs`, outside the repo) using world.js's
camera math: each shot's `shows` points at the marks, every other
operator's position, and the left-right order across every cut. Lane 3a
replaces it with the real checks, which sample every 0.1 movie second and
use bounding boxes, not points.

## 8. Review answers (the engine review)

| review item | answer |
|---|---|
| M1, shots that can't hold their `shows` | Done: every shot re-aimed or re-sited (the crew moved east of the action outdoors; E and G indoors); the numbers are in story-plan.md section 7. |
| M2, the line crossed at 1e to 1f | Done: one line per beat (the characters a shot is about); the scene-1 cameras now sit on one side of the robot and the dog; the `line` check is added. |
| M3, operators in each other's frames | Done: B and C wait behind the east hedge and set up outside live frames; the director's chair moved east; indoors, E and G are outside D's frames and each other's; the `crew in frame` check is added (with a building hiding a crew member). Retired 12-12 with the operators: the cameras are invisible and free. |
| M4, figures in the hall seen from outdoors | Done: `throughDoor` copied into stage.js; lane 3b renders 1.3, 1.5, 2.22 and 2.31. |
| M5, the adapter's door keys | Done: each door move is its own 0.45 s swing event; the keys are the swings' starts; the check is exact at each key. |
| M6, lane 1 can't run without lane 2 | Done: lane 1 takes the laws' lengths and marks and the tempo; lane 2 the motion; adapter and forbidden move to 3a; carry-over runs once two scenes exist. |
| M7, anchors inside events and interruptions | Done: laws publish `#` and `@` marks; `until`; a warning on any `plus` over 0.5 s. |
| M8, neither choice nor reply | Done: three kinds (choice, reply with `answers`, consequence with `of`), exactly one required. |
| M9, "a solved problem broken later" | Done: guards on moves, and each problem declares what stays true and until when. |
| M10, the forbidden grep | Done: a frozen `CARD` Proxy and a `Scene1` Proxy, in the page and in the checks; indoors.js not loaded; the grep removed. |
| S1, continuity and overlap | Done: the `continuity` and `overlap` checks; the wife has her own mark at the oven (`oven side`). |
| S2, shows sampled at three points | Done: every 0.1 movie second, bounding boxes at 60%; two seconds and off screen use projection. |
| S3, holds overlapping; written skips | Done: the `holds` check; skips use `skipTo`. |
| S4, which clock set-ups run on | Done: the story clock; the plan's set-ups were re-planned with it (B in 1a, C in 1d; indoor crew never moves). |
| S5, silent off-screen moves | Done: an `offscreen` field (1.7b). |
| S6, tempo and written lengths | Done: written lengths divided by tempo unless `fixed`; the hidden resourceful ramp removed (the release is his next mood change). |
| S7, the frustrated -> hasty guard | Done: a move guard in the mood machine. |
| S8, the carried tree's depth | Done: stage.js sorts it at his depth plus 0.05 m. |
| S9, the truck curve | Done: `drive` uses `World.inTruck`. |
| S10, split lane 3 | Done: 3a (placeholders and every camera check over all scenes) and 3b (art). |
| S11, the plan's data errors | Done: all seven fixed in story-plan.md (moves through `leaning`, through `upright` to `firm`, each snap its own hang, the ornament count with three new ones, one netting, the mitts' states, four smashed). |
| S12, lane 2's test | Done: a test per law (section 2). |
| S13, the camera inside the tree | Done: no camera stands within 2 m of the lying tree's axis; the tree's footprint is in the crew and overlap checks; `lawn spot` is the tree's middle. |
| NIT, 1a's narrowing | Done: anchored to end with 1.3a. |
| NIT, 1b's "door behind" | Gone with the new 1b. |
| NIT, 8c's arch | Done: the words say he leaves at the left, toward the arch. |
| NIT, `Scene1.idea` at 960 | Noted in the risks. |
| NIT, dolly and zoom limits | Done: the `camera moves` check; since 12-12 only a sanity limit on speed and smoothness. |
| NIT, the camera copy | Done: one copy in camera.js, tested against `World.render`'s returned camera. |
| NIT, `shownAt` | Done: `Crew.cameraAt` uses it. |
