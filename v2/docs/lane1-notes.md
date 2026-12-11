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
