# xmas_card

An animated Christmas e-card: a short cartoon drawn on a canvas in plain
JavaScript. A robot buys a Christmas tree, and nothing goes quite to plan.

## Versions

- **v4** (`v4/`, being built): the card shot the way a set does. Each
  scene is simulated, frame by frame: the actors perceive, choose and
  move, following a call sheet, and a camera crew films them; all four
  actors are 3-D models. Scene 1a, the arrival, is nearly done. Start
  with [v4/README.md](v4/README.md).
- **v3** (`v3/`): the rewrite before it, a frame as a pure function of
  time. Its story docs ([v3/docs/](v3/docs/): characters, roles, machines,
  shots) remain the story's truth, and v4 still imports its art and
  projection.
- **v2** (`v2/`): the card the root `index.html` plays (below).
- **v1**: the old card (`old.html` and the root's scripts).

## Running v2

Open `index.html` in a browser. There is no build step and nothing to
install. It plays the card's second version, v2 (under `v2/`): the story
written as events, solved for its timing, and shot by a crew of camera
operators (`v2/docs/engine-design.md`). The player has play and pause and
a slider to scrub the timeline; the arrow keys step a tenth of a second.
It opens on a welcome, and plays when the visitor presses "Just watch".
The story's beats, the shots and the screenplay are shown only in
director's mode, which also marks the notes already written on the
timeline. Every URL in the page is relative, since the card is served
under its own folder.

The first version, the old card, is `old.html`. It no longer plays as the
card, but its files stay: v2 loads its art modules (`motion.js`,
`tree.js`, `world.js`) as they are, and `welcome.js` serves both.

## What is here

- `v2/`: the card. `v2/index.html` is the bare v2 page for the frame tool
  (no welcome); `v2/player.js` the player; `v2/director.js` director's
  mode; `v2/engine/screenplay.js` the directors' screenplay, generated
  from the events; `v2/story/beats.js` the beats' titles. `node
  v2/tools/beats.mjs` prints the beat sheet, and
  `v2/tools/directorcheck.mjs` checks the welcome and director's mode.

The old card's files:

- `script.js`: the script as data: the timed beats, the shots (each with
  its camera, technique and why in words) and the holds. `node
  tools/beats.mjs` prints it as a beat sheet with every time worked out.
- `player.js`: the timeline, the controls and the frame loop.
- `scene1.js`: the outdoors, from the truck to the tree going in at the
  door; `indoors.js`: everything in the house after that. Each works out
  a frame for a given second and draws it.
- `robot.js`, `tree.js`, `pets.js`: the characters (the pets are a dark
  grey cat and a brown dog, drawn from skeletons that pose and blend).
- `motion.js`: easing, reaching, walking and a seeded random.
- `placeholder.js`: the cards that stand in for beats not drawn yet.
- `world.js`: the 3D world (the street, the houses, the truck, the rooms
  inside his house), its cameras and its painter; `docs/porting.md` is the handoff for porting
  scenes 2 to 6 into it.
- `tools/`: `frames.mjs` renders chosen moments to PNG with headless
  Chromium; `sheet.mjs` makes contact sheets; `pops.mjs` finds jumps;
  `cutcheck.mjs` checks the cut's held frame is drawn in the world;
  `beats.mjs` prints the beat sheet; `shotcheck.mjs` checks every shot's
  words.
- `welcome.js`: the welcome every visitor sees first, with "Just watch"
  and a director's name and password; `director.js`: director's mode,
  loaded only once they are given, each note sent with the director's
  name; `docs/how-to-direct.md` is the guide
  for directors, and `tools/directorcheck.mjs` checks both.

## v2's status (2026-12-10)

Drawn in the 3D world, scene 1 through the fake nap (to 2:36), and that's
the current cut, then "to be continued"; `?full` plays on past it, with
placeholder cards for the beats not drawn yet.

## Authorship

The code is written by AI coding agents (Claude), with human supervision.

## License

The Universal Permissive License (UPL), Version 1.0; see [LICENSE](LICENSE).
