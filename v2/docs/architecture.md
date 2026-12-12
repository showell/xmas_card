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
3. **The cameras** (the camera crew). `camera(shot, world(t), pane)`
   gives a position, aim and lens, and it composes for the pane it is
   given: a camera that has half the screen shoots a half-screen frame.
   A camera follows the action by reading where its subjects are in the
   snapshot.
4. **The drawing** (the renderer). `draw(world(t), camera, pane)` paints
   one pane: the set, the props where they are, and the actors at their
   places with their gestures and faces, through that camera. It has no
   story logic and no timing.
5. **The screen.** At movie time `m`, for each pane in the layout: take
   the world at the pane's story time, aim the pane's camera at it, and
   draw into the pane's rectangle. At most two panes.

## Where the checks sit

The checks sit at the layers' boundaries:

- The script supervisor reads world snapshots: the counts, continuity,
  and the rules in machines.md.
- The camera crew checks framing from a snapshot, a camera and its pane.
- The editor checks pacing on the layout's timeline.

Every error names the role that owns it.
