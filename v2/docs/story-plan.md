# The card, v2: the story plan

This is the script of the v2 card, written the way the code will hold it:
every character and prop is a state machine, and every change of state is
a named event with an actor. Each event says what kind it is: a
character's **choice** (with the trait it comes from), a **reply** to
another character, or a **consequence** of an earlier event. The engine
that runs it is in [engine-design.md](engine-design.md).

The old card (the files at the repo's root) is the reference for the
storyline and the art. v2 keeps the general storyline, not the old card's
timing tables or its pixels, and makes its own camera decisions. Section
10 lists where v2 departs from the old card; section 12 answers the two
cold reviews of the first draft.

Times are **story seconds** unless they say otherwise, and nearly all are
worked out by the engine from the events, so this plan gives lengths and
order, not start times.

## 1. The cast, their decision models, and the house style

| character | traits (the reason tags) | what that means in practice |
|---|---|---|
| the husband, a robot | `hasty`, `resourceful` | He rushes, drops things where he stands, starts at the wrong end, blames the nearest suspect. When he's stuck long enough, he slows down, thinks, and finds a way. |
| his wife, a robot | `sensible`, `wise` | She does the sensible thing first (shut the door in the snow, mitts for anything hot, ask for help with a heavy pan), and she reads a situation correctly without having seen it. |
| the dog | `loyal`, `friendly` | He wants to be near the husband, greets everyone, stays through trouble as long as he can, and goes for help. He never holds a grudge, and he is a little oblivious. |
| the cat | `mischievous`, `cunning` | He makes trouble on purpose and covers it. He never sleeps and never fakes sleep: his con is innocence. He rests in plain sight, eyes open, watching the action as if it had nothing to do with him, while he plots. |

**The house style.**

- **Wordless.** The card is silent. Sound effects are drawn as comic
  lettering (SNIP, SPROING, CLINK, BANG, "HNNG!", "OW!", "woof!", "sniff
  sniff", the clank of his steps). There is exactly **one spoken line**:
  her call, "Dear! The turkey!" (5.8). Every other payoff is visual.
- **He grunts and thinks.** While he works he grunts, vents steam, and
  thinks in pictures (a thought bubble, a "!" over his head). No chatter.
- **No smile before the last beat.** His mouth stays neutral or turns down
  until 8.11, his first smile in the card. A thumbs-up, a nod and dusted
  hands are allowed, with a neutral face. The check `smiles`
  fails any earlier smile in his poses.
- **Privacy.** The dog is never named. The cat is "he". No family names
  anywhere: on screen, in the events, in the docs.

### Event kinds

Every event an actor makes declares exactly one kind; a missing kind fails
the build.

| kind | written | rule |
|---|---|---|
| choice | `reason: "<trait>: <a few words>"` | the trait is one of the actor's two |
| reply | `answers: "<event>"` | the answered event belongs to another actor; its timing anchor may be anything |
| consequence | `of: "<event>"` | of the actor's own earlier event (he sits up after a fall), or of a law; every prop event is a consequence |

## 2. The robot's mood

His mood is a machine, and it sets his **tempo**: every law that moves
him, and every written length of his (unless marked `fixed`), is divided
by the tempo of his mood at the event's start.

| mood | tempo | how it looks |
|---|---|---|
| `hasty` | 1.3 | quick and jerky: moves overshoot and snap back; a brisk, purposeful stride when things go well (never whistling: he grunts and thinks) |
| `frustrated` | 0.75 | slow and heavy: the hips drop, a sigh every 2.5 movie seconds, steam rising, stomps |
| `resourceful` | 0.6 | slow and deliberate: a stop, a head tilt, a look; the release comes with his next mood change |
| `sheepish` | 0.8 | head low, shoulders in (the ending only) |
| `content` | 1.0 | calm, upright; the only mood whose face may smile (the ending only) |

Allowed moves, with their guards (the check enforces the guards):

| from | to | guard |
|---|---|---|
| `hasty` | `frustrated` | on one of his own events that follows a setback |
| `frustrated` | `resourceful` | on one of his own events |
| `resourceful` | `hasty` | on one of his own events |
| `resourceful` | `frustrated` | on one of his own reply events (a setback in the middle of the fix) |
| `frustrated` | `hasty` | only on a reply whose `answers` is another actor's event (her call) |
| `frustrated` | `sheepish` | only in scene 8 |
| `sheepish` | `content` | only in scene 8 |

Mood changes sit on his own events, never on a prop's.

| scene | moods |
|---|---|
| 1. Outdoors | hasty -> frustrated (1.21) -> resourceful (1.25) -> hasty (1.30) |
| 2. The doorway and the re-bag | hasty -> frustrated (2.6) -> resourceful (2.11) -> hasty (2.16) -> frustrated (2.24) -> resourceful (2.27) -> hasty (2.29) |
| 3. Indoors | hasty -> frustrated (3.21b) -> resourceful (3.22) -> frustrated (3.26) -> resourceful (3.27) -> hasty (3.28) |
| 4. Magnetism | hasty -> frustrated (4.6) -> resourceful (4.8) -> hasty (4.12) |
| 5. The re-hang | hasty -> frustrated (5.4) -> hasty (5.9, answering her call) |
| 6. The turkey | hasty -> frustrated (6.4 at its second pull) -> resourceful (6.10) -> hasty (6.20) |
| 7. The framing | hasty -> frustrated (7.5) |
| 8. The ending | frustrated -> sheepish (8.7, as the cat bolts) -> content (8.10) |

## 3. The machines

A machine is states and allowed moves. A move may carry a **guard** (a
state another machine must be in).

| machine | states | allowed moves |
|---|---|---|
| front door | `shut`, `open` | shut <-> open, only by a `swing` event of the door, a consequence of an event of an actor standing at it; the swing is 0.45 s (world.js's own) |
| fridge door, oven door | `shut`, `open` | as the front door, any swing length |
| truck | `driving`, `parked` | driving -> parked |
| tree | `in the truck`, `carried bagged`, `lying bagged`, `lying open`, `jammed`, `half bagged`, `in the stand, leaning`, `in the stand, upright`, `in the stand, firm` | in the truck -> carried bagged -> lying bagged -> lying open; lying open -> jammed -> lying open; lying open -> half bagged -> lying open; lying open -> lying bagged; lying bagged -> carried bagged; lying open -> in the stand, leaning; leaning <-> upright; upright -> firm (final) |
| netting | `tight on the tree`, `heap`, `in his hands`, `half on, from the base`, `flying`, `on him`, `on the tree, from the tip` | tight -> heap; heap -> in his hands -> half on -> flying -> on him -> heap; heap -> on the tree, from the tip -> heap. One netting: it goes indoors on the tree and ends a heap in the living-room corner. |
| scissors | `in the hatch`, `in his hand`, `bent`, `on the lawn` | in order; they stay on the lawn |
| shears | `in the truck bed`, `in his hands`, `on the lawn`, `in his hatch` | in order; in his hatch <-> in his hands (indoors) |
| magnetism | `on`, `off` | on -> off, once; `off` is final |
| chest plate (the magnet) | `dark`, `glowing` | dark <-> glowing, guard: glowing only while `magnetism: on` |
| each ornament | `in the box`, `in his hand`, `hung high`, `hung low`, `rolling`, `by the rug`, `stuck to him`, `dangling from his back`, `falling`, `smashed`, `on the dog's ear`, `in her hand`, `held up` | in the box -> in his hand -> hung high or hung low; hung -> stuck to him, guard `magnetism: on`; stuck to him -> in his hand; hung low -> dangling from his back (a hook, mechanical); dangling from his back -> in her hand -> hung high; hung high -> falling -> smashed or on the dog's ear; on the dog's ear -> in her hand -> hung high; in the box -> rolling -> by the rug <-> held up |
| ornament box | `full`, `knocked`, `empty`, `on the side table` | full -> knocked -> empty -> on the side table; full -> empty only when the optional blame gag is cut |
| book 1, book 2 | `on the side table`, `in his hand`, `under the stand` | in order |
| mitts | `in her hands`, `on his hands`, `on the counter` | in order |
| turkey | `roasting`, `done`, `in the oven, gripped`, `in his mitts`, `on the counter`, `carved` | in order |
| plate (the first slice) | `in the kitchen`, `in her hand`, `with the dog` | in order |
| kitchen clock | `hour 1` to `hour 4` | forward only; it jumps at each skip in the split, so a skip reads as time passing |
| robot: place | `in the cab`, `outdoors`, `in the hall`, `in the living room`, `in the kitchen` | follows his paths |
| robot: body | `standing`, `crouched`, `sitting`, `lying`, `tangled` | standing <-> crouched; standing -> lying -> sitting -> standing; standing -> tangled -> lying -> sitting |
| robot: mood | section 2 | section 2 |
| wife: place | `in the hall`, `in the kitchen`, `in the living room` | follows her paths |
| wife: doing | `idle`, `at the door`, `cooking`, `at the oven`, `helping`, `carving`, `bringing the slice`, `reading the room`, `rewarding` | any to any, by her own events |
| dog: place | `in the hall`, `outdoors`, `in the living room` | follows his paths |
| dog: attitude | `eager`, `watching`, `startled`, `frightened`, `uneasy`, `dozing`, `alert`, `underfoot`, `blamed` (puzzled: he doesn't know what he did), `curious`, `flinching`, `pleading`, `cowering`, `lectured`, `rewarded` | any to any; every move is an event, most of them replies |
| cat: place | `armchair`, `floor`, `in the tree`, `treetop`, `hall` | armchair -> floor -> in the tree -> treetop -> floor -> armchair -> floor -> hall |
| cat: attitude | `resting` (awake, loafing, eyes open, watching), `scheming`, `pleased`, `innocent` (upright, paws tucked, eyes wide, looking on), `caught`, `fled` | resting -> scheming -> pleased -> innocent -> caught -> fled |
| cat: paw | `clean`, `glittery` | clean -> glittery (his first swipe); visible from then on, never stressed |

Paths follow the map; a path through the front door needs it `open` at
the moment the actor crosses it.

### The problems (the spine)

Each problem names the event that starts it, the event that solves it,
and what must **stay true** after the fix, until when. The check enforces
each declaration and nothing else, so the door shut again once the tree
is in is not a broken fix.

| problem | starts with | solved by | stays true | until |
|---|---|---|---|---|
| `the knot` | 1.16 | 1.28 `robot snips with the shears` | netting not `tight on the tree` | the end |
| `the door is shut` | 1.35 | 1.37a `front door swings open` | `front door: open` | the end of 2.30 `robot carries it in` |
| `the open tree won't fit the door` | 2.3 | 2.28 `robot bags it from the tip` | tree not `jammed` | the end |
| `tangled in the netting` | 2.21 | 2.26 `robot wriggles free` | netting not `on him` | the end |
| `the tree won't stand straight` | 3.18 | 3.27 `robot wedges the second book` | `tree: in the stand, firm` | the end |
| `his magnetism is on` | 4.3 | 4.9 `robot turns his magnetism off` | `magnetism: off`; no ornament moves to `stuck to him` | the end |
| `the pan is hot` | 6.3 | 6.9 `wife hands him the mitts` | `mitts: on his hands` | 6.20 |
| `the turkey is heavy` | 6.13 | 6.20 `robot sets the turkey down` | (no drop move exists) | the end |
| `he trusts the cat` | 7.6 `robot pats the cat` | 8.6 `cat bolts` (the confession he sees) | `cat: fled` | the end |

His goofs, the mishaps that are the story: he untwines the tree too early
(scene 1), he leaves his magnetism on (scene 4), he grabs a hot, heavy pan
bare-handed (scene 6), and he trusts the cat (scenes 7 and 8). The
optional blame gag (scene 3) sets up the last one.

## 4. The map: marks and the crew

Metres, as in world.js: x east, y up, z north. The front door is x 12.1 to
13.1 on the house front at z 16. Inside, the hall runs north from the door
(x 11.6 to 13.6); the living room is east (x 13.6 to 20), through the arch
(x 13.6, z 16.6 to 19.0); the kitchen is west at the back (x 6 to 11.6, z
20.5 to 26), through the kitchen door (x 11.6, z 22.6 to 23.6). Nothing is
stacked; only robots, pets and props move; doors move only by an actor's
event.

### Marks

A lane may move a mark by up to 0.3 m to fix drawing order; a larger move
is a plan change. A mark marked "computed" is where a law ends (laws
publish their marks; engine-design.md section 2), shown at its expected
place.

| mark | where | x, z |
|---|---|---|
| `cab` | the truck's driver door | 2.0, 13.2 |
| `tailgate` | behind the parked truck | 3.1, 9.9 |
| `lawn spot` | the middle of the bundle where he sets it down (computed: where the carry stops, at 1.11); it lies along his carry, base to the north-east | about 8.6, 11.0 |
| `path` | where the dog first stops, on the front path | 12.2, 13.6 |
| `greet` | where the dog meets him | 9.4, 11.8 |
| `watch` | where the dog sits to watch | 10.4, 12.6 |
| `doorstep` | on the path just out from the front door | 12.6, 15.3 |
| `doorside` | where the dog sits by the house, **east** of the door | 13.9, 15.5 |
| `flung` | where the tree flings him (computed) | about 12.6, 12.1 |
| `bag spot` | where the tree lies for the re-bag | base 12.6, 13.6; tip 12.6, 11.6 |
| `hall` | just inside the front door | 12.6, 16.8 |
| `arch` | the middle of the arch | 13.6, 17.8 |
| `rug` | the dog's rug | 16.1, 23.2 |
| `armchair` | the cat's seat | 14.25, 24.2 |
| `side table` | the books; later the empty box | 13.95, 23.15 |
| `stand` | the tree's stand | 18.4, 24.2 |
| `under the tree` | the dog's spot in the mischief | 17.5, 23.4 |
| `box` | the open ornament box | 17.1, 21.8 |
| `kitchen door` | the kitchen's door to the hall | 11.6, 23.1 |
| `fridge` | in front of the fridge | 7.1, 21.4 |
| `table` | the kitchen table | 7.5, 22.35 |
| `at the oven` | in front of the oven (hers, before he comes) | 8.3, 24.6 |
| `oven side` | where she stands back, west of the oven | 7.4, 24.4 |
| `heave` | his place at the oven | 8.4, 24.5 |
| `counter` | east of the oven | 10.0, 24.8 |

No two actors are ever closer than 0.45 m (a check): she is at `at the
oven` only before he arrives, and at `oven side` from 6.1 on.

### The crew

A real crew on the map, invisible by default. Each operator has one
camera. A **shot** is an operator at a named position with an aim and a
lens (horizontal field of view, degrees). Within a shot an operator may
pan, tilt, zoom (at most 20 degrees of field of view) and dolly up to 1 m.
Moving between positions is a **set-up**: only while that operator is not
live, at 1.0 m/s on the story clock plus 3 s, along a path that obeys the
actors' rules. **Off duty, an operator stays out of every live frame**,
set-ups included (the check `crew in frame`). The outdoor crew never goes
indoors; the indoor crew was inside before the story starts.

| operator | position | x, y, z | when |
|---|---|---|---|
| **A**, tripod | `window`: the upstairs front window across the street | 6.0, 5.6, -15.8 | scene 1 |
| **B**, handheld | `east yard`: behind the east hedge, waiting | 23.0, 1.35, 9.0 | until 1a's lens has narrowed |
| | `lawn east`: the front yard east of the path | 14.8, 1.35, 9.2 | from then to the end of scene 2 |
| **C**, handheld | `east yard north`: behind the east hedge, waiting | 23.0, 1.2, 12.0 | to 1d |
| | `path east`: east of the front path, near the house | 16.6, 1.3, 13.0 | from 1d (a set-up while B is live) |
| **D**, tripod | `corner`: the living room's south-east corner, west of the bookshelf | 19.1, 1.65, 17.1 | scenes 3 to 8 |
| **E**, low rig | `south-west corner`: the living room's corner south of the arch | 14.0, 0.6, 16.5 | scenes 3 to 8 |
| **G**, low rig | `fireside`: the nook between the bookshelf and the fireplace | 19.55, 0.6, 19.6 | scenes 3 to 8 |
| **F**, tripod | `kitchen corner`: the kitchen's south-east corner | 11.1, 1.5, 21.0 | scenes 5 and 6 |
| **the director** | `chair`: video village on the pavement | 17.5, 0, 4.9 | throughout |

B's set-up from `east yard` to `lawn east` (8.2 m, about 11 s) runs while A
is live in 1a after the lens has narrowed: at z 9 the narrowed frame's
east edge is at x 14.35, and B stays east of it (70.6 degrees from the
window against the edge's 71.4). C's set-up to `path east` runs in 1d,
outside B's frame (C is 64.7 degrees from B, whose frame spans 98.6 to
181). The chair is outside 1a's widest frame (61 degrees against 63). The
indoor operators never move, and each stays out of the others' frames in
every shot (section 7). E at `south-west corner` is 1.36 m from the
nearest point of any path through the arch.

**The line.** Scene 1: the axis is the robot and the dog; A and B both see
the robot left of the dog. Scene 2: B and C are both east of the push
into the door and see the robot left of the dog. Indoors, D, E and G are
all south of the living room's action (z about 23 to 24.5): in scenes 3 to
5 the robot at the tree is right of the dog; in scenes 7 and 8 the cat is
left of the dog. The kitchen has one camera.

**Split screens** only where the viewer is omniscient: the kitchen pane
on the **left** (it is west), the living room on the **right**. A walk
between the rooms leaves one pane and enters the other in the same screen
direction.

## 5. The two clocks

Every event lives on the story clock. **Holds** (the story slowed or
still while the movie plays on; snow, steam, breathing, tails and blinks
keep moving) and **skips** (the story jumps forward at a cut, or in both
panes of a split at once, with the kitchen clock jumping) are anchored to
events and to the marks laws publish (`at: "6.4#pull2"`, `skipTo:
"5.13@kitchen door"`), never to written seconds. Holds go on payoffs,
never on setups. A `plus` over 0.5 s warns, so hand timing shows.

Each `story: true` event gets **two movie seconds** on screen from its
start, in shots where its actor (or what it lists in `seen`, for an actor
who leaves) is in frame by projection.

## 6. Scene by scene

Columns: **#**, **event**, **actor**, **anchor** (`after X`, `with X`,
`+n`; `X#mark` and `X@mark` name a mark the law of X publishes; `until Y`
ends a path or a loop when Y starts), **length** (a law, or `w n` written,
divided by his tempo unless `fixed`), **changes**, **kind** (plus `story`,
`problem`/`solves`, `heard`, `offscreen`, `optional`).

### Scene 1: Outdoors

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 1.1 | truck pulls in | robot | at 0 | drive 3.2 (he rides in it, placed by `World.inTruck`) | truck: driving -> parked | choice: hasty: home with the tree |
| 1.2 | dog barks behind the door | dog | with 1.1 +2.0 | w 0.8, "woof! woof!" | dog: eager | choice: friendly: knows the truck; heard (behind the shut door) |
| 1.3 | wife opens the door | wife | after 1.2 | w 0.2 | wife: cooking -> at the door | choice: sensible: lets the dog out rather than have him scratch the door |
| 1.3a | front door swings open | front door | after 1.3 | swing 0.45 | front door: shut -> open | consequence of 1.3; story |
| 1.4 | robot gets out | robot | after 1.1 +0.1 | w 0.9 | robot place: in the cab -> outdoors | choice: hasty: out before the engine's settled |
| 1.5 | dog trots out | dog | after 1.3a | trot, `hall` -> `path` | dog place: in the hall -> outdoors | choice: friendly: out to meet him; story |
| 1.6 | wife waves to him | wife | with 1.5 +0.3 | w 0.6 | | choice: wise: a wave across the lawn |
| 1.6a | wife shivers | wife | after 1.6 | w 0.5 | | consequence of the open door (because: "front door: open") |
| 1.7 | wife shuts the door | wife | after 1.6a | w 0.2 | | choice: sensible: it's snowing |
| 1.7a | front door swings shut | front door | after 1.7 | swing 0.45 | front door: open -> shut | consequence of 1.7; story |
| 1.7b | wife goes back to her cooking | wife | after 1.7a | walk, `hall` -> `kitchen door` -> `fridge` | wife place: in the hall -> in the kitchen; wife: at the door -> cooking | choice: sensible: dinner; offscreen (behind the shut door) |
| 1.8 | robot slides the bundle out | robot | after 1.4 | walk to `tailgate`, w 1.2 | tree: in the truck -> carried bagged | choice: hasty: straight to the job |
| 1.9 | robot carries the bundle | robot | after 1.8 | carry, `tailgate` toward `path`, until 1.11 | | choice: hasty: a brisk, purposeful stride, straight for the house |
| 1.10 | dog trots to meet him | dog | with 1.9 +0.8 | trot, `path` -> `greet` | | choice: friendly; story |
| 1.11 | robot sees the dog | robot | after 1.10 | w 0.5 (stops short, a nod) | | reply, answers 1.10 |
| 1.12 | robot sets the bundle down | robot | after 1.11 | w 0.8 | tree: carried bagged -> lying bagged (at `lawn spot`) | choice: hasty: drops it where he stands, well short of the door; story |
| 1.13 | robot pats the dog | robot | after 1.12 | w 1.8 (crouches, a pat on the head) | robot body: standing -> crouched -> standing | reply, answers 1.10; story |
| 1.14 | dog wags | dog | with 1.13 | w 1.8 | | reply, answers 1.13 |
| 1.15 | dog goes to watch | dog | after 1.13 | trot to `watch`, sit | dog: eager -> watching | choice: loyal: near him, out of his way |
| 1.16 | robot tugs the netting | robot | after 1.15 | tug x3, "HNNG!" | | choice: hasty: unwraps it here on the lawn, too early; problem: the knot; story |
| 1.17 | dog tilts his head | dog | with 1.16#pull2 | w 1.2 | | reply, answers 1.16 |
| 1.18 | robot takes out scissors | robot | after 1.16 | w 1.0 | scissors: in the hatch -> in his hand | choice: hasty: the nearest tool, from the hatch in his chest |
| 1.19 | dog's ears go up | dog | with 1.18 +0.3 | w 0.6 | | reply, answers 1.18 |
| 1.20 | robot snips twice | robot | after 1.18 | tug x2 (snips that cut nothing) | | choice: hasty |
| 1.21 | robot steams | robot | after 1.20 | w 0.7 (a puff) | mood: hasty -> frustrated | consequence of 1.20; story |
| 1.22 | dog worries | dog | with 1.21 +0.2 | w 1.6 | | reply, answers 1.21; story |
| 1.23 | robot snips hard | robot | after 1.21 | tug x3 | scissors: in his hand -> bent | choice: hasty: harder, not smarter; story (the bend) |
| 1.24 | robot tosses the scissors | robot | after 1.23 | w 0.6, a bigger puff | scissors: bent -> on the lawn | consequence of 1.23 |
| 1.25 | robot thinks of the shears | robot | after 1.24 | w 0.9 (a stop, a look at the truck, a "!") | mood: frustrated -> resourceful | choice: resourceful: the pruning shears in the truck bed |
| 1.26 | robot fetches the shears | robot | after 1.25 | walk to `tailgate` and back | shears: in the truck bed -> in his hands | choice: resourceful |
| 1.27 | dog's head follows him | dog | with 1.26 | (its length) | | reply, answers 1.26 |
| 1.28 | robot snips with the shears | robot | after 1.26 | w 0.5, SNIP | netting: tight on the tree -> heap; shears: in his hands -> on the lawn | choice: resourceful; solves: the knot; story |
| 1.29 | tree springs open | tree | after 1.28 +0.1 | spring | tree: lying bagged -> lying open | consequence of 1.28; story |
| 1.30 | robot is bowled over | robot | with 1.29 | fall, 1.0 m back toward the dog | robot body: standing -> lying; mood: resourceful -> hasty | consequence of 1.29; story |
| 1.31 | dog jumps up startled | dog | with 1.29 +0.15 | w 0.6 | dog: watching -> startled | reply, answers 1.29; story |
| 1.32 | dog stays | dog | after 1.31 | w 0.8 (sits again, ears back) | dog: startled -> watching | choice: loyal: he stays by him |
| 1.33 | robot sits up dazed | robot | after 1.30 | w 1.4, stars | robot body: lying -> sitting | consequence of 1.30; story |
| 1.34 | robot looks up at the tree | robot | after 1.33 | w 0.8 | | consequence of 1.29 (how big it is now); story |
| 1.35 | robot looks at the house | robot | after 1.34 | w 0.6 | robot body: sitting -> standing | choice: hasty: next, the door; problem: the door is shut |
| 1.36 | robot runs to the door | robot | after 1.35 | run, `lawn spot` -> `doorstep` | | choice: hasty: a straight run |
| 1.37 | robot shoves the door | robot | after 1.36 | w 0.3 | | choice: hasty |
| 1.37a | front door swings open | front door | after 1.37 | swing 0.45 | front door: shut -> open | consequence of 1.37; solves: the door is shut; story |
| 1.38 | robot runs back for the tree | robot | after 1.37a | run to the tree's base | | choice: hasty: leaves the door wide open behind him |
| 1.39 | dog watches the door | dog | with 1.36 | to the end of 1.38 | | reply, answers 1.36 |

**Ends in:** truck parked; tree lying open on the lawn; netting a heap at
`lawn spot`; scissors and shears on the lawn; front door open; robot at
the tree's base, hasty; dog at `watch`; wife in the kitchen, cooking; cat
on the armchair, resting; magnetism on; every ornament in the box; turkey
roasting.

### Scene 2: The doorway and the re-bag

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 2.1 | robot drags the tree to the door | robot | after 1.38 | drag, base first, to `doorstep` | | choice: hasty: head on, without measuring |
| 2.2 | dog follows to the house | dog | with 2.1 +0.5 | trot to `doorside`, sit | | choice: loyal |
| 2.3 | robot pushes the tree at the door | robot | after 2.1 | w 0.8 | tree: lying open -> jammed | choice: hasty; problem: the open tree won't fit the door (the frame is narrower than the tiers); story |
| 2.4 | robot shoves three times | robot | after 2.3 | tug x3, "HNNG!" each | | choice: hasty |
| 2.5 | tree springs back | tree | after 2.4 | spring, 0.4 m | | consequence of 2.4 |
| 2.6 | robot fumes | robot | after 2.5 | w 1.0 (steam, a stomp) | mood: hasty -> frustrated | consequence of 2.5; story |
| 2.7 | robot charges | robot | after 2.6 | run 1.5 m, w 1.0 (strain) | | choice: hasty: brute force |
| 2.8 | tree flings him | tree | after 2.7 | fall, 1.5 m back, flat (to `flung`) | robot body: standing -> lying | consequence of 2.7; story |
| 2.9 | dog flinches | dog | with 2.8 +0.1 | w 0.5 | | reply, answers 2.8 |
| 2.10 | robot sits up | robot | after 2.8 | w 1.0, stars | robot body: lying -> sitting | consequence of 2.8 |
| 2.11 | robot looks at the netting | robot | after 2.10 | w 1.2 (over his shoulder at the heap) | mood: frustrated -> resourceful | choice: resourceful; story |
| 2.12 | robot looks at the stuck tree | robot | after 2.11 | w 1.0 | | choice: resourceful |
| 2.13 | robot has the idea | robot | after 2.12 | w 2.5 (a thought bubble: the open tree jams in a door frame, the wrapped one slides through) | | consequence of 2.12; story |
| 2.14 | a light goes on | robot | after 2.13 | w 0.8 (a "!" over his head, his antenna lit) | | consequence of 2.13; story |
| 2.15 | robot palms his face | robot | after 2.14 | w 1.4, CLANK | | consequence of 2.13; story (the payoff, held) |
| 2.16 | robot fetches the netting | robot | after 2.15 | walk `flung` -> `lawn spot`, crouch, w 0.6, walk back to the tree | netting: heap -> in his hands; robot body: sitting -> standing; mood: resourceful -> hasty | choice: hasty: the idea's good, so now |
| 2.17 | robot pulls the tree back | robot | after 2.16 | drag, from the door to `bag spot` | tree: jammed -> lying open | choice: hasty: room to work |
| 2.18 | robot bags it from the base | robot | after 2.17 | w 2.4 (hugs the branches in; the netting crawls two-thirds up) | netting: in his hands -> half on, from the base; tree: lying open -> half bagged | choice: hasty: starts at the end nearest him, the wrong one |
| 2.19 | robot thumbs up | robot | after 2.18 | w 0.6, face neutral | | choice: hasty: counts it done (a setup: quick) |
| 2.20 | tree sproings | tree | after 2.19 +0.3 | spring, SPROING | tree: half bagged -> lying open; netting: half on -> flying | consequence of 2.18; story (the second sproing) |
| 2.21 | netting drops over him | netting | after 2.20 +0.2 | fall (the net), cinch 0.3 | netting: flying -> on him; robot body: standing -> tangled | consequence of 2.20; problem: tangled in the netting (physics broken for the laugh); story |
| 2.22 | dog bolts inside | dog | with 2.20 +0.15 | gallop, `doorside` -> door -> `hall` -> `arch` -> `rug` | dog place: outdoors -> in the hall -> in the living room; dog: watching -> frightened | reply, answers 2.20 (fright at the second sproing, not desertion); story, seen: front door |
| 2.23 | robot hops | robot | after 2.21 | w 1.0 (two stiff hops) | | choice: hasty |
| 2.24 | robot topples over | robot | after 2.23 | fall, like a log | robot body: tangled -> lying; mood: hasty -> frustrated | consequence of 2.23; story |
| 2.25 | robot blinks | robot | after 2.24 | w 0.8 | | consequence of 2.24 |
| 2.26 | robot wriggles free | robot | after 2.25 | w 2.2 (inches along; the bag rides up and off; a kick) | netting: on him -> heap; robot body: lying -> sitting -> standing | choice: resourceful: inch by inch; solves: tangled in the netting; story |
| 2.27 | robot studies the tree | robot | after 2.26 | w 1.0, steam | mood: frustrated -> resourceful | choice: resourceful: looks at it properly this time |
| 2.28 | robot bags it from the tip | robot | after 2.27 | w 3.0 (from the tip toward the trunk, the branches folding flat) | netting: heap -> on the tree, from the tip; tree: lying open -> lying bagged | choice: resourceful: the branches fold flat that way; solves: the open tree won't fit the door; story |
| 2.29 | robot ties the knot | robot | after 2.28 | w 1.2 (a quick knot, dusted hands) | mood: resourceful -> hasty | choice: hasty |
| 2.29a | robot pockets the shears | robot | after 2.29 | walk 1 m, crouch, w 0.6 | shears: on the lawn -> in his hatch | choice: resourceful: he'll need them inside |
| 2.30 | robot carries it in | robot | after 2.29a | carry, `bag spot` -> door -> `hall` (ducks the lintel) | tree: lying bagged -> carried bagged; robot place: outdoors -> in the hall | choice: hasty: the brisk stride again; story (the easy slide through: the payoff) |
| 2.31 | robot heels the door | robot | after 2.30 | w 0.4 | | choice: hasty: arms full, a heel kick rather than set it down |
| 2.31a | front door swings shut | front door | after 2.31 | swing 0.45 | front door: open -> shut | consequence of 2.31; story |

**Ends in:** front door shut; robot in the hall, carrying the bundle,
hasty; dog on his rug, frightened; cat resting; wife in the kitchen,
cooking; scissors on the lawn; shears in his hatch.

### Scene 3: Indoors: decorating and the blame gag

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 3.1 | robot drags the bundle to the rug | robot | after 2.31a | drag, `hall` -> `arch` -> beside `rug` | robot place: in the hall -> in the living room | choice: hasty: a brisk drag |
| 3.2 | dog lifts his head, uneasy | dog | with 3.1 +1.2 | w 1.0 | dog: frightened -> uneasy | reply, answers 3.1 |
| 3.3 | robot scratches the dog | robot | after 3.1 | w 1.8 (turns, crouches, a scratch) | | reply, answers 3.2; story |
| 3.4 | dog dozes off | dog | with 3.3 +1.0 | w 1.5, tail thumping | dog: uneasy -> dozing | reply, answers 3.3; story |
| 3.4a | cat watches them | cat | with 3.3 | w 2.0 (head on his paws, eyes open, following) | | reply, answers 3.3; story (the cat, introduced, awake) |
| 3.4b | robot drags it on to the stand | robot | after 3.3 | drag, `rug` -> `stand` | | choice: hasty |
| 3.5 | robot snips in the corner | robot | after 3.4b | w 0.5 (the shears from his hatch and back), snip | netting: on the tree, from the tip -> heap | choice: resourceful: snips standing clear this time; story |
| 3.6 | tree springs open, indoors | tree | after 3.5 +0.1 | spring | tree: lying bagged -> lying open | consequence of 3.5 |
| 3.7 | robot hops clear | robot | with 3.6 | w 0.5, then a thumbs-up, face neutral | | choice: resourceful (learned) |
| 3.8 | dog flinches awake | dog | with 3.6 +0.15 | w 1.2 (ears back, a cower, then he settles) | dog: dozing -> frightened -> alert | reply, answers 3.6 (the third spring, in his own room) |
| 3.9 | cat's ears go up | cat | with 3.6 +0.2 | w 0.8 | | reply, answers 3.6 |
| 3.10 | robot stands the tree up | robot | after 3.7 +0.6 | w 3.0 (hand over hand, into the stand, kneels, the screws: quick and uneven) | tree: lying open -> in the stand, leaning (barely; it holds for now) | choice: hasty: screws it in fast and uneven |
| 3.11 | dog settles behind him | dog | with 3.10 +1.5 | trot from `rug` to just behind him, lies down | dog: alert -> underfoot | choice: loyal: near him, oblivious to where that is; optional |
| 3.12 | robot backs away admiring | robot | after 3.10 | walk backward toward `box`, until 3.13 | | choice: hasty: admires it instead of looking where he steps; optional |
| 3.13 | robot trips over the dog | robot | 3.12@dog (where his heel meets the dog) | fall (a stagger, not down), 0.9 | box: full -> knocked; stray: in the box -> rolling; dog: underfoot -> startled | consequence of 3.12; story (both causes in frame); optional |
| 3.14 | stray rolls to the rug | stray | with 3.13 +0.3 | roll, `box` -> `rug` | stray: rolling -> by the rug | consequence of 3.13; optional |
| 3.15 | robot blames the dog | robot | after 3.13 | w 1.6 (turns, a stern finger wag, a grunt) | dog: startled -> blamed | choice: hasty: fair to be cross, but he overreacts and takes none of the blame; story; optional |
| 3.16 | dog tilts his head, puzzled | dog | with 3.15 +0.4 | w 1.4 | | reply, answers 3.15; story; optional |
| 3.17 | dog slinks back to his rug | dog | after 3.15 | trot to `rug`, lies down, ears back | | reply, answers 3.15; optional |
| 3.18 | tree leans toward the rug | tree | after 3.17 +0.2 (cut: after 3.10 +1.0) | swing, 15 degrees, its top 0.5 m toward the rug | tree: leaning (barely) -> leaning | consequence of 3.10 (the uneven screws); problem: the tree won't stand straight; story |
| 3.18a | dog startles off his rug | dog | with 3.18 +0.3 | trot 0.5 m | | reply, answers 3.18 |
| 3.19 | robot sees the tree | robot | after 3.18a | w 0.6, a "!" | | reply, answers 3.18 |
| 3.20 | robot pushes it back | robot | after 3.19 | run to `stand`, w 0.8 | tree: leaning -> upright | choice: hasty |
| 3.21 | tree leans again | tree | after 3.20 +0.3 | swing | tree: upright -> leaning | consequence of 3.10 |
| 3.21b | robot sighs at the lean | robot | after 3.21 | w 0.8, steam | mood: hasty -> frustrated | reply, answers 3.21 |
| 3.22 | robot fetches two books | robot | after 3.21b | walk to `side table` and back | books: on the side table -> in his hand; mood: frustrated -> resourceful | choice: resourceful: books will wedge the stand's foot |
| 3.23 | cat watches the books go | cat | with 3.22 (as he lifts them beside him) | w 1.0 | | reply, answers 3.22 |
| 3.24 | robot wedges one book | robot | after 3.22 | w 1.4 | book 1: in his hand -> under the stand; tree: leaning -> upright | choice: resourceful |
| 3.25 | tree leans the other way | tree | after 3.24 +0.8 | swing | tree: upright -> leaning | consequence of 3.24 |
| 3.26 | robot palms his face | robot | after 3.25 | w 1.0, CLANK | mood: resourceful -> frustrated | reply, answers 3.25 |
| 3.27 | robot wedges the second book | robot | after 3.26 | w 1.4 | book 2: in his hand -> under the stand; tree: leaning -> upright -> in the stand, firm; mood: frustrated -> resourceful | choice: resourceful: one on the other side; solves: the tree won't stand straight; story |
| 3.28 | robot tiptoes away | robot | after 3.27 | walk 1.5 m on tiptoe | mood: resourceful -> hasty | choice: hasty, but not trusting it |
| 3.29 | dog goes back to his rug | dog | with 3.28 | trot 0.5 m, lies down | dog: blamed -> watching (cut: alert -> watching) | choice: loyal: forgives at once |
| 3.30 | robot decorates quickly | robot | after 3.28 | hang x4, on tiptoe, at arm's length: `gold`, `silver`, `white`, `green` | each: in the box -> hung high | choice: hasty |
| 3.31 | dog follows each ornament | dog | with 3.30 | (its length) | | reply, answers 3.30 (his head follows each like a ball) |

**The blame gag is optional** (3.11 to 3.17, `optional: "the blame
gag"`). The dog is partly at fault (loyal, he lay down right behind a man
walking backward) and the robot partly (hasty, he didn't look); his
crossness is fair, his overreaction isn't. It sets up the ending, where he
lectures the dog for something the dog didn't do at all, and the stray it
spills comes back as his "evidence" in the lecture (7.8). Cut, the scene
still holds: 3.18 takes its fallback anchor, the box goes `full -> empty`
in 5.5, the stray stays in the box and is hung low in 5.5, the lecture
points only at the shards, and the dog goes `alert -> watching` at 3.29.
The checks run on both versions.

**Ends in:** tree firm; gold, silver, white, green hung high; box knocked
(or full); the stray by the rug (with the gag); robot at the tree, hasty;
dog on his rug, watching; cat resting; magnetism on; netting a heap in the
corner; shears in his hatch.

### Scene 4: Magnetism and the fix

The magnet is in his chest plate (it glows faintly while the magnetism is
on, brightest at a CLINK). In 3.30 he hung at arm's length on tiptoe, so
nothing came near his chest; 4.1 is the first time he leans right in.

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 4.1 | robot hangs the red one, close | robot | after 3.30 | hang (he leans right in, chest to the branches) | red: in the box -> hung low | choice: hasty: leans in close |
| 4.2 | red ornament creeps toward him | red | after 4.1 | swing (the string leans toward his chest, 1.5) | | consequence of 4.1 (magnetism on); story |
| 4.3 | red ornament snaps to his chest | red | after 4.2 | snap, CLINK, a flash | red: hung low -> stuck to him; chest plate: dark -> glowing | consequence of 4.2; problem: his magnetism is on; story |
| 4.4 | robot hangs the purple one, and it snaps | robot | after 4.3 +0.4 | hang, then snap onto his brow (quicker) | purple: in the box -> hung low -> stuck to him | choice: hasty: too quick to notice the first CLINK |
| 4.5 | robot hangs the blue one, and it snaps | robot | after 4.4 | hang, then snap onto his belly (quickest) | blue: in the box -> hung low -> stuck to him | choice: hasty |
| 4.6 | robot looks down at them | robot | after 4.5 | w 1.5 (a long look) | mood: hasty -> frustrated | reply, answers 4.5; story |
| 4.7 | robot sees his chest plate glowing | robot | after 4.6 | w 1.2 (his look goes from the ornaments to the glowing plate, to the lit slider on his forearm; a slow palm, CLANK) | | consequence of 4.6; story (the visual "magnetic", held) |
| 4.8 | robot cups his hand | robot | after 4.7 | w 0.8 (his far hand under the three) | mood: frustrated -> resourceful | choice: resourceful: catch them before he switches off |
| 4.9 | robot turns his magnetism off | robot | after 4.8 | w 1.2 (the slider: three bars out, the light dark) | magnetism: on -> off; chest plate: glowing -> dark; red, purple, blue: stuck to him -> in his hand | choice: resourceful; solves: his magnetism is on; story (they drop into his hand: the proof) |
| 4.10 | dog's ears go up | dog | with 4.9 +0.3 | w 0.6 | | reply, answers 4.9 |
| 4.11 | robot tests one up close | robot | after 4.9 | hang the `orange`, his hand right by it, w 1.0 | orange: in the box -> hung low | choice: resourceful: a test before trusting it; story (it stays) |
| 4.12 | robot thumbs up | robot | after 4.11 | w 0.8, face neutral | mood: resourceful -> hasty | consequence of 4.11; story |

**Ends in:** magnetism off (final); red, purple, blue in his hand; orange
hung low; in the box: `teal`, `bronze`, `cream`, `pink` (and the stray,
if the gag is cut).

### Scene 5: The re-hang, with the kitchen

The split opens here. The re-hang takes long, and the viewer feels it
through the kitchen: in the same stretch she gets through a whole errand,
and the kitchen clock jumps at each skip, so a skip reads as time passing.
The scene is a bridge: short on screen.

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 5.1 | robot re-hangs the three | robot | after 4.12 | hang x3 (red on tiptoe; purple and blue low) | red: in his hand -> hung high; purple, blue: in his hand -> hung low | choice: hasty |
| 5.2 | wife takes a dish from the fridge | wife | with 5.1 | walk to `fridge`; w 0.4 | | choice: sensible: dinner on time, one thing at a time; story (she's introduced inside) |
| 5.2a | fridge door swings open, then shut | fridge door | with 5.2 +0.4 | swing 0.4, w 0.8, swing 0.4 | fridge door: shut -> open -> shut | consequence of 5.2 |
| 5.3 | wife sets it on the table | wife | after 5.2a | walk to `table`, w 0.5 | | choice: sensible |
| 5.4 | robot sighs at the box | robot | after 5.1 | w 1.2 (a look into the box: still more; a bigger sigh) | mood: hasty -> frustrated | reply, answers 5.1 (it's taking long); story |
| 5.5 | robot hangs the rest | robot | after 5.4 | hang x4 (each slower, a sigh between): `teal`, `bronze`, `cream`, then `pink`, crouched low under the branches (cut: the stray too) | each: in the box -> hung low; box: knocked -> empty | choice: hasty, grinding through it |
| 5.6 | dog follows each ornament | dog | with 5.5 | (its length) | | reply, answers 5.5 |
| 5.7 | wife tries the pan | wife | after 5.3 +1.0 | walk to `at the oven`; mitts on; a tug, the pan won't budge; steam from the vent | turkey: roasting -> done; wife: cooking -> at the oven | choice: sensible: checks it, and finds it too heavy for her; story |
| 5.7a | oven door swings open | oven door | with 5.7 +0.6 | swing 0.5 | oven door: shut -> open | consequence of 5.7 |
| 5.7b | oven door swings shut | oven door | after 5.7a +1.2 | swing 0.5 | oven door: open -> shut | consequence of 5.7 |
| 5.8 | wife calls him | wife | after 5.7 | w 1.4: **"Dear! The turkey!"** (the card's one spoken line) | | choice: sensible: too heavy for her, so she asks for help; story |
| 5.9 | robot hears her | robot | with 5.8 +0.3 | w 0.5 (his head comes up) | mood: frustrated -> hasty | reply, answers 5.8 |
| 5.10 | robot squeezes out in a hurry | robot | after 5.9 | w 1.2 (turns his back, squeezes out under the branches, straightens; the branch tugs and springs back) | pink: hung low -> dangling from his back | choice: hasty: backs out without looking; the bolt on his back takes the pink one's hook, and it dangles by its string, swinging; he doesn't notice; story |
| 5.11 | robot sets the box on the side table | robot | after 5.10 | walk to `side table`, w 0.4 | box: empty -> on the side table | choice: hasty: tidies it on the way out |
| 5.12 | cat lifts his head | cat | with 5.11 +0.2 | w 1.0 (a look at the empty box, at the tree) | cat: resting -> scheming | reply, answers 5.11; story |
| 5.13 | robot goes to the kitchen | robot | after 5.11 | walk, `side table` -> `arch` -> hall -> `kitchen door` -> `heave` | robot place: in the living room -> in the hall -> in the kitchen | choice: hasty |

**Ends in:** high: gold, silver, white, green, red; low: purple, blue,
orange, teal, bronze, cream; pink dangling from his back; box empty on the
side table; robot at `heave`, hasty; wife at `at the oven` with the mitts;
dog on his rug, watching; cat on the armchair, scheming; turkey done, in
the shut oven.

### Scene 6: The turkey and the cat's mischief

The director's version of the mishap: she asked for help because the pan
is too heavy for her; he grabs it bare-handed and strains, steam venting;
she calmly hands him the mitts, which solves the hot pan; and he carries
the turkey to the counter with exaggerated care, slow in the good way.
That is the omniscient stretch: meanwhile, in the right pane, the cat
makes his mischief, every swipe under cover of a kitchen noise. The
careful carry is quiet, so the cat waits through it for the next bang.

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 6.1 | wife opens the oven, mitts held out | wife | after 5.13 | w 0.2, then a step to `oven side`, the mitts held out to him | wife: at the oven -> helping | choice: sensible: opens it and stands back, mitts ready |
| 6.1a | oven door swings open | oven door | after 6.1 | swing 0.6, BANG (`#bang` at its end) | oven door: shut -> open | consequence of 6.1; story |
| 6.2 | cat rises and stretches | cat | with 6.1a#bang | w 1.0 | | choice: cunning: the bang means they're busy at the oven; story |
| 6.3 | robot grabs the pan bare-handed | robot | after 6.1a +0.2 | w 0.4 (past her mitts) | turkey: done -> in the oven, gripped | choice: hasty: barges past the mitts; problem: the pan is hot; story |
| 6.4 | robot strains | robot | after 6.3 | tug x4: "HNNG!" (`#pull1`), "OW!" (`#pull2`, fingers jerk off the handles), "HNNG!" (`#pull3`), "OW!" (`#pull4`); steam venting from his head | mood: hasty -> frustrated (at `#pull2`) | choice: hasty: won't let go; story |
| 6.5 | dog sniffs toward the kitchen | dog | with 6.1a#bang +1.0 | w 2.0, "sniff sniff" | | choice: friendly: the turkey's smell reaches the room |
| 6.6 | cat crosses to the tree and climbs | cat | after 6.2 | gallop `armchair` -> `stand`, leap, climb | cat place: armchair -> floor -> in the tree | choice: mischievous: the tree he's watched being dressed all afternoon |
| 6.7 | cat swipes the gold one | cat | with 6.4#pull4 (the second "OW!") | snap off the branch, fall | gold: hung high -> falling -> smashed; cat paw: clean -> glittery | choice: cunning: under cover of the yelp; story (the glitter visible, not stressed) |
| 6.8 | dog pads over to the shards | dog | after 6.7 +0.3 | trot `rug` -> `under the tree`, sniffs | dog: watching -> curious | choice: friendly, and a little oblivious: what fell? |
| 6.9 | wife hands him the mitts | wife | after 6.4 | w 1.0 (calmly, onto his hands) | mitts: in her hands -> on his hands | choice: sensible: mitts for anything hot; solves: the pan is hot; story |
| 6.10 | robot lifts with the mitts | robot | after 6.9 | tug x2: "HNNG!" (`#pull1`), "HNNNG!" (`#pull2`) | mood: frustrated -> resourceful | choice: resourceful: a proper grip, his weight behind it |
| 6.11 | cat swipes the silver one | cat | with 6.10#pull1 | snap, fall | silver: hung high -> falling -> smashed | choice: cunning |
| 6.11a | dog flinches | dog | with 6.11 +0.1 | w 0.5 | dog: curious -> flinching | reply, answers 6.11 |
| 6.12 | cat swipes the white one and the red one | cat | with 6.10#pull2 | snap x2 | white, red: hung high -> falling -> smashed | choice: cunning |
| 6.12a | dog whines toward the kitchen | dog | after 6.12 | w 1.6 | dog: flinching -> pleading | choice: loyal: goes for help; story (nobody comes: the kitchen is loud) |
| 6.13 | robot lifts it out | robot | after 6.10 | w 1.0 (steady, both mitts) | turkey: in the oven, gripped -> in his mitts | consequence of 6.10; problem: the turkey is heavy; story |
| 6.13a | dog cowers in place | dog | after 6.12a | w 1.0 (ears flat, low, under the branches) | dog: pleading -> cowering | reply, answers 6.12 |
| 6.14 | robot carries it with exaggerated care | robot | after 6.13 | walk `heave` -> `counter` at resourceful tempo: tiny placed steps, eyes on the pan | | choice: resourceful: slow, every step placed; story |
| 6.15 | wife shuts the oven | wife | after 6.13 +0.3 | w 0.2 | | choice: sensible: the heat in the oven, not the kitchen |
| 6.15a | oven door swings shut | oven door | after 6.15 | swing 0.5, BANG (`#bang`) | oven door: open -> shut | consequence of 6.15 |
| 6.16 | cat aims the last one | cat | with 6.15a#bang | w 1.0 (a look straight down at the dog, whose head has turned to the kitchen at the bang), snap | green: hung high -> falling -> on the dog's ear | choice: cunning: the bang turns the dog's head away, and he's right below; story |
| 6.17 | dog cringes, the ornament on his ear | dog | with 6.16 +0.4 | w 1.2 | | reply, answers 6.16; story |
| 6.18 | cat sits on the treetop | cat | after 6.16 | climb | cat place: in the tree -> treetop; cat: scheming -> pleased | choice: mischievous; story (who did it, and who'll be blamed, in one frame) |
| 6.19 | the tree sways under him | tree | with 6.18 | swing (a few degrees, settling: the books hold) | | consequence of 6.18 |
| 6.20 | robot sets the turkey down | robot | after 6.14 | w 0.8 (gently, without a sound; a satisfied nod, face neutral) | turkey: in his mitts -> on the counter; mitts: on his hands -> on the counter; mood: resourceful -> hasty | choice: hasty: pleased with himself; solves: the turkey is heavy; story (the payoff) |
| 6.21 | wife carves the first slice | wife | after 6.20 | w 2.0 | turkey: on the counter -> carved; wife: helping -> carving | choice: sensible: it's out, so carve while it rests |

**Ends in:** turkey carved, on the counter; plate in the kitchen; wife
carving; robot at `counter`, hasty; four smashed under the tree (gold,
silver, white, red), the green on the dog's ear; five empty high hooks;
the six low ones still hung; cat on the treetop, pleased, his paw
glittery; dog under the tree, cowering.

### Scene 7: The framing

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 7.1 | robot heads back to finish the tree | robot | after 6.20 +0.6 | walk, `counter` -> `kitchen door` -> hall -> `arch`, CLANK, CLANK | robot place: in the kitchen -> in the hall | choice: hasty: back to the tree (the stray still lies by the rug; cut: the box to put away), a brisk stride |
| 7.2 | cat hears him coming | cat | with 7.1@kitchen door | w 0.6 (ears up) | | reply, answers 7.1; heard (his clanking steps) |
| 7.3 | cat dashes back | cat | after 7.2 | leap down, gallop across in front of the dog, leap onto `armchair` | cat place: treetop -> floor -> armchair | choice: cunning: back in his seat before anyone sees |
| 7.3a | dog's head turns after him | dog | with 7.3 +0.3 | w 0.6 | | reply, answers 7.3 (oblivious) |
| 7.4 | cat strikes his innocent pose | cat | after 7.3 | w 1.6 (sits neat, tail round his paws, eyes wide, looking on) | cat: pleased -> innocent | choice: cunning: innocence in plain sight; story |
| 7.5 | robot comes in and stops dead | robot | after 7.1 | walk through the arch, w 0.8 | robot place: in the hall -> in the living room; mood: hasty -> frustrated | reply, answers 6.16 (the wreck he sees); story |
| 7.6 | robot pats the cat | robot | after 7.5 | walk to `armchair`, an approving pat on the head, w 1.4 | | choice: hasty: the cat sits there good as gold; problem: he trusts the cat; story |
| 7.7 | cat leans into the pat | cat | with 7.6 +0.4 | w 1.4 (eyes half-closed with pleasure, then a sidelong glance at the dog) | | reply, answers 7.6; story |
| 7.8 | robot lectures the dog | robot | after 7.6 | a loop until 8.3: walk to the dog; a wagging finger, steam, a jab at the shards, at the green on the dog's ear, and (with the gag) the stray held up from the rug as more "evidence"; grunts, louder each round | dog: cowering -> lectured; stray: by the rug -> held up | choice: hasty: the ornament on the dog's ear is all the proof he needs; story |
| 7.9 | dog droops | dog | with 7.8 +0.3 | (its length) | | reply, answers 7.8 |

**Ends in:** robot at the dog, frustrated, mid-lecture, the pink dangling
from his back; dog lectured; cat innocent on the armchair, paw glittery;
wife in the kitchen with the first slice.

### Scene 8: The ending

| # | event | actor | anchor | length | changes | kind |
|---|---|---|---|---|---|---|
| 8.1 | wife brings him the first slice | wife | with 7.8 | walk, `counter` -> `kitchen door` -> hall -> `arch` -> beside him | plate: in the kitchen -> in her hand; wife place: in the kitchen -> in the living room; wife: carving -> bringing the slice | choice: sensible: the first slice goes to the one who lifted the pan; story from `@arch` (she walks in on the lecture) |
| 8.2 | wife sees the lecture | wife | 8.1@arch | w 0.6 | | reply, answers 7.8 |
| 8.3 | wife stops the lecture | wife | after 8.1 | w 0.8 (a hand on his arm) | stray: held up -> by the rug | choice: wise: stop it first, ask later; story |
| 8.4 | robot turns to her | robot | with 8.3 +0.2 | w 0.6 | | reply, answers 8.3 |
| 8.5 | wife reads the room | wife | after 8.4 | w 2.4 (a look up at the empty high hooks, out of a dog's reach, then across to the cat, then at his paw) | wife: bringing the slice -> reading the room | choice: wise: the empty hooks are all high, and the cat's paw glitters; story |
| 8.5a | cat follows her eyes to his paw | cat | with 8.5 +1.6 | w 0.8 | cat: innocent -> caught | reply, answers 8.5; story |
| 8.5b | wife goes for the cat | wife | after 8.5 | walk toward `armchair`, a determined step or two, until 8.6 | | choice: sensible: deal with the culprit; story |
| 8.6 | cat bolts | cat | with 8.5b +0.3 (before she reaches him) | leap off the armchair's south arm, gallop along the west wall, out through the arch into the hall | cat place: armchair -> floor -> hall; cat: caught -> fled | choice: cunning: gone before anyone moves; solves: he trusts the cat; story |
| 8.7 | robot watches the cat go | robot | with 8.6 +0.2 | w 1.0 | mood: frustrated -> sheepish | reply, answers 8.6 (the confession he sees) |
| 8.8 | wife unhooks the ornament from the dog's ear | wife | after 8.6 +0.8 | walk back to the dog, kneel, w 1.0 | green: on the dog's ear -> in her hand | choice: sensible |
| 8.9 | wife gives the dog the first slice | wife | after 8.8 | w 1.4 (the slice that was his goes to the dog) | plate: in her hand -> with the dog; dog: lectured -> rewarded; wife: reading the room -> rewarding | choice: wise: the wronged one first; story |
| 8.10 | robot accepts it | robot | after 8.9 | w 1.2 (a look at the dog, at her, a small nod) | mood: sheepish -> content | reply, answers 8.9; story |
| 8.11 | robot smiles | robot | after 8.10 | w 1.4 | | consequence of 8.10; story (his first smile in the card) |
| 8.12 | robot pets the dog | robot | after 8.11 | w 2.4 (crouches on the dog's south-east side, his back three-quarters to D) | robot body: standing -> crouched | choice: resourceful: makes it up to him the way a dog understands; story |
| 8.13 | dog licks his hand | dog | with 8.12 +0.4 | w 1.2 | | choice: friendly: forgives at once; story |
| 8.14 | wife plucks the pink one off his back | wife | with 8.12 +0.6 | w 0.8 (casually) | pink: dangling from his back -> in her hand | choice: sensible: quietly sets things right; story |
| 8.15 | wife hangs it on the tree | wife | after 8.14 | walk 1 m, hang (the pink, then the green) | pink, green: in her hand -> hung high | choice: sensible; story |
| 8.16 | the three by the tree | (all) | after 8.15 | w 2.5 (held: him, her, the dog, the tree) | | consequence of 8.15; story (the end) |

**Ends in (the hook for a later stinger):** the cat fled to the hall; the
kitchen door an open doorway; the carved turkey on the counter, nobody in
the kitchen; the crew where it last stood. Nothing in v2 uses this; the
stinger is planned elsewhere.

## 7. The shots, verified

Each shot names its operator and position, aim, lens, technique (the old
card's fixed list, `CARD.techniques`, minus `cutaway`), why, and `shows`.
The numbers in "shows (checked)" are screen x, y in a 960 by 540 frame
(480 by 540 for a pane), computed with world.js's own camera math at the
marks (the planning lane's script, `build:scratch/xmas-v2/geo2.mjs`; lane
3a turns it into the real check, sampled every 0.1 movie second over each
shot with the figures' bounding boxes). Every shot was also checked for
**other operators in frame** (none), and every cut for the **left-right
order** of the pair both shots show (no flips).

### Scene 1

| shot | from | op @ position | aim | fov | technique | shows (checked) | why |
|---|---|---|---|---|---|---|---|
| 1a. the street | 1.1 | A @ `window` | 8.0, 1.0, 13.8, panning to 7.8, 1.0, 13.0 | 46, narrowing to 30 by the end of 1.3a | establishing | start: truck 289,283; door 635,257; robot at the cab 249,284; wife 632,255. Narrowed: tailgate 169,314; door 734,241; dog at `path` 738,303; `lawn spot` 538,305; `greet` 586,325 | Opens the place and holds it: he gets out, she lets the dog out, waves and shuts the door, and he carries the bundle while the dog trots over, all in one frame. |
| 1b. the greeting and the knot | 1.11 | B @ `lawn east`, pushing in 1 m from 1.20 | 9.3, 0.5, 12.0 | 58 | two-shot, push-in | robot 316,240; dog at `greet` 461,302, at `watch` 641,316; the bundle 240 to 511 | The set-down, the pat, the tugs, the failed snips and the bend play unbroken, the dog in frame as witness. |
| 1c. the shears and the spring | 1.25 | A @ `window` | 6.6, 0.8, 11.4 | 28 | wide | tailgate 224,283; truck 244,250; robot 622,281; dog 731,288 | His walk to the truck and back needs the truck and the dog in one frame; the spring and the dog's jump land in it. |
| 1d. dazed, and the door | 1.33 | B @ `lawn east`, panning from 1.35 | 9.6, 0.6, 12.4, panning to 10.9, 0.9, 13.6 | 66 | two-shot, pan | start: robot 201,293; dog 558,318; tree 324,288. End: robot at the door 773,293; door 803,253; dog 341,354; tree 223,346 | Dazed beside the dog who stayed, then the pan with his run to the door and back: the whole escapade, the dog watching. |

### Scene 2

| shot | from | op @ position | aim | fov | technique | shows (checked) | why |
|---|---|---|---|---|---|---|---|
| 2a. to the door | 2.1 | C @ `path east` | 11.8, 0.7, 14.2 | 70 | wide | door 768,232; robot pushing 415,289; tree jammed 616,297; dog at `doorside` 845,395; heap 159,298 | The drag, the jam, the shoves, the fuming, the charge and the fling, the dog by the house. |
| 2b. the penny drops | 2.10 | B @ `lawn east`, pushing in 1 m from 2.13 | 11.6, 0.6, 13.4 | 72 | wide, push-in | robot at `flung` 481,346; heap 58,324; tree 670,261; dog 843,300 | He and the heap he looks at are both in frame, so the look reads; the push carries the idea and the palm; the fetch stays in. |
| 2c. the re-bag | 2.17 | C @ `path east` | 11.8, 0.6, 13.8 | 72 | wide | door 823,220; tree at `bag spot` 127 to 469; robot 341,263; dog 899,385 | The wrong-end re-bag, the sproing, the dog's bolt in through the open door, the net over him, in one frame. |
| 2d. tangled | 2.23 | B @ `lawn east` | 11.9, 0.3, 12.8 | 30 | close-up | robot 480,270 | The dog has gone in (2c showed it); only he is left, so a long lens on him trussed: the hops, the topple, the blink, the wriggle. |
| 2e. the smart way | 2.27 | C @ `path east` | 11.8, 0.6, 13.8 | 72 | wide | as 2c, without the dog | The same view as the wrong way, so the right way reads against it. |
| 2f. in with ease | 2.30 | B @ `lawn east` | 12.4, 0.9, 14.6 | 56 | wide | door 575,246; robot 470,312, inside 597,278 | The bundle slides through; his heel; the door swings shut. |

### Scenes 3 and 4

| shot | from | op @ position | aim | fov | technique | shows (checked) | why |
|---|---|---|---|---|---|---|---|
| 3a. the living room | 3.1 | D @ `corner` | 16.0, 0.75, 23.0 | 64 | establishing | dog 500,318; cat 392,261; stand 789,265; robot coming in 178,311 | The room held wide: the dog uneasy on his rug, the cat resting on the armchair, watching; he comes in from the left. |
| 3b. the scratch and the snip | 3.3 | G @ `fireside` | 16.6, 0.6, 23.6 | 70 | wide | robot at the rug 347,254; dog 391,312; cat 326,270; stand 762,239; the bundle 606,317 | Low from the fireside: the scratch, the cat watching it, the snip, the hop clear, the dog's flinch. |
| 3c. standing it up, the books | 3.10 | D @ `corner`, panning left from 3.22 and back | 16.4, 0.8, 23.2; pan to 15.6, 0.8, 23.3 | 62 | wide, pan | robot 600,302; dog 448,326, behind him 500,375; cat 334,267; stand 741,268; box 491,398. At the side table: robot 362,277; cat 412,272 | The whole room for the stand, the dog settling behind him, the trip, the blame, the leans, and the books from beside the cat. |
| 3d. decorating | 3.28 | E @ `south-west corner` | 16.4, 0.6, 23.4 | 50 | wide | robot 667,257; dog 448,314; cat 159,270; treetop 672,117; box 683,347 | Low from the corner: the dog's head following each ornament like a ball, the cat watching too. |
| 4a. the pull | 4.2 | E @ `south-west corner` | 17.95, 0.72, 23.65 | 6 | extreme close-up | red 480,270; his shoulder 473,110 | The one exception to keeping everyone in frame: a long lens on the ornament leaning on its string toward his chest. |
| 4b. magnetic, and the test | 4.3 +0.15 | D @ `corner` | 17.2, 0.9, 23.6 | 46 | medium | robot 567,297; dog 286,370; cat 115,290; stand 691,282 | The CLINKs, the glowing plate, the cupped hand and the drop, and the orange that stays, with the dog and the cat in. |

### Scenes 5 and 6: the split

| shot | from | left pane | right pane | shows (checked) | why |
|---|---|---|---|---|---|
| 5a. the split opens | 5.1 | F @ `kitchen corner`, aim 7.6, 0.9, 23.4, fov 72 | G @ `fireside`, aim 16.8, 0.8, 23.6, fov 50 | left: fridge 54,264; wife at the fridge 62,288; table 160,289; oven 386,283; `oven side` 287,270; `heave` 345,278; the clock on the west wall. Right: robot 340,279; dog 156,323; cat 106,291; stand 432,268; side table 20,291 | Her whole errand beside his long re-hang; the clock jumps at each skip. Kitchen left because it is west. |
| 5b. the hook | 5.10 | as 5a | G narrows to fov 32 on his back, then back to 50 | right: robot, the pink on his back | The hook gets its own framing in the pane; then her call carries him out. |
| 6a. the hot pan, the cat | 5.13@kitchen door | as 5a | as 5a | left: robot, wife; right: dog, cat, stand | The cause (the bang, the grunts) and the mischief it covers, side by side. |
| 6b. the mischief | 6.6 +1.0 | as 5a | G, pushing in, aim 17.4, 1.0, 24.0, fov 44 | right: cat in the tree 349,228; treetop 364,155; dog under the tree 216,360; shards 265,399 | Tighter on the tree and the dog for the falls. |
| 6c. the careful carry, the aim | 6.13 | F pans right: aim 8.8, 0.9, 24.4, fov 72 | as 6b | left: `heave` 220,274; `counter` 346,274; `oven side` 162,269; oven 256,277. Right: as 6b | The careful carry at the left, the cat waiting at the right; the oven's bang and the aimed drop land together. |
| 7a. he heads back, the dash | 7.1 | as 6c; it closes over 0.5 s at 7.1@kitchen door | G, aim 16.4, 0.7, 23.6, fov 60, growing to full frame | right: cat 321,286; dog 625,345; treetop 851,38 | He leaves the left pane at its right edge; at the clank the cat dashes back. |

### Scenes 7 and 8

| shot | from | op @ position | aim | fov | technique | shows (checked) | why |
|---|---|---|---|---|---|---|---|
| 7b. the innocent pose | 7a, full frame | G @ `fireside` | 16.4, 0.7, 23.6 | 60 | wide | cat 321,286; dog 625,345; treetop 851,38 | The cat settles, upright and wide-eyed, as if he had never moved. |
| 7c. the wreck | 7.5 | D @ `corner` | 16.0, 0.8, 23.0 | 64 | wide | robot coming in 21,333; cat 392,267; dog 661,334; stand 789,271 | He comes in from the left and stops dead: the cat looking on, the dog in the wreckage. |
| 7d. the pat and the lecture | 7.6 | E @ `south-west corner` | 15.8, 0.6, 23.4 | 66 | wide | robot at the cat 376,259; cat 313,270; robot at the dog 607,259; dog 641,299 | Low and wide: the pat for the cat, the sidelong glance, the turn on the dog. |
| 8a. she walks in | 8.1@arch | D @ `corner` | 15.4, 0.9, 22.0 | 74 | wide | wife coming in 188,304; robot 664,293; dog 743,334; cat 510,270 | She comes in from the left, on the lecture. |
| 8b. she reads the room | 8.3 | G @ `fireside` | 16.6, 1.1, 23.8 | 52 | wide | empty high hooks 818,174; cat 234,366; his paw 231,381; wife 283,320; robot 417,342; dog 598,436 | Her hand on his arm, her look up at the empty high hooks and across to the cat's glittering paw, in one frame. |
| 8c. the bolt, the slice, the end | 8.5a | D @ `corner`, panning and pushing in 0.5 m from 8.10 | 15.6, 0.8, 22.4, panning to 16.8, 0.8, 23.3 | 74, narrowing to 56 | wide, pan, push-in | start: cat 470,263; the cat along the wall 159,356 (he leaves at the left, toward the arch); wife 468,258; robot 621,284; dog 697,323. End: robot crouched 582,330; dog 575,341; wife 501,273; the pink on the tree 656,229; stand 715,265 | The cat looks at his paw; she steps toward him and he bolts out at the left; the slice; his nod, his first smile, the pet; her pluck and the pink hung; the three by the tree, held. One take. |

The cut from 8b to 8c comes at the cat's look at his paw, while she still
stands at her husband's arm; she and the cat keep their left-right order
across it.

## 8. The holds

`for` is movie seconds; `rate` is the story's speed meanwhile (0 holds it
still). Holds never overlap (a check).

| at | for | rate | cam | why |
|---|---|---|---|---|
| 1.5 | 1.6 | 0.5 | | the dog out of the door, in the narrowed wide |
| 1.13 +0.4 | 1.0 | 0.5 | | the pat |
| 1.21 | 1.2 | 0.3 | push 0.06 | the first puff, and the dog's worry |
| 1.23 end | 0.9 | 0 | | the bent blades |
| 1.29 end | 1.0 | 0 | | the open tree |
| 1.33 | 1.4 | 0.4 | push 0.06 | dazed under the stars |
| 2.3 +0.4 | 1.2 | 0.5 | | the jam |
| 2.6 | 1.3 | 0 | push 0.1 | the fuming, held, before the charge |
| 2.8 end | 0.8 | 0 | | flat on his back |
| 2.11 | 1.6 | 0.3 | | the look at the heap |
| 2.15 | 0.6 | 0 | | the palm |
| 2.22@door | 1.0 | 0.4 | | the dog through the doorway (the sproing itself at full speed before it) |
| 2.21 end | 0.8 | 0 | | trussed, one eye peeking (the dog already inside) |
| 2.30@door | 1.2 | 0.5 | | the bundle sliding through |
| 2.31a | 1.0 | 0.5 | push 0.2 | the door swinging shut on the snow |
| 3.1 | 1.5 | 0.5 | | the room, held wide before he comes in |
| 3.4a | 1.2 | 0.5 | | the cat, introduced, watching |
| 3.13 | 1.6 | 0.4 | | the trip and the box going over (with the gag) |
| 3.16 | 0.8 | 0.25 | | the puzzled tilt (with the gag) |
| 4.3 end | 0.6 | 0 | | CLINK |
| 4.7 | 2.0 | 0.5 | push 0.1 | his look landing on the glowing plate |
| 4.9 +0.6 | 0.8 | 0 | | the three dropped into his hand |
| 4.11 end | 0.6 | 0 | | it stays |
| 5.1 end | | | | skipTo 5.3 (both panes; the clock jumps) |
| 5.5#hang2 | | | | skipTo 5.5#hang4 (both panes; the clock jumps) |
| 5.10 | 1.0 | 0.35 | | the hook taking the pink |
| 5.13@arch | | | | skipTo 5.13@kitchen door (the hall walk, in no pane; the cat is still, so nothing jumps in the right pane) |
| 6.4#pull2 | 0.8 | 0.5 | | the first "OW!" and the steam |
| 6.9 | 1.0 | 0.5 | | the mitts handed over, calmly |
| 6.16 +0.4 | 1.2 | 0.4 | | the aimed drop onto the dog's ear |
| 6.18 end | 1.0 | 0 | push 0.05 | the treetop: who did it, who'll be blamed |
| 6.20 end | 0.6 | 0 | | down without a sound |
| 7.4 +0.6 | 1.0 | 0.5 | | the innocent pose settling |
| 7.7 | 1.0 | 0.5 | | the cat leaning into the pat |
| 8.5 | 1.2 | 0.5 | | her look reaching the paw |
| 8.6 | 0.8 | 0.5 | | the leap off the chair |
| 8.11 | 1.6 | 0 | push 0.05 | the first smile |
| 8.16 | 2.5 | 0 | push 0.05 | the end, held |

## 9. The director-only screenplay

Director's mode and the beat sheet show, for each beat, screenplay-style
direction, **generated from the events**: each carries a one-sentence
`line` (at most 25 words). The generator writes scene headings from where
the actors are, `ON` lines at shot changes, and the lines in order. The
text below is what it should print. Sound effects are in capitals; the one
spoken line is in quotes.

**Scene 1. EXT. THE STREET AND THE FRONT LAWN, SNOWING**

*Home with the tree.* ON THE STREET, from the window across it. A red
pickup swings nose first into the driveway, a fir trussed tight in its
bed. Behind the front door: WOOF! WOOF! The door opens; the WIFE lets the
DOG out, waves across the lawn, shivers, and shuts it. The HUSBAND, a
robot, is already out of the cab. He slides the bundle out and shoulders
it, striding briskly for the house. The dog trots to meet him.

*The greeting.* ON THE LAWN. He stops short, nods, and drops the
bundle where he stands. He crouches and pats the dog's head. The dog's
tail goes; he trots off a few paces and sits to watch.

*The unwrapping.* He tugs at the netting: HNNG! The knot holds. The dog
tilts his head. Scissors from the hatch in his chest: two snips, nothing.
A puff of steam. Three hard snips; the blades bend. Over his shoulder they
go. A stop; a look at the truck; a "!". FROM THE WINDOW: he fetches the
pruning shears. SNIP.

*Sprung.* The tree bursts open and bowls him into the snow. The dog jumps
up, startled, and stays. ON THE LAWN: stars. He sits up, looks at the
huge tree, then at the house: the door is shut. He runs to it, shoves it
wide, and runs straight back, leaving it open. The dog watches every step.

**Scene 2. EXT. THE FRONT DOOR**

*The doorway.* He drags the tree head on at the door. The tiers jam on the
frame. Three shoves: HNNG! HNNG! HNNG! It springs back. Steam, a stomp, a
charge, a strain; it flings him flat.

*The penny drops.* He looks at the netting heap, at the stuck tree. A
thought bubble: the open tree jams, the wrapped one slides through. A "!"
lights over his head. A slow palm over his face: CLANK.

*Re-bagging.* He fetches the netting, hauls the tree back from the door,
and wrestles the netting on from the base. A thumbs-up. SPROING. The dog
bolts in through the open door. The netting drops over the husband,
cinched. Two stiff hops; over he goes like a log.

*The smart way.* He wriggles free, studies the tree, and starts again from
the tip. The branches fold flat as the netting slides down. A quick knot,
a dust of the hands. He picks up the shears.

*In with ease.* He shoulders it and strides; it slides through the door. A
heel kick: the door swings shut on the snow.

**Scene 3. INT. THE LIVING ROOM**

*Inside.* The room: the dog uneasy on his rug, a grey CAT on the
armchair, awake, watching. The husband backs in with the bundle and stops
to give the dog a scratch; the dog dozes off, tail thumping. The cat
watches it all. In the corner, SNIP: the tree springs, and this time he
hops clear. The dog flinches awake.

*Standing it up.* He stands the tree up and screws it in fast. The dog
pads over and lies down right behind him. He backs away admiring the
tree, trips over the dog, and the ornament box goes over; one ornament
rolls to the rug. A stern finger, a grunt. The dog tilts his head,
puzzled, and slinks back to his rug. The tree leans toward the rug; the
dog startles off it. "!" He pushes it back; it leans again.

*The books.* Two books from the side table, right beside the watching
cat. One under the stand's foot: upright. It leans the other way. CLANK:
a palm. The second book: it holds. He tiptoes away.

*Decorating.* On tiptoe, at arm's length, four ornaments high on the
tree. The dog follows each like a ball.

**Scene 4. INT. THE LIVING ROOM**

*Magnetic.* CLOSE ON A RED ORNAMENT as he leans in: it trembles and leans
toward his chest. SNAP: CLINK. A purple one onto his brow; a blue one onto
his belly. A long look down at them, then at his chest plate, glowing,
and at the lit slider on his forearm. CLANK: a slow palm.

*The fix.* He cups a hand under them and slides the dial down: the plate
goes dark, and the three drop into his palm. He hangs an orange one with
his hand right beside it. It stays. A thumbs-up.

**Scene 5. INT. THE KITCHEN / INT. THE LIVING ROOM, SPLIT SCREEN**

*The long re-hang.* LEFT: the wife takes a dish from the fridge and sets
it on the table; the kitchen clock jumps. RIGHT: he re-hangs the three,
looks into the box, and sighs: more. One after another, slower.

*The call.* LEFT: she pulls on the mitts, opens the oven, tugs at the
pan; it won't budge. Steam. "Dear! The turkey!" RIGHT: his head comes up.
He backs out from under the branches in a hurry, and the pink ornament's
hook catches the bolt on his back; it dangles there, swinging. The box
goes on the side table; the cat lifts his head. He goes out left, and
comes in at the right of the kitchen.

**Scene 6. INT. THE KITCHEN / INT. THE LIVING ROOM, SPLIT SCREEN**

*The hot pan.* LEFT: BANG, the oven door drops; she stands back, mitts
held out. He barges past them and grabs the pan bare-handed. HNNG! OW!
Steam vents from his head. RIGHT, at the bang: the cat rises, stretches,
crosses the room and climbs. The dog sniffs toward the kitchen.

*The mischief.* LEFT: HNNG! OW! RIGHT: on the yelp an ornament smashes;
the cat's paw glitters. The dog pads over to see. LEFT: calmly, she pulls
the mitts onto his hands. HNNG! HNNNG! RIGHT: two more, three. The dog
whines toward the kitchen; nobody comes. He cowers.

*The aim.* LEFT: he lifts the turkey out and carries it to the counter
with exaggerated care, tiny steps, eyes on the pan. She shuts the oven:
BANG. RIGHT: in the same instant the cat looks straight down at the dog
and nudges the last ornament off. It lands hooked on the dog's ear. The
cat climbs to the treetop. LEFT: the turkey goes down without a sound; a
satisfied nod. She carves the first slice.

**Scene 7. INT. THE LIVING ROOM**

*The innocent pose.* He leaves the kitchen at a brisk stride: CLANK, CLANK. The
cat's ears go up; he's down the tree and across in front of the dog, and
sits on the armchair, upright, tail round his paws, eyes wide.

*The wreck.* The husband comes in and stops dead: the dog, the shards,
the ornament on the dog's ear. Steam. He goes to the cat and pats his
head, approving. The cat leans into it, and glances sidelong at the dog.

*The lecture.* He turns on the dog: a wagging finger, steam, a jab at the
shards, at the ornament on the dog's ear, the stray held up. Grunts,
louder each round. The dog's ears and tail droop.

**Scene 8. INT. THE LIVING ROOM**

*She knows.* The wife walks in with a plate, the first slice on it, onto
the lecture. A hand on his arm: he stops. She looks up at the empty
hooks, all of them high, then across at the cat. His paw glitters. The
cat follows her eyes down to his own paw. She steps toward the armchair,
determined; he bolts before she gets there: off the chair, along the
wall, out at the arch. The husband watches him go.

*First slice.* She unhooks the ornament from the dog's ear and gives the
dog the slice. The husband looks at the dog, at her, and nods. He smiles.
He crouches and pets the dog; the dog licks his hand. Casually, she
plucks the pink ornament off his back and hangs it on the tree. The three
of them by the tree.

## 10. Where v2 departs from the old card, and why

| # | the old card | v2 | why |
|---|---|---|---|
| 1 | The opening narrows on the front door alone. | The wide holds the truck and the door together, through the carry. | A scene opens wide and holds; the characters stay together. |
| 2 | Scene 1 has eleven shots, many close. | Four: two from the window, two from the lawn. | Fewer cuts, everyone in frame, the dog always the witness. |
| 3 | Words: "hi, buddy!", "aha!", "tsk tsk!", "...magnetic.". | Wordless but for her call; the payoffs are visual. | The card is silent. |
| 4 | Indoors uses close-ups of the cat's ear, the wedge, the dial, the cat's eye, the dog's ear. | All wides with the robot, the dog and the cat in frame; the one close-up is the ornament's pull. | The living room keeps all three in frame. |
| 5 | The cat sleeps, then fakes a nap. | He never sleeps; he rests in plain sight, watching, and his con is an innocent pose. | The director's ruling. |
| 6 | The blame gag: his heel knocks the box; the dog is wholly innocent. | The dog lies down behind him and he trips over him; marked optional. | More plausible; it isn't central. |
| 7 | Books from the bookshelf. | Books from the side table beside the cat. | Everyone stays in frame, and the cat gets a beat. |
| 8 | He peels the ornaments off, then a tight insert of the dial. | His look goes to the glowing chest plate; he cups a hand and turns the dial, and they drop into it. | The fix reads in a wide, and the drop is the proof. |
| 9 | The split opens after the call, through a doll's-house cutaway, then a box in a box. | The split opens at the re-hang and holds through the mischief; a kitchen clock marks the skips; no cutaway. | The viewer is omniscient only here; no crew could hold the cutaway. |
| 10 | The turkey: he heaves, a foot on the oven, CLANG, his eye fogged and wiped. | She tries the pan and asks for help; he grabs it bare-handed; she hands him the mitts; he carries it with care. | The director's version. |
| 11 | The cat breaks ornaments in a quiet house. | Every swipe is timed to a kitchen noise. | Cunning, and it fixes a hole in the logic. |
| 12 | The dog stays on his rug; the ornament falls on him anyway. | He pads over to the first shards, so he is under the tree. | An ornament can't fall 2.5 m sideways. |
| 13 | The pink ornament hooks on him after the last hang. | It hooks on as he backs out in a hurry at her call, and dangles by its string. | His haste causes it; it never reads as magnetism. |
| 14 | The ending was placeholders and a family photo. | She walks in on the lecture, reads the high hooks and the cat's glittering paw; the cat bolts; the slice goes to the dog; his first smile; she hangs the pink. No photo. | The director's ending. |
| 15 | The front door is four timing keys. | A machine moved only by swing events of actors at it. | Doors don't move themselves. |
| 16 | Timing in hand-tuned tables. | Events, laws, and anchors to events and to law marks. | The code is the script. |

## 11. Open questions (each with a lean)

None are open. Settled with the director: she tries the pan herself
before calling (5.7), the thank-you slice (8.1) stays, and the 20 px dog
in 1a is accepted.

## 12. Review answers

The two cold reviews of the first draft (story, engine) asked for MUST
and SHOULD changes. Every story MUST is done above (the director's
rulings, the ornament count, the dog under the tree, the cat's timing,
the lecture as a loop until she stops it, the shears indoors, the
glittering paw and the high hooks). The story SHOULDs:

| review item | answer |
|---|---|
| S1, the wife at the open door | Done: 1.7b, offscreen, sends her to the kitchen. |
| S2, the bolt at the sproing | Done: 2.22 answers 2.20; he is through before the hold on the trussed robot. |
| S3, the re-bag shot misses the door and dog | Done: 2c from C @ `path east` (door 823, dog 899). |
| S4, the counter out of frame | Done: F pans to the counter in 6c (counter 346 of 480). |
| S5, the mood before its cause | Done: sheepish at 8.7 (the cat's flight he sees); content at 8.10. |
| S6, the mitts and her character | Done: she holds the mitts out (6.1), he barges past, she hands them over after the "OW!"s. She also tries the pan herself first (5.7), a small addition. |
| S7, the plate before she knows | Done, **a small change of intent, flagged**: she was bringing the first slice to him; it goes to the dog. |
| S8, the stray's payoff | Done: he holds it up in the lecture as "evidence" (only with the gag). |
| S9, a boring re-hang | Done: the kitchen clock, the dog's head following, slower hangs, skips. |
| S10, pane scale | Done: G at fov 44 to 50 from 4.4 to 4.8 m; the hook gets fov 32 (5b). |
| S11, the pink reads as magnetism | Done: it dangles by its string from the bolt, swinging. |
| S12, the shots in scene 1 | Done: 1a holds the carry; 1c re-aimed (tailgate 224). |
| S13, the magnetism's setup | Done: the chest plate glows, and 3.30 is at arm's length. **Declined** the scissors clinging to him in scene 1: an unremarked magnetic moment before the gag would step on it. |
| S14, the drag split | Done: 3.1 and 3.4b. |
| S15, the third spring | Done: 3.8, a flinch. |
| S16, his goal in 7.1 | Done: back to finish the tree. |
| NITs | Done: no-op moves gone, moods on his own events, the uneven screws, "leans toward the rug", each snap its own hang, the carve event, a straight run, 2d's reason, one row shape, E off the paths, the dog's head turn (7.3a), her wave, the bang's reason at 6.16. |
| The review-personas doc's "fake nap" question | **Not changed here**: that file belongs to the old card, outside this lane's scope. The orchestrator should change the comic director's question (the cat's innocence must read) before v2's first review. |
| The cat's eye-slit tells | Replaced by the director's glitter on the paw. |
| Her order in the ending | The director's order: her hand on his arm, the look (the hooks, then the paw; the cat looks at his own paw), she moves on the cat (8.5b), the cat bolts before she reaches him, then the slice. |
| The engine review | Answered in engine-design.md, section 8. |
