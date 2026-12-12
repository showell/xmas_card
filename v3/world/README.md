# v3/world: the world layer

Layer 1 of [the architecture](../docs/architecture.md): the closed
inventory, the state machines, the events that move them on one floor plan,
and `world(t)`, the snapshot at any story time. The design is
[machines.md](../docs/machines.md); this code covers its gaps (section 9)
from the start. Plain JavaScript modules with no dependencies; nothing here
imports from v2. The world knows nothing of cameras, panes or frames.

## What it gives

| module | what it gives |
|---|---|
| `errors.mjs` | `WorldError`, which names the role that owns each error |
| `inventory.mjs` | `buildInventory`: actors, fixtures and props, furniture, who may move what, each actor's means (hands, paw, foot, mouth) and its cap on the props it moves (G9, G10) |
| `machines.mjs` | `buildWorld`: machines as data, movers and means per move, guards (`when`, `all`, `none`, `any`, `on`, `forcedBy`, `heard`, `smelled`), final states, groups, places, a prop's widths, mood tempo (G1 to G5, G11, G12, G13) |
| `laws.mjs` | the laws of motion in closed form, the named pauses, the reaction beat, the smell's drift, the mood tempo factors, a knocked ornament's tumble (fall, bounces, roll), the dog's shy, and his fetch, set-down and lie-down |
| `geometry.mjs` | paths and points on the floor |
| `floorplan.mjs` | `buildFloorPlan`: rooms, fixtures' places, openings and their doors, enclosures (a fixture with a door, the oven), walls, marks, how far sound and smell carry, and which rooms are out of sight |
| `events.mjs` | `solveStory` and `checkFinalStates`: timed events, every move checked against movers, means, free hands, guards, ties, perception and sight; walking on the plan |
| `queries.mjs` | the dog's good deed as queries: which ornament he fetches (the one resting furthest from the tree's foot) and where he lies (the nearest spot on no ornament), each with a named rule for ties |
| `reactions.mjs` | `simulateReactions`: the dog shying from the moving ornaments, the one motion that isn't closed form, simulated once when the story is solved and stored as tables |
| `orderings.mjs` | `checkOrderings`: the script supervisor's orderings on the shared clock (G14, G15, G16) |
| `contact.mjs` | `checkContact`: the one home of contact and continuity, applied to every prop move: a body moves a prop only within its means' reach (`REACH_METRES`), and a prop's place changes only while held, along a physics law's path from where it was, or never |
| `snapshot.mjs` | `worldAt(solved, t)`, the architecture's `world(t)`; `count(solved, group, states, t)` (machines.md 7.1); and `checkRestNear`, the supervisor's check that the knocked ornaments rest at the dog's paws |

## The rules

Each rule is a check that throws a `WorldError` naming its owning role, and
each is proven in `tests/` by a planted error beside a near miss that passes.

- **The inventory is closed.** Every object is one actor, fixture or prop;
  nothing else appears. A fixture has no machine; every prop and actor has
  one. Only an actor strong enough moves furniture.
- **An actor makes at most its cap of prop moves.** `propMovesAtMost: { dog: 2 }`
  is checked over the solved story, counting moves, not props: the dog's
  fetch and set-down (machines.md 1), so he can't pick the same one up again. Otherwise
  an actor makes exactly the moves the machines name it as mover for.
- **Machines are data.** States, moves (`a -> b`, chains, `a <-> b`),
  guards, final states (one, or a set `"a | b"`; absorbing, checked at the
  end) and groups.
- **Every prop move has movers and a means.** Means are `hands 1` or
  `hands 2`, `paw`, `foot`, `mouth`, or the physics means `static`, `gravity`
  and `spring`. Each mover has the body for it: the cat has a paw and no
  hands, and the dog has only his mouth.
