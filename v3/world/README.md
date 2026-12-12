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
| `machines.mjs` | `buildWorld`: machines as data, movers per move, guards (`when`, `all`, `none`, `any`, `on`), final states, groups (G1 to G5, G12) |
| `events.mjs` | `applyEvent`, `replay` and `checkFinalStates`: events in order, each checked against movers, guards and ties |

Still to come: event times and the laws of motion, doors and the floor
plan, perception across rooms and the clock checks, and `world(t)`.

## Tests

Every rule has a planted error that it catches, beside a near miss that
passes. From the repo root:

    node --test "v3/world/tests/*.test.mjs"
