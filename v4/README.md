# v4: every frame leads to the next

v4 shoots the card the way a set does: one scene at a time, each run once,
frame by frame, and stored. Its first scene is 1a, the arrival: from the
truck on the street to the tree set down halfway across the lawn.

## The frame

Every frame (`world/sim.mjs`), in this order:

1. Free objects move on their momentum from the last frame (the door
   swinging, the tree falling).
2. Carried objects wait for their actor.
3. Actors perceive the world: what moved in step 1, everyone else where they
   were, the last frame's sounds, and the choices already made this frame.
4. Actors choose: the scene's primary first, then the rest by rank (wife,
   husband, cat, dog).
5. Actors move. A position moves by the last frame's velocity; this frame's
   acceleration changes the velocity, which shows only in the next frame
   (`world/body.mjs`). A body can change its mind in a frame, but not where
   it is.
6. Carried objects move with their actor, and a rider with his vehicle.

## The call sheet

A scene (`scenes/arrival.mjs`) is a call sheet. For each actor it lists the
directions, each perhaps waiting on a cue the actor must perceive (the wife
waits for the truck door's clunk). It also lists the standing orders (the
dog goes to his owner and keeps clear of the tree; the cat stays on the
sill). It sets no times. Each direction ends when it is true in the world,
and the scene takes its natural length. Its last frame is saved as the next
scene's starting state, for continuity.

## The layout

| Folder | What it holds |
|---|---|
| `world/` | every dimension of the house and lot in one place (`plan.mjs`: change a number there and the rooms, walls, front, spots, truck's parking and camera follow), the frame loop (`sim.mjs`), how bodies move (`body.mjs`), and the house as the world uses it (`house.mjs`: rooms, paths, walls) |
| `actors/` | one module per actor: its gait, its pose limits, what it knows how to do, and its standing orders |
| `props/` | the tree: in the bed, held, or falling to the ground |
| `scenes/` | the call sheets, their cameras and their end states |
| `draw/` | one stored frame through one camera (`draw.mjs`): the set and the house's exterior drawn from the plan (`set.mjs`, `exterior.mjs`), the figures in v1's art (`figures.mjs`), the painter's helpers (`painter.mjs`) |
| `tests/` | continuity in every frame (nothing jumps, turns too fast, or passes through a wall) and each scene's end state |

## Running it

    node --test "v4/tests/*.test.mjs"
    node v4/tools/run.mjs 1                       # the scene as text, a line a second
    node v4/tools/frames.mjs <out> 0 47 1         # PNGs and contact sheets

To open `play.html`, serve the lane's root over http, because v4 imports
v3's art.
