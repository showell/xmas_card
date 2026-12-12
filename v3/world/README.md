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
| `inventory.mjs` | `buildInventory`: actors, fixtures and props, furniture, who may move what, each actor's means (hands, paw, foot, mouth) and its cap on the prop moves it makes, required for an actor with a mouth (G9, G10) |
| `machines.mjs` | `buildWorld`: machines as data, movers and means per move, guards (`when`, `all`, `none`, `any`, `on`, `forcedBy`, `heard`, `smelled`), final states, groups, places (held, worn, at a mark, inside, resting), a prop's widths, mood tempo (G1 to G5, G11, G12, G13) |
| `laws.mjs` | the laws of motion in closed form, the named pauses, the reaction beat, the smell's drift, the mood tempo factors, a knocked ornament's tumble (fall, bounces, roll), a flung prop's arc, the dog's shy, and his fetch, set-down and lie-down |
| `geometry.mjs` | paths and points on the floor |
| `physics.mjs` | physical truth's one home: every predicate the construction checks and the audit share (solids in 2.5D, standing, place regions, reach, hands and mouths in use, carrying, causes, the fall speed limit) |
| `frozen.mjs` | `frozenCopy`, and `frozenMap`, a Map that refuses changes |
| `floorplan.mjs` | `buildFloorPlan`: rooms, fixtures' places (solids up to their height), openings and their doors, enclosures (a fixture with a door, the oven), walls, marks (with heights), surfaces to stand on, how far sound and smell carry, and which rooms are out of sight |
| `events.mjs` | `solveStory` and `checkFinalStates`: replays the moves a moment at a time against movers, means, guards and ties, and ends by running the physics audit |
| `lint.mjs` | the events' format: fields, names, actors, anchors, pauses, consequences |
| `timing.mjs` | every event's times and marks at its actor's tempo; moments named by their anchor chains; moves timed |
| `walking.mjs` | paths resolved from their marks, crossings timed, and the plan's rules on the solved story |
| `perception.mjs` | emissions, state guards, and what a character could see, hear and smell (G13) |
| `deed.mjs` | the dog's deed resolved by its queries, and each actor's cap on its prop moves |
| `tumbles.mjs` | which prop a tumble carries, its law's args from where the prop hangs, and its check against the solids |
| `audit.mjs` | `auditStory` and `checkAudit`: the physics audit, the backstop for physical truth on positions alone (below) |
| `queries.mjs` | the dog's good deed as queries: which ornament he fetches (the one resting furthest from the tree's foot) and where he lies (the nearest spot on no prop), each with a named rule for ties |
| `reactions.mjs` | `simulateReactions`: the dog shying from the moving ornaments, the one motion that isn't closed form, simulated once when the story is solved and stored as tables |
| `orderings.mjs` | `checkOrderings`: the script supervisor's orderings on the shared clock (G14, G15, G16) |
| `snapshot.mjs` | `worldAt(solved, t)`, the architecture's `world(t)`, every place with its height and `position` [x, z, height]; `count(solved, group, states, t)` (machines.md 7.1); and `checkRestNear`, the supervisor's check that the knocked ornaments rest at the dog's paws |

## The rules

Each rule is a check that throws a `WorldError` naming its owning role, and
each is proven in `tests/` by a planted error beside a near miss that passes.

- **The inventory is closed.** Every object is one actor, fixture or prop;
  nothing else appears. A fixture has no machine; every prop and actor has
  one. Only an actor strong enough moves furniture.
- **An actor makes at most its cap of prop moves.** `propMovesAtMost: { dog: 2 }`
  is checked over the solved story, counting moves, not props: the dog's
  fetch and set-down (machines.md 1), so he can't pick the same one up again.
  The cap is required data for an actor with a mouth: limited means come
  with their limit. Otherwise an actor makes exactly the moves the machines
  name it as mover for.
