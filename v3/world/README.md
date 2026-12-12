# v3/world: the world layer

Layer 1 of [the architecture](../docs/architecture.md): the closed
inventory, the state machines and the events that move them. The design is
[machines.md](../docs/machines.md); this code covers its gaps (section 9)
from the start. Plain JavaScript modules with no dependencies; nothing here
imports from v2.

| module | what it gives |
|---|---|
| `errors.mjs` | `WorldError`, which names the role that owns each error |
| `inventory.mjs` | `buildInventory`: actors, fixtures and props, furniture, and who may move what (G9, G10) |
| `machines.mjs` | `buildWorld`: machines as data, movers per move, guards (`when`, `all`, `none`, `any`, `on`, `forcedBy`), final states, groups (G1 to G5, G12) |
| `laws.mjs` | the laws of motion in closed form, and the named pauses |
| `geometry.mjs` | paths and points on the floor |
| `floorplan.mjs` | `buildFloorPlan`: rooms, fixtures' places, openings and their doors, walls, marks |
| `events.mjs` | `solveStory` and `checkFinalStates`: timed events (anchors, laws, consequences), each move checked against movers, guards and ties; walking on the plan (place moves at crossings, no walls, doors open where crossed, swung from beside them) |

Still to come: perception across rooms and the clock checks, props' places
and holders, and `world(t)`.

## Tests

Every rule has a planted error that it catches, beside a near miss that
passes. From the repo root:

    node --test "v3/world/tests/*.test.mjs"
