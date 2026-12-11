# Lane 1 notes: where the code departs from the plan, and why

Lane 1 built the solver, the laws, the checks and scenes 1 and 2 as
events. These are the choices it made where story-plan.md or
engine-design.md was ambiguous, or wrong when written as code.

## The engine

| design | as built | why |
|---|---|---|
| `map.js`, the global `Map` | `engine/floorplan.js`, `FloorPlan` | The page's scripts share one global scope, so a `const Map` would shadow JavaScript's own `Map`, and world.js calls `new Map(...)`. |
| `Machines.stateAt(machine, story)`, `Mood.at(story)` | `Events.stateAt(solved, machine, story)`, `Mood.at(solved, story)` | Pure functions take the solved story as an argument; no module holds state. |
| `Mood.manner(story, t)` | `Mood.manner(mood, movie, u)` | The manner depends only on the mood, the movie second and the body event's progress. |
| `until: "Y"` (when Y starts) | `until: { with: "Y" }` or `until: { after: "Y" }` | 1.39 lasts "to the end of 1.38": an end is needed as well as a start. |
| A change takes effect at its event's end | A chain's middle states take effect at the start, its last at the end; `at: "start"` or `at: "#mark"` moves the whole change | "standing -> crouched -> standing" has to mean something in time. A change at the start sets the event's own tempo (2.16). |
| A consequence names its actor's own event "or a law" | Its actor's own event, or a prop's event (the physics) | 1.6a (the cold from the open door), 1.30 and 1.34 are consequences of a prop's motion. |
| Only his written lengths are divided by tempo | Every character's laws, written lengths included, are divided by its tempo; props run at 1 | One rule. It differs from the plan only for the cat (1.15), from scene 3 on. |
| (not in the design) | The setback guard: hasty -> frustrated only at a setback to him. A setback is an event that raises a problem he owns, or a failed attempt at one (`attempts: "<problem>"` without solving it), and nothing else. The move must sit on a setback or on an event whose `of` chain reaches one | The orchestrator's ruling. Failed tries now say what they attempt: 1.20 and 1.23 (the knot), 2.4 and 2.7 (the door), 2.23 (the netting). 2.6 reaches 2.4 through 2.5. |
| drive's `at(u)` uses `World.inTruck` | It gives only u | `inTruck` reads `CARD`, which the adapter builds in lane 3a. |
| hang, climb, leap | not built | Scenes 3 and 4 use them. |
| (not in the design) | `ongoing`: a law with no length of its own, ended by its `until` | A head following him (1.27, 1.39) and a wag through a pat (1.14). |
| The built law on a solved event | `motion` (the event's `law` stays its name) | One name, one meaning. |
| A path through furniture or walls | The parked truck counts too, its footprint copied from world.js (which keeps `PARKED` private) | 1.8's straight walk from `cab` to `tailgate` went through the truck. |

## The marks

New marks, all in `FloorPlan.marks`:

| mark | x, z | why |
|---|---|---|
| `door east` | 13.2, 16.5 | The wife's start, inside, east of the door. The plan put her and the dog both at `hall`. |
| `truck corner` | 1.9, 10.1 | 1.8 walks round the truck, not through it. |
| `push spot` | 12.6, 14.0 | Holding the tip here, the base (2 m ahead) meets the door's line. |
| `charge spot` | 12.6, 12.5 | 2.7 backs up 1.5 m before the charge, so "run 1.5 m" ends at the tree. |
| `bag tip`, `bag base` | 12.6, 11.6; 12.6, 13.6 | The plan's `bag spot` split into its two ends. |
| `bag middle` | 12.6, 12.6 | Where he shoulders it for 2.30. |

**Ruling: the story's timing wins; lane 3a re-aims the cameras** (shots 1b to 1d were checked at the plan's place).

`lawn spot` is computed: it's where 1.9's carry stops, which in v2's
timing is **6.57, 11.31**, 2 m west of the plan's expected 8.6, 11.0. `flung`
is computed from 2.8's fall: 12.6, 12.5.

## The events

- **The machines have plain names.** The plan writes `dog:`, `wife:` and
  `mood:`; the code writes `dog attitude`, `wife doing` and `robot mood`.
- **1.2:** the dog starts `alert` (the plan gives no first state), so the
  bark is `alert -> eager`. The plan wrote "dog: eager" with no move.
- **1.36** runs from where he is. The plan says from `lawn spot`, but 1.30
  knocked him 1 m toward the dog.
- **Through scene 2 he works from the tree's tip.** The plan's geometry
  needs him south of the tree: he pushes it base first (2.1), the charge
  and the fling are south of it (2.7, 2.8), and he pulls it back by the tip
  so the base ends north (2.17, `bag spot`). So **1.38 runs to the tree's
  tip** (the plan says its base), and **2.1 ends at `push spot`** (the plan
  says `doorstep`, which is in the doorway).
- **2.18** walks to the base first. The plan's reason, "starts at the end
  nearest him", is wrong once he stands at the tip, so it reads "starts at
  the trunk, the wrong end". **2.28** walks back to the tip.
- **2.29a** walks to the shears at `lawn spot` (where 1.28 dropped them,
  about 4 m away; the plan says "walk 1 m") and on to `bag middle` for the
  carry.
- **1.14**, the wag, lasts until the pat (1.13) ends. The plan writes both
  as 1.8 s, but his is divided by his tempo (1.38 s at hasty), so a written
  1.8 for the dog overlapped his next move (1.15).
