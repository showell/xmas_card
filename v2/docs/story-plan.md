# The card, v2: the story plan

This is the script of the v2 card, written the way the code will hold it:
every character and prop is a state machine, and every change of state is
a named event with an actor. Where a character chooses, the event names
the trait the choice comes from. The engine that runs it is in
[engine-design.md](engine-design.md).

The old card (the files at the repo's root) is the reference for the
storyline and the art. v2 keeps the general storyline. It does not copy
the old card's timing tables, and it does not try to match its pixels. It
makes its own camera decisions, and the places where it departs from the
old card are listed in "Where v2 departs from the old card" at the end.

Times in this plan are **story seconds** unless they say otherwise, and
nearly all of them are worked out by the engine from the events, so this
plan gives lengths and order, not start times. The few written lengths
are marked.

## 1. The cast and their decision models

| character | traits (the reason tags) | what that means in practice |
|---|---|---|
| the husband, a robot | `hasty`, `resourceful` | He rushes, drops things where he stands, starts at the wrong end, blames the nearest suspect. When he's stuck long enough, he slows down, thinks, and finds a way. |
| his wife, a robot | `sensible`, `wise` | She does the sensible thing first (shut the door in the snow, mitts before the oven, ask for help with a heavy pan), and she reads a situation correctly without having seen it. |
| the dog | `loyal`, `friendly` | He wants to be near the husband, greets everyone, stays through trouble as long as he can, and goes for help. He never holds a grudge. |
| the cat | `mischievous`, `cunning` | He makes trouble on purpose and covers it: he times it, aims it, and keeps an alibi. |

Privacy: the dog is never named ("hi, buddy!" is fine). The cat is "he".
No family names appear anywhere: not on screen, not in the events, not in
the docs.

### Choices and replies

A **choice** is an event a character starts of their own accord. It must
carry `reason: "<trait>: <a few words>"`, and the trait must be one of that
character's two. The build fails without it.

A **reply** is an event that answers another character's event at once (a
pat for a dog who came to be patted, a flinch at a crash). A reply is
anchored with `after` or `with` to the event it answers, which must belong
to another actor; it carries `reply: true` and needs no reason. Small
reactions (a head tilt, ears up, a blink) are replies.

Props never choose. A prop's event is caused by an actor's event, or by a
law (a tree springs because it was cut).

## 2. The robot's mood

His mood is a machine of its own, and it sets his **tempo**: every law
that moves him reads the tempo at the moment the event starts.

| mood | tempo (multiplies his speeds) | how it looks |
|---|---|---|
| `hasty` | 1.3 | quick and jerky: moves overshoot and snap back; whistling when things go well |
| `frustrated` | 0.75 | slow and heavy: the hips drop, a sigh every 2.5 movie seconds, steam rising, stomps |
| `resourceful` | 0.6, then 1.0 after its "aha" | slow and deliberate: a stop, a head tilt, a look; then an "aha" that releases him |
| `sheepish` | 0.8 | head low, shoulders in, small moves (the ending only) |

Allowed moves:

| from | to | when |
|---|---|---|
| `hasty` | `frustrated` | a setback he caused or met |
| `frustrated` | `resourceful` | he stops and looks for a way |
| `resourceful` | `hasty` | the way works (or he thinks it will) |
| `resourceful` | `frustrated` | a setback in the middle of the fix (the book that leans the other way) |
| `frustrated` | `hasty` | only when another actor's event interrupts him (her call) |
| `frustrated` | `sheepish` | the ending, when she stops him |

The mood through the story (the arrow is the event that moves it):

| scene | moods |
|---|---|
| 1. Outdoors | hasty (arrival, the carry, the greeting, the tugs) -> frustrated (`robot steams`) -> resourceful (`robot thinks of the shears`) -> hasty (`tree springs open`, then the run to the door) |
| 2. The doorway and the re-bag | hasty (the drag, the shoves) -> frustrated (`robot fumes`) -> resourceful (`robot looks at the netting`) -> hasty (`robot fetches the netting`) -> frustrated (`robot topples over`) -> resourceful (`robot glares at the tree`) -> hasty (`robot ties the knot`) |
| 3. Indoors: decorating and the blame gag | hasty (the drag in, the stand, the blame) -> frustrated (`tree leans again`) -> resourceful (`robot fetches two books`) -> frustrated (`tree leans the other way`) -> resourceful (`robot wedges the second book` starts) -> hasty (`robot tiptoes away`) |
| 4. Magnetism and the fix | hasty -> frustrated (`robot looks down at them`) -> resourceful (`robot cups his hand`) -> hasty (`robot tests one up close`) |
| 5. The re-hang, with the kitchen | hasty -> frustrated (`robot sighs at the box`) -> hasty (`wife calls him`, an interruption) |
| 6. The turkey and the cat's mischief | hasty (`robot grabs the pan bare-handed`) -> frustrated (`robot strains`) -> resourceful (`wife hands him the mitts`; the careful carry, slow in the good way) -> hasty (`robot sets the turkey down`, pleased, whistling) |
| 7. The framing | hasty -> frustrated (`robot stops dead`) |
| 8. The ending | frustrated -> sheepish (`wife takes his arm`) |

## 3. The machines

Each machine lists its states and the moves allowed between them. Any
other move fails the build. "Actor" is who may make the move; a prop's
move is made by an actor's event or by a law.

