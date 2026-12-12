# The machines

This doc designs every state machine the card needs for its final story.
The machines are built so that the story's facts, above all the twelve
ornaments' journeys and counts, follow from them and can't come out
wrong. It is a design only: the code in `story/machines.js` still holds
an older story, and a later lane rewrites it from this doc.

**Sources.** [characters.md](characters.md) is the story and has
authority over everything here. [roles.md](roles.md) gives the roles; its
"actors" and "set and props" sections say that characters and props are
state machines, and set and props 3 gives the closed list of objects in
three kinds, and the strength rules, that section 1 builds on. The mechanism is `engine/machines.js` (machines as data:
states, moves, guards, `by`, `final`) and `engine/events.js` (events move
machines; `stateAt`; door crossings), with the checks in
`supervisor/check.mjs` ("moves" and "problems").

**Citations.** Every move cites the beat in characters.md that makes it:

| tag | where in characters.md |
|---|---|
| R1 to R7 | the robot's mishaps, 1 to 7 |
| R-mood, R-face | the robot's "Mood sets his tempo" and "His face" |
| R-count | "The ornaments, counted" |
| W-where, W1 to W6 | the wife's "Where she is", and her beats 1 to 6 |
| D1 to D5, D-look | the dog's beats 1 to 5, and "What he looks at" |
| C-who, C1 to C6 | the cat's "Who he is", and his beats 1 to 6 |
| F | "The final image" |

Anything characters.md doesn't settle is marked **proposal** (a rule
this doc chooses, smallest first) or sent to the open questions at the end.

## 1. The inventory: every object, in one of three kinds

The card has a closed set of objects (roles.md, set and props 3). Each
one is exactly one of these three kinds, and nothing appears on screen
that isn't on this list.

1. **Actors** move of their own will. There are four: the robot, the
   wife, the dog and the cat. Each has several machines (place, what it
   is doing, and so on).
2. **Fixtures** never move. They are places, not machines.
3. **Props** are everything else that moves. Only a character moves a
   prop, and every prop move names the character whose act causes it.
   That includes the moves physics carries on: the tree springs open
   after his snip, the ornaments roll after the cat knocks them, and they
   zap to him because of his shuffling.

### Actors

| actor | machines (section 3) |
|---|---|
| the robot | robot place, robot body, robot mood, robot face, static charge, robot belief |
| the wife | wife place, wife doing, wife suspicion |
| the dog | dog place, dog doing |
| the cat | cat place, cat doing |

The static charge is a machine of the robot, not an object. It is his
own state, like his mood (R4: it builds from his shuffling).

### Fixtures

| fixture | role in the story |
|---|---|
| the street and the lawn | the truck arrives here, and the tree is unwrapped on the lawn (R1, R2) |
| the house front, with its string of lights | roles.md, set and props 7 |
| the snow | set dressing; she shuts the door because it's snowing (W1) |
| the hall | the way between the front door, the living room and the kitchen |
| the living room, with its rug | where he shuffles and builds the charge (R4) |
| the front window's sill | the cat's first place (C1) |
| the armchair | the cat's place from C2 on; it stands a real distance from the tree (C-who) |
| the bookshelf | where the books start (R3) |
| the tree stand, in the living-room corner | she set it up before the card starts (R3); it never moves |
| the kitchen, its counter (with "the end of the counter"), the oven's body and the refrigerator's body | W2, R6 |
| the bone's little jar, on the counter | W2; the jar never moves, and whether it holds the bone is a fact about the bone |

**Furniture** is the armchair, the bookshelf, the stand and the side
table. Only the robot is strong enough to move furniture, and he does it
once: he carries the side table (R5). So the side table is a prop, and
every other piece of furniture is a fixture.

The cameraman is not an object. He is felt only as the frame's shake at
the first sproing (R1), which belongs to the camera crew. Steam (from his
vent, from the oven), lettering and the thought bubble are effects and
drawing, not objects.

### Props

| prop | machine(s) | who may move it |
|---|---|---|
| the truck | truck | the robot (he drives it in) |
| the tree | tree | the robot |
| the bag | bag | the robot |
| the rope | rope | the robot |
| the scissors | scissors | the robot |
| the front door | front door | the wife, the robot |
| the oven door | oven door | the wife |
| the fridge door | fridge door | the wife |
| the ornament box | ornament box | the robot |
| the side table | side table | the robot (the only furniture that moves) |
| the books (each one) | book 1 ... book n | the robot |
| the star | star | the robot |
| the twelve ornaments (each one) | one machine each | the robot; the cat (he dislodges the seven high ones with his paws); the wife (the pink one only) |
| the oven mitts | mitts | the wife, the robot (move by move, see 4.9) |
| the turkey in its pan | turkey | the robot |
| the cat's food | cat's food | the wife |
| the dog's bone | bone | the wife |
| the pine needle | pine needle | the cat |

**Hinged things.** A door swings on fixed hinges, but it is a prop moved
by a character: the front door, the oven door and the fridge door each
change state only by a character's act.

