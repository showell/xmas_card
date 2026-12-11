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
- **2.18** and **2.28** both bag from the base (the story review's M3:
  netting slid on from the trunk folds the branches flat). The first fails
  on haste: he lets go for a thumbs-up before the knot (2.19, 2.20).
- **2.29a** is gone (the story review's M1): the shears come up to his palm
  by the magnet at `lawn spot` in 2.16b, and 2.29 steps him to `bag middle`.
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
| 2.16, 2.16c | he fetches the netting (the walks there and back) | walk; walk within a seq | about 8.9 | 1.3 |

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

## Scenes 3 to 8

The story lane wrote scenes 3 to 8 as events. These are the choices it
made where story-plan.md was ambiguous, or wrong when written as code.

### The engine and the checks

| rule | as built | why |
|---|---|---|
| laws | `tiptoe` (a gait, 0.5 m/s), `leap` (two points, a parabola, `airborne`), `roll` (slowing evenly to a stop), `hang` (`n` hangs, `between` pauses; `#hangk` at each reach into the box, `#hookk` at each hook), `climb` (a height, no floor move), and `meets` on any path law | 3.28, the cat's moves, the stray, the hangs, 3.12. Each has its test in laws.test.mjs, and the same-u test now covers every law in `Laws.LAWS`. |
| contact | `args: { meets: "dog" }` stops a walk where it first comes within 0.45 m of where the dog lies at its start, and publishes `@dog` | The plan's "3.12@dog". An `until` can't do it: 3.13 anchored on 3.12's mark while 3.12 waits for 3.13 is a cycle. |
| leaps | A leap clears furniture but never a wall or a door; a leap can't go in a seq | The cat leaps off and onto the armchair, whose seat is an obstacle. Seqs don't track which pieces are airborne. |
| the cut | `whenCut: { "<group>": { field: value } }` replaces an event's fields, and a scene's `whenCut` its `starts`, when that group is cut; a `whenCut` naming no optional group fails. A hold may say `optional` | The plan's "the scene file's cut starting states": 3.29, 5.5, 7.1, 7.8a and 8.4 differ with the gag cut. |
| carry-over | Every scene after the first declares `starts`: the state of each machine its events change. Each must be what the scenes before leave, and no earlier scene may change it again after this scene has | engine-design.md section 3. Scene 2 now declares its starts too. |
| cover | A swipe (`does: "swipes"`) is `with` a mark that has a sound (`sounds`), of an event in the kitchen (a character there, or `Story.kitchenProps`) | The director: every swipe goes with a kitchen noise. |
| words, smiles | At most one event `says` anything; `does: "smiles"` only while he is content | The director's rulings; the full checks over poses and bubbles stay lane 6's. |
| doors | The fridge door and the oven door are doors with no opening: `FloorPlan.reach` gives where to stand, the machine has the door's name | 5.2 to 5.7b, 6.1, 6.15. |
| tests | check.test.mjs's lane-1 cases load scenes 1 and 2 only (and only their problems); the new cases load every scene, some with the gag cut | The lane-1 cases edit scenes 1 and 2, and some (2.32, the dog slipping out) would break scene 3. |

### The machines

- **Ornaments** are thirteen machines named by colour (the stray is one).
  Only a magnet pulls one onto him (`stuck to him` is guarded by
  `magnetism: on`); the pink's hook on his back is a move of its own, with
  no guard. The creeps (4.2) and snaps (4.4a, 4.5a) are `because:
  "magnetism: on"`, so after 4.9 nothing magnetic can happen (planted).
- **The chest plate** glows only while the magnetism is on (a guard).
- **The stand's screws** (`loose`, `uneven`): 3.10 screws them uneven, and
  the leans are because of that held state (3.18). The plan had "leaning
  (barely) -> leaning", no move; 3.10 now ends `upright` and 3.18 leans it.
- **The mitts** start `by the oven` (the plan: `in her hands`); she takes
  them in 5.7.
- **No kitchen clock** machine: its jumps are the skips', which are the
  camera's (lane 5).

### Problems added

| problem | raised | solved | why |
|---|---|---|---|
| `the long re-hang` | 5.4, his look into the box | 5.5 | The plan's 5.4 was "a reply to 5.1", his own event, and his frustration needs a setback. |
| `the wrecked tree` | 7.5a, he stops dead (because `gold: smashed`) | 8.15, she hangs the pink and the green | The same: 7.5's frustration needed a setback, and the wreck is one. |

### The events

- **3.1** pushes the bundle base first (`holds: "tip", tree: "ahead"`), as
  he carried it in. Backing in (the screenplay) needs the tree behind him,
  and the tree law extends its first segment backward at the start, which
  puts its tip through the shut front door. The marks `rug approach`,
  `beside the rug` and `tree tip end` lie on one line to the stand, so the
  base runs on to the stand in 3.4b without a jump.
- **3.2** is with 3.1's end, and **3.3** after 3.2: a reply's cause must be
  in its anchor chain, within 3 s.
- **3.18**'s cut anchor is after 3.10 +0.5 (the plan: +1.0, hand timing).
- **3.21** is of 3.20 (the plan: of 3.10, which ended too long before);
  **3.21b** is a consequence (fumes) of it, so the walk reaches 3.20's
  failed attempt.
- **3.25** is after 3.24 +0.5 (the plan: +0.8). **3.28**'s mood change is
  at its start, so the tiptoe is at the hasty tempo.
- **The box** stays at its mark; each hang's reach into it is `#hangk`.
  Where he decorates (`tree front`, 17.5, 22.55) is within a lean of the
  box and the outer branches; the stand is 1.9 m away, so the screws and
  the books are done from `at the stand`.
- **4.4 and 4.5**: the hang and the snap are separate events (the snap is
  the ornament's). **4.6** is of 4.3, the first CLINK, which is the setback
  (2.3 s before it). **4.12** is a choice (hasty), not a consequence.
- **5.2 and 5.7** are split into her act, the door's swing and the rest:
  a swing is a consequence of an act on the door, with no plus. **5.7**
  goes with his last hang (`5.5#hang4`; it was `#hang3` before the slowing), so her call comes after his last hang (he waits
  crouched about 2 s); with the plan's anchor (after 5.3) it came in the
  middle of his hangs. The skip "5.1 end to 5.3" is gone: 5.3 starts before
  5.1 ends, and a skip to its end would skip his sigh (5.4).
- **6.1b** steps her back to `oven side` as the door drops, before he
  comes; **5.13** stops at `kitchen side`, and **6.3** walks him in.
- **6.6** is four events (leap off, gallop, leap in, climb): a leap can't go
  in a seq. **6.13** is a choice (resourceful): lifting isn't involuntary.
- **6.16** is the nudge itself, with the BANG (the plan put a 1 s look
  first, which moved the drop off the noise); **6.13b** is the look down at
  the dog, during the quiet carry; **6.15b** is the dog's head turning at
  the bang.
- **6.17** and **8.13** are on the head layer (body events would overlap).
- **7.3** is three events (leap down, dash, leap up); **7.5** is the walk
  through the arch and **7.5a** the stop; **7.8a** is his walk to the dog
  (and, with the gag, the stray picked up), and **7.8** the lecture,
  `ongoing` until 8.3.
- **8.5** is two looks (the hooks; the cat and his paw), so 8.5a anchors on
  the second without hand timing. **8.6** is the leap off the chair and
  **8.6a** the run out through the arch. **8.14** walks her round the dog to
  his back; **8.16** is her step back beside them (an event needs an actor).

### Walks over 5 story seconds (for lane 3a)

| event | what | story seconds | tempo |
|---|---|---|---|
| 3.1 | he pushes the bundle in | 7.3 | 1.3 |
| 3.22 | he fetches the books (there and back) | 8.8 | 0.75 |
| 5.13 | he goes to the kitchen | 8.8 | 1.3 |
| 6.14 | the careful carry, on tiptoe | 5.4 | 0.6 |
| 7.6 | he goes to the cat and pats him | 8.1 | 0.75 |
| 8.1 | she brings the slice from the counter (the lecture runs as long) | 12.7 | 1.0 |
## After the story review

The cold story review (its MUSTs, the chosen SHOULDs and four IDEAs),
applied as events.

| item | as built |
|---|---|
| M1, the magnetism | `magnetism` starts `off`, moves `off -> on -> off`, only by his events. 2.16 walks him to the heap; 2.16a thumbs the slider on his forearm (`off -> on`); 2.16b, the shears CLINK up into his palm (`because: "magnetism: on"`; the shears leave the lawn only by a move guarded by it); 2.16c stows them and gathers the netting. He never slides it back, so 4.7's lit slider pays it off. Planted: the clink before the switch, the dog switching it, and a switch on after 4.9 (the problem's `stays`). |
| M2, the evidence | 7.7b (head layer, a reply to 7.7): he follows the cat's glance to the green on the dog's ear, held still 0.8 s; 7.8a is after it. 7.5a is 1.0 s, held 2 movie s at rate 0.3. |
| M3, the re-bag | Both bags start at the trunk. 2.19 lets go for a thumbs-up before the knot, and 2.20 is of 2.19. 2.28 bags it half on again, holding it shut; 2.29 ties the knot first and solves the door. The netting's last state is `on the tree, tied`. |
| setup walks | `skip: "<what to cut>"` on an event is a note to the shots lane (lint: words): 3.22's walk back, 7.6's walk to the armchair, 8.1's hall walk. Scenes 1 and 2 cut theirs with skip holds, as before. |
| the idea (2.11 to 2.15) | About 6 movie s, not 13: shorter looks, 2.13 is a grunt and a think (HMM), then the bulb. |
| her entrance | 8.1 answers 7.8: she hears his HMPH! from the kitchen and brings in the slice she carved for him. |
| the re-hang | The hang law's `slowing`: hang k, and the sigh before it, run at tempo x slowing^(k-1) (laws.test.mjs). 5.5 uses 0.8, and every hang is shown (the skip past two is gone). 5.7 is with his last hang (`#hang4`, or `#hang5` with the gag cut). |
| the cat caught | A still hold of 1 s after 8.5a. |
| the smile | 8.9a, the dog gobbles the slice and thumps his tail (it moves `dog attitude` to `rewarded`). 8.11 **answers** 8.9a: the brief said `of`, but a consequence of another character's event is a reply, so the kinds check refuses `of`. |
| small ones | 3.15 rights the box (`ornament box: knocked -> righted`); 6.13a backs the dog off to `rug east edge` to cower, and the marks round him (`by the dog` and the rest) move 0.6 m west; 7.1's CLANK is a proud, heavy march; the mitts go `on her hands` (5.7) and she slips them off to hold them out (6.1b). |
| the cat on the sill (I1) | The cat starts on the front window's deep sill (`on the sill`, the place box `the front window sill` under world.js's window at z 16, x 14.0 to 15.4, seat 1.0 m), named by no event in scenes 1 and 2. Scene 3 starts him there; 3.9a to 3.9c take him to the armchair after the tree's spring. **For the render lane:** stage.js draws a figure inside the house only through the open front door, and `hidden` treats the window as solid, so the lawn shots don't show him yet; he needs a through-the-window clip like the doorway's. |
| IDEAs I3, I6, I9 | 4.6 goes cross-eyed up at the purple on his brow, then down; 8.15's reason is "the bare top needs them"; 6.18's pose is smug (chin up, a tail flick), never a smile. |
