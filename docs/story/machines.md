# The machines

This doc designs every state machine the card needs for its final story.
The machines are built so that the story's facts, above all the twelve
ornaments' journeys and counts, follow from them and can't come out
wrong. It is a design only: the code in `story/machines.js` still holds
an older story, and a later lane rewrites it from this doc.

**Note.** The code this doc names (`v2/engine/...`, `story/machines.js`) is gone; the machines it describes, each prop's states and what moves it, are the story's, and they stand.

**Sources.** [characters.md](characters.md) is the story and has
authority over everything here. [roles.md](roles.md) gives the roles; its
"actors" and "set and props" sections say that characters and props are
state machines, and set and props 3 gives the closed list of objects in
three kinds, and the strength rules, that section 1 builds on. The mechanism is `v2/engine/machines.js` (machines as data:
states, moves, guards, `by`, `final`) and `v2/engine/events.js` (events move
machines; `stateAt`; door crossings), with the checks in
`supervisor/check.mjs` ("moves" and "problems").

**Citations.** Every move cites the beat in characters.md that makes it:

| tag | where in characters.md |
|---|---|
| R1 to R7 | the robot's mishaps, 1 to 7 |
| R-mood, R-face | the robot's "Mood sets his tempo" and "His face" |
| R-count | "The ornaments, counted" |
| W-where, W1 to W6 | the wife's "Where she is", and her beats 1 to 6 |
| D1 to D6, D-look | the dog's beats 1 to 6, and "What he looks at" |
| C-who, C1 to C6 | the cat's "Who he is", and his beats 1 to 6 |
| F | "The final image" |
| v1 ~N | v1's script (script.js, removed from the repo; in git history), the beat at about line N; its beats are printed in beats-v1.md, and characters.md makes them the base wherever it is silent |

Anything characters.md doesn't settle is marked **proposal** (a rule
this doc chooses, smallest first) or sent to the questions at the end,
where each is now settled with its source.
A citation says only what its source says; where a start or a place is
unsourced, the doc says so.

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
| the oven door | oven door | the wife, the robot (move by move, see 4.11) |
| the fridge door | fridge door | the wife |
| the ornament box | ornament box | the robot |
| the side table | side table | the robot (the only furniture that moves) |
| the books (each one) | book 1, book 2 (v1 ~39) | the robot |
| the star | star | the robot |
| the twelve ornaments (each one) | one machine each | the robot; the cat (he dislodges the seven high ones with his paws); the wife (the pink one only); the dog (one knocked one, by mouth: he fetches it and sets it down, D5) |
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
what, and it has limits"). He gets the tree off the truck and drags it, heavy as it is (R1), so the tree
is his. He can't push the opened tree through the door: that's the
doorway, not his muscle, so the tree's "open at the door" state simply
has no move inside (4.2). She can't lift the turkey, which is why she
calls him (R6), so the wife is not among the turkey's movers. The cat is
strong enough to dislodge ornaments with his paws (roles.md, set and
props 3), so he is a mover of the ornaments he knocks: each move from
`hung high` through `knocked off` to `at the dog's paws` is his (C3). He
carries only the pine needle, and only because his strike puts it on his
paw (C3, C5).