- **2.16** stands him up and makes him hasty at its start, so he walks at
  the hasty tempo. Otherwise the fetch would take 20 s at the resourceful
  tempo.
- **Holds** name crossings by their opening: `2.22@front door`, not
  `2.22@door`. The arch's crossing is `@the arch`; `@arch` is the mark.
- **Replies last as long as their partner.** A reply written with its
  partner's length now runs "until" the partner ends (1.14). Scenes 1 and
  2 have no other shared written lengths.

## Walks over 5 story seconds (for lane 3a: skips and cross-cutting)

The laws make these walks long; they stay as the laws make them.

| event | what | law | story seconds | tempo |
|---|---|---|---|---|
| 1.7b | his wife goes back to her cooking (off screen) | walk | 10.55 | 1.0 |
| 1.26 | he fetches the shears | walk, there and back | 11.35 | 0.6 (resourceful) |
| 2.1 | he shoves the tree at the door | drag | 10.32 | 1.3 |
| 2.16 | he fetches the netting | walks within a seq | 8.92 | 1.3 |
| 2.29a | he picks up the shears | walks within a seq | 8.54 | 1.3 |

- **Lines** (`line`, the screenplay sentences) aren't written yet. Lane 7
  needs them.

## After the lane-1 review

| class | rule as built |
|---|---|
| causes | An `of` or `answers` names an event in this event's own anchor chain that ended no more than `Events.CAUSE_WINDOW` (3 s) before it starts. The setback walk follows the same links. |
| doors | A door's swing is `after: X, of: X` with no plus. X's actor is on `Story.doorOpeners` (robot, wife) and stands in `FloorPlan.reach`. |
| tracks | Every move of a body is checked as a track sampled from `at(u)`, 200 pieces, against doors and walls: paths, falls, `who` movers, and a carried or dragged tree's base and tip. |
| places | A path's place moves take effect at its solved opening crossings. `at` may be a list, one per step. Pickups are at the mark where he picks up (`@tailgate`, `@lawn spot`, `start`). Every place machine is held to the room its character stands in: either side of each change and crossing, and every 0.1 s of a move. |
| the solve | Afterwards, each event's tempo and start position are read again from the finished story; any difference fails, naming the event. |
| layers | Anything that moves a body is a body event. |
| one home | `lawn spot` and `flung` live only in `computed`; `FloorPlan.expected` keeps the plan's guesses for printing. A computed name that is a mark, or is computed twice, fails. |
| format | `from` only on a path law. A hold must say its `rate`, and its plus is never negative. `Clock.make` refuses overlapping holds. `truncate` treats a cut a hair past the end as the end. A path may cross an opening twice (`@front door 2`). The front door's swing is one constant, `Story.frontDoorSwing`. check.mjs runs once whole and once per optional group cut. |

Story changes in this round:

- **1.6:** her wave is a reply to his arrival (answers 1.4), at 1.4's end +0.5.
- **1.6a:** now `of` 1.6, waving in the open doorway. Its old cause, 1.3a, is outside its anchor chain once 1.6 anchors on him.
- **1.9 and 2.30:** a brisk, purposeful stride, never whistling. The plan no longer says "whistling" anywhere (fixed by the orchestrator).
- **The review's T8:** the carried tree's base passes through the arch, which is legal. It's the tip that swings through the house front by the door's west jamb, as he turns.

## After the second review

| class | rule as built |
|---|---|
| doors | A swing's cause must act on that door: `acts: "front door"` and a door act in `does` from `Story.doorActs` (opens, shoves: open; shuts, heels: shut), toward the state the swing ends in. An act on a door with no swing fails. A track crosses a door only while it is open and no swing of it is under way; a door machine's change takes no `at`, so it flips at the swing's end. |
| setbacks | "At a setback" bounds the whole `of` walk: the setback reached ended within `CAUSE_WINDOW` of the mood event's start. A character's consequence must do an involuntary act from `Story.involuntary`; anything else is a choice with a reason (1.24, the toss, now is). |
| held causes | `because: "front door: open"` is a consequence of a state held at the event's start, checked against the machine then (1.6a). |
| places | `Story.placeRegions` maps each place state to a room, "outdoors" or a place box (`FloorPlan.placeBoxes`: the cab, the armchair, the tree). Box edges are crossed like openings. 1.4 steps down to a new mark, `cab door` (1.5, 13.2). Continuity looks at the start and either side of every change and crossing; that is complete because every moving law reports its crossings exactly, so the 0.1 s steps are gone. |
| tracks | Path laws, falls and seqs of them give `track` (the exact polyline), `distanceAt(u)` and `crossings`; truncate cuts the track. Walls and doors test a body's track exactly. Only a carried or dragged tree's ends are sampled, each piece halved until neither moves more than 2 cm. |
| who | A character's event moves only its own body; a prop's event moves only the characters `Story.propMovers` allows it (the tree flings him, 2.8). |
| the solve | Every read the solve makes (a state, a position, with its time and asker) is read again from the finished story; any difference fails, naming the asker. |
| tests | Each near miss must pass with no error at all. |

Story changes in this round: 2.27 is "he studies the tree"; 2.29's
reason is a quick knot and a dust of the hands (the suspicious glance is
gone, here and in story-plan.md); the shipped consequences name their
involuntary act.