- **A mouth holds one small prop.** A prop's place may be `{ heldBy, mouth:
  true }`; it is no wider there than the mouth's `holdsUpToMetres`. A move by
  mouth takes a prop into its mover's mouth or sets it down out of it, and
  nothing else (no door), and a move into a mouth needs it empty. A move out of a held place (a hand or
  a mouth) is made by its holder, or by physics.
- **Hands are finite (G11, now required, not optional), from the start.** A held prop sits
  in 1 or 2 of its holder's hands, and a move by hands needs that many free
  hands of its mover at its moment, not counting the props it moves. So
  with the tree in both arms he heels the door shut by foot, and the turkey
  needs both hands. What an actor holds at the start fits its hands, and
  after every moment too. A held prop's other machines (the turkey carved
  in his arms) are moved by its holder with no extra hand.
- **A move into a held place is made by its holder.** Every mover of a
  move into `{ heldBy, hands }` is that holder, by `hands N` where N is the
  place's hands; the free-hands check then covers his hands at that
  moment. Handing over is two moves: she lets go, he takes.
- **Times follow from anchors and laws.** Only the first event says
  `at: 0`; every other is `after` or `with` another event (or its mark),
  plus a named pause. `after` an instant event is refused: write `with`.
- **Mood sets the tempo.** An actor's mood machine (`setsTempo`) scales the
  laws in `TEMPO_LAWS` (laws.mjs), exactly these: the gaits `walk`, `run`
  and `carry`, and the `swing`, by one table of factors, read just before the
  event's start. Nothing else is scaled: a `pause` (an event's beat, or a
  `plus`) is the director's timing and keeps its length, and a consequence
  keeps physics' own time whatever its law and length (gravity doesn't
  hurry for a hasty robot).
- **Physics is a consequence** in the causing character's act; ties (`on`,
  `forcedBy`) are made within an act. A consequence carries only physics:
  its prop moves are by `static`, `gravity` or `spring`, and its actor's own
  machines move only as his body's reactions (thrown back); a move by hands,
  foot, paw or mouth there is refused. A prop move by a physics means
  (`static`, `gravity`, `spring`) sits in a consequence event (`of`), never
  in the act itself: the third snip moves the rope, and the sproing and his
  being thrown back are its consequences, anchored `with` the snip.
- **Walking.** A place move happens only on a path, at its crossing; no
  wall is crossed and no fixture entered; a door is crossed only while open
  (as it stood just before the crossing, like a guard), and swung from
  beside it.
- **Moments.** Moves are simultaneous when the story anchors them
  together: each move's moment is named by its anchor chain (`with`,
  `after`, a mark), never found by comparing floats; two moments that land
  on the same second by a coincidence of lengths are one moment too, every
  guard reading the world before both.
- **Agency is bounded by physics: carried size through openings.** A prop
  has a width in every state of one of its machines (`widths`). Every prop
  the walker holds at a crossing has a width then, and it fits the
  opening's span. The opened tree is wider than the front door, so it jams;
  the bagged tree passes.
- **Agency is bounded by physics: contact and continuity (`contact.mjs`).**
  Every prop move, whatever its means or event, passes two checks. Contact:
  a move by hands, foot, paw or mouth needs its mover within that means'
  reach (hands 1.0 m, foot 0.9 m, paw 0.5 m, mouth 0.3 m) of the prop where
  it is just before the move and where the move puts it; a door is reached
  at its opening, an enclosure at its box. Continuity: a prop's place
  changes only while held (it follows its holder), along a physics law's
  path that starts exactly where it was, or never. A move by physics leaves
  its prop where it was, unless it is a tumble's own move to rest; a prop
  comes to rest (`{ resting: true }`) only at its tumble's end, never starts
  at rest, and nothing else moves it while it tumbles. A tumble names no
  `from`: it falls from the mark of the state its move leaves. Fixtures are
  solid: no path and no tumble enters a fixture's box.
- **Agency is bounded by physics: reach through solids.** An enclosure is a
  fixture with a `door` on the floor plan, a door machine with
  `openStates`. A prop placed `{ inside: fixture }` is in it, and a move
  that takes it out or puts it in needs that door open just before the
  move. Nobody reaches through the shut oven door.
- **Every actor has a place on a plan.** With a floor plan, every actor
  has a place machine, so every character stands somewhere and the sight
  rule below always applies.
- **Between rooms out of sight, only sound and smell cross (G13).** Reading
  across is the director's error: the guard is fine, the blocking puts its
  reader out of sight. A
  `when` or a quantifier never reads a machine whose owner stands out of
  the acting character's sight. `heard: S` needs the sound to have reached
  the hearer's room, and the reacting event to start a reaction beat after
  it (`plus: "a reaction beat"`). `smelled: S` holds only once the smell has
  wafted between the rooms' centres at the one drift speed.
- **Orderings on the shared clock (G14 to G16)** are the script
  supervisor's checks over a solved story, not guards:
  `{ before, after, why }`. The before moves (a machine's or a group's)
  make a window that no after move falls inside, and an after move follows
  it.
- **One place per object.** An actor's place is its path or its place
  machine's mark; a prop's is its state's mark, its holder's place, its
  enclosure, or its door's opening or enclosure; a tumbling ornament is where its law puts it, and a
  resting one (`{ resting: true }`) where its tumble stopped, for
  `world(t)` and for the guards' sight alike. `world(t)` shares nothing
  mutable with the plan: its places and points are frozen copies.
- **Ornaments never break, and physics carries them forward.** The cat's
  swat gives an ornament a start (from where it hangs, toward a mark, and down); its tumble, a
  consequence in his act, falls under gravity, bounces with a coefficient
  of restitution, and rolls under rolling friction to wherever it stops,
  inside its room. `#cling` is its first floor contact.