**The dog moves one thing, once.** He is the viewer's stand-in and, like
the viewer, has almost no agency: "he never moves a prop or changes what
happens, with one exception, his good deed after the strike" (characters.md,
the dog's "Who he is"). His only means is his mouth, which holds one small
prop (roles.md, set and props 3: "the dog has his mouth, which he uses
once"). So the dog is a mover of exactly two ornament moves, by mouth: the
fetch (`at the dog's paws -> in the dog's mouth`) and the set-down (`in the
dog's mouth -> at the tree's foot`), on the knocked ornaments' template
(6.2, 6.3). Which ornament he fetches is not authored: it is a query, the
knocked one resting furthest from the tree's foot once the last has come
to rest (D5; 6.4). A cap on the inventory, "the dog makes at most two prop
moves in the story" (`propMovesAtMost`, counting moves, not props), is
checked over the solved story, so he fetches one and never picks it up
again. When he
gets his bone, that is her move of the bone, not his (4.14). When the
knocked ornaments roll to his paws, that is the cat's move (6.3). He never
fetches the rope or carries anything else (G10).

The pink ornament is the one prop two characters hang: he hangs it in
the first pass (R4) and she hangs it at the end (W6). The front door, the
oven door and the mitts are the other props moved by two characters.

## 2. How the machines are written

This section gives the notation the rest of the doc uses.

- **A machine** is as in `v2/engine/machines.js`: `states`, `initial`,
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
  - `on M: a -> b` (one way: this move happens only in an event that
    also makes that move; that move may happen alone. The tree is dragged
    in only on his crossing, but he may cross without it; gap G5);
  - `forcedBy M: a -> b` (both ways, for physics: this move happens only
    with that move, and that move can't happen while this machine stands
    where this move starts unless this move happens too. The snip forces
    the sproing, the sproing forces his fall, the zap takes all eight at
    once; gap G5);
  - `by: [actor]` on a single move (gap G2).
- **Several guards on one move** are written with "and", and all of them
  must hold. Today's guard object takes one `when` (gap G12).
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
| in the cab -> outdoors | `when truck: parked` | v1 ~11: the truck pulls in, and he gets out |
| outdoors -> in the hall | `when front door: open for the tree` and `when tree: bagged with a bow` | R2 (drags the tree through the door); the tree's crossing is `on` this move (4.2) |
| in the hall <-> in the living room | | R2, R3, R6, R7 |
| in the hall -> in the kitchen | `heard: the call` | R6: "His wife calls him to lift it"; a perception across rooms, and he pauses a beat before he walks, despite his haste ("Between the two rooms"; 5.1) |
| in the kitchen -> in the hall | `heard: the last cling` and `when turkey: on the counter` and `when mitts: on the counter` | R6: "He heard the clings ... so he heads straight back", after setting the turkey down and leaving the mitts (5.1) |

There is no move back outdoors: once he is in, he stays in (R2 to F).
He goes to the kitchen only after hearing her call, and he crosses the
front door only with the tree tied in his bow. Leaving the kitchen reads
no state in the living room, because between rooms the only links are
sound and smell (characters.md, "Between the two rooms"; 5.1): it waits
on his hearing the last cling. What then keeps the cat back on the
armchair "before he can be caught" is pacing, held by a supervisor check
on the shared clock (Q17, settled; G16).

```dot
digraph robot_place {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  cab [label="in the cab"]; out [label="outdoors"]; hall [label="in the hall"];
  lr [label="in the living room"]; k [label="in the kitchen"];
  cab -> out [label="truck parked"];
  out -> hall [label="with the bowed tree"];
  hall -> lr; lr -> hall;
  hall -> k [label="heard the call"];
  k -> hall [label="heard the last cling"];
}
```

### 3.2 robot body

He falls. roles.md (the camera crew's one exception) has him fall
backward into the cameraman at the first sproing, and v1 stages every
fall the story keeps: bowled into the snow and sitting up slowly (v1
~19), flung flat on his back at the doorway (v1 ~23), and, at the second
sproing, going over like a log, lying there and inching along until the
bag rides off (v1 ~27 to ~29).

| state | cite |
|---|---|
| `standing` (initial) | |
| `thrown back` | R1 and roles.md, the camera crew: the first sproing throws him backward into the cameraman; v1 ~19: "bowls him a metre back into the snow" |
| `flung back` | v1 ~23: at the doorway the tree springs back and "flings him flat on his back" |
| `lying` | v1 ~19 (in the snow), v1 ~23 (flat on his back), v1 ~29 ("a beat lying there") |
| `sitting, dazed` | v1 ~19: "Stars. He sits up slowly"; v1 ~29: "he sits up" |
| `entwined, on his feet` | R2: the bag lands on him, "entwining him in it himself"; v1 ~27: "two stiff hops" |
| `toppled, entwined` | v1 ~27 to ~29: "over he goes like a log", then he "inches along like a caterpillar" |
| `crouched` | R3 (v1 ~39: he kneels to wedge the book under the stand's foot), R7 (he pets the dog, who is lying down) |
| `jerked back from the steam` | R6: he hastily opens the oven, leans into the steam, and "jerks back from the heat" |

Every move into a fall or a recoil is guarded on the prop that causes
it, so no fall can happen anywhere else:

| move | guard | cite |
|---|---|---|
| standing -> thrown back | `forcedBy tree: on the lawn, bagged -> open on the lawn` | R1, the first sproing |
| standing -> flung back | `forcedBy tree: jammed in the doorway -> open at the door` | v1 ~23: it springs back out of the doorway |
| thrown back -> lying; flung back -> lying | | v1 ~19, ~23 |
| lying -> sitting, dazed -> standing | | v1 ~19, ~29 |
| standing -> entwined, on his feet | `forcedBy bag: loosely around the tree -> on him` | R2, the second sproing |
| entwined, on his feet -> toppled, entwined | `when bag: on him` | v1 ~27 |
| toppled, entwined -> lying | `on bag: on him -> on the lawn` | R2 ("He wriggles free"), v1 ~29 (the bag rides up over his head and off) |
| standing <-> crouched | `when robot place: in the living room` | R3, R7; his own act, caused by no prop |
| standing -> jerked back from the steam | `forcedBy oven door: shut again -> banged open` | R6: his own hasty opening of the oven (4.11); he never touches the pan bare-handed |
| jerked back from the steam -> standing | | R6 |

The tree reaches each of `open on the lawn` and `open at the door` once
(4.2), and the bag reaches `on him` once (4.3), so each fall happens
exactly once. Both entwined states exist only while the bag is on him.
The oven door reaches `banged open` once (4.11), so he recoils from the
steam once.

```dot
digraph robot_body_outdoors {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  st [label="standing"]; th [label="thrown back"]; fl [label="flung back"];
  ly [label="lying"]; si [label="sitting, dazed"];
  en [label="entwined,\non his feet"]; to [label="toppled,\nentwined"];
  st -> th [label="first sproing"];
  st -> fl [label="tree springs back"];
  th -> ly; fl -> ly;
  ly -> si; si -> st;
  st -> en [label="second sproing"];
  en -> to [label="two stiff hops"];
  to -> ly [label="the bag rides off"];
}
```

```dot
digraph robot_body_indoors {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  st [label="standing"]; cr [label="crouched"];
  jb [label="jerked back\nfrom the steam"];
  st -> cr [label="in the living room"]; cr -> st;
  st -> jb [label="he bangs the oven open"]; jb -> st;
}
```

### 3.3 robot mood

Only the three moods of R-mood: `hasty` (initial; "Who he is" begins
"Hasty", and R-mood's cycle starts there), `frustrated`, `resourceful`.
The machine has exactly the moves the story makes, and no others:

| move | guard | where the story makes it |
|---|---|---|
| hasty -> frustrated | today's rule "at a setback to him" | R1: the snips fail "while his frustration builds"; R4: the zap, a setback (R-mood: "Frustration comes only after a setback"; the showrunner, 12-12); R7: the knocked ornaments, "a frustrated sigh" |
| frustrated -> resourceful | | R2: "his first revelation"; R5: "He finally understands" |
| resourceful -> hasty | | R4: "in his haste" (after R3's "He has figured it out now"); R6: "He hastily opens the oven" |

The path, beat by beat: hasty (the start) -> frustrated (R1) ->
resourceful (R2 to R3) -> hasty (R4) -> frustrated (the zap, R4) ->
resourceful (R5) -> hasty (R6) -> frustrated (R7). Every move follows
R-mood's cycle, "from hasty to frustrated to resourceful, and back to
hasty", and the machine has no move outside it. The careless and careful
re-bags (R2) are manners, not moods: the story names no mood change
there, so the machine has none. The hiss at the oven's steam is not
frustration either: R6 contrasts its "quick, sharp hiss" with
frustration's slow puff, so the mood stays hasty there.

**The mood at the end is left open.** characters.md (R7) says his mood
at the end is decided only after the whole movie has been seen playing
out, and that until then the machines leave it open. So the mood machine
has no `final` state, and nothing in this design fixes the mood after
the frustrated sigh: whether the realisation, the acceptance or the
smile moves it along the cycle is the showrunner's call, made after
seeing the movie (Q15, settled as open).

The machine moves only on his own events (`by: [robot]`, as today). His
acceptance and his big smile are face events, not moods (R-face, R7).

```dot
digraph robot_mood {
  node [shape=ellipse, fontsize=11]; edge [fontsize=10];
  hasty -> frustrated [label="a setback (R1, R4, R7)"];
  frustrated -> resourceful [label="a revelation (R2, R5)"];
  resourceful -> hasty [label="haste (R4, R6)"];
}
```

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
| charged -> clinging | robot (the zap) | `any ornaments: drifting` | R4: "the first ornament drifts toward him, then all eight zap" |
| clinging -> spent | robot (a consequence event right after his last peel: guards read the world before the event, so the last peel and the spend can't be one event) | `none ornaments: on his body \| hung, first pass` and `when star: on his antenna` | R4 |

The charge has no move back toward `charged`, so no static effect can
follow the peel. The first eight hangs need `building` (6.3), so a ninth
can't go up in the first pass once the charge has kicked in.

The charge ends with his last peel (Q3, settled: the showrunner, 12-12),
because each ornament snaps off "with a little resistance", which is the
static still holding.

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

`unaware` (initial) -> `something happened` -> `blames the dog` ->
`knows it was the cat` (final, absorbing).

| move | guard | cite |
|---|---|---|
| unaware -> something happened | `heard: a cling` | R6, W4: he hears the clings, but "he knows only that something happened that he needs to address"; a perception across rooms (5.1) |
| something happened -> blames the dog | `when robot place: in the living room` and `any ornaments: at the dog's paws` | R7: he walks in on the wreck, imagines the dog knocking the tree, lectures him |
| blames the dog -> knows it was the cat | `when cat doing: bolting` | R7: "sees the cat bolt: his look, then his realisation" |

This is roles.md's "each character knows only what they could know"
(script supervisor 3) as a machine: the clings tell him only that
something happened, he can't blame anyone before he has seen the
ornaments, and he can't know until he has seen the cat bolt.

### 3.7 wife place

`in the hall` (initial; at the front door) -> `in the kitchen` -> `in the
hall` -> `in the living room` (final). W-where: she lets the dog out,
walks to the kitchen off camera, and stays there until she walks to the
living room near the end.

| move | guard | cite |
|---|---|---|
| in the hall -> in the kitchen | `when front door: shut against the snow` | W1, W-where |
| in the kitchen -> in the hall | `heard: the last cling` and `when bone: in her hand` and `when robot place: in the hall \| in the living room` | W4: she follows "a few beats after him, once she has picked up the dog's bone"; she "doesn't react as quickly as he does", because she can't stop the cat and can only clean up the mess. The clings are the cross-room link (5.1); she sees him leave her room, which is no cross-room link |
| in the hall -> in the living room | `when robot belief: blames the dog` | W4: "we see her enter the living room just as the lecture gets going" |

### 3.8 wife doing

A chain with no shortcuts, since each beat follows the last (W1 to W6):

`at the door` (initial, W1) -> `cooking` (W2: the cooking, the oven
check, the pets' meals) -> `calling him` (W3) -> `helping with the turkey`
(W3, W4: she hands him the mitts, and closes the oven behind him) ->
`following him` (W4) -> `stopping
the lecture` (W5) -> `rewarding the dog` (W6) -> `hanging the pink one`
(W6, final).

| move | guard | cite |
|---|---|---|
| at the door -> cooking | `when wife place: in the kitchen` | W2 |
| cooking -> calling him | `when cat's food: at the end of the counter` and `when bone: at the end of the counter` and `when oven door: shut again` | W2 comes before W3: she preps the pets' food, and she opens the oven carefully and "closes it again before she calls him". The order after the eleventh hang (R5) is pacing, held by the supervisor's check G15 |
| calling him -> helping with the turkey | `when robot place: in the kitchen` | W3 |
| helping with the turkey -> following him | `when wife place: in the hall` | W4 |
| following him -> stopping the lecture | `when wife place: in the living room` | W5 |
| stopping the lecture -> rewarding the dog | `when cat place: in the hall` | W5 (the cat bolts), then W6 |
| rewarding the dog -> hanging the pink one | `when bone: with the dog` | W6 |

The call's guard reads only the kitchen: the pets' food and the oven
door. It reads no ornament, because the ornaments are in the other room
and nothing she can hear tells her the eleventh is up (Q18, settled;
5.1). So "eleven up before the turkey call" (R5, R-count) is pacing, not
a guard: within the living room he hangs the eleventh and steps back,
and the supervisor checks on the shared clock that the seventh `in his
hand -> hung high` comes before `cooking -> calling him` (G15, like
G14). The robot can't walk into the kitchen until she calls (3.1).
Section 7.3 says what that check makes of the count at the call.

Her glance at the clings and her eyes on the clue are head-layer events,
not states.

### 3.9 wife suspicion

`suspects the cat` (initial) -> `has heard the clings` -> `sure` (final).

Her suspicion exists before any cling. W4 says she glances "because she
already suspects the cat; we have seen her prep the cat's meal", and
roles.md (script supervisor 3) says she "already suspects the cat; the
clue confirms it". The prep (W2) is how the viewer comes to know it; no
event in the card starts it. The clings, heard from the kitchen, are
what her suspicion reads next ("She has an idea right from the start",
W4): her glance toward the living room is the move into `has heard the
clings`. The clue in the living room makes her sure (W5). The same
clings tell the robot only that something happened (3.6): both hear
them, and they conclude different things.

| move | guard | cite |
|---|---|---|
| suspects the cat -> has heard the clings | `heard: a cling` | W4: she hears "cling cling cling" from the living room, and glances; a perception across rooms (5.1) |
| has heard the clings -> sure | `none ornaments: hung high` and `when pine needle: on the cat's paw` and `when wife place: in the living room` | W5: from the bare high branches to the needle |

The last guard is the clue itself, read from the states in the room she
is in: the high branches are bare and the needle is on the paw.

### 3.10 dog place

| state | region |
|---|---|
| `in the hall` (initial) | hall |
| `outdoors` | the lawn |
| `in the living room` | living room |
| `near the tree` (final) | a place box by the tree; set and props place it (decided, the orchestrator) |

| move | guard | cite |
|---|---|---|
| in the hall -> outdoors | `when front door: open for the dog` | W1, D1 |
| outdoors -> in the hall | `when front door: open for the tree`, `when dog doing: fleeing` | D1: he runs back inside through the open front door |
| in the hall -> in the living room | | D1, D2 |
| in the living room -> near the tree | `when tree: in the stand, leaning \| in the stand, propped` | D2: "He lies near the tree" |

He runs in at the second sproing, long before the tree is in the stand
(R2, R3), so he waits in the living room until there is a tree in its
corner to lie near.

`near the tree` has no move out: he lies there from D2 to F, and the
knocked ornaments stay at his paws (F). His small shifts, his scoot back
(D-look, D4) and his good deed (D5: the walk to the furthest ornament, back
to the tree's foot, and to a spot where he lies on no ornament) are paths
inside the living room, not place moves. Where he scoots is simulated from
the ornaments' rolls; where he walks to and lies are queries (6.4).

### 3.11 dog doing

`watching the lawn` (initial, D1) -> `startled` -> `fleeing` (D1) ->
`lying, watching` (D2) <-> `sniffing toward the kitchen` (D3) ->
`flinching` (D4) -> `shying` (D4: he scoots back and watches, stunned) ->
`fetching` (D5) -> `setting down` (D5) -> `lying resigned` (D5) ->
`lectured` (D6) -> `rewarded` (D6, final).

- `watching the lawn -> startled` has the guard `when bag: on him` (D1:
  the second sproing, "when the robot gets entwined", not the first).
- `fleeing` is reached only from `startled` (D1: "A visible startle
  always comes before he flees"), as today's flight rule does.
- `lying, watching -> sniffing toward the kitchen` has the guard
  `smelled: the turkey` (D3: "he sniffs a little toward the kitchen at the
  smell"), a perception across rooms (5.1). The smell is emitted only by
  the robot's hasty opening, oven door `shut again -> banged open`
  (4.11): her careful opening keeps the heat, and the smell, in (D3).
- `lying, watching | sniffing -> flinching` has the guard `any ornaments:
  knocked off` (D4: "At the first ornament he flinches").
- `shying -> fetching` has the guard `none ornaments: knocked off` (D5:
  "After the cat knocks the last ornament, he stops retreating"). His shy
  lasts exactly until the last ornament comes to rest, and the fetch walk
  starts where the shy left him.
- `fetching -> setting down` has the guard `any ornaments: in the dog's
  mouth`: he has taken the fetched one and walked back to the tree's foot
  with it (D5).
- `setting down -> lying resigned` has the guard `none ornaments: in the
  dog's mouth`: he sets it down gently, then lies where he lies on no
  ornament (D5: "resigned: the cat got him").

```dot
digraph dog_doing_deed {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  fl [label="flinching"]; sh [label="shying"]; fe [label="fetching"];
  sd [label="setting down"]; ly [label="lying resigned"];
  le [label="lectured"]; rw [label="rewarded"];
  fl -> sh;
  sh -> fe [label="none knocked off"];
  fe -> sd [label="one in his mouth"];
  sd -> ly [label="none in his mouth"];
  ly -> le; le -> rw;
}
```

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
| on the sill -> floor | `when tree: dragged in` (decided, the orchestrator: C2, "almost as soon as the tree comes into the house") | C2 |
| floor <-> armchair | | C2, C3 |
| floor -> in the tree | `heard: the commotion` and `when tree: in the stand, propped` and `any ornaments: hung high` | C3, and "Between the two rooms": the strike starts on the kitchen commotion, the oven door banged open and the robot's hiss at the steam (5.1); the books hold the tree steady |
| in the tree -> floor | `none ornaments: hung high` | C3: he knocks all seven high ones, then goes back |
| floor -> in the hall | `when cat doing: bolting` | C5 |

Each move has its own guard, so the strike's climb and the bolt don't
share one `armchair -> floor` move. The climb reads no state in the
kitchen: it waits on the sound of the robot's hasty opening of the oven,
the commotion (5.1). That sound comes only while the robot is in the
kitchen, and once every high ornament is knocked off there is nothing
left to climb for, so the climb can't happen again. Whether the cat is
safely back on the armchair before the robot walks in is pacing, not a
guard, held by a supervisor check on the shared clock (Q17, settled;
G16).

```dot
digraph cat_place {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  sill [label="on the sill"]; floor; arm [label="armchair"];
  tree [label="in the tree"]; hall [label="in the hall"];
  sill -> floor [label="tree dragged in"];
  floor -> arm; arm -> floor;
  floor -> tree [label="heard the commotion"];
  tree -> floor [label="none hung high"];
  floor -> hall [label="bolting"];
}
```

### 3.13 cat doing

`watching` (initial; C1, C2) -> `striking` (C3) -> `innocent pose` (C3,
C4) -> `caught` (C5) -> `bolting` (C5) -> `gone` (C6, final).

There is no sleeping state, so he never sleeps or fakes sleep (C-who),
by construction. `caught -> bolting` has the guard `when wife suspicion:
sure` (C5: "The cat sees that she knows, and bolts"). `caught` is the
startle that roles.md's actors principle 3 puts before any flight, so
there is no separate startle state (Q5, settled: the showrunner, 12-12).

The robot has no machine for a lesson at the pan: he never touches the
pan bare-handed (R6), so there is no grab to learn from. His recoil is
from the steam at his own hasty opening of the oven (3.2, 4.11).

## 4. The props' machines (other than the ornaments)

### 4.1 truck

`arriving` (initial) -> `parked` (final) [robot]. v1 ~11: "the truck
pulls in off the street ... As he gets out". characters.md says only that
he gets the tree off the truck and drags it (R1), so v1's arrival is the base (Q1,
settled).

### 4.2 tree

All of the tree's moves are the robot's [robot] (strength, section 1).
The states pair the tree's form with where it is, so each state happens
once and no move can repeat a beat.

| state | cite |
|---|---|
| `in the truck` (initial) | R1 |
| `dragged off the truck` | R1, "drags it toward the front door" |
| `on the lawn, bagged` | R1 |
| `open on the lawn` | R1, the first sproing |
| `jammed in the doorway` | R2: dragged to the door; "It's wider than the door: he fails"; v1 ~23: "the wide tiers jam on both jambs" |
| `open at the door` | v1 ~23: it springs back out of the doorway |
| `loosely re-bagged` | R2: "re-bags the tree carelessly" |
| `sprung open again` | R2: "it springs open again", the second sproing |
| `bagged with a bow` | R2: re-bagged carefully, the rope tied |
| `dragged in` | R2: through the door; he heels it shut |
| `open in the living room` | R3: one pull on his bow |
| `in the stand, leaning` | R3 |
| `in the stand, propped` (final, absorbing) | R3 |

| move | guard | cite |
|---|---|---|
| in the truck -> dragged off the truck | `when robot place: outdoors` | R1 |
| dragged off the truck -> on the lawn, bagged | | R1 |
| on the lawn, bagged -> open on the lawn | `forcedBy rope: around the bag -> on the lawn, short` | R1: the third snip |
| open on the lawn -> jammed in the doorway | `when front door: open for the tree` | R2 |
| jammed in the doorway -> open at the door | | v1 ~23: it springs back, flinging him (3.2) |
| open at the door -> loosely re-bagged | | R2 |
| loosely re-bagged -> sprung open again | | R2: the second sproing |
| sprung open again -> bagged with a bow | `on rope: in his hands -> tied in a bow` | R2 |
| bagged with a bow -> dragged in | `on robot place: outdoors -> in the hall` | R2: he drags it through the door |
| dragged in -> open in the living room | `when robot place: in the living room`; `forcedBy rope: tied in a bow -> on the living-room floor` | R3 |
| open in the living room -> in the stand, leaning | | R3 |
| in the stand, leaning -> in the stand, propped | `all books: propping the tree` | R3 |

**The doorway by construction.** The tree is a straight chain, so each
state happens once and the story's order is the only order: the jam, the
careless re-bag, the second sproing, then the careful one. Neither
`jammed in the doorway` nor `open at the door` has a move inside. Only
`dragged in` crosses the door, only the tree tied with his bow reaches
it, and it crosses only on the robot's own crossing.

```dot
digraph tree_lawn {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  truck [label="in the truck"]; carried [label="dragged off\nthe truck"];
  lawn [label="on the lawn,\nbagged"]; open [label="open on the lawn"];
  jam [label="jammed in\nthe doorway"];
  truck -> carried -> lawn;
  lawn -> open [label="third snip"];
  open -> jam [label="dragged and pushed"];
}
```

```dot
digraph tree_doorway {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  jam [label="jammed in\nthe doorway"]; door [label="open at the door"];
  loose [label="loosely re-bagged"]; sprung [label="sprung open again"];
  bow [label="bagged with a bow"]; inn [label="dragged in"];
  jam -> door [label="springs back"];
  door -> loose [label="careless"];
  loose -> sprung [label="second sproing"];
  sprung -> bow [label="careful"];
  bow -> inn [label="with his crossing"];
}
```

```dot
digraph tree_indoors {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  inn [label="dragged in"]; open [label="open in the\nliving room"];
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
| around the tree (initial) -> on the lawn | `forcedBy tree: on the lawn, bagged -> open on the lawn` | R1: the bag pops off onto the ground |
| on the lawn -> in his hands | | R2 (twice: after the first sproing, and after he wriggles free) |
| in his hands -> loosely around the tree | `on tree: open at the door -> loosely re-bagged` | R2: carelessly |
| loosely around the tree -> on him | `forcedBy tree: loosely re-bagged -> sprung open again` | R2: it lands on him |
| on him -> on the lawn | | R2: he wriggles free; v1 ~29: it rides up over his head and off |
| in his hands -> under the bow | `on tree: sprung open again -> bagged with a bow` | R2: carefully |
| under the bow -> on the living-room floor (final) | `forcedBy rope: tied in a bow -> on the living-room floor` | R3: out of shot; it stays there |

Each re-bag is tied to one of the tree's moves, and each of those happens
once, so there is exactly one careless re-bag and it comes first. The
re-bags need no mood guard (Q13, settled).

```dot
digraph bag {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  around [label="around the tree"]; lawn [label="on the lawn"];
  hands [label="in his hands"]; loose [label="loosely around"];
  him [label="on him"]; bow [label="under the bow"];
  floor [label="on the floor\n(living room)"];
  around -> lawn [label="first sproing"];
  lawn -> hands;
  hands -> loose [label="careless re-bag"];
  loose -> him [label="second sproing"];
  him -> lawn [label="wriggles free"];
  hands -> bow [label="careful re-bag"];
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

| move | guard | cite |
|---|---|---|
| shut -> open for the dog | | W1 |
| open for the dog -> shut against the snow | `when dog place: outdoors` | W1 |
| shut against the snow -> open for the tree | `when tree: open on the lawn` | R2: "Right after the first sproing he opens the front door" |
| open for the tree -> shut behind him | `when tree: dragged in` | R2: he heels it shut with his arms full |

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

characters.md says only that she hands them to him (W3), and v1 ~51 only
that she "puts the mitts in his hands". The initial state is named `at
hand`: set and props place them in the kitchen within her reach (Q14,
settled: the showrunner, 12-12); no story fact depends on the exact spot.

| move | mover | guard | cite |
|---|---|---|---|
| at hand (initial) -> in her hands | wife | `when wife doing: calling him \| helping with the turkey` | W3: "she calmly hands him the mitts" |
| in her hands -> on his hands | wife (she hands them over; he puts them on) | `when robot place: in the kitchen` and `when oven door: banged open` | W3; W4: the window runs "from his hasty opening of the oven until the mitts go on", so the mitts go on after his opening; R6: "With the mitts on, he pulls the turkey out" |
| on his hands -> on the counter (final, absorbing) | robot | `when turkey: on the counter` | R6: "He leaves the mitts on the counter" |

`on his hands` is a worn place, `{ wornBy: robot, at: "hands" }`, not a
held one: the mitts go where his hands go and take no hands, so with them
on he lifts the turkey in both hands (4.10). The hand-over is honest under
that model: she holds them in both hands (`in her hands`, held), and her
one move puts them on him, made from within her reach of his hands (the
physics audit checks it). Nobody else takes a prop out of a holder's
hands, so the move is hers, not his.

### 4.10 turkey, in its pan [robot]

The turkey and its pan are one machine.

`in the oven` (initial; v1 ~51: "the oven opens ... the turkey comes
out") -> `in his mitts` -> `on the counter` (final, absorbing; R6: "The
turkey stays in the kitchen; nobody carves it on screen").

`in the oven -> in his mitts` has the guards `when mitts: on his hands`
and `when oven door: banged open` (R6: "With the mitts on, he pulls the
turkey out"). That is the turkey's only move out of the oven, so he
never touches the pan bare-handed (R6), by construction. The wife is not
a mover: it's too heavy for her (R6).

### 4.11 oven door [wife, robot]

Like the front door (4.6), the oven door's states are named for who
opened or shut it and how, and each happens once. characters.md gives
four moves, each with its mover (W2, W3, R6; Q7, settled):

`shut` (initial) -> `opened carefully` [wife] -> `shut again` [wife] ->
`banged open` [robot] -> `shut behind him` [wife] (final, absorbing).

| move | mover | guard | emits | cite |
|---|---|---|---|---|
| shut -> opened carefully | wife | `when wife doing: cooking` | nothing | W2: she checks the steaming oven "while he is still working on the tree, and carefully, so that she doesn't lean into the steam or let the heat run out"; D3: her careful opening keeps the smell in |
| opened carefully -> shut again | wife | | nothing | W2: "she closes it again before she calls him" (the call's guard reads `shut again`, 3.8) |
| shut again -> banged open | robot | `when robot place: in the kitchen` | the sound `the commotion` and the smell `the turkey` (5.1) | R6: "He hastily opens the oven himself and leans into the steam, and jerks back"; "Between the two rooms": the commotion is the door banged open and his hiss at the steam, and the smell first escapes here; D3 |
| banged open -> shut behind him | wife | `when turkey: in his mitts` | nothing | R6, W3: "she calmly closes the oven door behind him ... because his hands are full" |

His recoil is the robot body's `jerked back from the steam`, `on` his
opening (3.2). Because only `shut again -> banged open` emits the smell,
the dog can sniff only after the robot's opening (3.11), and because it
also emits the commotion, the cat's climb waits on the same act (3.12).
That act opens the strike's window, and the mitts going on closes it
(5.1, G14).

```dot
digraph oven_door {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  s0 [label="shut"]; o1 [label="opened carefully"];
  s1 [label="shut again"]; o2 [label="banged open"];
  s2 [label="shut behind him"];
  s0 -> o1 [label="wife, carefully"]; o1 -> s1 [label="wife"];
  s1 -> o2 [label="robot, hastily"];
  o2 -> s2 [label="wife, behind him"];
}
```

### 4.12 fridge door [wife]

`shut` (initial) -> `open` -> `shut again` (final, absorbing), a chain
like the oven door's (4.11), so she opens it once. `cat's food: in the
refrigerator -> in her hands` has the guard `when fridge door: open`
(W2).

### 4.13 cat's food [wife]

`in the refrigerator` (initial) -> `in her hands` (W2: she preps it) ->
`at the end of the counter` (final, absorbing; W2, W4, C6). There is no
move out, so "no dinner for him" holds by construction.

### 4.14 bone [wife]

`in the jar` (initial) -> `in her hand` (W2) -> `at the end of the
counter` (W2) -> `in her hand` (W4) -> `with the dog` (final, absorbing;
W6, D6, F). The jar is a fixture: "the jar holds the bone" is the same
fact as "the bone is in the jar".

### 4.15 pine needle [cat]

`on the tree` (initial) -> `on the cat's paw` (final, absorbing), with
the guard `when cat place: in the tree` (C3, C5). The move is the cat's,
on his strike. Nothing else in the card can put it on his paw. It goes
with him when he flees, because a thing on his paw is wherever he is.

### 4.16 star [robot]

`on top of the ornaments` (initial; R4, in the box) -> `in his hand` ->
`on the treetop` (R4) -> `on his antenna` (final, absorbing).

`on the treetop -> on his antenna` has the guard `forcedBy static charge:
charged -> clinging` (R4: it goes with the zap). Its mover is the robot,
because his charge causes it. There is no move off the antenna, so "the
star stays on his antenna for the rest of the card" and "the top stays
bare" (R4, F) hold by construction.

### 4.17 books, each its own machine [robot]

`on the shelf` (initial) -> `in his hands` -> `propping the tree` (final,
absorbing). `in his hands -> propping the tree` has the guard `when tree:
in the stand, leaning` (R3). There are two, book 1 and book 2: v1 ~39
sends him "To the bookshelf for two books" (Q8, settled).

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
  orn -> stat [label="one drifting"];
  stat -> orn [label="the zap"];
  stat -> star [label="the zap"];
  orn -> stat [label="none on him"];
  stat -> box [label="spent"];
  table -> box [label="by the tree"];
  mood -> table [label="resourceful"];
  box -> orn [label="pickup"];
}
```

The second diagram covers the strike and the clue, all of it inside the
living room.

```dot
digraph guards_strike {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  cp [label="cat place"]; tree; orn [label="ornaments"];
  needle [label="pine needle"]; sus [label="wife suspicion"];
  cd [label="cat doing"];
  tree -> cp [label="propped"];
  cp -> orn [label="cat in the tree"];
  orn -> cp [label="none hung high"];
  cp -> needle [label="cat in the tree"];
  needle -> sus [label="on the paw"];
  orn -> sus [label="none hung high"];
  sus -> cd [label="sure"];
}
```

The third covers the kitchen, inside the kitchen.

```dot
digraph guards_kitchen {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  wd [label="wife doing"]; oven [label="oven door"];
  body [label="robot body"]; mitts; turkey; rp [label="robot place"];
  wd -> oven [label="cooking"];
  oven -> wd [label="shut again"];
  rp -> oven [label="in the kitchen"];
  oven -> body [label="banged open"];
  wd -> mitts [label="calling him"];
  oven -> mitts [label="banged open"];
  mitts -> turkey [label="on his hands"];
  oven -> turkey [label="banged open"];
  turkey -> oven [label="in his mitts"];
  turkey -> mitts [label="on the counter"];
  turkey -> rp [label="on the counter"];
  mitts -> rp [label="on the counter"];
}
```

No guard in the kitchen reads the living room. The call's guard reads
only the pets' food and the oven door (3.8); "eleven up before the call"
is pacing, held by the supervisor's check G15 on the shared clock (Q18,
settled).

### 5.1 Two rooms: the only links are sound and smell

From the re-hang to the walk back, the characters are in two rooms: the
living room and the kitchen. Within a room, order follows the story's
pacing and the guards above. **Between rooms, the only causal links are
sound and smell** (characters.md, "Between the two rooms"). An event can emit a sound or a smell; a character in
the other room can act on it only after perceiving it. That is a guard on
a perception (`heard: S`, `smelled: S`; gap G13), never a guard on a time
and never a `when` that reads a machine in the other room.

**Sound and smell travel differently** (characters.md, "Between the two
rooms"):

- **Sound arrives at once, but a character takes a beat to switch
  gears.** `heard: S` holds from the sound's own moment. The reacting
  character's move then starts a reaction beat later: a law of the
  actors, written as an anchor offset from the sound's event, never as a
  hand-written time. He hears the call at once and pauses a beat before
  he walks to the kitchen, despite his haste; the cat, the robot and the
  wife take their beats on the commotion and the clings the same way.
  How long each character's beat is belongs to the actors' laws.
- **Smell wafts.** `smelled: S` holds only after the smell's waft time,
  from its emitting event. The waft time comes from one law whose
  constant is named once (the distance between the rooms over a drift
  speed, or a single fixed waft delay); no scene writes a second for it.
  So the dog sniffs a while after the robot's hasty opening. The sniff is
  a small touch of realism, not a story beat: no other move waits on it.

| link | emitted by | perceived by | the guarded move | cite |
|---|---|---|---|---|
| the call | wife doing `cooking -> calling him` (the card's only spoken line) | the robot, in the living room | robot place `in the hall -> in the kitchen` (3.1) | R6, W3 |
| the commotion | oven door `shut again -> banged open`, his hasty opening (the door banged open and his hiss at the steam) | the cat, on the armchair | cat place `floor -> in the tree` (3.12) | C3; "Between the two rooms"; W4 (the window opens at his hasty opening) |
| the turkey | the same move, his hasty opening (the smell first escapes; her careful opening emits none) | the dog, lying near the tree | dog doing `lying, watching -> sniffing toward the kitchen` (3.11) | D3; "Between the two rooms" |
| a cling, each | each ornament's `hung high -> knocked off` | the wife, in the kitchen | wife suspicion `suspects the cat -> has heard the clings` (3.9) | W4 |
| a cling, each | the same | the robot, in the kitchen | robot belief `unaware -> something happened` (3.6) | R6, W4 |
| the last cling | the seventh `hung high -> knocked off` | the robot | robot place `in the kitchen -> in the hall` (3.1) | R6: he heads straight back |
| the last cling | the same | the wife | wife place `in the kitchen -> in the hall` (3.7), after him | W4: she follows more slowly |

Both hear the clings and conclude different things: he learns only that
something happened that he needs to address, and she, who suspected the
cat already, reads them as the cat. Both returns wait on the last cling;
hers also waits on the bone and on his leaving first.

```dot
digraph two_rooms {
  rankdir=LR;
  node [shape=box, fontsize=11]; edge [fontsize=10];
  subgraph cluster_k { label="kitchen";
    call [label="her call"];
    oven [label="he bangs the oven open"]; ret [label="his return"];
    her [label="her glance, her return"]; }
  subgraph cluster_l { label="living room";
    hears [label="he hears the call"]; strike [label="the cat's climb"];
    sniff [label="the dog sniffs"]; clings [label="the clings"]; }
  call -> hears [label="sound: the call"];
  oven -> strike [label="sound: the commotion"];
  oven -> sniff [label="smell: the turkey"];
  clings -> ret [label="sound: the clings"];
  clings -> her [label="sound: the clings"];
}
```

**The strike's window.** characters.md puts the clings "from his hasty
opening of the oven until the mitts go on" (W4). The window's start is a
perception: the cat climbs only after hearing the commotion, the oven
door banged open and the robot's hiss at the steam. Its end is in the
other room, so no guard on the living room's knocks can read the mitts.
The end is a check instead (G14): the script supervisor checks that the last
`hung high -> knocked off` comes before `mitts: in her hands -> on his
hands` on the shared clock (roles.md, director 12). Inside each room,
pacing makes it true: the strike is the card's four quick seconds (C3),
and the kitchen holds the hiss, the handing over and the putting on.

The guards the brief names, and where each one lives:

| guard | where |
|---|---|
| the static moves ornaments to his body only while charged | the zap moves are `forcedBy static charge: charged -> clinging` (6.3) |
| the charge never comes back on after the zap | the static charge machine has no move back; `spent` is absorbing (3.5) |
| the door must be open for a crossing | robot place and dog place, on the named open states (3.1, 3.10) |
| the tree must be propped before the climb | cat place `floor -> in the tree` (3.12) |
| the needle reaches the cat's paw only from the strike | pine needle (4.15) |
| only the robot moves furniture | the side table's mover; every other piece of furniture is a fixture (section 1) |
| she can't lift the turkey | the turkey's movers (4.10) |
| the cat strikes only out of the robot's sight | the climb waits on the sound of his hasty opening of the oven, made only in the kitchen (3.12, 5.1); his return before the robot walks in is pacing, held by the supervisor's check G16 (Q17) |
| the knocks fall between his hasty opening and the mitts going on | start: the climb's `heard: the commotion`; end: the supervisor's check G14 on the shared clock (5.1) |
| he goes to the kitchen only at her call | robot place's `heard: the call` (3.1) |
| the call comes only with eleven up | pacing, held by the supervisor's check G15 on the shared clock; the call's guard reads only the kitchen (3.8, Q18) |
| the call comes only after her careful opening and closing of the oven | wife doing `cooking -> calling him` reads `oven door: shut again` (3.8, 4.11) |
| he never touches the pan bare-handed | the turkey's one move out of the oven needs `mitts: on his hands` (4.10) |
| the smell escapes only at his hasty opening | only oven door `shut again -> banged open` emits it (4.11) |
| she closes the oven behind him | oven door `banged open -> shut behind him` needs `turkey: in his mitts` (4.11) |
| the first ornament drifts before the zap | the drifter's template has no move to his body except from `drifting` (6.2); the zap needs `any ornaments: drifting` (3.5) |
| every fall has its cause | each robot body move into a fall is `on` the prop move that causes it (3.2) |
| the tree crosses the door only with him | tree `bagged with a bow -> dragged in` is `on` his crossing (4.2) |
| the dog lies near the tree only once it is in the stand | dog place (3.10) |
| the dog moves one prop, once, by mouth | his only means is his mouth, which holds one small prop; the ornaments' fetch and set-down are his only moves; the inventory's cap of two prop moves (counting moves, not props) is checked over the story (section 1, 6.3) |
| he fetches only after the last ornament rests | the fetch starts no earlier than the last tumble's end (the engine refuses it otherwise); his shy ends at the last rest (3.11) |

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
| `at the dog's paws` | | resting where its roll stopped (C3, D4, F) |
| `in the dog's mouth` | | the one he fetches (D5) |
| `at the tree's foot` | | where he sets it down, near the others (D5, F) |
| `in her hand` | | the pink one, plucked off his back (W6) |
| `hung by her` | yes | the pink one, back on the tree (W6, F), low, at her reach (Q4) |

### 6.2 Templates: the machine itself carries the ornament's role

Each ornament is its own machine, as today (`ornaments.map`), but
ornaments don't share one move table. Each takes the table of its
**template**, so a move an ornament must never make is absent from its
table, rather than forbidden by a guard. The mechanism already allows
this, with no change.

| template | how many | path |
|---|---|---|
| **pink** | 1 | in the box -> in his hand -> hung, first pass -> caught on his back -> in her hand -> hung by her |
| **peeled, high** | 6 | in the box -> in his hand -> hung, first pass -> on his body -> in the box -> in his hand -> hung high -> knocked off -> at the dog's paws, and for the one he fetches, on -> in the dog's mouth -> at the tree's foot |
| **drifter** | 1 | as peeled, high, but hung, first pass -> drifting -> on his body: its table has no move straight from hung, first pass to on his body, so it must drift first |
| **low** | 4 | in the box -> in his hand -> hung low |

The final states are `hung by her` (pink) and `hung low` (low), each
absorbing, so nothing leaves the tree once there (roles.md, set and props
5). A knocked one (peeled, high and drifter) ends `at the dog's paws` or,
the one he fetched, `at the tree's foot`. `at the tree's foot` is
absorbing; `at the dog's paws` has one move out, the fetch, and the dog's
cap of two prop moves (the fetch and the set-down) lets only one ornament
take it. Which one is the fetch
query's (6.4), so every knocked template carries the fetch path, and
exactly one ornament walks it. The end check is that none is `knocked off`
or `in the dog's mouth`; the supervisor's paws check then confirms each
lies within reach of where he lies, an outcome, not an aim.

```dot
digraph ornament_peeled_high {
  node [shape=box, fontsize=11]; edge [fontsize=10];
  box [label="in the box"]; hand [label="in his hand"];
  first [label="hung, first pass"]; body [label="on his body"];
  high [label="hung high"]; knocked [label="knocked off"];
  paws [label="at the dog's paws"];
  mouth [label="in the dog's mouth"]; foot [label="at the tree's foot"];
  box -> hand;
  hand -> first [label="static building"];
  first -> body [label="on the zap"];
  body -> box [label="peeled"];
  hand -> high [label="box by the tree"];
  high -> knocked [label="cat in the tree"];
  knocked -> paws;
  paws -> mouth [label="the fetch (one)"];
  mouth -> foot [label="set down gently"];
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
| in the box -> in his hand (first pass) | pink, peeled, drifter | robot | `when ornament box: across the room` and `when star: on the treetop` | R4: the star sits "on top of them" and he "puts the star on top" (Q9, settled) |
| in his hand -> hung, first pass | pink, peeled, drifter | robot | `when static charge: building` | R4 |
| hung, first pass -> drifting | drifter | robot (his charge) | `when static charge: charged` | R4 |
| hung, first pass -> on his body | peeled | robot (his charge) | `forcedBy static charge: charged -> clinging` | R4: all eight at once |
| drifting -> on his body | drifter | robot (his charge) | `forcedBy static charge: charged -> clinging` | R4: "the first ornament drifts toward him, then all eight zap" |
| hung, first pass -> caught on his back | pink | robot (his charge) | `forcedBy static charge: charged -> clinging` | R4 |
| on his body -> in the box | peeled, drifter | robot | `when static charge: clinging` and `when ornament box: across the room` | R4: he peels seven back into the box |
| in the box -> in his hand (re-hang) | peeled, drifter, low | robot | `when ornament box: on the side table` | R5 |
| in his hand -> hung low | low | robot | | R5 |
| in his hand -> hung high | peeled, drifter | robot | `none low: in the box \| in his hand` (high branches last) | R5 |
| hung high -> knocked off | peeled, drifter | cat | `when cat place: in the tree`; each knock emits the sound `a cling`, and the seventh `the last cling` (5.1) | C3 ("one cling each in the kitchen"), W4 |
| knocked off -> at the dog's paws | peeled, drifter | cat, by gravity: the tumble his knock starts, a consequence in his act; `at the dog's paws` is `{ resting: true }`, entered only at the tumble's `#rest` (enforced: v3/world refuses a tumble's move to rest at any other moment, and the audit refuses a prop at rest while its tumble still carries it), from where the ornament hung, and starting at the moment the cat's paw touches it | none: no guard aims it; that it rests by the dog is the script supervisor's outcome check (`checkRestNear`) | C3, D4 |
| at the dog's paws -> in the dog's mouth | peeled, drifter (the one the fetch query picks, 6.4) | dog, by mouth, within his mouth's reach | none: the fetch event starts no earlier than the last knocked ornament comes to rest (its tumble's end); the dog's cap of two prop moves | D5: "he finds the ornament that rolled furthest from the tree, fetches it in his mouth" |
| in the dog's mouth -> at the tree's foot | the same one | dog, by mouth | | D5: "He gently sets the ornament down at the foot of the tree with his mouth, near the others" |
| caught on his back -> in her hand | pink | wife | `when wife doing: hanging the pink one` and `when robot face: big smile` | W6: "As her husband smiles and pets the dog" |
| in her hand -> hung by her | pink | wife | | W6, F |

The pink ornament's `caught on his back` has no peel move, so he can't
peel it. Its only way out is the wife's pluck.

### 6.4 Which individual does what: the assignment rules

characters.md fixes the pink one and the counts (R-count). It doesn't
say which of the other eleven are hung first, which drifts, or which are
high. This doc proposed the smallest rules, so that the only authored
data is the roster and one set of eight, and the showrunner accepted
them (Q10, Q11, settled: the showrunner, 12-12).

- **Rule A (given).** Twelve ornaments, exactly one pink (R4: "the only
  pink one").
- **Rule B.** The first pass is the first eight in roster order, and the
  roster puts the pink one among them, fourth (Q10): in the middle, so
  its "small moment of its own" isn't the first hang or the one that
  sets off the static.
- **Rule C.** The drifter is the eighth one hung. He has just
  hung it when the charge kicks in, so the close-up on the first
  ornament drifting toward him (roles.md, director 7) needs no other
  choice of which. It is not the pink one.
- **Rule D (the key one).** The seven he peeled go high, and
  the four the first pass never touched go low. This follows "leaving
  the high branches for last" (R5): he hangs the four untouched ones
  first, low, then the seven peeled ones, high. It makes the high set a
  consequence of the first-pass set, so no second set is authored. The
  alternative is "the first four he takes out go low", which gives the
  same counts but needs the re-hang order as data.

- **Rule E (the fetch, a query).** Which knocked ornament the dog
  fetches is not authored (D5: "the ornament that rolled furthest from the
  tree"). When the last knocked ornament comes to rest, the one resting
  furthest from the tree's foot (a mark set and props place) is fetched. A
  tie goes to the first in roster order. Where each one rests comes from
  the strike's forward physics (roles.md, set and props 8), so the roster
  can't say in advance which it will be; moving the tree's foot can change
  it.
- **Rule F (his lying spot, a query).** He lies at the spot nearest the
  tree's foot where his footprint (his lying size, as data) covers no
  ornament and no fixture and stays inside the room (D5: "finds a place to
  lie down where he isn't lying on any ornament"). Spots are tried ring by
  ring outward, and on a ring clockwise from the bearing toward the room's
  centre, so the answer is the same every time.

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
ones, 1 to 3 and 5 to 8. One of those seven, chosen by Rule E when the
strike has run, ends at the tree's foot instead, which still counts as at
the dog's paws (7.1).

## 7. The counts follow from the states

characters.md's counts (R-count) are 12; 8 up; 7 peeled; 11 up; 7
knocked; 4 low left; and 5 on the tree and 7 at the dog's paws at the
end. None of them is written in the code as a number to check against.
Each is a query over the ornaments' states at a moment. All but one are
right because the templates and guards make every other answer
impossible. The exception is the 11 at the turkey call: the call is in
the other room, so its guard can't read the ornaments, and that count is
right by a supervisor check on the shared clock (G15), not by
construction.

### 7.1 The state sets and the query

| set | states |
|---|---|
| ON THE TREE | hung, first pass; drifting; hung low; hung high; hung by her |
| IN THE BOX | in the box |
| ON HIM | on his body; caught on his back |
| IN A HAND | in his hand; in her hand |
| IN A MOUTH | in the dog's mouth |
| AT THE PAWS | at the dog's paws; at the tree's foot |
| IN THE AIR | knocked off |

`count(SET, t)` is the number of ornament machines whose `stateAt(t)` is
in SET. Every ornament is in exactly one state at every moment, because
a machine has one state. So the seven sets always sum to the roster's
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
| the dog lies down | dog doing: setting down -> lying resigned |
| the final image | the card's end |

### 7.3 The table, as queries, and why each number can't be wrong

| moment | ON THE TREE | IN THE BOX | ON HIM | AT THE PAWS | what makes it right |
|---|---|---|---|---|---|
| the start | 0 | 12 | 0 | 0 | Every ornament starts `in the box`. The 12 is the roster's length, the one authored number. |
| the static kicks in | 8 | 4 | 0 | 0 | Its guard is `all first pass: hung, first pass`, so every first-pass ornament is up. The low ornaments can't leave the box while it is across the room (their only pickup needs `ornament box: on the side table`), and they have no first-pass hang. So exactly the first-pass group is up: 8 by the roster. |
| the zap | 0 | 4 | 8 | 0 | The zap moves are `on` the charge's one zap move, so they happen together. `clinging -> spent` requires `none: hung, first pass`, so none can be left on the tree. The star goes on the same event. |
| the peel is done | 0 | 11 | 1 | 0 | `spent` requires `none: on his body`, so all seven peelable ones are back. The pink one's table has no peel, so it stays `caught on his back`: 7 = 8 - 1. |
| the turkey call | 11 | 0 | 1 | 0 | Not by a guard: the call's guard reads only the kitchen (3.8, Q18). The supervisor's check G15 holds R5's order ("he hangs the eleventh, steps back satisfied, and only then does the turkey call come") on the shared clock: the seventh `in his hand -> hung high` comes before `cooking -> calling him`. Given that order, the machines do the rest: the high hangs need every low one hung first, so by the seventh high hang nothing is in the box or in his hand, and every ornament but the pink one is hung. The pink one can leave his back only by her pluck, which comes at the end: 11 = 12 - 1. If the check were dropped, nothing would stop the call coming at 10. |
| after the strike | 4 | 0 | 1 | 7 | Only `hung high` has a knock move, and the cat's return needs `none: hung high`, so every high one is knocked. Rule D makes the high ones the 7 peeled. The low ones have no move out, so 4 stay. |
| the dog lies down | 4 | 0 | 1 | 7 | His one fetch moves one knocked ornament from `at the dog's paws` through his mouth to `at the tree's foot`, and both are AT THE PAWS: 6 + 1 = 7. His cap of two prop moves (the fetch and the set-down) means no second fetch; `lying resigned` needs `none: in the dog's mouth`, so none is left in his mouth. |
| the final image | 5 | 0 | 0 | 7 | Low ones stay `hung low` (absorbing, 4); the pink one ends `hung by her` (absorbing, +1 = 5); the knocked ones stay AT THE PAWS: the fetched one at the tree's foot is absorbing, and the other six could leave `at the dog's paws` only by the fetch, which the dog's cap of two prop moves has used (7). |

The derived numbers, written as arithmetic so a reviewer can trace them:

- 7 peeled = the first pass (8) minus the one with no peel move (pink).
- 11 up = 12 minus ON HIM, which is only the pink one.
- 7 knocked = the high ones = the peeled ones (Rule D).
- 4 low left = 12 minus the first pass = the ones no knock move exists for.
- 5 at the end = 4 low plus the pink one; 7 at the paws = the knocked ones
  = 6 where they rolled + 1 he fetched to the tree's foot (his cap of two prop moves: one fetch, one set-down).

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
| the opened tree won't fit the door | robot | the jam (R2) | the careful re-bag | tree past `bagged with a bow` | the end | the tree is a straight chain (4.2): no move leads back to `jammed in the doorway` or `open at the door` |
| entwined in the bag | robot | the second sproing (R2) | he wriggles free | bag not `on him` | the end | `on him` is reachable only on the tree's `loosely re-bagged -> sprung open again`, which happens once |
| the tree won't stand straight | robot | it leans (R3) | the books | tree `in the stand, propped` | the end | absorbing |
| the ornaments on him | robot | the zap (R4) | the last peel | static charge `spent`; no ornament `on his body` | the end | absorbing; no move into `on his body` without `charged -> clinging` |
| the long trips | robot | his revelation (R5) | the side table and the box by the tree | ornament box `on the side table` | the end | absorbing |
| the turkey is too heavy for her | wife | her call (R6) | his lift | turkey `on the counter` | the end | absorbing; she is not a mover |
| the pan is hot | robot | the steam at his hasty opening of the oven, which makes him jerk back (R6, 4.11) | the mitts | turkey moves only `when mitts: on his hands` | the end | the oven door reaches `banged open` once, the turkey's one move out of the oven needs the mitts, and the turkey is absorbing once set down: no bare hands on the pan, before or after the mitts (R6; roles.md, script supervisor 5) |
| he trusts the cat | robot | he walks in on the ornaments (R7) | he sees the cat bolt | robot belief `knows it was the cat` | the end | absorbing |

The front door's open stretch, from his opening it until he heels it
shut (R2), is no longer a problem with an until. The door's chain of
named states makes it hold by construction (4.6).

The knocked ornaments are never solved: they stay at the dog's paws by
design (F). His good deed tidies one of them to the tree's foot, near the
others, where it is still at his paws (D5).

## 9. Gaps in the mechanism

Each finding is something `v2/engine/machines.js` or `v2/engine/events.js`
can't yet express, with the smallest change proposed.

| # | gap | needed for | smallest change |
|---|---|---|---|
| G1 | A guard can read only one machine. | `all first pass: ...`, `none ornaments: ...`, `any ornaments: ...` (3.5, 3.6, 3.9, 3.12, 6.3) | Declare groups (`Story.groups = { ornaments: [...], "first pass": [...], low: [...], books: [...] }`), plus three guard forms `all`, `none` and `any` of `{ group, in: [states] }`, each read with `ctx.stateAt` per member. |
| G2 | `by` covers a whole machine, but the mitts, the front door, the oven door and the pink ornament have different movers for different moves. Nothing requires a prop's moves to name a mover. | the "only a character moves a prop" principle | A `by: [actors]` guard form on a single move. `Machines.build` refuses a prop machine (one on the props list) with a move that has no mover, at the machine level or the move level. |
| G3 | `final` is accepted by `build` but checked nowhere. | every final state in this doc | A check that each machine with `final` is in that state at the card's end; and `build` refuses a `final` state with a move out (absorbing). |
| G4 | `when` takes one state. | `when tree: in the stand, leaning \| in the stand, propped` (3.10), `when wife doing: calling him \| helping with the turkey` (4.9), `when robot place: in the hall \| in the living room` (3.7), and `none: a \| b` | Let `when` name a set: `"M: a \| b"`. |
| G5 | Nothing ties moves to the same event: "all eight zap at once", the bow pull that moves the rope, the bag and the tree together, and a fall on the prop move that causes it. | the zap (6.3), the star (4.16), the bow and the re-bags (4.2, 4.3), the robot's falls and his recoil from the steam (3.2), the tree's crossing with his (4.2) | Two guard forms. `on: "M: a -> b"` is one way: the move holds only if its event also makes that move; that move may happen alone (the tree's crossing with his). `forcedBy: "M: a -> b"` is both ways, for physics: the move holds only with that move, and that move can't happen while this machine stands where this move starts unless this move happens too (the sproings, the falls, the recoil, the bow's pull, the zap, the star). |
| G6 | A state can't carry a value (the rope's length, the lean's side). | the rope, the tree's lean | None needed. The rope's length follows from its state (4.4); the lean's side is a fixed fact of the floor plan, not a state. |
| G7 | Door code (`doorActs`, `FloorPlan.openings`, the swing at `#bang`) assumes the states "open" and "shut", and a door machine is moved by its own `swing` events (`by: { actors: ["front door"], law: "swing" }`). | the front door's and the oven door's named states (4.6, 4.11); doors moved by characters | Give each door machine `opens: [states]` so the openings read "is open" through it. Make the swing part of the character's own event (`acts: "front door"`, the swing a part of its law), with `by` naming the characters. The state still flips at the swing's end. |
| G8 | Events may have props as actors (`lint` accepts `story.props`; `propMovers` lets the tree fling him). | the "only a character moves a prop" principle | Event actors are characters only. A move physics carries on (the sproing, the roll) is the causing character's event, a consequence (`of`) of his act. The robot's being thrown back is then his own consequence event, and `propMovers` goes. |
| G9 | No closed inventory. | section 1 | `Story.objects = { actors, fixtures, props }` as closed lists. `lint` refuses any machine, event actor, `acts` or mark that names an object not on them, and `build` refuses a machine for a fixture. |
| G10 | Who may move furniture, and that the dog moves only one thing once, aren't stated as rules. | "only the robot moves furniture"; the dog has almost no agency: his one good deed (D5) | A `furniture` list in the inventory; `build` refuses a furniture prop whose movers are anyone but the robot. Means are per actor: the dog's only means is `mouth`, which holds one small prop (a width limit), and a move by mouth only takes a prop into the mover's mouth or sets it down out of it, so he can never push a door or carry the rope. A per-actor cap on the inventory, `propMovesAtMost: { dog: 2 }` (counting moves, not props: the fetch and the set-down), is checked over the solved story, and it is required data for any actor with a mouth, so no story can leave it out. A move into or out of a mouth is made only by a fetch or a set-down event, whose query chooses the ornament. |
| G11 | Nothing limits what one character holds at once (his arms are full of the tree as he heels the door; she holds the mitts, then the bone). | continuity of what each character holds (roles.md, script supervisor 1) | Required, and built (v3/world): hands and a mouth are finite. A held prop sits in 1 or 2 of its holder's hands; a move by hands needs that many free at its moment, and a mouth holds one prop. One predicate (physics.mjs `capacityFails`) serves the start, every move's moment and the audit's every sample. |
| G12 | A guard object takes one `when` (and one of each form), so a move can't need several states at once. | most guards in this doc ("and") | Let a move's guard be a list of guards, all of which must hold; `build` checks each one's form as today. |
| G13 | Nothing models sound or smell, so a character in one room can't act on an event in another except by reading its state, which the story forbids (5.1). | the call, the commotion, the turkey's smell, the clings (3.1, 3.6, 3.7, 3.9, 3.11, 3.12, 4.11) | An event may declare `emits: { sound: "S" }` or `{ smell: "S" }`; the sound track (roles.md, sound) already comes from events. Two guard forms, `heard: "S"` and `smelled: "S"`, hold at the move's moment if an earlier event emitted S and the moving machine's character was in a room that S reaches (the floor plan says which rooms reach which). `heard` holds from the sound's moment; the move it guards is anchored a reaction beat after it, from the character's law (an anchor offset, not a written time). `smelled` holds only from the emitting event plus the waft time, computed by one law from one named constant (the rooms' distance over a drift speed, or a fixed waft delay). A plant proves each: a move on `smelled` before the waft time, and a move on `heard` with no reaction beat. A check refuses, during the two-room stretch, a `when` (or `all`, `none`, `any`) that reads a machine whose character or prop is in the other room. |
| G14 | A guard can't say "before" across rooms, and must not (5.1); but the strike's window still has an end. | the clings fall before the mitts go on (W4) | A supervisor check, not a guard: on the shared clock, the last `hung high -> knocked off` comes before `mitts: in her hands -> on his hands`. Proven once by a planted error (roles.md, script supervisor 7). |
| G15 | The same, for the call: her guard can't read the ornaments in the other room (Q18). | eleven up before the turkey call (R5, R-count; 3.8, 7.3) | A supervisor check, like G14: on the shared clock, the seventh `in his hand -> hung high` comes before wife doing `cooking -> calling him`. Proven once by a planted error. |
| G16 | The same, for the cat's return: the robot's walk back can't read the cat in the other room (Q17). | the cat is back on the armchair "before he can be caught" (C3; 3.1, 3.12) | A supervisor check, like G14: on the shared clock, the cat's `in the tree -> floor` and his return to the armchair come before robot place `in the hall -> in the living room` after the kitchen. Proven once by a planted error. |

Templates (6.2) need no change: today's `ornaments.map` already builds
one machine per individual. It would build from a template instead of
one shared table.

## 10. Questions

None are open. Every question this design raised is settled, with its
source. "The showrunner, 12-12" marks an answer that characters.md
doesn't state; the showrunner accepted the design's lean.

| # | question | answer and source |
|---|---|---|
| Q1 | Does the truck arrive on screen? | Yes: v1 ~11, "the truck pulls in off the street"; characters.md is silent, so v1 is the base (4.1). |
| Q2 | Is the mood cycle strict? | Yes, as the story now runs: with the robot frustrated after the zap (the showrunner, 12-12), every move fits R-mood's cycle, and the machine has no move outside it (3.3). |
| Q3 | Does the static end at the zap or at his last peel? | At his last peel: each one snaps off "with a little resistance" (the showrunner, 12-12; 3.5). |
| Q4 | Where does the pink one hang at the end? | Low, at her reach: the high branches stay bare in the final image, the clue she read (the showrunner, 12-12; 6.1). |
| Q5 | Is the cat's `caught` the startle before his flight (roles.md, actors 3)? | Yes; no separate startle state (the showrunner, 12-12; 3.13). |
| Q6 | At the first sproing, does he stay on his feet? | No, he falls: roles.md (the camera crew) has him fall backward into the cameraman, and v1 ~19 bowls him into the snow (3.2). |
| Q7 | Who opens the oven, and when? | characters.md: she opens it carefully during the re-hang and closes it before she calls him (W2); he opens it hastily himself and recoils from the steam, never touching the pan bare-handed (R6); she closes it behind him once the turkey is in his mitts (R6, W3). The oven door's chain (4.11). |
| Q8 | How many books? | Two: v1 ~39, "To the bookshelf for two books" (4.17). |
| Q9 | Does the star come out of the box first? | Yes: R4 puts the star "on top of them" in the box and has him put "the star on top" (6.3). |
| Q10 | Where does the pink one come in the first pass? | Fourth: in the middle, not the first hang and not the one that sets off the static (the showrunner, 12-12; 6.4). |
| Q11 | The assignment rules B, C and D (6.4)? | Accepted as proposed (the showrunner, 12-12). |
| Q12 | When does her suspicion start? | Before the clings: W4, "she already suspects the cat"; roles.md, script supervisor 3 (3.9). |
| Q13 | Are careless = hasty and careful = resourceful, as guards on the re-bags? | Not needed: the tree's straight chain orders the re-bags (4.2, 4.3). |
| Q14 | Where in the kitchen do the mitts start? | Set and props place them within her reach of the oven; no story fact depends on the exact spot (the showrunner, 12-12; 4.9). |
| Q15 | Does his mood change after the frustrated sigh (R7)? | Left open on purpose: characters.md (R7) says his mood at the end is decided only after the whole movie has been seen, so the mood machine fixes no final mood (3.3). |
| Q16 | Does the robot hear the clings? | Yes: R6 and W4, "He hears them too", and he knows only that something happened (3.6, 5.1). |
| Q17 | What keeps the cat back on the armchair before the robot walks in? | Decided (the orchestrator, under the room rule): pacing within each room, under a supervisor check on the shared clock (G16). |
| Q18 | Does the call wait on eleven up (a cross-room read)? | Decided (the orchestrator, under the room rule): no. Nothing she can hear tells her the eleventh is up, so "only then does the call come" is pacing. The call's guard reads only the kitchen (3.8), and a supervisor check holds the order on the shared clock (G15; 7.3). |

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
| cat place `treetop`; cat attitudes `resting`, `scheming`, `pleased` and `startled` | he goes up the tree, not to the top (C3); he never rests or sleeps (C-who) |
| the dog's `anyToAny` attitude with sixteen states (`underfoot`, `pleading`, `cowering` and more) | a chain from D1 to D6 |
| the wife's `anyToAny` doing | a chain from W1 to W6 |
| `fridge door`, `oven door` moved by their own swing events | kept, but moved by the characters: the fridge door by her, the oven door by her and by him (4.11, G7) |
| the kitchen clock (named in the file's header) | not in the story |
| the problems "the door is shut", "his magnetism is on", "the long re-hang" and "the wrecked tree" | section 8 replaces them |