- **Machines are data.** States, moves (`a -> b`, chains, `a <-> b`),
  guards, final states and groups. A final state is one state, absorbing,
  or a set `"a | b"` closed as a whole: every state reachable from the set
  can reach the set again (a knocked ornament on the floor may be fetched,
  but only to the tree's foot). The end check holds every machine to it.
- **Every prop move has movers and a means.** Means are `hands 1` or
  `hands 2`, `paw`, `foot`, `mouth`, or the physics means `static`, `gravity`
  and `spring`. Each mover has the body for it: the cat has a paw and no
  hands, and the dog has only his mouth.
- **A mouth holds one small prop.** A prop's place may be `{ heldBy, mouth:
  true }`; it is no wider there than the mouth's `holdsUpToMetres`. A move by
  mouth takes a prop into its mover's mouth or sets it down out of it, and
  nothing else (no door), and a move into a mouth needs it empty. A move out of a held place (a hand or
  a mouth) is made by its holder, or by physics.
- **Hands are finite (G11, required), from the start.** A held prop sits
  in 1 or 2 of its holder's hands, and a move by hands needs that many free
  hands of its mover at its moment, not counting the props it moves. So
  with the tree in both arms he heels the door shut by foot, and the turkey
  needs both hands. One predicate (physics.mjs `capacityFails`) holds it at
  the start, at every move's moment and at every audit sample. A held prop's other machines (the
  turkey carved in his arms) are moved by its holder with no extra hand.
- **Worn places take no hands.** A place may be `{ wornBy: actor, at }`, at
  one of the spots in `WORN_SPOT_HEIGHT_METRES` (hands, chest, back, head,
  antenna, paw; hands and chest need a wearer with hands, paw one with a
  paw): the scissors in his chest hatch, the zapped ornaments on his chest, the
  pink ornament on his back, the star on his antenna, the needle on the
  cat's paw, the mitts on his hands. It moves with its wearer at the
  spot's height. Anyone puts a prop on a wearer or takes it off, within
  reach; a physics move puts one on only the actor whose act causes it.
  Static puts one on the charged body with no path (the zap); a spring or
  gravity carries one onto a body or the ground only along a law's path, a
  fling (the bag the second sproing throws onto him). With the mitts worn, his hands are free for the
  turkey, and she hands them over by one move of hers.
- **A prop rides on or in another prop.** A place may be `{ on: prop, at?:
  [x, z, height] }`: the tree in the truck's bed, the bag and the rope on the
  tree he carries, the ornaments and the star in their box. It is where its
  carrier is, by the same rule (held, worn, at a mark, riding in turn), `at`
  its offset in the carrier's frame (x to its right, z ahead; a prop faces its
  holder's, wearer's or carrier's way, north at a mark), on the carrier's top
  if it has one (physics.mjs `ridingAt`). The audit's continuity lets a rider
  move only with its carrier, which is checked in turn; a carrier is a prop
  with a place of its own, never a door, and nothing rides in a circle.
- **A furniture prop has a height.** `heightMetres` beside its widths: it is
  solid from the floor up to there (to the ceiling if it gives none), and its
  top is a surface a prop rides on (the ornament box on the side table).
- **A drive is a vehicle's pace** (laws.mjs `drive`, `{ to: [marks] }`): its
  own speed, eased in and out, never scaled by mood; only its driver drives,
  holding the vehicle in both hands at the wheel as it starts; the audit lets
  him go at its top speed.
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
- **Physics is a consequence** in the causing character's act. Ties: an
  `on`-tied move is made in the same event as its tie (the tree carried in
  on his crossing); a `forcedBy`-tied move in the same act at the same
  moment as its forcing move (his fall comes with the sproing, never a beat
  before or after). A consequence carries only physics:
  its prop moves are by `static`, `gravity` or `spring`, and its actor's own
  machines move only as his body's reactions (thrown back); a move by hands,
  foot, paw or mouth there is refused. A prop move by a physics means
  (`static`, `gravity`, `spring`) sits in a consequence event (`of`), never
  in the act itself: the third snip moves the rope, and the sproing and his
  being thrown back are its consequences, anchored `with` the snip.
- **Walking.** A place move happens only on a path, at its crossing; no
  wall is crossed and no solid entered; a door is crossed only while open
  (as it stood just before the crossing, like a guard), and swung from
  beside it. Everything the walker carries, held or worn, fits the opening.
- **An actor's place has one source of truth.** A place state holds a
  region: its mark's room, or, where the room holds another of the
  machine's places, within `PLACE_REGION_METRES` of its mark. A path's last
  place move ends with the body inside its new state's region, and the
  audit holds every actor at rest to its region at every sample.
- **Nothing flies.** An actor stands on the floor or on a surface the plan
  gives as data: a fixture's top (its `heightMetres`), or a named
  `surface` (the tree's branches, where the cat perches). Every mark an
  actor's place names, and every mark a path walks to, is one to stand on.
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
- **A 2.5D world.** Every place has a height: a mark is `[x, z]` on the
  floor or `[x, z, height]` (a branch, the cat's perch in the tree); a
  fixture is a solid up to its `heightMetres` (to the ceiling if it gives
  none), and so is a furniture prop standing at its mark (a square as wide
  as it is, up to its `heightMetres`, to the ceiling if none); a mark may stand on top of a solid, never
  inside; a path climbs between its points' heights, and solidity is read
  in 3D along it (a branch above the 0.4 m tree stand is free); a held prop
  is at its holder's hand or mouth height, a worn one at its spot's. Only
  the laws that carry a prop are real 3D. A tumble names no `from` and no
  height: it falls from the mark of the state its move leaves, at that
  mark's height, and its move to rest is at `#rest`. A fling names no args:
  it flies from where its prop is to where its move puts it, landing at
  `#land`.