- **The dog reacts.** During his `shy` event he steps away from the nearest
  moving ornament within his alert distance, at his own speed, within a
  short scoot and inside his room. That depends on the ornaments' earlier
  places, so it is simulated once when the story is solved, at a fixed step
  with no randomness, and `world(t)` samples the stored table. The shy lasts
  until the last ornament of its group comes to rest. A path he
  walks after a shy starts where the shy left him: the story is solved
  again from the shy's end until it stands still. A shy counts as a path
  for "one path at a time".
- **The dog's good deed is queries, not authored.** A `fetch` event (`{
  among, furthestFrom }`), which starts no earlier than the last of its
  group comes to rest, walks him from where the shy left him to the
  group's member resting furthest from the mark (a tie goes to the first in
  the group), takes it in his mouth at `#take`, and walks back to the mark;
  its moves name the group and stand for the chosen one. A `set down` event
  sets it down where he stands (its state's mark must be there). A `lie down`
  event (`{ near, clearOf }`) walks him to the nearest spot to the mark where
  his footprint lies on no ornament, no fixture and inside his room.
- **At the dog's paws is an outcome, not an aim.** `checkRestNear` checks
  afterward that, at the story's end, every tumbled ornament lies within a
  named distance of the dog.

## How to write a story

    const world = buildWorld({ inventory: buildInventory(inventory), machines, groups });
    const plan = buildFloorPlan(world, floorPlan);
    const solved = solveStory(world, events, plan);
    checkFinalStates(world, solved);
    checkOrderings(solved, orderings);
    checkRestNear(solved, { group: "high ones", actor: "dog", why: "..." });
    const snapshot = worldAt(solved, 12.5);

1. The inventory: actors, fixtures, props, furniture, each actor's means, and
   any actor's cap on the props it moves.
2. The machines: for each actor its place (a mark per state), its doings
   and its mood; for each prop its states, movers, means, places (a mark,
   `{ heldBy, hands }`, `{ heldBy, mouth: true }`, `{ inside: fixture }` or `{ resting: true }`; a door
   names `openStates` instead) and widths.
3. The floor plan: rooms, openings, fixtures (an enclosure names its door), marks, `soundReaches`,
   `smellReaches` and `outOfSight`.
4. The events: an actor, one anchor, a law, the moves, and what it emits,
   faces (a mark), gestures and shows on its face (by name).
5. The orderings the story needs across rooms, each with its why.

The test stories show each piece small: `tests/doorway_story.mjs` (machines
and guards), `tests/walking_story.mjs` (the plan and doors) and
`tests/two_rooms_story.mjs` (perception, tempo, hands, orderings and the
snapshot) and `tests/strike_story.mjs` (the strike, and with
`tests/fetch.test.mjs` the dog's good deed).

## Tests

From the repo root:

    node --test "v3/world/tests/*.test.mjs"
