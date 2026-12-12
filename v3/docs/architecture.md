# The card's architecture

The card is a complete rewrite. The earlier code (v2's engine, art and
tools, and v1's script.js) is a source to crib from, especially its
drawing routines and its laws of motion, never a base to patch.

A frame is a pure function of the movie time. Any frame can be drawn on
its own, so scrubbing, director's mode and the frame sheets all jump
straight to a second.

## The layers, in order

Each layer reads only the layers above it and never changes what they
decided.

1. **The world** (set and props, the actors, the script supervisor's
   machines). The story is a list of events. Every actor and prop is a
   state machine ([machines.md](machines.md)), and the four actors and
   the props move through one 2D floor plan. Laws of motion turn each
   move into places over time. `world(t)` gives a snapshot at story time
   `t`: for every object its state, its place on the floor plan and who
   holds it; for every actor also its facing, its gesture and its face.
   The world knows nothing of cameras, panes or frames.
2. **The layout** (the director and the editor). Before any camera is
   placed, `layout(t)` decides the screen at each moment: one pane or
   two, each pane's rectangle on the screen, and what each pane covers
   (its subject, its room). This is where a split screen is decided,
   and where holds map movie time to story time.
3. **The cameras** (the camera crew). `camera(shot, world(t), pane, plan)`
   gives a position, aim and lens, and it composes for the pane it is
   given: a camera that has half the screen shoots a half-screen frame.
   A tripod holds one framing (its `hold`, computed once from its
   subjects over the shot's span) and moves only by deliberate yaws and
   tightens; only the handheld camera follows the action frame by frame,
   reading where its subjects are in the snapshot. The floor plan is an
   explicit argument, for the room a camera stands in and what it sees.
4. **The drawing** (the renderer). `draw(world(t), camera, pane, plan)` paints
   one pane: the set, the props where they are, and the actors at their
   places with their gestures and faces, through that camera. It has no
   story logic and no timing.
5. **The screen.** At movie time `m`, for each pane in the layout: take
   the world at the pane's story time, aim the pane's camera at it, and
   draw into the pane's rectangle. At most two panes.

## A 2.5D world

The world is a 2D floor plan with a height for every object: two and a
half dimensions. Only falling things need real 3D, and the ornaments'
falls are the one place that matters: they fall, bounce and roll under
gravity in three dimensions. Nothing flies or swims, so nothing else
needs a richer model, and the world layer enforces both halves: an actor
stands on the floor or on a surface the floor plan gives as data (a
fixture's top, the tree's branches), and nothing is ever inside a wall, a
fixture or a furniture prop standing at its mark. Things are held (in hands or a mouth), worn or
attached (the pink ornament on his back, the star on his antenna, the
pine needle on the cat's paw, the mitts on his hands: they move with
their wearer and take no hands), resting on a place, or carried by a
physics law.

## Behavior: intent and texture

An actor's behavior has two sources. **Intent** comes from the script:
events, which drive the story. **Texture** comes from reacting: small,
simulated responses to what the actor perceives (a tail wag, a sniff, a
step back from the nearest ornament), which make the film watchable but
never change the story. Each actor reacts through his theory of mind
(characters.md, "What each believes").

Every actor's body follows rules borrowed from rocco-soccer: he goes face
first, his head leads his body, he turns at a human rate, and nothing is
choreographed (no two actors start the same gesture in the same instant).
The audit checks them on the sampled frames. The one exception is the
robot squirming out of the bag at the second sproing: real physics there
would spoil the joke.

## Clocks as types

Story seconds and movie seconds are distinct types, never bare numbers,
and they cross in one module, as rocco-soccer's clocks do.

## Where the checks sit

The checks sit at the layers' boundaries:

- The script supervisor reads world snapshots: the counts, continuity,
  and the rules in machines.md. Its backstop is one physics audit:
  sampling the world at small fixed steps through the whole movie, it
  checks physical truth on positions alone, however the story was
  written. Nothing is inside a wall or a piece of furniture; nothing
  moves unless it is held, worn or carried by a physics law that starts
  where it was; every change of hands happens within reach, in height
  too; every physics effect starts where its cause touched. The rules
  at construction stay, as early and friendlier errors.
- The camera crew checks framing from a snapshot, a camera and its pane.
- The editor checks pacing on the layout's timeline.

Every error names the role that owns it.