- **Physical truth has one home (`physics.mjs`).** Solidity, standing,
  place regions, reach, hands and mouths in use, carrying, causes and the
  fall speed limit are predicates there; the construction checks call them
  for an earlier, friendlier message, and the audit calls the same ones, so
  no two checks can disagree.
- **The physics audit (`audit.mjs`) is the backstop for physical truth.**
  solveStory runs it on every story, and refuses one that fails. It
  samples the world every `AUDIT_STEP_SECONDS` (1/30 s) and at every
  moment a move falls on, and checks positions alone: (a) nothing is in a
  wall or inside a solid (actors walking, shying and lying; props resting,
  held and carried), and the dog's footprint is clear of every solid and
  every prop on the floor; (b) continuity: a prop moves only while held or
  worn (with its holder), or carried by a physics law whose path starts
  exactly where it was and ends where its move puts it, and nothing else
  moves it while a law carries it; a move between two places, neither held
  nor worn, leaves it where it was; a prop is at rest only once its tumble
  stops; actors keep under a speed limit, a tumbling prop under the
  fastest fall the plan allows (from its highest mark), a flung one under
  its arc's speed; (c) every prop move by a body has its mover's 3D reach
  (`REACH`: so far along the floor, from so low to so high above where the
  mover stands; the dog's mouth reaches only low) around the prop where it
  is and where it goes; (d) every physics effect starts where and when its
  cause touched: a consequence's move by gravity or spring, a tumble and a
  fling start at the moment a body in the same act touched a prop within
  `TOUCH_METRES`; static within `STATIC_FIELD_METRES` of the charged body;
  (e) hands and mouths are never over capacity; (g) an actor at rest
  stands on something, inside its place state's region. Each violation is
  reported once per rule, at its first sample, with the role that owns it
  (the director's blocking; set and props' placing of a prop at a mark
  inside a fixture). (f), the counts and the final states, are queries the
  caller runs on a whole story (`count`, `checkFinalStates`). Some audit
  messages are backstops no story reaches, because a construction check
  calls the same predicate first: (e) at a sample, (g) standing on
  nothing, and in (b) at rest while carried, faster than its law, and moved
  neither held, worn nor carried.
- **Agency is bounded by physics: reach through solids.** An enclosure is a
  fixture with a `door` on the floor plan, a door machine with
  `openStates`. A prop placed `{ inside: fixture }` is in it, and a move
  that takes it out or puts it in needs that door open just before the
  move. Nobody reaches through the shut oven door.
- **Every story is solved on a floor plan.** There is no physics-free
  world: solveStory refuses a story without one. Every actor has a place
  machine, so every character stands somewhere and the sight rule below
  always applies.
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
  enclosure, its wearer, or its door's opening or enclosure; a tumbling
  ornament is where its law puts it, and a resting one (`{ resting: true }`)
  where its tumble stopped, for `world(t)` and for the guards' sight alike.
  A prop at rest that no tumble carried there is the director's error. The
  solved story keeps frozen copies of the caller's events and places; the
  plan, the world, the solved story and `world(t)` are frozen through (their
  Maps and Sets too: frozen.mjs), so nothing a caller changes reaches another.
- **Ornaments never break, and physics carries them forward.** The cat's
  swat gives an ornament a start (from where it hangs, toward a mark, and down); its tumble, a
  consequence in his act, falls under gravity, bounces with a coefficient
  of restitution, and rolls under rolling friction to wherever it stops,
  inside its room. `#cling` is its first floor contact.
- **The dog reacts.** During his `shy` event he steps away from the nearest
  moving ornament within his alert distance, at his own speed, within a
  short scoot and inside his room. That depends on the ornaments' earlier
  places, so it is simulated once when the story is solved, at a fixed step
  with no randomness, and `world(t)` samples the stored table. He never
  steps into a fixture. The shy lasts until the last ornament of its group
  comes to rest. A path he
  walks after a shy starts where the shy left him: the story is solved
  again from the shy's end until it stands still. A shy counts as a path
  for "one path at a time".
- **The dog's good deed is queries, not authored.** A `fetch` event (`{
  among, furthestFrom }`), which starts no earlier than the last of its
  group comes to rest, walks him from where the shy left him to the
  group's member resting furthest from the mark (a tie goes to the first in
  the group), takes it in his mouth at `#take`, and walks back to the mark;
  its moves name the group and stand for the chosen one (naming a member
  outright is refused). A `set down` event sets it down where he stands
  (its state's mark must be there). A move into or out of a mouth is made
  only by these two events, so no story bypasses the query. A `lie down`
  event (`{ near }`) walks him to the nearest spot to the mark where his
  footprint lies on no prop on the floor, no solid, and inside his room:
  the query and the audit read one list (snapshot.mjs `floorPropsAt`, and
  the solids then), which solveStory finds by solving again, as for the shy.
- **At the dog's paws is an outcome, not an aim.** `checkRestNear` checks
  afterward that, at the story's end, every tumbled ornament lies within a
  named distance of the dog.

## Constants to tune when drawn

Each of these is a number no story fact gives; each lives once, where named,
and is to be tuned when the card is drawn:

| constant | value | where | what |
|---|---|---|---|
| `REACH` | hands 1.0 m along, 0 to 1.9 m up; foot 0.9 m, 0 to 0.5; paw 0.5 m, -0.4 to 0.6; mouth 0.3 m, 0 to 0.45 | physics.mjs | each body means' reach; the treetop the star goes on must sit within the hand's 1.9 m above where he stands |
| `STATIC_FIELD_METRES`, `STATIC_BODY_HEIGHT_METRES` | 1.5 m, 1.0 m | physics.mjs | how far his charge pulls, from the middle of his body |
| `TOUCH_METRES` | 0.3 m | physics.mjs | how near its cause's touch a physics effect starts |
| `PLACE_REGION_METRES` | 0.5 m | physics.mjs | how near its mark an actor stands in a place that shares its room |
| `DOOR_HEIGHT_METRES` | 2.0 m | physics.mjs | how high a door or an enclosure is reached |
| `HELD_HEIGHT_METRES`, `WORN_SPOT_HEIGHT_METRES` | hands 0.9, mouth 0.3; hands 0.9, chest 1.2, back 1.1, head 1.6, antenna 1.9, paw 0.05 | physics.mjs, machines.mjs | where a held or worn prop sits above its holder |
| `AT_THE_PAWS_METRES` | 1.0 m | snapshot.mjs | how near the dog a knocked ornament rests to count as at his paws |
| `DOG_LYING_METRES` | 0.7 m | queries.mjs | the dog's footprint, curled up |
| `DRIVE_METRES_PER_SECOND` | 3.5 m/s | laws.mjs | a drive's average speed; its top speed, mid-way, is half again as fast |
| `ACTOR_SPEED_LIMIT_METRES_PER_SECOND` | 4.0 m/s | audit.mjs | the fastest any actor moves |
| `FLING_APEX_METRES` | 0.3 m | laws.mjs | how far above its higher end a flung prop's arc tops out |

The tumbling speed limit is no constant: it is the fastest fall the plan
allows, the swat's start from its highest mark (physics.mjs `fallSpeedLimit`).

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
   `{ heldBy, hands }`, `{ heldBy, mouth: true }`, `{ wornBy, at }`, `{ inside: fixture }` or `{ resting: true }`; a door
   names `openStates` instead) and widths.
3. The floor plan (required): rooms, openings, fixtures (an enclosure names its door; a solid's `heightMetres`), marks (`[x, z]` or `[x, z, height]`), `surfaces` to stand on above the floor, `soundReaches`,
   `smellReaches` and `outOfSight`.
4. The events: an actor, one anchor, a law, the moves, and what it emits,
   faces (a mark), gestures and shows on its face (by name).
5. The orderings the story needs across rooms, each with its why.

The test stories show each piece small: `tests/doorway_story.mjs` (machines
and guards), `tests/walking_story.mjs` (the plan and doors) and
`tests/two_rooms_story.mjs` (perception, tempo, hands, orderings and the
snapshot) and `tests/strike_story.mjs` (the strike, and with
`tests/fetch.test.mjs` the dog's good deed). `tests/audit.test.mjs` plants an
error for each of the audit's checks beside a near miss, with the worn
places (the zap, the needle, the mitts); `tests/place.test.mjs` the place
regions and nothing flies; `tests/fling.test.mjs` the bag the spring flings;
`tests/rides.test.mjs` riders and a furniture prop's top; `tests/drive.test.mjs`
the drive and the chest.

## Tests

From the repo root:

    node --test "v3/world/tests/*.test.mjs"