**Strength, as who may move what.** The right-hand column is the
strength rule (roles.md, set and props 3: "Strength decides who can move
what, and it has limits"). He lifts and carries the tree with ease (R1), so the tree
is his. He can't push the opened tree through the door: that's the
doorway, not his muscle, so the tree's "open at the door" state simply
has no move inside (4.2). She can't lift the turkey, which is why she
calls him (R6), so the wife is not among the turkey's movers. The cat is
strong enough to dislodge ornaments with his paws (roles.md, set and
props 3), so he is a mover of the ornaments he knocks: each move from
`hung high` through `knocked off` to `at the dog's paws` is his (C3). He
carries only the pine needle, and only because his strike puts it on his
paw (C3, C5).

**The dog moves nothing.** He is the viewer's stand-in and, like the
viewer, has no agency: "he never moves a prop or changes what happens"
(characters.md, the dog's "Who he is"). So the dog is in no prop's mover
list, and his own place and doing (3.10, 3.11) are his only machines.
When he gets his bone, that is her move of the bone, not his (4.14). When
the knocked ornaments roll to his paws, that is the cat's move (6.3).
`Machines.build` can hold this as a rule: no prop's movers name the dog
(G2).

The pink ornament is the one prop two characters hang: he hangs it in
the first pass (R4) and she hangs it at the end (W6). The doors and the
mitts are the other props moved by two characters.

## 2. How the machines are written

This section gives the notation the rest of the doc uses.

- **A machine** is as in `engine/machines.js`: `states`, `initial`,
  `moves` and guards. A state with no move out is **absorbing**. Marking
  it `final` says the machine must end the card in it (see gap G3).
- **Movers.** Every prop move names its movers, written `[robot]` after
  the move. Where one mover covers a whole machine, the table says so
  once.
- **Guards.** `when M: s` is today's guard form: another machine's state
  at the move's moment. The doc also uses four guard forms the mechanism
  doesn't have yet (section 9):
  - `when M: a | b` (one of several states; gap G4);
  - `all G: S`, `none G: S` and `any G: S` (a quantifier over a group of
    machines G and a set of states S; gap G1);
  - `on M: a -> b` (the move must sit on the same event as that other
    move; gap G5);
  - `by: [actor]` on a single move (gap G2).
- **Groups.** `ornaments` is the twelve ornament machines; `first pass`
  is the eight a template (6.2) lets him hang before the static; `books`
  is the books.
- **State sets** (for queries and quantifiers) are named once, in 7.1.

## 3. The actors' machines

### 3.1 robot place

| state | region |
|---|---|
| `in the cab` (initial) | the truck's cab |
| `outdoors` | the lawn and the street |
| `in the hall` | hall |
| `in the living room` | living room |
| `in the kitchen` | kitchen |

| move | guard | cite |
|---|---|---|
| in the cab -> outdoors | | R1 (he carries the tree off the truck; see Q1 on the truck) |
| outdoors -> in the hall | `when front door: open for the tree` | R2 (carries the tree through the door) |
| in the hall <-> in the living room | | R2, R3, R6, R7 |
| in the hall -> in the kitchen | | R6 (the walk toward the kitchen) |
| in the kitchen -> in the hall | `when cat place: armchair` | R6, C3 (the cat is back "before he can be caught") |

There is no move back outdoors: once he is in, he stays in (R2 to F).
The guard on leaving the kitchen is what makes "back on the armchair
before he can be caught" true by construction.

```dot
digraph robot_place {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  cab [label="in the cab"]; out [label="outdoors"]; hall [label="in the hall"];
  lr [label="in the living room"]; k [label="in the kitchen"];
  cab -> out;
  out -> hall [label="door open for tree"];
  hall -> lr; lr -> hall;
  hall -> k;
  k -> hall [label="cat on armchair"];
}
```

### 3.2 robot body

| state | cite |
|---|---|
| `standing` (initial) | |
| `thrown back` | R1: the sproing throws him backward into the cameraman |
| `entwined in the bag` | R2: the bag lands on him |
| `crouched` | R3 (the books go in at the stand's foot), R7 (he pets the dog lying down); proposal |

Moves: `standing -> thrown back -> standing` (R1); `standing -> entwined
in the bag -> standing` (R2, he wriggles free); `standing <-> crouched`.
characters.md says he is thrown backward, not that he falls, so there is
no lying state (Q6).

### 3.3 robot mood

Only the three moods of R-mood: `hasty` (initial), `frustrated`,
`resourceful`. They cycle, as R-mood says, "from hasty to frustrated to
resourceful, and back to hasty":

| move | guard | cite |
|---|---|---|
| hasty -> frustrated | today's rule "at a setback to him" | R-mood: "Frustration comes only after a setback." |
| frustrated -> resourceful | | R-mood |
| resourceful -> hasty | | R-mood |

The machine moves only on his own events (`by: [robot]`, as today). His
acceptance and his big smile are face events, not moods (R-face, R7).

```dot
digraph robot_mood {
  node [shape=ellipse, fontsize=11]; edge [fontsize=10];
  hasty -> frustrated [label="at a setback"];
  frustrated -> resourceful [label="an aha"];
  resourceful -> hasty;
}
```

**A mood path through the story (proposal).** characters.md names some
moods outright and leaves others between them. The strict cycle forces
the ones marked *forced*:

| beat | mood | source |
|---|---|---|
| R1, the tug | hasty | R-mood, the start |
| R1, the tug fails | frustrated | a setback |
| R1, the scissors from his hatch | resourceful | his tool stash; *forced* |
| R1, the snips | hasty, then frustrated as two snips fail | "his frustration builds" |
| R1, the third snip cuts | resourceful | *forced* (see Q2) |
| R2, opening the door to push it through | hasty | "expecting simply to push" |
| R2, the jam | frustrated | a setback |
| R2, looking at the bag and rope | resourceful | "his first revelation" |
| R2, the careless re-bag | hasty | "carelessly" |
| R2, the second sproing | frustrated | a setback |
| R2, the careful re-bag, the carry | resourceful | "carefully" |
| R3, the bow | resourceful | "He has figured it out now" |
| R3, into the stand | hasty | *forced* if the lean is a setback |
| R3, it leans | frustrated | a setback |
| R3, the books | resourceful | |
| R4, the shuffling | hasty | "in his haste" |
| R4, the zap | frustrated | a setback |
| R5, the revelation and the re-hang | resourceful | "He finally understands"; "stops rushing" |
| R6, the bare-handed grab | hasty | "He hastily grabs" |
| R7, the knocked ornaments | frustrated | "a frustrated sigh" |
| R7, the realisation | resourceful | proposal; it ends the card in resourceful |

The hiss at the hot pan is not frustration: R6 contrasts its "quick,
sharp hiss" with frustration's slow puff, so the mood stays hasty there.

### 3.4 robot face

States: `neutral` (initial), `frustrated`, `mild smile`, `big smile`.
Moves: `neutral <-> frustrated` (setbacks), `neutral <-> mild smile` (a
revelation), and `neutral -> big smile` and `frustrated -> big smile`.
`big smile` is absorbing and final, so "his one big smile at the very
end" (R-face, R7) can happen only once, by construction.

### 3.5 static charge (the robot's)

| state | meaning |
|---|---|
| `none` (initial) | no charge |
| `building` | his shuffling across the rug charges him (R4) |
| `charged` | it shows: the first ornament drifts (R4) |
| `clinging` | the zap has happened; the ornaments cling to him until peeled (R4) |
| `spent` (final, absorbing) | "After this there are no more static gags" (R4) |

| move | mover | guard | cite |
|---|---|---|---|
| none -> building | robot (his first shuffle) | `when ornament box: across the room` | R4 |
| building -> charged | robot | `all first pass: hung, first pass` | R4: "When he has eight up, the static kicks in" |
| charged -> clinging | robot (the zap) | | R4 |
| clinging -> spent | robot (his last peel) | `none ornaments: on his body \| hung, first pass` and `when star: on his antenna` | R4 |

The charge has no move back toward `charged`, so no static effect can
follow the peel. The first eight hangs need `building` (6.3), so a ninth
can't go up in the first pass once the charge has kicked in.

When the charge ends is a choice (Q3). This design ends it with his last
peel, because each ornament snaps off "with a little resistance", which
is the static still holding.

```dot
digraph static_charge {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  none -> building [label="first shuffle"];
  building -> charged [label="all first pass up"];
  charged -> clinging [label="the zap"];
  clinging -> spent [label="his last peel"];
}
```

### 3.6 robot belief (what he thinks knocked the ornaments)

`unaware` (initial) -> `blames the dog` -> `knows it was the cat` (final,
absorbing).

| move | guard | cite |
|---|---|---|
| unaware -> blames the dog | `when robot place: in the living room` and `any ornaments: at the dog's paws` | R7: he walks in, imagines the dog knocking the tree, lectures him |
| blames the dog -> knows it was the cat | `when cat doing: bolting` | R7: "sees the cat bolt: his look, then his realisation" |

This is roles.md's "each character knows only what they could know"
(script supervisor 3) as a machine: he can't blame anyone before he has
seen the ornaments, and he can't know until he has seen the cat bolt.

### 3.7 wife place

`in the hall` (initial; at the front door) -> `in the kitchen` -> `in the
hall` -> `in the living room` (final). W-where: she lets the dog out,
walks to the kitchen off camera, and stays there until she walks to the
living room near the end.

The move `in the kitchen -> in the hall` has the guard `when bone: in her
hand` (W4: she follows "once she has picked up the dog's bone").

### 3.8 wife doing

A chain with no shortcuts, since each beat follows the last (W1 to W6):

`at the door` (initial, W1) -> `cooking` (W2: the cooking, the oven
check, the pets' meals) -> `calling him` (W3) -> `helping with the turkey`
(W3, W4: she hands him the mitts) -> `following him` (W4) -> `stopping
the lecture` (W5) -> `rewarding the dog` (W6) -> `hanging the pink one`
(W6, final).

Her glance at the clings and her eyes on the clue are head-layer events,
not states.

### 3.9 wife suspicion

`none` (initial) -> `suspects the cat` -> `sure` (final).

| move | guard | cite |
|---|---|---|
| none -> suspects the cat | `any ornaments: knocked off` (she hears the first cling) | W4: "she already suspects the cat" |
| suspects the cat -> sure | `none ornaments: hung high` and `when pine needle: on the cat's paw` and `when wife place: in the living room` | W5: from the bare high branches to the needle |

The second guard is the clue itself, read from the states: the high
branches are bare and the needle is on the paw.

### 3.10 dog place

| state | region |
|---|---|
| `in the hall` (initial) | hall |
| `outdoors` | the lawn |
| `in the living room` | living room |
| `near the tree` (final) | a place box by the tree, proposal |

| move | guard | cite |
|---|---|---|
| in the hall -> outdoors | `when front door: open for the dog` | W1, D1 |
| outdoors -> in the hall | `when front door: open for the tree`, `when dog doing: fleeing` | D1: he runs back inside through the open front door |
| in the hall -> in the living room -> near the tree | | D2 |

`near the tree` has no move out: he lies there from D2 to F, and the
knocked ornaments stay at his paws (F). His small shifts and his scoot
back (D-look, D4) stay inside that place box.

### 3.11 dog doing

`watching the lawn` (initial, D1) -> `startled` -> `fleeing` (D1) ->
`lying, watching` (D2) <-> `sniffing toward the kitchen` (D3) ->
`flinching` (D4) -> `stunned` (D4) -> `lectured` (D5) -> `rewarded` (D5,
final).

- `watching the lawn -> startled` has the guard `when bag: on him` (D1:
  the second sproing, "when the robot gets entwined", not the first).
- `fleeing` is reached only from `startled` (D1: "A visible startle
  always comes before he flees"), as today's flight rule does.
- `lying, watching | sniffing -> flinching` has the guard `any ornaments:
  knocked off` (D4: "At the first ornament he flinches").

### 3.12 cat place

| state | region |
|---|---|
| `on the sill` (initial) | the front window's sill (C1) |
| `floor` | the living room |
| `armchair` | the armchair (C2) |
| `in the tree` | the tree |
| `in the hall` (final) | hall (C5: "out past her toward the hall") |

| move | guard | cite |
|---|---|---|
| on the sill -> floor -> armchair | `when tree: carried in` on the first step (proposal: "almost as soon as the tree comes into the house") | C2 |
| armchair -> floor -> in the tree | `when robot place: in the kitchen` and `when tree: in the stand, propped` | C3, C-who; the books hold it steady |
| in the tree -> floor -> armchair | `none ornaments: hung high` on leaving the tree | C3: he knocks all seven high ones, then goes back |
| armchair -> floor -> in the hall | `when cat doing: bolting` | C5 |

`in the tree` is reachable only while the robot is in the kitchen. The
robot leaves the kitchen only when the cat is on the armchair (3.1).
Together these make C-who true by construction: whenever the cat is in
the robot's view, he is away from the tree.

```dot
digraph cat_place {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  sill [label="on the sill"]; floor; arm [label="armchair"];
  tree [label="in the tree"]; hall [label="in the hall"];
  sill -> floor [label="tree carried in"];
  floor -> arm; arm -> floor;
  floor -> tree [label="robot in kitchen"];
  tree -> floor [label="none hung high"];
  floor -> hall [label="bolting"];
}
```

### 3.13 cat doing

`watching` (initial; C1, C2) -> `striking` (C3) -> `innocent pose` (C3,
C4) -> `caught` (C5) -> `bolting` (C5) -> `gone` (C6, final).

There is no sleeping state, so he never sleeps or fakes sleep (C-who),
by construction. `caught -> bolting` has the guard `when wife suspicion:
sure` (C5: "The cat sees that she knows, and bolts"). Q5 asks whether
`caught` serves as the startle that roles.md's actors principle 3 puts
before any flight.

## 4. The props' machines (other than the ornaments)

### 4.1 truck

`arriving` (initial) -> `parked` (final) [robot]. This holds only if
v1's arrival is kept (Q1). characters.md says only that he carries the
tree off the truck (R1).

### 4.2 tree

All of the tree's moves are the robot's [robot] (strength, section 1).
The states pair the tree's form with where it is, so each state happens
once and no move can repeat a beat.

| state | cite |
|---|---|
| `in the truck` (initial) | R1 |
| `carried off the truck` | R1, "without effort" |
| `on the lawn, bagged` | R1 |
| `open on the lawn` | R1, the first sproing |
| `open at the door` | R2: dragged to the door; it's wider than the door |
| `loosely re-bagged` | R2: "re-bags the tree carelessly" |
| `bagged with a bow` | R2: re-bagged carefully, the rope tied |
| `carried in` | R2: through the door; he heels it shut |
| `open in the living room` | R3: one pull on his bow |
| `in the stand, leaning` | R3 |
| `in the stand, propped` (final, absorbing) | R3 |

| move | guard | cite |
|---|---|---|
| in the truck -> carried off the truck -> on the lawn, bagged | | R1 |
| on the lawn, bagged -> open on the lawn | `on rope: around the bag -> on the lawn, short` | R1: the third snip |
| open on the lawn -> open at the door | `when front door: open for the tree` | R2 |
| open at the door -> loosely re-bagged | | R2 |
| loosely re-bagged -> open at the door | `on bag: loosely around the tree -> on him` | R2: the second sproing |
| open at the door -> bagged with a bow | `on rope: in his hands -> tied in a bow` | R2 |
| bagged with a bow -> carried in | | R2 |
| carried in -> open in the living room | `when robot place: in the living room`; `on rope: tied in a bow -> on the living-room floor` | R3 |
| open in the living room -> in the stand, leaning | | R3 |
| in the stand, leaning -> in the stand, propped | `all books: propping the tree` | R3 |

**The doorway by construction.** `open at the door` has no move inside.
Only `carried in` crosses the door, and only the tree tied with his bow
reaches it.

```dot
digraph tree_lawn {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  truck [label="in the truck"]; carried [label="carried off\nthe truck"];
  lawn [label="on the lawn,\nbagged"]; open [label="open on the lawn"];
  door [label="open at the door"];
  truck -> carried -> lawn;
  lawn -> open [label="third snip"];
  open -> door [label="dragged"];
}
```

```dot
digraph tree_doorway {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  door [label="open at the door"]; loose [label="loosely re-bagged"];
  bow [label="bagged with a bow"]; inn [label="carried in"];
  door -> loose [label="careless"];
  loose -> door [label="second sproing"];
  door -> bow [label="careful"];
  bow -> inn [label="through the door"];
}
```

```dot
digraph tree_indoors {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  inn [label="carried in"]; open [label="open in the\nliving room"];
  lean [label="in the stand,\nleaning"]; prop [label="in the stand,\npropped"];
  inn -> open [label="pull on the bow"];
  open -> lean;
  lean -> prop [label="all books propping"];
}
```

Which side it leans toward is a fact the books need ("from the side it
leans toward", R3). It isn't a state: set and props fix the side once in
the floor plan (G6).

### 4.3 bag [robot]

| move | guard | cite |
|---|---|---|
| around the tree (initial) -> on the lawn | `on tree: on the lawn, bagged -> open on the lawn` | R1: the bag pops off onto the ground |
| on the lawn -> in his hands | | R2 |
| in his hands -> loosely around the tree | `when robot mood: hasty` (proposal) | R2: carelessly |
| loosely around the tree -> on him | | R2: it lands on him |
| on him -> on the lawn | | R2: he wriggles free |
| in his hands -> under the bow | `when robot mood: resourceful` (proposal) | R2: carefully |
| under the bow -> on the living-room floor (final) | `on rope: tied in a bow -> on the living-room floor` | R3: out of shot; it stays there |

```dot
digraph bag {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  around [label="around the tree"]; lawn [label="on the lawn"];
  hands [label="in his hands"]; loose [label="loosely around"];
  him [label="on him"]; bow [label="under the bow"];
  floor [label="on the floor\n(living room)"];
  around -> lawn [label="first sproing"];
  lawn -> hands;
  hands -> loose [label="hasty"];
  loose -> him [label="second sproing"];
  him -> lawn [label="wriggles free"];
  hands -> bow [label="resourceful"];
  bow -> floor [label="pull on the bow"];
}
```

### 4.4 rope [robot], with its shorter length and the bow

`around the bag` (initial) -> `on the lawn, short` (R1: the third snip;
it lies on the ground) -> `in his hands` (R2) -> `tied in a bow` (R2:
"shorter now, but it still ties") -> `on the living-room floor` (R3,
final, absorbing).

**The length needs no payload.** The rope is full length only in its
initial state, and no move leads back there. So "shorter now" holds in
every state after the snip, by construction. The bow is a state of the
rope, not a machine of its own. Pulling the bow moves the rope, the bag
and the tree on one event (the `on` guards above).

The two failed snips are attempts at the problem "the rope won't come
off" (R1). They move no machine.

### 4.5 scissors [robot]

`in the hatch` (initial; R1, his chest hatch, his tool stash) -> `in his
hand` -> `on the lawn` (final, absorbing; R1: "he drops them on the
lawn, where they stay").

### 4.6 front door [wife, robot]

The front door's states are named for why it is open or shut. Each state
happens once, so "the door stays open for the rest of the scene" (R2) is
a fact of the machine:

`shut` (initial) -> `open for the dog` [wife] (W1) -> `shut against the
snow` [wife] (W1) -> `open for the tree` [robot] (R2) -> `shut behind
him` [robot] (R2, heeled shut with his arms full; final, absorbing).

The crossings name the open state they need: the dog goes out on `open
for the dog` (3.10), and the robot and the fleeing dog come in on `open
for the tree` (3.1, 3.10). Today's door code knows only "open" and
"shut"; gap G7 maps these names onto those two.

```dot
digraph front_door {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  s0 [label="shut"]; o1 [label="open for the dog"];
  s1 [label="shut against\nthe snow"]; o2 [label="open for the tree"];
  s2 [label="shut behind him"];
  s0 -> o1 [label="wife"]; o1 -> s1 [label="wife"];
  s1 -> o2 [label="robot"]; o2 -> s2 [label="robot heels it"];
}
```

### 4.7 ornament box [robot]

`across the room` (initial; R4: "sits across the room, and he never
moves it closer") -> `in his arms` -> `on the side table` (final,
absorbing; R5: "From then on the box sits next to the tree").

| move | guard | cite |
|---|---|---|
| across the room -> in his arms | `when side table: next to the tree` and `when static charge: spent` | R5: he carries the table over, then puts the box on it |
| in his arms -> on the side table | | R5 |

Its contents are not a state of the box. "Full" and "empty" are queries
over the ornaments (7.1), so they live in one place.

### 4.8 side table [robot]

`beside the armchair` (initial) -> `in his arms` -> `next to the tree`
(final, absorbing). The first move has the guard `when robot mood:
resourceful` (R5: the revelation). It is the only furniture that moves,
and it moves once.

### 4.9 mitts, with movers move by move

| move | mover | guard | cite |
|---|---|---|---|
| by the oven (initial; proposal, v1's place) -> in her hands | wife | | W3 |
| in her hands -> on his hands | wife (she hands them over; he puts them on) | | W3, R6 |
| on his hands -> on the counter (final, absorbing) | robot | `when turkey: on the counter` | R6: he leaves them there |

### 4.10 turkey, in its pan [robot]

The turkey and its pan are one machine: it is the hot pan he grabs.

`in the oven` (initial; proposal, Q7) -> `in his mitts` -> `on the
counter` (final, absorbing; R6: "The turkey stays in the kitchen; nobody
carves it on screen").

`in the oven -> in his mitts` has the guards `when mitts: on his hands`
and `when oven door: open`. The bare-handed grab is a failed attempt at
"the pan is hot" and moves no machine. The wife is not a mover: it's too
heavy for her (R6).

### 4.11 oven door [wife]

`shut` (initial) -> `open` (final). She opens it for the lift (proposal,
Q7). Her earlier oven check (W2) needs no state of its own: the oven is
"steaming", which is an effect.

### 4.12 fridge door [wife]

`shut` (initial) <-> `open`, final `shut`. `cat's food: in the
refrigerator -> in her hands` has the guard `when fridge door: open`
(W2).

### 4.13 cat's food [wife]

`in the refrigerator` (initial) -> `in her hands` (W2: she preps it) ->
`at the end of the counter` (final, absorbing; W2, W4, C6). There is no
move out, so "no dinner for him" holds by construction.

### 4.14 bone [wife]

`in the jar` (initial) -> `in her hand` (W2) -> `at the end of the
counter` (W2) -> `in her hand` (W4) -> `with the dog` (final, absorbing;
W6, D5, F). The jar is a fixture: "the jar holds the bone" is the same
fact as "the bone is in the jar".

### 4.15 pine needle [cat]

`on the tree` (initial) -> `on the cat's paw` (final, absorbing), with
the guard `when cat place: in the tree` (C3, C5). The move is the cat's,
on his strike. Nothing else in the card can put it on his paw. It goes
with him when he flees, because a thing on his paw is wherever he is.

### 4.16 star [robot]

`on top of the ornaments` (initial; R4, in the box) -> `in his hand` ->
`on the treetop` (R4) -> `on his antenna` (final, absorbing).

`on the treetop -> on his antenna` has the guard `on static charge:
charged -> clinging` (R4: it goes with the zap). Its mover is the robot,
because his charge causes it. There is no move off the antenna, so "the
star stays on his antenna for the rest of the card" and "the top stays
bare" (R4, F) hold by construction.

### 4.17 books, each its own machine [robot]

`on the shelf` (initial) -> `in his hands` -> `propping the tree` (final,
absorbing). `in his hands -> propping the tree` has the guard `when tree:
in the stand, leaning` (R3). characters.md doesn't say how many books
there are (Q8).

### 4.18 Props with no machine of their own

| thing | why it has no machine |
|---|---|
| the stand | a fixture (section 1); "holding the tree" is the tree's state |
| the jar | a fixture; "holding the bone" is the bone's state |
| the box's contents | a query over the ornaments (7.1) |

## 5. Cross-machine guards, at a glance

This diagram covers the static and the re-hang. An arrow means "the
guard on the head's move reads the tail".

```dot
digraph guards_static {
  rankdir=TB; nodesep=0.15;
  node [shape=box, fontsize=11]; edge [fontsize=10];
  orn [label="ornaments"]; stat [label="static charge"];
  star; box [label="ornament box"]; table [label="side table"];
  mood [label="robot mood"];
  orn -> stat [label="first pass up"];
  stat -> orn [label="the zap"];
  stat -> star [label="the zap"];
  orn -> stat [label="none on him"];
  stat -> box [label="spent"];
  table -> box [label="by the tree"];
  mood -> table [label="resourceful"];
  box -> orn [label="pickup"];
}
```

The second diagram covers the strike and the clue.

```dot
digraph guards_strike {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  rp [label="robot place"]; cp [label="cat place"];
  tree; orn [label="ornaments"]; needle [label="pine needle"];
  mitts; sus [label="wife suspicion"]; cd [label="cat doing"];
  rp -> cp [label="robot in kitchen"];
  cp -> rp [label="cat on armchair"];
  tree -> cp [label="propped"];
  cp -> orn [label="cat in the tree"];
  mitts -> orn [label="in her hands"];
  orn -> cp [label="none hung high"];
  cp -> needle [label="cat in the tree"];
  needle -> sus [label="on the paw"];
  orn -> sus [label="none hung high"];
  sus -> cd [label="sure"];
}
```

The guards the brief names, and where each one lives:

| guard | where |
|---|---|
| the static moves ornaments to his body only while charged | the zap moves are `on static charge: charged -> clinging` (6.3) |
| the charge never comes back on after the zap | the static charge machine has no move back; `spent` is absorbing (3.5) |
| the door must be open for a crossing | robot place and dog place, on the named open states (3.1, 3.10) |
| the tree must be propped before the climb | cat place `floor -> in the tree` (3.12) |
| the needle reaches the cat's paw only from the strike | pine needle (4.15) |
| only the robot moves furniture | the side table's mover; every other piece of furniture is a fixture (section 1) |
| she can't lift the turkey | the turkey's movers (4.10) |
| the cat strikes only out of the robot's sight | cat place and robot place (3.1, 3.12) |
| the knocks fall between his grab and the mitts going on | the knock's guard `when mitts: in her hands` (6.3); the first knock is anchored on the grab, an event matter |

## 6. The ornaments in depth

### 6.1 The states

The union of every template's states:

| state | on the tree? | meaning |
|---|---|---|
| `in the box` | | initial; also where the peeled ones go back |
| `in his hand` | | carrying it to the tree |
| `hung, first pass` | yes | hung before the static (R4); its height isn't the story's |
| `drifting` | yes | the first ornament drifts toward him (R4); still on its hook |
| `on his body` | | zapped to him; it clings |
| `caught on his back` | | the pink one only; its hook is caught (R4) |
| `hung low` | yes | the re-hang's low branches (R5) |
| `hung high` | yes | the re-hang's high branches, hung last (R5) |
| `knocked off` | | falling and rolling (C3) |
| `at the dog's paws` | | where the knocked ones end (C3, D4, F) |
| `in her hand` | | the pink one, plucked off his back (W6) |
| `hung by her` | yes | the pink one, back on the tree (W6, F) |

### 6.2 Templates: the machine itself carries the ornament's role

Each ornament is its own machine, as today (`ornaments.map`), but
ornaments don't share one move table. Each takes the table of its
**template**, so a move an ornament must never make is absent from its
table, rather than forbidden by a guard. The mechanism already allows
this, with no change.

| template | how many | path |
|---|---|---|
| **pink** | 1 | in the box -> in his hand -> hung, first pass -> caught on his back -> in her hand -> hung by her |
| **peeled, high** | 6 | in the box -> in his hand -> hung, first pass -> on his body -> in the box -> in his hand -> hung high -> knocked off -> at the dog's paws |
| **drifter** | 1 | as peeled, high, with hung, first pass -> drifting -> on his body |
| **low** | 4 | in the box -> in his hand -> hung low |

The final states are `hung by her` (pink), `at the dog's paws` (peeled,
high and drifter) and `hung low` (low). Each is absorbing, so nothing
leaves the tree or the dog's paws once there (roles.md, set and props 5).

```dot
digraph ornament_peeled_high {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  box [label="in the box"]; hand [label="in his hand"];
  first [label="hung, first pass"]; body [label="on his body"];
  high [label="hung high"]; knocked [label="knocked off"];
  paws [label="at the dog's paws"];
  box -> hand;
  hand -> first [label="static building"];
  first -> body [label="on the zap"];
  body -> box [label="peeled"];
  hand -> high [label="box by the tree"];
  high -> knocked [label="cat in the tree"];
  knocked -> paws;
}
```

```dot
digraph ornament_drifter_detail {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  first [label="hung, first pass"]; drift [label="drifting"];
  body [label="on his body"];
  first -> drift [label="static charged"];
  drift -> body [label="on the zap"];
}
```

```dot
digraph ornament_low {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  box [label="in the box"]; hand [label="in his hand"]; low [label="hung low"];
  box -> hand [label="box by the tree"];
  hand -> low;
}
```

```dot
digraph ornament_pink {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  box [label="in the box"]; hand [label="in his hand"];
  first [label="hung, first pass"]; back [label="caught on his back"];
  her [label="in her hand"]; hung [label="hung by her"];
  box -> hand -> first;
  first -> back [label="on the zap"];
  back -> her [label="wife plucks it"];
  her -> hung [label="wife hangs it"];
}
```

### 6.3 Each move's mover, guard and source

| move | templates | mover | guard | cite |
|---|---|---|---|---|
| in the box -> in his hand (first pass) | pink, peeled, drifter | robot | `when ornament box: across the room` and `when star: on the treetop` (proposal, Q9) | R4 |
| in his hand -> hung, first pass | pink, peeled, drifter | robot | `when static charge: building` | R4 |
| hung, first pass -> drifting | drifter | robot (his charge) | `when static charge: charged` | R4 |
| hung, first pass or drifting -> on his body | peeled, drifter | robot (his charge) | `on static charge: charged -> clinging` | R4: all eight at once |
| hung, first pass -> caught on his back | pink | robot (his charge) | `on static charge: charged -> clinging` | R4 |
| on his body -> in the box | peeled, drifter | robot | `when static charge: clinging` and `when ornament box: across the room` | R4: he peels seven back into the box |
| in the box -> in his hand (re-hang) | peeled, drifter, low | robot | `when ornament box: on the side table` | R5 |
| in his hand -> hung low | low | robot | | R5 |
| in his hand -> hung high | peeled, drifter | robot | `none low: in the box \| in his hand` (high branches last) | R5 |
| hung high -> knocked off | peeled, drifter | cat | `when cat place: in the tree` and `when mitts: in her hands` | C3, W4 |
| knocked off -> at the dog's paws | peeled, drifter | cat (the roll his knock starts) | `when dog place: near the tree` | C3, D4 |
| caught on his back -> in her hand | pink | wife | `when wife place: in the living room` and `when robot face: big smile` | W6: "As her husband smiles and pets the dog" |
| in her hand -> hung by her | pink | wife | | W6, F |

The pink ornament's `caught on his back` has no peel move, so he can't
peel it. Its only way out is the wife's pluck.

### 6.4 Which individual does what: the assignment rules

characters.md fixes the pink one and the counts (R-count). It doesn't
say which of the other eleven are hung first, which drifts, or which are
high. This doc proposes the smallest rules, so that the only authored
data is the roster and one set of eight.

- **Rule A (given).** Twelve ornaments, exactly one pink (R4: "the only
  pink one").
- **Rule B (proposal).** The first pass is the first eight in roster
  order, and the roster puts the pink one among them. Its place in the
  first pass is Q10; the lean is fourth, in the middle, so its "small
  moment of its own" isn't the first hang or the one that sets off the
  static.
- **Rule C (proposal).** The drifter is the eighth one hung. He has just
  hung it when the charge kicks in, so the close-up on the first
  ornament drifting toward him (roles.md, director 7) needs no other
  choice of which. It is not the pink one.
- **Rule D (proposal; the key one).** The seven he peeled go high, and
  the four the first pass never touched go low. This follows "leaving
  the high branches for last" (R5): he hangs the four untouched ones
  first, low, then the seven peeled ones, high. It makes the high set a
  consequence of the first-pass set, so no second set is authored. The
  alternative is "the first four he takes out go low", which gives the
  same counts but needs the re-hang order as data.

The roster, using today's colour names (set and props may rename them):

| # | ornament | template | first pass | peeled | re-hang | knocked | at the end |
|---|---|---|---|---|---|---|---|
| 1 | gold | peeled, high | 1st | yes | high | yes | at the dog's paws |
| 2 | silver | peeled, high | 2nd | yes | high | yes | at the dog's paws |
| 3 | white | peeled, high | 3rd | yes | high | yes | at the dog's paws |
| 4 | pink | pink | 4th | no (caught on his back) | (none; she hangs it) | no | hung by her |
| 5 | green | peeled, high | 5th | yes | high | yes | at the dog's paws |
| 6 | red | peeled, high | 6th | yes | high | yes | at the dog's paws |
| 7 | purple | peeled, high | 7th | yes | high | yes | at the dog's paws |
| 8 | blue | drifter | 8th (it drifts) | yes | high | yes | at the dog's paws |
| 9 | orange | low | | | low | no | hung low |
| 10 | teal | low | | | low | no | hung low |
| 11 | bronze | low | | | low | no | hung low |
| 12 | cream | low | | | low | no | hung low |

The eight first hung are 1 to 8. The seven peeled back are 1 to 3 and 5
to 8. The eleven in the re-hang are 9 to 12 (low, hung first) and 1 to 3
and 5 to 8 (high, hung last). The seven the cat knocks off are the high
ones, 1 to 3 and 5 to 8.

## 7. The counts follow from the states

characters.md's counts (R-count) are 12; 8 up; 7 peeled; 11 up; 7
knocked; 4 low left; and 5 on the tree and 7 at the dog's paws at the
end. None of them is written in the code as a number to check against.
Each is a query over the ornaments' states at a moment. Each is right
because the templates and guards make every other answer impossible.

### 7.1 The state sets and the query

| set | states |
|---|---|
| ON THE TREE | hung, first pass; drifting; hung low; hung high; hung by her |
| IN THE BOX | in the box |
| ON HIM | on his body; caught on his back |
| IN A HAND | in his hand; in her hand |
| AT THE PAWS | at the dog's paws |
| IN THE AIR | knocked off |

`count(SET, t)` is the number of ornament machines whose `stateAt(t)` is
in SET. Every ornament is in exactly one state at every moment, because
a machine has one state. So the six sets always sum to the roster's
length, and an ornament can neither vanish nor be counted twice.

### 7.2 The moments

Each moment is a move, not a time someone writes down:

| moment | the move that marks it |
|---|---|
| the start | t = 0 |
| the static kicks in | static charge: building -> charged |
| the zap | static charge: charged -> clinging |
| the peel is done | static charge: clinging -> spent |
| the turkey call | wife doing: cooking -> calling him |
| after the strike | cat place: floor -> armchair (his return) |
| the final image | the card's end |

### 7.3 The table, as queries, and why each number can't be wrong

| moment | ON THE TREE | IN THE BOX | ON HIM | AT THE PAWS | what makes it right |
|---|---|---|---|---|---|
| the start | 0 | 12 | 0 | 0 | Every ornament starts `in the box`. The 12 is the roster's length, the one authored number. |
| the static kicks in | 8 | 4 | 0 | 0 | Its guard is `all first pass: hung, first pass`, so every first-pass ornament is up. The low ornaments can't leave the box while it is across the room (their only pickup needs `ornament box: on the side table`), and they have no first-pass hang. So exactly the first-pass group is up: 8 by the roster. |
| the zap | 0 | 4 | 8 | 0 | The zap moves are `on` the charge's one zap move, so they happen together. `clinging -> spent` requires `none: hung, first pass`, so none can be left on the tree. The star goes on the same event. |
| the peel is done | 0 | 11 | 1 | 0 | `spent` requires `none: on his body`, so all seven peelable ones are back. The pink one's table has no peel, so it stays `caught on his back`: 7 = 8 - 1. |
| the turkey call | 11 | 0 | 1 | 0 | The call's guard (proposal) is `none ornaments: in the box \| in his hand`: "he hangs the eleventh, steps back satisfied, and only then does the turkey call come" (R5). The pink one can leave his back only by her pluck, which comes at the end: 11 = 12 - 1. |
| after the strike | 4 | 0 | 1 | 7 | Only `hung high` has a knock move, and the cat's return needs `none: hung high`, so every high one is knocked. Rule D makes the high ones the 7 peeled. The low ones have no move out, so 4 stay. |
| the final image | 5 | 0 | 0 | 7 | Each template's final state is absorbing: low ones stay `hung low` (4); the pink one ends `hung by her` (+1 = 5); the high ones end `at the dog's paws` (7). |

The derived numbers, written as arithmetic so a reviewer can trace them:

- 7 peeled = the first pass (8) minus the one with no peel move (pink).
- 11 up = 12 minus ON HIM, which is only the pink one.
- 7 knocked = the high ones = the peeled ones (Rule D).
- 4 low left = 12 minus the first pass = the ones no knock move exists for.
- 5 at the end = 4 low plus the pink one; 7 at the paws = the knocked ones.

The beat sheet prints this table from the queries. A continuity reviewer
compares it with characters.md by eye, and no check asserts an 8 or a 7.

**The star**, counted with them: on top of the ornaments at the start,
on the treetop when the static kicks in, and on his antenna from the zap
to the end. The treetop is bare from the zap on, because the star's
final state is absorbing and nothing else can ever be `on the treetop`.

## 8. A solved problem stays solved

Each problem, and what keeps it solved. "Absorbing" means the solving
move leads into a state with no move out, so the problem's stays-check
can't fail. The rest rely on today's `problems` stays-check
(`check.mjs`).

| problem | owner | raised by | solved by | stays | until | how it holds |
|---|---|---|---|---|---|---|
| the rope won't come off | robot | the tug (R1) | the third snip | rope not `around the bag` | the end | no move back to the initial state |
| the opened tree won't fit the door | robot | the jam (R2) | the careful re-bag | tree not `open at the door` | the end | `open at the door` is reached only from `open on the lawn` or `loosely re-bagged`, which come before |
| entwined in the bag | robot | the second sproing (R2) | he wriggles free | bag not `on him` | the end | `on him` is reachable only from `loosely around the tree`; the stays-check guards against a second careless re-bag |
| the tree won't stand straight | robot | it leans (R3) | the books | tree `in the stand, propped` | the end | absorbing |
| the ornaments on him | robot | the zap (R4) | the last peel | static charge `spent`; no ornament `on his body` | the end | absorbing; no move into `on his body` without `charged -> clinging` |
| the long trips | robot | his revelation (R5) | the side table and the box by the tree | ornament box `on the side table` | the end | absorbing |
| the turkey is too heavy for her | wife | her call (R6) | his lift | turkey `on the counter` | the end | absorbing; she is not a mover |
| the pan is hot | robot | the bare-handed grab (R6) | the mitts | turkey moves only `when mitts: on his hands` | the end | the turkey's one move needs the mitts, and the turkey is absorbing once set down: no bare hands after the mitts (roles.md, script supervisor 5) |
| he trusts the cat | robot | he walks in on the ornaments (R7) | he sees the cat bolt | robot belief `knows it was the cat` | the end | absorbing |

The front door's open stretch, from his opening it until he heels it
shut (R2), is no longer a problem with an until. The door's chain of
named states makes it hold by construction (4.6).

The knocked ornaments are never solved: they stay at the dog's paws by
design (F).

## 9. Gaps in the mechanism

Each finding is something `engine/machines.js` or `engine/events.js`
can't yet express, with the smallest change proposed.

| # | gap | needed for | smallest change |
|---|---|---|---|
| G1 | A guard can read only one machine. | `all first pass: ...`, `none ornaments: ...`, `any ornaments: ...` (3.5, 3.9, 3.12, 6.3, the call) | Declare groups (`Story.groups = { ornaments: [...], "first pass": [...], low: [...], books: [...] }`), plus three guard forms `all`, `none` and `any` of `{ group, in: [states] }`, each read with `ctx.stateAt` per member. |
| G2 | `by` covers a whole machine, but the mitts, the front door and the pink ornament have different movers for different moves. Nothing requires a prop's moves to name a mover. | the "only a character moves a prop" principle | A `by: [actors]` guard form on a single move. `Machines.build` refuses a prop machine (one on the props list) with a move that has no mover, at the machine level or the move level. |
| G3 | `final` is accepted by `build` but checked nowhere. | every final state in this doc | A check that each machine with `final` is in that state at the card's end; and `build` refuses a `final` state with a move out (absorbing). |
| G4 | `when` takes one state. | `when cat place: on the sill \| ...`, the call's guard, and `none: a \| b` | Let `when` name a set: `"M: a \| b"`. |
| G5 | Nothing ties moves to the same event: "all eight zap at once", and the bow pull that moves the rope, the bag and the tree together. | the zap (6.3), the star (4.16), the bow (4.2, 4.3) | A guard form `on: "M: a -> b"`: the move holds only if its event also makes that move (`ctx.event.moves`). |
| G6 | A state can't carry a value (the rope's length, the lean's side). | the rope, the tree's lean | None needed. The rope's length follows from its state (4.4); the lean's side is a fixed fact of the floor plan, not a state. |
| G7 | Door code (`doorActs`, `FloorPlan.openings`, the swing at `#bang`) assumes the states "open" and "shut", and a door machine is moved by its own `swing` events (`by: { actors: ["front door"], law: "swing" }`). | the front door's named states (4.6); doors moved by characters | Give each door machine `opens: [states]` so the openings read "is open" through it. Make the swing part of the character's own event (`acts: "front door"`, the swing a part of its law), with `by` naming the characters. The state still flips at the swing's end. |
| G8 | Events may have props as actors (`lint` accepts `story.props`; `propMovers` lets the tree fling him). | the "only a character moves a prop" principle | Event actors are characters only. A move physics carries on (the sproing, the roll) is the causing character's event, a consequence (`of`) of his act. The robot's being thrown back is then his own consequence event, and `propMovers` goes. |
| G9 | No closed inventory. | section 1 | `Story.objects = { actors, fixtures, props }` as closed lists. `lint` refuses any machine, event actor, `acts` or mark that names an object not on them, and `build` refuses a machine for a fixture. |
| G10 | Who may move furniture, and that the dog moves nothing, aren't stated as rules. | "only the robot moves furniture"; the dog has no agency | A `furniture` list in the inventory; `build` refuses a furniture prop whose movers are anyone but the robot, and any prop move whose movers include the dog. |
| G11 | Nothing limits what one character holds at once (his arms are full of the tree as he heels the door; she holds the mitts, then the bone). | continuity of what each character holds (roles.md, script supervisor 1) | Optional, and later: a query over the hand states (`in his hand`, `in his arms`, `in her hand(s)`) per character. Report it; don't build it now. |

Templates (6.2) need no change: today's `ornaments.map` already builds
one machine per individual. It would build from a template instead of
one shared table.

## 10. Open questions, each with a lean

These are the showrunner's to settle. Each one is a story fact
characters.md doesn't fix.

| # | question | lean |
|---|---|---|
| Q1 | Does the truck arrive on screen (v1's "the truck pulls in") or stand parked from the start? | Keep v1's arrival: characters.md says to start from v1 where it is silent. The truck is a prop the robot drives. |
| Q2 | Is the mood cycle strict (every change one step round hasty -> frustrated -> resourceful), even where that forces a brief resourceful beat, as at the third snip? | Strict: it is how R-mood words it, and the forced beats are small. |
| Q3 | Does the static end at the zap or at his last peel? | At the last peel: each one snaps off "with a little resistance". No new gag comes of it. |
| Q4 | Where does the pink one hang at the end: low, or anywhere? | Low, at her reach: the high branches stay bare in the final image, the clue she read. |
| Q5 | For the cat, is `caught` (he sees that she knows) the startle that comes before his flight (roles.md, actors 3)? | Yes; no separate startle state. |
| Q6 | At the first sproing, is he thrown back on his feet (a stagger), or onto the ground? | On his feet: characters.md says "backward into the cameraman", not a fall. |
| Q7 | Is the turkey in the oven when she calls, and who opens the oven door? | In the oven; she opens it, as part of "she calmly hands him the mitts". |
| Q8 | How many books? | Set and props choose, starting from v1's two; it isn't a story fact. |
| Q9 | Does the star come out of the box first, since it sits on top of the ornaments? | Yes (the guard in 6.3). It's the box's physics, and it puts the star up before any ornament. |
| Q10 | Where does the pink one come in the first pass? | Fourth: in the middle, not the first hang and not the one that sets off the static. |
| Q11 | The assignment rules B, C and D in 6.4 (the first eight by roster order, the eighth drifts, the peeled ones go high). | Accept as proposed. |
| Q12 | Does her suspicion start at the first cling, or before (from prepping the cat's meal)? | At the first cling: W4's glance is her reaction to the sound. |
| Q13 | Is careless = hasty and careful = resourceful, as guards on the re-bags (4.3)? | Yes: it ties the re-bags to the moods R-mood defines, and it orders them. |

## 11. Dropped from today's machines

Everything below is in `story/machines.js` today and is gone from the
final story. Nothing from it carries over.

| today | why it goes |
|---|---|
| `magnetism`, `chest plate`, the forearm slider | the static replaces magnetism, with no switch or cord (R4) |
| `shears` | only the dull scissors from his hatch (R1) |
| `netting` | now the bag and the rope, two machines (R1 to R3) |
| the ornament box's `knocked` and `righted`, and the blame gag | the old gag where he trips over the dog is cut (R-count's last line); the box's states are now where it stands |
| the `stray` ornament | there are twelve, all on the roster |
| the ornaments' `smashed`, `falling`, `rolling`, `by the rug`, `held up`, `on the dog's ear`, `stuck to him` and `dangling from his back` | the knocked ones roll to the paws and stay (C3); the pink one is `caught on his back` (R4) |
| `cat paw: clean -> glittery` | the pine needle replaces the glitter (W5, C5) |
| `plate`, and the wife's `carving` and `bringing the slice` | nobody carves the turkey on screen (R6) |
| the turkey's `roasting`, `done`, `gripped` and `carved` | three states: in the oven, in his mitts, on the counter |
| the mitts' `on her hands` | she hands them to him (W3) |
| `stand screws` | the stand is a fixture she set up; the books do the propping (R3) |
| `book 1` and `book 2` on the side table | the books come from the shelf (R3) |
| the moods `sheepish` and `content`, and the rules "a reply", "a reply to another actor" and "scene 8" | only the three moods (R-mood); his acceptance and smile are face events |
| robot body `sitting`, `lying` and `tangled` | `thrown back` (R1) and `entwined in the bag` (R2) |
| cat place `treetop`; cat attitudes `resting`, `scheming`, `pleased` and `startled` | he goes up the tree, not to the top (C3); he never rests or sleeps (C-who) |
| the dog's `anyToAny` attitude with sixteen states (`underfoot`, `pleading`, `cowering` and more) | a chain from D1 to D5 |
| the wife's `anyToAny` doing | a chain from W1 to W6 |
| `fridge door`, `oven door` moved by their own swing events | kept, but moved by her (G7) |
| the kitchen clock (named in the file's header) | not in the story |
| the problems "the door is shut", "his magnetism is on", "the long re-hang" and "the wrecked tree" | section 8 replaces them |
