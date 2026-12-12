# The art's stubs, by event

Where a gesture isn't animated yet, the character is drawn in the closest
still pose with a caption saying what happens. This page lists them so
later lanes can burn the list down. `node v2/tools/stubs.mjs` prints the
first two tables from the code (v2/art/gestures.js `STUBS`, and the pats
it finds out of reach); keep this page in step with it.

## Captioned stubs (0)

None: the card is wordless apart from its sound lettering and her one
line. Each stub that was captioned is posed now, roughly:

| event | who | what happens | drawn as |
|---|---|---|---|
| 1.4 | robot | he climbs out of the cab | at the wheel, through the cab windows, then walking from the cab door; the cut covers the climb |
| 1.25 | robot | he thinks of the shears in the truck | a hand to his chin, a thought bubble of the red-handled shears (render.js `thought`), then a "!" |
| 3.10 | robot | he stands the tree up and screws it into the stand | hands on the trunk, then crouched at the stand turning a hand; the tree tips up by the solve's lean |
| 4.6 | robot | he goes cross-eyed at the purple on his brow | his head tips up, his eye wide and the pupil rolled up and in at his brow (robot.js `eyeAt`), then down at his chest |
| 5.2b | wife | she takes out a dish | standing at the fridge, a dish in her hand |
| 5.7 | wife | she pulls on the mitts | (the second part) at the oven, tugging the mitts on |
| 6.4a | wife | on his first OW she slips off the mitts and holds them out | her hands together at her chest, tugging, then the mitts held out to him |
| 6.9 | wife | she pulls the mitts onto his hands | (the second part) her hands at his |
| 8.9a | dog | the dog gobbles the slice | sitting, wagging, chewing over the plate; the slice gone halfway; GULP |
| 8.13 | dog | the dog licks his hand | lying, his head up to him, "lick lick" |

## Pats out of his reach (0), captioned

None: `by the armchair` moved within a pat's reach of the cat (7.6), as the
lawn marks did for the dog (1.13).

| event | who | what happens |
|---|---|---|

## Animated roughly (not captioned)

Gestures that move, but more simply than the old card's keyframes:

| event | what's rough |
|---|---|
| 1.8 | he pulls at the bundle's end in the bed; the tree stays in the bed until the carry starts, then jumps to his arms |
| 1.12 | he crouches with the bundle; it drops from carried height to the lawn at the event's end |
| 1.18, 2.16c | the hatch opens; the scissors appear in, and the shears vanish from, his hand at the state change |
| 1.24 | the bent scissors fly from his hand in an arc to where they lie |
| 2.5 | the tree's spring back from the doorway isn't drawn (it stays jammed) |
| 2.13 | the thought bubble is the old card's (`Scene1.idea`), drawn only in a full frame |
| 2.16a, 4.7, 4.9 | the magnetism panel on his forearm, the old card's `dialPanel`: the bars light and go out |
| 2.20, 2.21 | the netting flies from the tree's middle onto him (the old card's `bag`) |
| 3.13 | a stagger and arms up; no trip over the dog's body |
| 5.11 | the empty box rides at his hands |
| 6.13b | the cat tiptoes out along a branch (`branch tip`), then crouches with his head down over the dog; no paw-by-paw creep |
| 6.21 | her near hand saws back and forth over the counter |
| 7.8 | the lecture: the stray held up, a wagging finger, steam; no jab at the shards |
| 8.12 | crouched, his hand on the dog's head; no stroke |

The robot faces where his last walk left him unless a gesture names what
he looks at, so a turn between two events is a cut, not a swing.