| machine | states | allowed moves |
|---|---|---|
| front door | `shut`, `open` | shut -> open, open -> shut; only by an actor standing at it (never by itself) |
| fridge door | `shut`, `open` | as the front door (she opens it, takes the dish, shuts it) |
| oven door | `shut`, `open` | as the front door |
| truck | `driving`, `parked` | driving -> parked |
| tree | `in the truck`, `carried bagged`, `lying bagged`, `lying open`, `jammed`, `half bagged`, `in the stand, leaning`, `in the stand, upright`, `in the stand, firm` | in the truck -> carried bagged -> lying bagged -> lying open (cut); lying open -> jammed -> lying open; lying open -> half bagged -> lying open (sproing); lying open -> lying bagged (from the tip); lying bagged -> carried bagged; lying bagged -> lying open (cut, indoors); lying open -> in the stand, leaning; leaning <-> upright; upright -> firm. `firm` is final. |
| netting | `tight on the tree`, `heap`, `in his hands`, `half on, from the base`, `flying`, `on him`, `on the tree, from the tip` | tight -> heap (cut); heap -> in his hands -> half on -> flying -> on him -> heap; heap -> on the tree, from the tip -> heap (cut indoors) |
| scissors | `in the hatch`, `in his hand`, `bent`, `on the lawn` | in the hatch -> in his hand -> bent -> on the lawn |
| shears | `in the truck bed`, `in his hands`, `on the lawn` | in order |
| magnetism | `on`, `off` | on -> off, once. `off` is final. |
| each ornament (`red`, `purple`, `blue`, `orange`, `gold`, `silver`, `pink`, `green`, `white`, `stray`) | `in the box`, `in his hand`, `hung`, `rolling`, `by the rug`, `stuck to him`, `on his back`, `falling`, `smashed`, `on the dog's ear`, `in her hand` | in the box -> in his hand -> hung; in the box -> rolling -> by the rug (the stray, when he trips over the dog); hung -> stuck to him (magnetism `on` only) -> in his hand (it drops when the magnetism goes off) -> hung; hung -> on his back (the hook, mechanical); hung -> falling -> smashed; hung -> falling -> on the dog's ear; on the dog's ear -> in her hand |
| ornament box | `full`, `knocked`, `empty`, `on the side table` | in order; `full -> empty` directly only when the optional blame gag is cut |
| books | `on the side table`, `in his hand`, `under the stand` | per book, in order |
| mitts | `on the counter`, `in her hands`, `on his hands`, `on the counter` again | in order (he has none on when he first grabs the pan) |
| turkey | `roasting`, `done`, `in his mitts`, `on the counter`, `carved` | in order; `roasting -> done` is seen as steam from the oven's vent |
| plate (the first slice) | `in the kitchen`, `in her hand`, `with the dog` | in order |
| robot (the husband): place | `in the cab`, `outdoors`, `in the hall`, `in the living room`, `in the kitchen` | follows his paths; a path crossing the front door needs it `open` |
| robot: body | `standing`, `crouched`, `sitting`, `lying`, `tangled` | standing <-> crouched; standing -> lying (a fall) -> sitting -> standing; standing -> tangled -> lying -> sitting (free) |
| robot: mood | `hasty`, `frustrated`, `resourceful`, `sheepish` | section 2 |
| wife: place | `in the hall`, `in the kitchen`, `in the living room` | follows her paths |
| wife: doing | `idle`, `at the door`, `at the fridge`, `at the oven`, `helping`, `carving`, `reading the room`, `rewarding` | any to any, by her own events only |
| dog: place | `in the hall`, `outdoors`, `in the living room` | follows his paths; the front door must be open to cross it |
| dog: attitude | `eager`, `watching`, `startled`, `frightened`, `uneasy`, `dozing`, `alert`, `underfoot` (lying right behind him, oblivious; the optional blame gag), `blamed` (puzzled: he doesn't know what he did), `flinching`, `pleading`, `lectured`, `rewarded` | any to any, but every move is an event (most are replies) |
| cat: place | `armchair`, `floor`, `in the tree`, `treetop`, `hall` | armchair -> floor -> in the tree -> treetop -> floor -> armchair -> floor -> hall |
| cat: attitude | `asleep`, `awake`, `scheming`, `pleased`, `faking`, `caught`, `fled` | asleep -> awake -> scheming -> pleased -> faking -> caught -> fled |

**The problems** (the spine) are named, and each event that starts or ends
one says so with `problem:` or `solves:`. A solved problem stays solved:
any later event whose state change undoes its fix fails the build (after
`magnetism off`, no ornament may move to `stuck to him`).

| problem | starts with | solved by | who solves it |
|---|---|---|---|
| `the knot` | `robot tugs the netting` | `robot snips with the shears` | he does, resourceful |
| `the door is shut` | `robot looks at the house` | `robot opens the door` | he does, hasty |
| `the open tree won't fit the door` | `robot pushes the tree at the door` | `robot bags it from the tip` | he does, resourceful |
| `tangled in the netting` | `netting drops over him` | `robot wriggles free` | he does |
| `the tree won't stand straight` | `tree leans at the dog` | `robot wedges the second book` | he does, resourceful |
| `his magnetism is on` | `red ornament snaps to his chest` | `robot turns his magnetism off` | he does, resourceful |
| `the turkey is hot and heavy` | `robot grabs the pan bare-handed` | `wife hands him the mitts` | she does, sensible; then he carries it with care, resourceful |
| `he trusts the cat` | `robot takes the nap at face value` | `wife gives the dog the first slice` | she does, wise |

His goofs, the mishaps that make the story: he untwines the tree too early
(scene 1), he leaves his magnetism on (scene 4), he underestimates the
heavy turkey (scene 6), and he trusts the cat (scenes 7 and 8). The blame
gag in scene 3 (he backs into the dog, who has settled right behind him,
the box goes over, and he blames the dog alone) is the setup for the
last one. It is **optional**: events 3.11 to 3.17 carry `optional: "the
blame gag"`, and cutting them breaks no machine, problem or carry-over
(see scene 3).

## 4. The map: marks and the crew

Metres, as in world.js: x east, y up, z north. The front door is x 12.1 to
13.1 on the house front at z 16. Inside, the hall runs north from the door
(x 11.6 to 13.6); the living room is east (x 13.6 to 20), through the arch
(x 13.6, z 16.6 to 19.0); the kitchen is west at the back (x 6 to 11.6, z
20.5 to 26), through the kitchen door (x 11.6, z 22.6 to 23.6). Nothing is
stacked: everything happens on the ground plane, and the only things that
move are the robots, the pets and the props (the truck, the tree, the
netting, the ornaments, the box, the books, the mitts, the turkey, the
plate). Doors move only when an actor moves them.

### Marks (where actors stand)

The build lane may move a mark by up to 0.3 m to fix drawing order; a
larger move is a plan change.

| mark | where | x, z |
|---|---|---|
| `cab` | the truck's driver door, parked | 2.0, 13.2 |
| `tailgate` | behind the parked truck | 3.1, 9.9 |
| `lawn spot` | where he sets the bundle down | 8.6, 11.4 |
| `greet` | where the dog meets him | 9.6, 12.0 |
| `watch` | where the dog sits to watch the unwrapping | 10.7, 12.9 |
| `doorstep` | on the path, just out from the front door | 12.6, 15.3 |
| `path` | on the path 3.5 m out from the door | 12.6, 12.5 |
| `doorside` | where the dog sits by the house, west of the door | 11.0, 15.2 |
| `bag spot` | where the tree lies for the re-bag, pulled back from the door | base 12.6, 13.6; tip toward 12.6, 11.6 |
| `hall` | just inside the front door | 12.6, 16.8 |
| `arch` | the middle of the arch | 13.6, 17.8 |
| `rug` | the dog's rug | 16.1, 23.2 |
| `armchair` | the cat's seat | 14.25, 24.2 |
| `side table` | the side table by the armchair (the books and, later, the empty box) | 13.95, 23.15 |
| `stand` | the tree's stand, in the corner by the back window | 18.4, 24.2 |
| `box` | the open ornament box on the floor | 17.1, 21.8 |
| `kitchen door` | the kitchen's door to the hall | 11.6, 23.1 |
| `fridge` | in front of the fridge | 7.1, 21.4 |
| `table` | the kitchen table | 7.5, 22.35 |
| `oven` | her place at the oven | 8.3, 24.6 |
| `heave` | his place at the oven | 8.4, 24.5 |
| `counter` | at the counter, east of the oven | 10.0, 24.8 |

### The crew

The crew is a set of real entities on the map: invisible by default, but
present. Each operator has one camera. A **shot** is an operator at one of
their named positions, with an aim and a lens (a field of view, in
degrees, horizontal). Within a shot an operator may pan, tilt, zoom, and
dolly up to 1 m (a push-in): small moves, felt more than seen. Moving to
another named position is a **set-up change**: it happens only while that
operator is not live, at walking pace (1.0 m/s) plus 3 seconds to set up,
along a path that obeys the same rules as the actors (no walls; a closed
door can't be passed). The outdoor operators never go indoors and the
indoor ones were inside before the story starts, so no crew member ever
needs the front door. The crew never stands on an actor's path while the
actor walks it (the check warns).

| operator | where they work | positions (pos x, y, z) |
|---|---|---|
| **A, the window** (on a tripod) | the upstairs front window of the house across the street | `window`: 6.0, 5.6, -15.8 |
| **B, the lawn** (handheld) | the lawn and the pavement | `pavement`: 9.6, 1.6, 4.9 · `lawn south-east`: 11.3, 1.35, 8.0 · `lawn west`: 7.2, 1.4, 10.6 · `door south-west`: 9.2, 1.6, 11.2 |
| **C, the wall** (low rig) | along the house front, west of the door | `wall west`: 9.4, 1.2, 15.0 · `wall low`: 10.4, 0.7, 14.4 |
| **D, the living room** (on a tripod) | the living room's south-east corner, west of the bookshelf | `corner`: 19.1, 1.65, 17.1 |
| **E, the living room floor** (handheld) | the living room, south of the action | `rug south`: 15.6, 0.6, 21.0 · `ornament`: 18.25, 0.78, 22.6 · `sofa`: 16.7, 1.5, 17.3 |
| **F, the kitchen** (on a tripod) | the kitchen's south-east corner | `kitchen corner`: 11.1, 1.5, 21.0 |
| **the director** (in a chair) | video village on the pavement, every monitor wired in | `chair`: 15.5, 0, 4.9 |

**The line.** Outdoors in scene 1 the action runs from the truck (west) to
the door (north-east); operators A and B stay on its south-east side. For
the doorway (scene 2) the action is the push north into the door; B and C
stay west of it. Indoors the action lies along the north half of the
living room (armchair, rug, tree: z about 23 to 24.5); D and E stay south
of it. In the kitchen, F stays in the south-east corner. So nobody flips
left to right across a cut.

**Split screens.** A split is used only when the viewer is omniscient:
two rooms at once, which needs two operators. The panes are laid out as
the map is: the kitchen is west, so its pane is on the **left**; the
living room is east, so its pane is on the **right**. A character who
walks from one room to the other leaves one pane and enters the other in
the same screen direction (leftward, going to the kitchen; rightward,
coming back).

## 5. The two clocks and the rules for holds

Every event lives on the story clock. The movie clock runs ahead of it in
**holds** (the story slowed or still while the movie plays on; snow,
steam, breathing, tails and blinks keep moving on the movie clock) and
falls behind it in **skips** (the movie jumps the story forward, always at
a cut or across a split where both panes jump together).

Holds and shots are anchored to events, never to written seconds: `from:
"<event>", plus: 0.65` means 0.65 story seconds after that event starts
(`end: "<event>"` anchors to its end). Holds go on **payoffs**, never on
setups: snaps, springs, gallops and falls play at full speed; the moment
after them is held.

Each `story: true` event gets **two movie seconds** on screen in a shot
whose `shows` list includes its actor. The two seconds may come from the
event's own length, from a hold, or from the shot running on after it; the
check counts movie seconds.

## 6. Scene by scene

Columns in the event tables:

- **event**: its plain-words name (unique in the card).
- **actor**.
- **anchor**: `after X` (starts when X ends), `with X` (starts when X
  starts), with `+n` story seconds where needed. The first event of the
  card is `at 0`; nothing else has a written second.
- **length**: a law (with what it reads) or a written length (`w 0.6`).
- **changes**: state changes, `machine: from -> to`.
- **reason / flags**: the trait reason of a choice; `reply`; `story`;
  `problem`/`solves`; `heard` (an off-screen change, with what is heard).

The laws are in engine-design.md: `drive`, `walk`, `trot`, `run`,
`gallop`, `drag`, `carry`, `swing` (a door, a branch), `spring` (damped:
the tree opening, a sproing), `fall` (a body falling over), `tug` (pulls
that don't move it), `snap` (a pull that breaks free: the magnet), `hang`
(reach, hook, let go), `climb`, `leap`.

### Scene 1: Outdoors

From the truck's arrival to the door left open. The dog is the witness
throughout.

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 1.1 | truck pulls in | robot | at 0 | drive, street to the driveway, 3.2 | truck: driving -> parked | |
| 1.2 | dog barks behind the door | dog | with 1.1 +2.0 | w 0.8 | dog: eager (in the hall) | heard ("woof! woof!" from the shut door) ; friendly: knows the truck |
| 1.3 | wife opens the door | wife | after 1.2 | swing 0.45 | front door: shut -> open | sensible: lets the dog out to greet him rather than scratch the door; story |
| 1.4 | robot gets out | robot | after 1.1 +0.1 | w 0.9 | robot place: in the cab -> outdoors | hasty: out before the engine's settled |
| 1.5 | dog trots out | dog | after 1.3 | trot, hall to `path` | dog place: in the hall -> outdoors | friendly: out to meet him; story |
| 1.6 | wife shivers | wife | with 1.5 +0.6 | w 0.6 | | reply (the cold air) |
| 1.7 | wife shuts the door | wife | after 1.6 | swing 0.45 | front door: open -> shut | sensible: it's snowing; story |
| 1.8 | robot slides the bundle out | robot | after 1.4 | walk to `tailgate`, then w 1.2 | tree: in the truck -> carried bagged | hasty: straight to the job |
| 1.9 | robot carries the bundle | robot | after 1.8 | carry, `tailgate` toward the door | | hasty: whistling, straight for the house |
| 1.10 | dog trots to meet him | dog | with 1.9 +0.8 | trot, `path` to `greet` | dog: eager | friendly; story |
| 1.11 | robot sees the dog | robot | after 1.10 | w 0.5 | | reply: stops whistling, smiles |
| 1.12 | robot sets the bundle down | robot | after 1.11 | w 0.8 | tree: carried bagged -> lying bagged (at `lawn spot`) | hasty: drops it where he stands, well short of the door; story |
| 1.13 | robot pats the dog | robot | after 1.12 | w 1.8 | | reply to 1.10: crouches, "hi, buddy!"; story |
| 1.14 | dog wags | dog | with 1.13 | w 1.8 | | reply |
| 1.15 | dog goes to watch | dog | after 1.13 | trot to `watch`, sit | dog: eager -> watching | loyal: stays near him, out of his way |
| 1.16 | robot tugs the netting | robot | after 1.13 +0.4 | tug x3 (hasty) | | hasty: unwraps it here on the lawn, too early; problem: the knot; story |
| 1.17 | dog tilts his head | dog | with 1.16 +1.0 | w 1.2 | | reply |
| 1.18 | robot takes out scissors | robot | after 1.16 | w 1.0 | scissors: in the hatch -> in his hand | hasty: the nearest tool, from the hatch in his chest |
| 1.19 | dog's ears go up | dog | with 1.18 +0.3 | w 0.6 | | reply |
| 1.20 | robot snips twice | robot | after 1.18 | tug x2 (snips that cut nothing) | | hasty |
| 1.21 | robot steams | robot | after 1.20 | w 0.7 (a puff) | mood: hasty -> frustrated | reply to the knot; story |
| 1.22 | dog worries | dog | with 1.21 +0.2 | w 1.6 | dog: watching -> watching (worried brow) | reply; story |
| 1.23 | robot snips hard | robot | after 1.21 | tug x3 (frustrated: slow, heavy) | scissors: in his hand -> bent | frustrated; story (the bend) |
| 1.24 | robot tosses the scissors | robot | after 1.23 | w 0.6, a bigger puff | scissors: bent -> on the lawn | frustrated |
| 1.25 | robot thinks of the shears | robot | after 1.24 | w 0.9 (a stop, a look at the truck) | mood: frustrated -> resourceful | resourceful: the pruning shears in the truck bed |
| 1.26 | robot fetches the shears | robot | after 1.25 | walk to `tailgate` and back (resourceful, then hasty after the aha) | shears: in the truck bed -> in his hands | resourceful |
| 1.27 | dog's head follows him | dog | with 1.26 | (the walk's length) | | reply |
| 1.28 | robot snips with the shears | robot | after 1.26 | w 0.5, SNIP | netting: tight on the tree -> heap | solves: the knot; story |
| 1.29 | tree springs open | tree | after 1.28 +0.1 | spring (open 0 -> 1, overshoot) | tree: lying bagged -> lying open | story |
| 1.30 | robot is bowled over | robot | with 1.29 | fall, 1.0 m back toward the dog | robot body: standing -> lying; mood: resourceful -> hasty | reply (the law); story |
| 1.31 | dog jumps up startled | dog | with 1.29 +0.15 | w 0.6 | dog: watching -> startled | reply; story |
| 1.32 | dog stays | dog | after 1.31 | w 0.8 (sits again, ears back) | dog: startled -> watching | loyal: he stays by him |
| 1.33 | robot sits up dazed | robot | after 1.30 | w 1.4, stars | robot body: lying -> sitting | story (the payoff, held) |
| 1.34 | robot looks up at the tree | robot | after 1.33 | w 0.8 | | story: how big it is now |
| 1.35 | robot looks at the house | robot | after 1.34 | w 0.6 | robot body: sitting -> standing | problem: the door is shut |
| 1.36 | robot runs to the door | robot | after 1.35 | run to `doorstep` | | hasty: the door first, then the tree |
| 1.37 | robot opens the door | robot | after 1.36 | w 0.3 (a shove), swing 0.45 | front door: shut -> open | solves: the door is shut; story |
| 1.38 | robot runs back for the tree | robot | after 1.37 | run to the tree's base | | hasty: leaves the door wide open |
| 1.39 | dog watches the door | dog | with 1.36 | (to the end of 1.38) | | reply: his head follows him there and back |

**Ends in:** truck parked; tree lying open on the lawn; netting a heap by
`lawn spot`; scissors and shears on the lawn; front door open; robot
standing at the tree's base, hasty; dog outdoors at `watch`, watching;
wife in the hall, idle (out of sight); cat on the armchair, asleep;
magnetism on; every ornament in the box, inside; turkey roasting.

### Scene 2: The doorway and the re-bag

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 2.1 | robot drags the tree to the door | robot | after 1.38 | drag, the base first, to the door | | hasty: straight at it, head on, without measuring |
| 2.2 | dog follows to the house | dog | with 2.1 +0.5 | trot to `doorside`, sit | | loyal |
| 2.3 | robot pushes the tree at the door | robot | after 2.1 | w 0.8 | tree: lying open -> jammed | problem: the open tree won't fit the door (the frame is narrower than the tiers: true physics); story |
| 2.4 | robot shoves three times | robot | after 2.3 | tug x3 (pushes that stop dead) | | hasty |
| 2.5 | tree springs back | tree | after 2.4 | spring, 0.4 m | | (the law) |
| 2.6 | robot fumes | robot | after 2.5 | w 1.0 (steam, a stomp) | mood: hasty -> frustrated | reply; story |
| 2.7 | robot charges | robot | after 2.6 | run 1.5 m, then w 1.0 (strain) | | frustrated: brute force |
| 2.8 | tree flings him | tree | after 2.7 | fall, 1.5 m back, flat | robot body: standing -> lying | (the law); story |
| 2.9 | dog flinches | dog | with 2.8 +0.1 | w 0.5 | | reply |
| 2.10 | robot sits up | robot | after 2.8 | w 1.0, stars | robot body: lying -> sitting | |
| 2.11 | robot looks at the netting | robot | after 2.10 | w 1.2 (over his shoulder, slowed) | mood: frustrated -> resourceful | resourceful; story |
| 2.12 | robot looks at the stuck tree | robot | after 2.11 | w 1.0 | | resourceful |
| 2.13 | robot has the idea | robot | after 2.12 | w 2.5 (a thought bubble: the open tree bumps the frame, the wrapped one slides through) | | story |
| 2.14 | robot says aha | robot | after 2.13 | w 0.8 | | story |
| 2.15 | robot palms his face | robot | after 2.14 | w 1.4 | | story (the payoff, held) |
| 2.16 | robot fetches the netting | robot | after 2.15 | walk to the heap, crouch, w 0.6 | netting: heap -> in his hands; mood: resourceful -> hasty | hasty: the idea's good, so now, quickly |
| 2.17 | robot pulls the tree back | robot | after 2.16 | drag, the tree from `doorstep` to `bag spot` | tree: jammed -> lying open | hasty: room to work, and the doorway clear |
| 2.18 | robot bags it from the base | robot | after 2.17 | w 2.4 (hugs the branches in; the netting crawls two-thirds up) | netting: in his hands -> half on, from the base; tree: lying open -> half bagged | hasty: starts at the end nearest him, the wrong one |
| 2.19 | robot thumbs up | robot | after 2.18 | w 0.6 | | hasty: counts it done (a setup: quick) |
| 2.20 | tree sproings | tree | after 2.19 +0.3 | spring | tree: half bagged -> lying open; netting: half on -> flying | story (the second sproing) |
| 2.21 | netting drops over him | netting | after 2.20 +0.2 | fall (the net), cinch 0.3 | netting: flying -> on him; robot body: standing -> tangled | problem: tangled in the netting (physics broken for the laugh); story |
| 2.22 | dog bolts inside | dog | with 2.21 +0.1 | gallop, `doorside` -> door -> hall -> arch -> `rug` | dog place: outdoors -> in the hall -> in the living room; dog: watching -> frightened | loyal: he stayed through one sproing for him; the second, with him swallowed by the net, is too much; story |
| 2.23 | robot hops | robot | after 2.21 | w 1.0 (two stiff hops) | | hasty |
| 2.24 | robot topples over | robot | after 2.23 | fall, like a log | robot body: tangled -> lying; mood: hasty -> frustrated | story |
| 2.25 | robot blinks | robot | after 2.24 | w 0.8 | | |
| 2.26 | robot wriggles free | robot | after 2.25 | w 2.2 (inches along, the bag rides up and off, a kick) | netting: on him -> heap; robot body: lying -> sitting -> standing | solves: tangled in the netting; story |
| 2.27 | robot glares at the tree | robot | after 2.26 | w 1.0, steam | mood: frustrated -> resourceful | resourceful: looks at it properly this time |
| 2.28 | robot bags it from the tip | robot | after 2.27 | w 3.0 (from the tip toward the trunk, the branches folding flat as it goes) | netting: heap -> on the tree, from the tip; tree: lying open -> lying bagged | resourceful: the branches fold flat that way; solves: the open tree won't fit the door; story |
| 2.29 | robot ties the knot | robot | after 2.28 | w 1.2 (a knot, dusted hands, a suspicious glance: it holds) | mood: resourceful -> hasty | hasty |
| 2.30 | robot carries it in | robot | after 2.29 | carry, `bag spot` -> door -> `hall` (ducks the lintel) | tree: lying bagged -> carried bagged; robot place: outdoors -> in the hall | hasty: whistling again; story (the easy slide through: the payoff) |
| 2.31 | robot heels the door shut | robot | after 2.30 | w 0.4, swing 0.45 | front door: open -> shut | hasty: arms full, a heel kick rather than set it down (it's snowing); story |

**Ends in:** front door shut; robot in the hall, carrying the bundle
(netting from the tip), hasty, whistling; dog on his rug, frightened;
cat on the armchair, asleep; the wife in the kitchen (she went there
after 1.7; an off-screen move, `heard` as nothing, so it's declared in the
carry-over as `wife place: in the hall -> in the kitchen, off screen:
before scene 3 starts, she's at her cooking`); scissors, shears and the
old heap outdoors stay there for good.

### Scene 3: Indoors: decorating and the blame gag

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 3.1 | robot drags the bundle in | robot | after 2.31 | drag, `hall` -> arch -> past `rug` -> `stand` | robot place: in the hall -> in the living room | hasty: whistling |
| 3.2 | dog lifts his head, uneasy | dog | with 3.1 +1.2 | w 1.0 | dog: frightened -> uneasy | reply |
| 3.3 | robot scratches the dog | robot | after 3.1 (as he passes the rug, the drag pauses) | w 1.8 (turns, crouches, a scratch) | | reply to 3.2; story |
| 3.4 | dog dozes off | dog | with 3.3 +1.0 | w 1.5, tail thumping | dog: uneasy -> dozing | reply; story |
| 3.5 | robot snips in the corner | robot | after 3.3 + the rest of the drag | w 0.5, snip | netting: on the tree, from the tip -> heap | resourceful: snips standing clear this time; story |
| 3.6 | tree springs open, indoors | tree | after 3.5 +0.1 | spring | tree: lying bagged -> lying open | (the law) |
| 3.7 | robot hops clear | robot | with 3.6 | w 0.5 | | resourceful (learned); a smug thumbs-up after |
| 3.8 | cat's ear twitches | cat | with 3.6 +0.2 | w 1.0 | | reply; story (the cat, introduced) |
| 3.9 | dog lifts his head | dog | with 3.6 +0.3 | w 1.2 | dog: dozing -> alert | reply |
| 3.10 | robot stands the tree up | robot | after 3.7 +0.6 | w 3.0 (hand over hand, the trunk into the stand, kneels, the screws) | tree: lying open -> in the stand, upright | hasty |
| 3.11 | dog settles behind him | dog | with 3.10 +1.5 | trot from `rug` to just behind him (between him and `box`), lies down | dog: alert -> underfoot | loyal: wants to be near him, oblivious to where that is; optional |
| 3.12 | robot backs away admiring | robot | after 3.10 | walk backward toward `box` | | hasty: admires it instead of looking where he steps; optional |
| 3.13 | robot trips over the dog | robot | after 3.12 (when his heel meets the dog) | fall (a stagger, arms windmilling, not down), 0.9 | box: full -> knocked; stray: in the box -> rolling; dog: underfoot -> startled | reply (the law); story (we see both causes: the dog underfoot and his haste); optional |
| 3.14 | stray rolls to the dog | stray | with 3.13 +0.3 | roll, `box` -> the dog's paws | stray: rolling -> by the rug | optional |
| 3.15 | robot blames the dog | robot | after 3.13 | w 1.6 (turns, a stern finger wag, "tsk tsk!") | dog: startled -> blamed | hasty: fair to be cross, but he overreacts and takes none of the blame himself; story; optional |
| 3.16 | dog tilts his head, puzzled | dog | with 3.15 +0.4 | w 1.4 | | reply (he was only lying there); story; optional |
| 3.17 | dog slinks back to his rug | dog | after 3.15 | trot to `rug`, lies down, ears back | dog: blamed -> blamed | reply; optional |
| 3.18 | tree leans at the dog | tree | after 3.17 +0.2 (without the blame gag: after 3.10 +1.0) | swing (a slow lean, 15 degrees) | tree: upright -> leaning | problem: the tree won't stand straight; story |
| 3.18a | dog scoots off his rug | dog | with 3.18 +0.3 | trot 0.5 m | | reply (startled again) |
| 3.19 | robot sees the tree | robot | after 3.18 | w 0.6, "!" | | reply |
| 3.20 | robot pushes it back | robot | after 3.19 | run to `stand`, w 0.8 | tree: leaning -> upright | hasty |
| 3.21 | tree leans again | tree | after 3.20 +0.3 | swing | tree: upright -> leaning; mood: hasty -> frustrated | story |
| 3.22 | robot fetches two books | robot | after 3.21 | walk to `side table` and back | books: on the side table -> in his hand; mood: frustrated -> resourceful | resourceful: books will wedge the stand's foot |
| 3.23 | cat's ear flicks | cat | with 3.22 (as he lifts the books beside him) | w 0.6 | | reply |
| 3.24 | robot wedges one book | robot | after 3.22 | w 1.4 (kneels, wedges) | book 1: in his hand -> under the stand; tree: leaning -> upright | resourceful |
| 3.25 | tree leans the other way | tree | after 3.24 +0.8 | swing | tree: upright -> leaning; mood: resourceful -> frustrated | story |
| 3.26 | robot palms his face | robot | after 3.25 | w 1.0 | | reply |
| 3.27 | robot wedges the second book | robot | after 3.26 | w 1.4 | book 2: in his hand -> under the stand; tree: leaning -> in the stand, firm; mood: frustrated -> resourceful | resourceful: one on the other side; solves: the tree won't stand straight; story |
| 3.28 | robot tiptoes away | robot | after 3.27 | walk 1.5 m on tiptoe | mood: resourceful -> hasty | hasty, but not trusting it |
| 3.29 | dog goes back to his rug | dog | with 3.28 | trot 0.5 m, lies down | dog: blamed -> watching | loyal: forgives at once |
| 3.30 | robot decorates quickly | robot | after 3.28 | hang x4 (`gold`, `silver`, `white`, `green`; low ones crouched, high ones on tiptoe) | each: in the box -> hung | hasty |
| 3.31 | dog follows each ornament | dog | with 3.30 | (its length) | | reply: his head follows each like a ball |

**The blame gag is optional.** Events 3.11 to 3.17 are marked `optional:
"the blame gag"`. The dog is partly at fault (loyal, he lay down right
behind a man walking backward) and the robot partly (hasty, he didn't
look); the robot's crossness is fair, but he overreacts and takes none of
the blame. It sets up the ending, where he lectures the dog for something
the dog didn't do at all. Cut, the scene still holds: 3.18 anchors to its
fallback (`after 3.10 +1.0`), the box stays `full` until the decorating
(so the box machine gains the move `full -> empty` used only when the gag
is cut), the stray stays in the box and is hung with the others, and the
dog goes from `alert` to `watching` at 3.29. The checks run on both
versions (`check.mjs` and `check.mjs` with the group cut).

**Ends in:** tree firm, four hung; box knocked, open, the rest inside;
stray by the rug; robot at the tree, hasty; dog on his rug, watching; cat
asleep; magnetism on; netting a heap in the corner.

### Scene 4: Magnetism and the fix

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 4.1 | robot hangs the red one, close | robot | after 3.30 | hang (he leans right in) | red: in the box -> hung | hasty: leans in close |
| 4.2 | red ornament creeps toward him | red | after 4.1 | swing (the string leans toward him, 1.5) | | (the law: magnetism on); story |
| 4.3 | red ornament snaps to his chest | red | after 4.2 | snap, CLINK, a flash | red: hung -> stuck to him | problem: his magnetism is on; story |
| 4.4 | purple snaps to his head | purple | after 4.3 +0.4 | hang then snap (quicker) | purple: in the box -> in his hand -> hung -> stuck to him | |
| 4.5 | blue snaps to his belly | blue | after 4.4 +0.3 | snap (quickest) | blue: hung -> stuck to him (blue was hung in 4.4's hang, with purple) | |
| 4.6 | robot looks down at them | robot | after 4.5 | w 1.5 (a long look) | mood: hasty -> frustrated | story |
| 4.7 | robot says "...magnetic." | robot | after 4.6 | w 1.2, a hand to his brow | | story (the payoff, held) |
| 4.8 | robot cups his hand | robot | after 4.7 | w 0.8 (his far hand under the three) | mood: frustrated -> resourceful | resourceful: catch them before he switches off |
| 4.9 | robot turns his magnetism off | robot | after 4.8 | w 1.2 (the slider on his forearm: three bars out, the light dark) | magnetism: on -> off; red, purple, blue: stuck to him -> in his hand | solves: his magnetism is on; story (they drop into his hand: the proof) |
| 4.10 | dog's ears go up | dog | with 4.9 +0.3 | w 0.6 | | reply |
| 4.11 | robot tests one up close | robot | after 4.9 | hang the `orange`, his hand right by it, w 1.0 | orange: in the box -> hung | resourceful: a test before trusting it; story (it stays) |
| 4.12 | robot thumbs up | robot | after 4.11 | w 0.8 | mood: resourceful -> hasty | story |

**Ends in:** magnetism off (final); red, purple and blue in his hand;
orange hung; the rest (pink and the last few) in the box; everyone where
they were.

### Scene 5: The re-hang, with the kitchen

The split opens here. The re-hang takes a long time, and the way the
viewer feels that is the kitchen: in the same stretch of the story she
gets through several tasks. Both panes share one story clock, so a skip
jumps both, and her progress shows how much time went by.

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 5.1 | robot re-hangs the three | robot | after 4.12 | hang x3 | red, purple, blue: in his hand -> hung | hasty |
| 5.2 | wife takes the sauce from the fridge | wife | with 5.1 | walk to `fridge`; w 0.4 open; w 0.8 reach; w 0.4 shut | fridge door: shut -> open -> shut | sensible: dinner on time, one thing at a time; story (she's introduced inside) |
| 5.3 | wife sets it on the table | wife | after 5.2 | walk to `table`, w 0.5 | | sensible |
| 5.4 | robot sighs at the box | robot | after 5.1 | w 1.2 (a look into the box: still more) | mood: hasty -> frustrated | story (it's taking long) |
| 5.5 | robot hangs the rest | robot | after 5.4 | hang x4 (frustrated: slow, heavy, a sigh between), the last one crouched low under the branches | the remaining four: in the box -> hung; box: knocked -> empty | frustrated |
| 5.6 | wife checks the oven | wife | after 5.3 +1.0 | walk to `oven`, w 1.0 (a look in at the window) | | sensible |
| 5.7 | oven steams | turkey | after 5.6 +0.3 | w 1.2 (steam from the vent) | turkey: roasting -> done | story (seen by her) |
| 5.8 | wife calls him | wife | after 5.7 | w 1.4, "Dear! The turkey!" | | sensible: the roasting pan is too heavy for her, so she asks for help; story |
| 5.9 | robot hears her | robot | with 5.8 +0.3 | w 0.5 (his head comes up) | mood: frustrated -> hasty | reply (an interruption) |
| 5.10 | robot squeezes out in a hurry | robot | after 5.9 | w 1.2 (turns his back to the tree, squeezes out under the branches, straightens) | pink: hung -> on his back | hasty: backs out without looking; the bolt on his back takes the pink one's hook, and he doesn't notice; story |
| 5.11 | robot sets the box on the side table | robot | after 5.10 | walk to `side table`, w 0.4 | box: empty -> on the side table | hasty: tidies it on the way out |
| 5.12 | cat's eye opens a slit | cat | with 5.11 +0.2 | w 1.0 | cat: asleep -> awake (still curled) | reply; story |
| 5.13 | robot goes to the kitchen | robot | after 5.11 | walk, `side table` -> arch -> hall -> `kitchen door` -> `heave` | robot place: in the living room -> in the hall -> in the kitchen | hasty |

**Ends in:** every ornament hung but the pink (on his back) and the stray
(by the rug); box empty on the side table; magnetism off; robot in the
kitchen, hasty; wife at the oven; dog on his rug, watching; cat curled,
awake, one eye a slit; turkey done, in the oven.

### Scene 6: The turkey and the cat's mischief

The director's version of the mishap: she asks for help because the pan
is too heavy for her; he grabs it bare-handed, hasty, and strains, steam
venting (hot and heavy); she calmly hands him the mitts, which solves it;
and he carries the turkey to the counter with exaggerated care, slow in
the good way. That is the omniscient stretch: meanwhile, in the right
pane, the cat makes his mischief.

The cat's mischief is timed to the kitchen's noise: that is how a cunning
cat breaks ornaments in a quiet house without anyone hearing. Every swipe
is anchored `with` a loud kitchen event (the oven's bang, his grunts and
yelp, the oven shut again), and the split screen shows both sides of that
cause. The careful carry is quiet, so the cat waits through it for the
next bang.

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 6.1 | wife opens the oven | wife | after 5.13 | swing 0.6, a BANG as it drops | oven door: shut -> open; wife: at the oven -> helping | sensible: she opens it and stands back from the heat; story |
| 6.2 | cat wakes and stretches | cat | with 6.1 | w 1.4 | cat: awake -> scheming | cunning: the bang means they're busy at the oven; story |
| 6.3 | robot grabs the pan bare-handed | robot | after 6.1 +0.2 | w 0.5 | | hasty: straight in, no mitts; problem: the turkey is hot and heavy; story |
| 6.4 | robot strains | robot | after 6.3 | tug x3 (heavy and hot: the pan shifts an inch), steam venting from his head, a sizzle at his hands: "HNNG!", "OW!", "HNNNG!" | mood: hasty -> frustrated | hasty: won't let go; story |
| 6.5 | dog sniffs toward the kitchen | dog | with 6.1 +1.0 | w 2.0, "sniff sniff" | | friendly: the turkey's smell reaches the room |
| 6.6 | cat leaps onto the tree | cat | after 6.2 | leap, `armchair` -> floor -> the tree, low; climb | cat place: armchair -> floor -> in the tree | mischievous: the tree he's watched being dressed all afternoon |
| 6.7 | cat swipes the gold one | cat | with 6.4 (the first grunt) | snap (off the branch), fall | gold: hung -> falling -> smashed | cunning: under cover of the grunt; story |
| 6.8 | dog flinches | dog | with 6.7 +0.1 | w 0.5 | dog: watching -> flinching | reply |
| 6.9 | cat swipes the silver one | cat | with 6.4 (the "OW!") | snap, fall | silver: hung -> falling -> smashed | cunning |
| 6.10 | cat swipes the white one and the red one | cat | with 6.4 (the last grunt) | snap x2 | white, red: hung -> falling -> smashed | cunning |
| 6.11 | dog whines toward the kitchen | dog | after 6.10 | w 1.6 | dog: flinching -> pleading | loyal: goes for help; story (nobody comes: the kitchen is loud) |
| 6.12 | wife hands him the mitts | wife | after 6.4 | walk to `counter` and back, w 1.0 | mitts: on the counter -> in her hands -> on his hands; mood: frustrated -> resourceful | sensible: calmly, mitts for anything hot; solves: the turkey is hot and heavy; story |
| 6.13 | dog shrinks back from the tree | dog | after 6.11 | w 1.0 | | reply |
| 6.14 | robot lifts it out | robot | after 6.12 | w 1.0 (steady, both mitts) | turkey: done -> in his mitts | resourceful; story |
| 6.15 | robot carries it with exaggerated care | robot | after 6.14 | walk, `heave` -> `counter` (resourceful tempo; small placed steps, eyes on the pan, tongue out) | | resourceful: slow, every step placed; story |
| 6.16 | wife shuts the oven | wife | after 6.14 +0.3 | swing 0.5, a BANG | oven door: open -> shut | sensible: the heat in the oven, not the kitchen |
| 6.17 | cat aims the last one | cat | with 6.16 (the bang) | w 1.0 (a look straight down at the dog), snap | green: hung -> falling -> on the dog's ear | cunning: the bang, and the dog right below; story |
| 6.18 | dog cringes, the ornament on his ear | dog | with 6.17 +0.4 | w 1.2 | | reply; story |
| 6.19 | cat sits on the treetop | cat | after 6.17 | climb | cat place: in the tree -> treetop; cat: scheming -> pleased | mischievous; story (who did it, and who'll be blamed, in one frame) |
| 6.20 | robot sets the turkey down | robot | after 6.15 | w 0.8 (gently, without a sound) | turkey: in his mitts -> on the counter; mitts: on his hands -> on the counter; mood: resourceful -> hasty | hasty: pleased with himself; story (the payoff) |
| 6.21 | wife takes up the carving knife | wife | after 6.20 | w 0.8 | wife: helping -> carving | sensible: it's out, so carve |

The ornaments' order on the tree, top to bottom, is chosen so the ones
the cat swipes (gold, silver, white, red, green) are all hung higher than
the dog can reach (above 0.9 m on the tree); the wife reads this in
scene 8.

**Ends in:** turkey on the counter; wife carving; robot at the counter,
hasty and pleased; five ornaments smashed under the tree; the green one on
the dog's ear; purple, blue, orange still hung; cat on the treetop,
pleased; dog at the rug, pleading.

### Scene 7: The framing

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 7.1 | robot leaves the kitchen whistling | robot | after 6.20 +0.6 | walk, `counter` -> `kitchen door` -> hall -> arch (clank, clank) | robot place: in the kitchen -> in the hall | hasty: whistling |
| 7.2 | cat hears him coming | cat | with 7.1 +0.8 | w 0.6 (ears up) | | heard (his clanking steps in the hall); reply |
| 7.3 | cat dashes back | cat | after 7.2 | leap down, gallop across in front of the dog, leap onto `armchair` | cat place: treetop -> floor -> armchair | cunning: back to his alibi before anyone sees; story |
| 7.4 | cat fakes a nap | cat | after 7.3 | w 1.6 (curls, eyes shut, his tail tip curling) | cat: pleased -> faking | cunning; story |
| 7.5 | robot comes in and stops dead | robot | after 7.1 | walk through the arch, w 0.8 | robot place: in the hall -> in the living room; mood: hasty -> frustrated | reply (the wreck); story |
| 7.6 | robot takes the nap at face value | robot | after 7.5 | w 1.2 (a look at the sleeping cat, a look at the dog with the ornament on his ear) | | hasty: the cat's asleep, the dog's wearing the evidence; problem: he trusts the cat; story |
| 7.7 | cat's slit eye watches him | cat | with 7.6 +0.4 | w 1.4 | | reply; story |
| 7.8 | robot lectures the dog | robot | after 7.6 | w 4.0 (a wagging finger, steam, "BAD dog! The ORNAMENTS!") | dog: pleading -> lectured | hasty: the ornament on the dog's ear is all the proof he needs; story |
| 7.9 | dog droops | dog | with 7.8 +0.3 | (its length) | | reply: ears and tail down |

**Ends in:** robot at the rug, frustrated, mid-lecture (the pink ornament
still on his back); dog lectured; cat faking on the armchair; wife in the
kitchen carving.

### Scene 8: The ending

| # | event | actor | anchor | length | changes | reason / flags |
|---|---|---|---|---|---|---|
| 8.1 | wife hears the lecture | wife | with 7.8 +1.0 | w 0.5 | wife: carving -> idle; plate: in the kitchen -> in her hand | heard (his raised voice down the hall); sensible: goes to see, the first slice in hand anyway |
| 8.2 | wife comes in | wife | after 8.1 | walk, `counter` -> `kitchen door` -> hall -> arch -> beside him | wife place: in the kitchen -> in the hall -> in the living room | sensible; story |
| 8.3 | wife reads the room | wife | after 8.2 | w 2.2 (a look at the dog, up the tree to the bare high branches, at the armchair) | wife: idle -> reading the room | wise: the broken ones hung higher than a dog can reach, and the cat's eye is open a slit; story |
| 8.4 | wife takes his arm | wife | after 8.3 | w 0.8 | mood: frustrated -> sheepish | wise: stop the lecture first; story |
| 8.5 | robot turns to her | robot | with 8.4 +0.2 | w 0.6 | | reply |
| 8.6 | wife nods at the cat | wife | after 8.5 | w 0.8 | | wise |
| 8.7 | robot looks at the cat | robot | with 8.6 +0.2 | w 0.8 | | reply |
| 8.8 | wife goes for the cat | wife | after 8.6 | walk toward `armchair`, 1.5 m | | sensible: deal with the culprit |
| 8.9 | cat's eye snaps open | cat | with 8.8 +0.5 | w 0.4 | cat: faking -> caught | reply: he knows she's on to him; story |
| 8.10 | cat escapes | cat | after 8.9 | leap off the armchair's south arm past her reach, gallop along the west wall, out through the arch into the hall | cat place: armchair -> floor -> hall; cat: caught -> fled | cunning: gone before she gets a hand on him; story |
| 8.11 | wife lets him go | wife | after 8.10 | w 1.0 (hands on her hips, a look at the arch) | | wise: he'll keep; story |
| 8.12 | wife unhooks the ornament from the dog's ear | wife | after 8.11 | walk to `rug`, kneel, w 1.0 | green: on the dog's ear -> in her hand | sensible |
| 8.13 | wife gives the dog the first slice | wife | after 8.12 | w 1.4 | plate: in her hand -> with the dog; dog: lectured -> rewarded | wise: the wronged one first; solves: he trusts the cat; story |
| 8.14 | wife pets the dog | wife | after 8.13 | w 2.0 (lovingly; his tail goes wild) | | wise; story |
| 8.15 | robot pats the dog | robot | after 8.14 +0.3 | w 1.6 (crouches, sheepish) | | reply to 8.13 |
| 8.16 | dog licks his hand | dog | with 8.15 +0.4 | w 1.2 | | friendly: forgives at once; story |
| 8.17 | the three by the tree | (all) | after 8.16 | w 2.5 (a held wide: her, him, the dog, the tree; the pink ornament on his back in view) | | story (the end) |

**Ends in (the hook for a later stinger):** the cat in the hall, fled; the
kitchen door is an open doorway; the turkey sits on the counter, carved
once, nobody in the kitchen. The pink ornament is still on his back. The
crew is where it last stood. Nothing in v2 uses this; the stinger is
planned elsewhere.

## 7. The shots

Every shot names its operator and position, its aim (a world point), its
lens (field of view), its technique (from the old card's fixed list,
`CARD.techniques`, minus `cutaway`), why in one sentence, and `shows`: the
characters and props that must be in frame at its start, middle and end
(the check). A shot starts `from` an event, with a `plus`; it runs to the
next shot. "Push" is a dolly of at most 1 m toward the aim over the shot.

### Scene 1

| shot | from | operator @ position | aim | fov | technique | shows | why |
|---|---|---|---|---|---|---|---|
| 1a. the street | 1.1 +0 | A @ `window` | 8.0, 1.0, 13.8, settling from 7.0, 1.0, 11.0 | 46 narrowing to 30 over 6 s | establishing | truck, front door; then robot, dog, wife | Opens the place, then narrows to hold the truck and the front door together, so the dog let out and the door shut again play in the same frame as him getting out. |
| 1b. across the lawn | 1.8 +0 | B @ `pavement` | 6.4, 0.9, 11.2 | 66 | wide | robot, dog, the tree | He slides the bundle out and carries it, and the dog trots across to meet him: both in one frame, the door behind. |
| 1c. hi, buddy | 1.12 +0 | B @ `lawn south-east` | 9.3, 0.5, 12.0 | 58 | two-shot | robot, dog, the tree | The set-down, the greeting and the start of the unwrapping play unbroken, the dog in the frame as witness. |
| 1d. the snips | 1.20 +0 | B @ `lawn south-east`, pushing in 0.6 m | 9.2, 0.55, 12.2 | 54 | two-shot, push-in | robot, dog, the tree, scissors | Closer for the failed snips, the steam, the bend; the dog's worry is in the frame with its cause. |
| 1e. the shears and the spring | 1.25 +0 | A @ `window` | 9.0, 0.8, 11.8 | 22 | wide | robot, dog, the tree, the truck | The walk to the truck for the shears needs the truck and the dog both in frame; the window's long lens has them, and the spring and the dog's jump land in the same frame. |
| 1f. dazed | 1.33 +0 | B @ `lawn west` | 10.0, 0.6, 12.4 | 56 | two-shot | robot, dog, the tree, front door | Him dazed under the stars, the dog who stayed beside him, and the shut door beyond that the tree must go through. |
| 1g. door open | 1.36 +0 | A @ `window` | 10.6, 1.0, 13.4 | 28 | wide | robot, dog, the tree, front door | His run to the door, the shove, and the run back, in one frame with the dog watching: the whole escapade. |

B moves from `lawn south-east` to `lawn west` (3.7 m: about 7 s with set-up)
while A is live in 1e.

### Scene 2

| shot | from | operator @ position | aim | fov | technique | shows | why |
|---|---|---|---|---|---|---|---|
| 2a. to the door | 2.1 +0 | B @ `door south-west` | 12.3, 0.8, 14.6 | 66 | wide | robot, the tree, front door, dog | The drag head on at the door and the jam, the dog taking his seat by the house. |
| 2b. the shoves | 2.4 +0 | C @ `wall west` | 12.6, 0.8, 15.4 | 60 | medium | robot, the tree, front door, dog | Side on along the wall, each shove stops dead against the frame; the dog sits in the foreground. |
| 2c. the fling | 2.6 +0 | B @ `door south-west` | 12.6, 0.9, 14.4 | 64 | wide | robot, the tree, dog | Wide for the fuming, the charge, the fling and the landing, with room for all of it. |
| 2d. the penny drops | 2.10 +0 | B @ `door south-west`, pushing in 1 m | 12.2, 1.1, 13.6 | 56 narrowing to 44 | medium, push-in | robot, the tree, netting heap | His look from the netting to the tree, the idea, "aha!" and the palm: one slow push carries it to his face. |
| 2e. the re-bag | 2.16 +0 | C @ `wall west` | 12.0, 0.6, 13.4 | 72 | wide | robot, the tree, netting, dog, front door | The whole wrong-end re-bag, the sproing, the net over him and the dog's bolt in through the open door in one frame. |
| 2f. tangled | 2.23 +0 | C @ `wall low` | 12.0, 0.2, 13.0 | 62 | close-up | robot, netting | Low and close on him trussed: the hops, the topple, the blink, the wriggle. |
| 2g. the smart way | 2.27 +0 | C @ `wall west` | 12.2, 0.6, 13.2 | 70 | wide | robot, the tree, netting | The same view as the wrong way, so the right way reads against it. |
| 2h. in with ease | 2.29 +0 | B @ `door south-west` | 12.5, 0.9, 15.0 | 62 | wide | robot, the tree, front door | The same view as the jam, so the easy slide through is the payoff; his heel kicks the door shut. |

The dog is out of frame from 2f to the end of the scene: he has bolted
inside, which the viewer saw in 2e. That is the story reason.

### Scene 3

| shot | from | operator @ position | aim | fov | technique | shows | why |
|---|---|---|---|---|---|---|---|
| 3a. the living room | 3.1 +0 | D @ `corner` | 16.0, 0.75, 23.0 | 64 | establishing | dog, cat, the tree's corner; then robot | The first look inside, held wide: the dog uneasy on his rug, the cat asleep on the armchair, the empty corner; he comes in from the left with the bundle. |
| 3b. the scratch and the snip | 3.3 +0 | E @ `rug south` | 16.6, 0.5, 23.8 | 76 | wide | robot, dog, cat, the tree | Low and wide from in front of the rug: the scratch that settles the dog, the snip, the hop clear, and the cat's ear twitch, all in one frame and close enough to read. |
| 3c. standing it up | 3.10 +0 | D @ `corner` | 16.4, 0.8, 23.2 | 62 | wide | robot, dog, cat, the tree, box | The whole room for the stand, the dog settling behind him, the trip and the box, the blame, the lean and the push back: we see who did it, and the wrong one blamed. |
| 3d. the books | 3.22 +0 | D @ `corner`, panning | 15.6, 0.8, 23.3 | 62 | wide, pan | robot, dog, cat, the tree, books | A small pan left with him to the side table beside the sleeping cat and back; everyone stays in. |
| 3e. decorating | 3.28 +0 | E @ `rug south` | 16.9, 0.75, 23.9 | 72 | wide | robot, dog, cat, the tree, box | The dog in front following each ornament like a ball, him behind at the tree, the cat asleep at the left. |

### Scene 4

| shot | from | operator @ position | aim | fov | technique | shows | why |
|---|---|---|---|---|---|---|---|
| 4a. the pull | 4.2 +0 | E @ `ornament` | 18.1, 0.72, 23.6 | 56 narrowing to 44 | extreme close-up | red, robot (his shoulder) | The one exception to keeping everyone in frame: close enough to see the ornament tremble and lean on its string toward his chest. |
| 4b. magnetic | 4.3 +0.15 | D @ `corner` | 17.6, 0.9, 23.6 | 46 | medium | robot, dog, cat, the tree | Back to the room's corner camera, closer, for the CLINKs, the long look, the cupped hand and the switch-off, with the dog and the cat still in. |
| 4c. the test | 4.11 +0 | D @ `corner` | 17.4, 0.85, 23.5 | 56 | wide | robot, dog, cat, the tree | He leans right in with the orange one and nothing leaps: the thumbs-up, the dog watching. |

E moves from `ornament` to `sofa` (6.6 m: about 10 s) while D is live in 4b
and 4c.

### Scene 5: the split opens

| shot | from | panes (left \| right) | technique | shows | why |
|---|---|---|---|---|---|
| 5a. the split opens | 5.1 +0 | left: F @ `kitchen corner`, aim 7.6, 0.9, 23.4, fov 72 \| right: E @ `sofa`, aim 16.6, 0.8, 23.6, fov 60 | split-screen | left: wife; right: robot, dog, cat, the tree | The re-hang takes long, and the kitchen beside it shows it: she gets through a whole errand while he hangs a few. Kitchen at the left because it is west. |
| 5b. the call | 5.8 +0 | the same panes | split-screen | left: wife; right: robot, dog, cat | Her call in the left pane, his head coming up in the right: the cause and the reply side by side. |
| 5c. to the kitchen | 5.13 +0 | the same panes | split-screen | left: wife, then robot; right: dog, cat | He goes out of the right pane at its left edge and comes into the left pane from its right edge: one walk west, in one screen direction. |

The panes open from the middle over 0.7 movie seconds at 5a (the old
card's slide, kept). They don't change size through scenes 5 and 6.

### Scene 6

| shot | from | panes (left \| right) | technique | shows | why |
|---|---|---|---|---|---|
| 6a. the hot, heavy turkey \| the cat wakes | 6.1 +0 | left: F as before \| right: E @ `sofa`, aim 16.9, 0.9, 23.8, fov 60 | split-screen | left: robot, wife; right: dog, cat, the tree | The cause (the bang, the grunts) and the mischief it covers, side by side: the viewer knows what nobody in the house does. |
| 6b. the mischief | 6.7 -0.2 | left: F as before \| right: E, pushing in 0.8 m, aim 17.4, 1.0, 23.9, fov 56 | split-screen | left: robot, wife; right: dog, cat, the tree | A slow push in on the tree as the ornaments fall, wide enough for the dog below flinching and whining. |
| 6c. the careful carry \| the aim | 6.15 +0 | left: F as before \| right: E, aim 17.5, 1.0, 23.9, fov 52 | split-screen | left: robot, wife, turkey; right: dog, cat | His exaggerated care at the left, the cat waiting for a noise at the right; the oven's bang and the aimed drop land in the same instant, one each side. |
| 6d. after | 6.20 +0 | the same panes | split-screen | left: robot, wife, turkey; right: dog, cat | The turkey set down without a sound, while the cat sits on the treetop above the dog. |

### Scene 7

| shot | from | camera | technique | shows | why |
|---|---|---|---|---|---|
| 7a. he heads back \| the dash | 7.1 +0 | split as before | split-screen | left: robot, wife; right: cat, dog | He leaves the left pane at its right edge, whistling; in the right pane the cat's ears go up at the clank, and he dashes back. |
| 7b. the fake nap | 7.3 +0 (the kitchen pane closes over 0.5 s as he leaves it) | D @ `corner`, aim 15.6, 0.7, 23.4, fov 60 | wide | cat, dog, the tree, the smashed ornaments | The split closes when only one room matters: the cat galloping across in front of the dog and settling to fake it. |
| 7c. the wreck | 7.5 +0 | D @ `corner`, aim 16.0, 0.8, 23.0, fov 64 | wide | robot, dog, cat, the tree | He comes in from the left and stops dead; the cat on the armchair and the dog in the wreckage are both in the frame he sees. |
| 7d. the lecture | 7.6 +0 | E @ `rug south` (moved from `sofa` during 7b-7c) | 15.6, 0.6, 23.6 | 70 | wide | robot, dog, cat | Low and wide: the wagging finger over the dog, and behind them the cat's slit eye, watching. |

### Scene 8

| shot | from | camera | technique | shows | why |
|---|---|---|---|---|---|
| 8a. she comes in | 8.2 +0 (when she reaches the arch) | D @ `corner`, aim 15.4, 0.9, 22.0, fov 74 | wide | robot, dog, cat, wife | Wider, so she comes in through the arch's side of the frame while the lecture goes on. |
| 8b. she reads the room | 8.3 +0 | D @ `corner`, pushing in 0.5 m, aim 15.8, 1.0, 23.0, fov 64 | wide, push-in | wife, robot, dog, cat, the tree | Her look from the dog to the bare high branches to the cat, with all of them in the frame. |
| 8c. the arm, the cat | 8.4 +0 | E @ `rug south`, aim 15.2, 0.7, 23.0, fov 74 | wide | wife, robot, dog, cat | Low and wide for her hand on his arm, the nod, and the cat's escape past her along the wall. |
| 8d. first slice | 8.12 +0 | D @ `corner`, aim 16.2, 0.6, 23.1, fov 56 | wide | wife, robot, dog | The reward and the pats, the three of them together by the tree, held to the end. |

## 8. The holds

Each hold is anchored to an event. `for` is movie seconds; `rate` is how
fast the story runs meanwhile (0 holds it still). `skip` jumps the story
forward at a cut.

| at | for | rate | cam | why |
|---|---|---|---|---|
| 1.5 +0 | 1.6 | 0.5 | | the dog out of the door: given time to read in the wide |
| 1.13 +0.4 | 1.0 | 0.5 | | the pat, the greeting's payoff |
| 1.21 +0 | 1.2 | 0.3 | push 0.06 | the first puff of steam, and the dog's worry |
| 1.23 end | 0.9 | 0 | | the bent blades |
| 1.29 end | 1.0 | 0 | | the open tree, after the spring |
| 1.33 +0 | 1.4 | 0.4 | push 0.06 | dazed under the stars |
| 1.36 +1.0 | | | | skip 0.9 (part of the run, at the cut to 1g... none: 1g is one shot, so the run plays whole) |
| 2.3 +0.4 | 1.2 | 0.5 | | the jam reads |
| 2.6 +0 | 1.3 | 0 | push 0.1 | the fuming, held, before the charge |
| 2.8 end | 0.8 | 0 | | flat on his back |
| 2.11 +0 | 1.6 | 0.3 | | the turn to the netting |
| 2.15 +0 | 0.6 | 0 | | the palm over his eye |
| 2.21 end | 0.8 | 0 | | trussed, one eye peeking |
| 2.22 +0 | 1.0 | 0.5 | | the dog's bolt starts at half speed, so it reads in the wide, then full speed through the door |
| 2.30 +1.5 | 1.2 | 0.5 | | the bundle sliding through the frame, the payoff |
| 2.31 +0 | 1.0 | 0.5 | push 0.2 | the heel kick |
| 3.1 +0 | 1.5 | 0.5 | | the room, held wide before he comes in |
| 3.8 +0 | 1.6 | 0.3 | | the cat's ear, his introduction |
| 3.13 +0 | 1.6 | 0.4 | | the trip over the dog and the box going over: we see both causes (optional, with the gag) |
| 3.16 +0 | 0.8 | 0.25 | | the dog's puzzled head tilt (optional, with the gag) |
| 4.3 end | 0.6 | 0 | | CLINK |
| 4.7 +0 | 2.0 | 0.5 | push 0.1 | "...magnetic.", sinking in |
| 4.9 +0.6 | 0.8 | 0 | | the three dropped into his hand |
| 4.11 end | 0.6 | 0 | | it stays |
| 5.1 end | | | | skip 2.0 (both panes jump: she is at the table already) |
| 5.5 +2.0 | | | | skip 3.0 (both panes jump: two more hung, she's at the oven) |
| 5.10 end | 1.0 | 0.35 | | the hook on his back |
| 5.13 +2.0 | | | | skip: to when he reaches the kitchen door (the hall walk, in no pane) |
| 6.4 +0 | 0.8 | 0.5 | | the first grunt and the steam venting: the bare-handed grab reads |
| 6.12 +0 | 1.0 | 0.5 | | the mitts handed over, calmly: the fix |
| 6.17 +0.4 | 1.2 | 0.4 | | the aimed drop onto the dog's ear |
| 6.19 end | 1.0 | 0 | push 0.05 | the treetop: who did it, who'll be blamed |
| 6.20 end | 0.6 | 0 | | the turkey down without a sound, his pleased look |
| 7.4 +0.6 | 1.0 | 0.5 | | the fake nap settling |
| 7.6 +0 | 1.0 | 0.5 | | his look: the nap taken at face value |
| 8.3 +0 | 1.2 | 0.5 | | her reading the room |
| 8.10 +0 | 0.8 | 0.5 | | the leap past her |
| 8.17 +0 | 2.5 | 0 | push 0.05 | the end, held (the breathing, the tail, the snow at the window keep it alive) |

(The 1.36 row is kept to record a decision: no skip in the run to the
door. The escapade is the point, and it plays in one shot.)

## 9. The director-only screenplay

Director's mode and the beat sheet show, for each beat, screenplay-style
direction. It is **generated from the events**: each event carries a `line`
(one present-tense sentence of direction, at most 25 words), and a beat is
a named run of events. The generator writes the scene heading from the
room or place its actors are in (`EXT. THE FRONT LAWN, SNOWING`, `INT. THE
LIVING ROOM`, `INT. THE KITCHEN / INT. THE LIVING ROOM, SPLIT SCREEN`), the
shot changes as `ON` lines, and the beat's events' lines in order. The text
below is what the generator should print; the events' `line` fields are
written to produce it.

**Scene 1. EXT. THE STREET AND THE FRONT LAWN, SNOWING**

*Home with the tree.* ON THE STREET, from the window across it. A red
pickup swings nose first into the driveway, a fir trussed tight in its bed.
Behind the front door a dog barks. The door opens; the WIFE lets the DOG
out, shivers at the snow, and shuts it. The HUSBAND, a robot, is already
out of the cab.

*Easy carry.* ACROSS THE LAWN. He slides the bundle out and shoulders it,
whistling, heading for the house. The dog trots to meet him. He stops
whistling, smiles, and drops the bundle where he stands.

*Hi, buddy.* CLOSE ON THE TWO. He crouches: "hi, buddy!" The dog's tail
goes. The dog trots off a few paces and sits to watch.

*The unwrapping.* He tugs at the netting; the knot holds. The dog tilts
his head. Scissors from the hatch in his chest: two snips, nothing. A puff
of steam. Three hard snips; the blades bend. Over his shoulder they go. A
stop; a look at the truck. He fetches the pruning shears. SNIP.

*Sprung.* The tree bursts open and bowls him back into the snow. The dog
jumps up, startled, and stays. Stars. He sits up and looks at the huge
tree, then at the house: the door is shut.

*Door open.* FROM THE WINDOW. He runs to the door, shoves it wide, and
runs straight back for the tree, leaving it open. The dog watches every
step.

**Scene 2. EXT. THE FRONT DOOR**

*The doorway.* He drags the tree head on at the door. The wide tiers jam
on the frame. Three shoves, each stopping dead. It springs back. Steam, a
stomp, a charge, a strain; it flings him flat.

*The penny drops.* He looks at the netting on the lawn, at the stuck tree.
A thought bubble: the open tree jams, the wrapped one slides through.
"Aha!" A slow palm over his face.

*Re-bagging.* He hauls the tree back from the door and wrestles the
netting on from the base. Almost: a thumbs-up. SPROING. The branches burst
out and the netting drops over him, cinched. That's enough for the dog: he
bolts in through the open door. Two stiff hops; over he goes like a log.

*The smart way.* He wriggles free, glares, and starts again from the tip.
The branches fold flat as the netting slides down. A knot. A suspicious
glance: it holds.

*In with ease.* He shoulders it, whistling; it slides through the door. He
heels the door shut behind him.

**Scene 3. INT. THE LIVING ROOM**

*Inside.* The room, still: the dog uneasy on his rug, a grey cat asleep on
the armchair, an empty corner. The husband backs in with the bundle,
whistling, and stops to give the dog a scratch. The dog dozes off, tail
thumping. Snip: the tree springs open, and this time he hops clear. The
cat's ear twitches.

*Standing it up.* He stands the tree up in its stand. The dog pads over
and settles right behind him. He backs away admiring the tree, trips over
the dog, and the ornament box goes over; one ornament rolls to the dog's
paws. He turns: a stern finger, "tsk tsk!" The dog tilts his head,
puzzled, and slinks back to his rug. Behind him the tree leans at the
dog, who scoots. "!" He pushes it back; it leans again.

*The books.* Two books from the side table, right beside the sleeping cat.
One under the stand's foot: upright. It leans the other way. A palm. The
second book: it holds. He tiptoes away.

*Decorating.* Ornaments, quickly: crouched for the low ones, on tiptoe for
the high. The dog follows each one like a ball.

**Scene 4. INT. THE LIVING ROOM**

*Magnetic.* CLOSE ON A RED ORNAMENT as he leans in: it trembles and leans
toward him. SNAP: CLINK, onto his chest. A purple one onto his head; a blue
one onto his belly. A long look down. "...magnetic."

*The fix.* He cups a hand under them and slides the dial on his forearm
down: the three drop into his palm. He hangs an orange one right beside
him, hand close. It stays. Thumbs up.

**Scene 5. INT. THE KITCHEN / INT. THE LIVING ROOM, SPLIT SCREEN**

*The long re-hang.* LEFT, THE KITCHEN: the wife takes a dish from the
fridge and sets it on the table. RIGHT, THE LIVING ROOM: he re-hangs the
three, looks into the box, and sighs: more. One after another, slower.

*The call.* LEFT: she checks the oven; steam from the vent. "Dear! The
turkey!" RIGHT: his head comes up. He backs out from under the branches in
a hurry, and the pink ornament's hook catches the bolt on his back. He
doesn't notice. The box goes on the side table; the cat's eye opens a
slit. He goes out left, and comes in at the right of the kitchen.

**Scene 6. INT. THE KITCHEN / INT. THE LIVING ROOM, SPLIT SCREEN**

*The hot, heavy turkey.* LEFT: she opens the oven, BANG, and steps back.
He grabs the roasting pan bare-handed and heaves: "HNNG!" Steam vents
from his head; his hands sizzle: "OW!" RIGHT, at the bang: the cat wakes
and stretches. The dog sniffs toward the kitchen.

*The mischief.* RIGHT: on the first grunt the cat is up the tree, and an
ornament smashes. Another on the "OW!", two more on the next grunt. The
dog whines toward the kitchen; nobody comes. LEFT: calmly, she hands him
the oven mitts. He lifts the turkey out, steady.

*The aim.* LEFT: he carries it to the counter with exaggerated care, tiny
steps, eyes on the pan. She shuts the oven: BANG. RIGHT: in the same
instant the cat looks straight down at the dog and nudges the last
ornament off. It lands hooked on the dog's ear. The cat climbs to the
treetop, pleased. LEFT: the turkey goes down on the counter without a
sound; he beams. She takes up the carving knife.

**Scene 7. INT. THE LIVING ROOM**

*The fake nap.* He leaves the kitchen whistling, clank, clank. The cat's
ears go up; he's down the tree, across the floor in front of the dog, and
curled on the armchair, eyes shut, the tip of his tail curling.

*The wreck.* He comes in and stops dead: the dog, the shards, the ornament
on the dog's ear. Steam. A glance at the sleeping cat. The cat's slit eye
watches him.

*The lecture.* He turns on the dog, finger wagging: "BAD dog! The
ORNAMENTS!" The dog's ears and tail droop.

**Scene 8. INT. THE LIVING ROOM**

*She knows.* The wife comes in with a plate, the first slice on it. She
takes it in: the dog, the bare high branches, the cat's open slit of an
eye. She takes her husband's arm. He turns. She nods at the cat.

*The cat bolts.* She goes for the armchair. The cat's eye snaps open; he's
off the chair past her hands, along the wall, and out through the arch.
Hands on her hips, she lets him go.

*First slice.* She unhooks the ornament from the dog's ear and gives him
the slice, and pets him; his tail goes wild. Her husband crouches, sheepish,
and pats him too; the dog licks his hand. The three of them by the tree.

## 10. Where v2 departs from the old card, and why

| # | the old card | v2 | why |
|---|---|---|---|
| 1 | The opening narrows the lens on the front door, so he drops out of frame while the dog is let out. | The wide holds the truck and the door together, narrowing only as far as both stay in. | A scene opens wide and holds; the dog let out and him getting out belong in one frame. |
| 2 | The tailgate shot leaves the dog out of frame. | The carry is shot from the pavement with the dog in it. | The story is the characters together. |
| 3 | Scene 1 cuts in close for the tool stash, the dog's reaction and the scissors (eleven shots). | Seven shots: two-shots and wides from one side of the line; the window's long lens takes the walk to the truck and the door escapade. | Fewer cuts, everyone in frame, the dog always the witness. |
| 4 | The run to the door is cut with skips. | One wide from the window holds the whole escapade. | The dog watching the whole of it is the point. |
| 5 | Indoors uses close-ups of the cat's ear, the wedge, the dial panel, the cat's eye and the dog's ear. | The living room is all wides with the robot, the dog and the cat in frame; the one close-up is the first ornament's pull. | The living-room stretch keeps all three in frame. |
| 6 | Books from the bookshelf on the east wall. | Books from the side table beside the sleeping cat. | Keeps everyone in frame, and gives the cat a beat (an ear flick) before his scene. |
| 6a | His heel knocks the box while the dog rests on his rug, and he blames the dog: the dog is wholly innocent. | The dog, loyal and oblivious, settles right behind him; he trips over the dog and the box goes over; he blames the dog alone (a stern finger; the dog puzzled). Marked optional. | More plausible: partly the dog's fault, partly his haste; his crossness is fair, his overreaction isn't. It isn't central, so it can be cut. |
| 7 | He peels the ornaments off, then a tight insert of the dial panel. | He cups his hand under them and turns the dial; they drop into his palm. | The fix reads in the wide, and the drop is the proof that the magnetism is off. |
| 8 | The split opens after the call, through a doll's-house cutaway; then box in a box, then the box closes. | The split opens at the re-hang and holds both rooms through the mischief; no cutaway, no box in a box. | The kitchen shows how long the re-hang takes; the split is used only where the viewer is omniscient; the cutaway was a camera no crew could hold. |
| 9 | The cat breaks the ornaments in a quiet house, and nobody hears. | Every swipe is timed to a kitchen noise (the oven's bang, his grunts and yelp, the oven shut again). | Cunning, and it fixes a hole in the story logic; the split shows the cause and the swipe together. |
| 10 | The pink ornament hooks on his back as he squeezes out after the last ornament. | It hooks on as he backs out in a hurry at her call. | His haste causes it. |
| 11 | She calls him with no reason given; in the kitchen he heaves, a foot up on the oven, CLANG, his eye fogged and wiped. | She sees the oven steaming and asks for help because the pan is too heavy for her; he grabs it bare-handed and strains, steam venting; she calmly hands him the mitts; he carries it with exaggerated care. | The director's version: every choice has a trait reason, her sensible fix solves his hasty goof, and the quiet careful carry is where the cat waits for the next bang. |
| 12 | Scenes 5 and 6 were unbuilt placeholders, ending in a family photo. | The ending as above, with the cat fled to the hall and the turkey unattended as a hook. | The director's ending; the photo is dropped (see the open questions). |
| 13 | The front door is driven by four timing keys. | The door is a machine; only an actor at it moves it, and a path through it needs it open. | Doors don't move themselves. |
| 14 | Timing in hand-tuned tables (CARD.scene1, CARD.indoors) and holds at written seconds. | Events with laws; holds and shots anchored to events. | The code is the script, and it can't drift from it. |

## 11. Open questions (each with a lean)

1. **The family photo.** The old placeholder ended on a photo. Lean: leave
   it out of v2; the end hold (8.17) is the last frame, and the stinger
   comes after.
2. **The pink ornament.** It stays on his back to the end. Lean: keep it,
   unremarked, as a small joke for anyone who notices; she doesn't remove
   it (that would step on the dog's reward).
3. **Mood on the call.** `frustrated -> hasty` is allowed only as an
   interruption by another actor. Lean: keep that one exception rather
   than add a fifth mood.
4. **The wide establishing shots are small.** From the window the dog is
   about 20 pixels tall at a 960-pixel frame before the lens narrows.
   Lean: accept it for the first 2 seconds, since the lens narrows while
   the dog comes out.
5. **The hall walk.** It is a skip between the panes, with no shot of the
   hall. Lean: keep it; the screen direction carries it.
