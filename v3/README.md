# v3: the card, rewritten

v3 is superseded by v4 ([../v4/README.md](../v4/README.md)), which
simulates each scene instead. v3's story docs remain the story's truth,
and v4 imports its art (`draw/art/`) and projection (`crew/projection.mjs`).

v3 is a complete rewrite of the card. A frame is a pure function of the
movie time, built in five layers: the world, the layout, the cameras, the
drawing and the screen ([docs/architecture.md](docs/architecture.md)). The
roles behind each layer are in [docs/roles.md](docs/roles.md), and the
director's shot list is [docs/shots.md](docs/shots.md).

| folder | what it holds |
|---|---|
| `world/` | the story's world: inventory, machines, floor plan, events, `worldAt(solved, t)` ([world/README.md](world/README.md)) |
| `layout/` | the editor's screen: `layout(edit, m)`, panes, holds and transitions |
| `crew/` | the camera crew: `camera(shot, world, pane, plan)`, the projection, `checkFraming` |
| `draw/` | the renderer: `draw(world, camera, pane, ctx, set)`, with v1's art in `draw/art/` |
| `screen/` | the screen: a story module made a movie, and any frame drawn from its movie second |
| `story/` | the card's story: inventory, machines, floor plan, scene 1's events (`scene1.mjs`), and its shots and edit list (`scene1-shots.mjs`) |
| `demo/` | the demo world, a test fixture for the layers below the world (not the card's story) |
| `tools/` | `frames.mjs`, frames and contact sheets rendered headless |

## Status (2026-12-12)

The screen plays scene 1, outdoors (shots.md, shots 1 to 9), from the
truck pulling in to the heel kick; `play.html?demo` plays the demo world.

## Play and scrub

ES modules don't load from `file://`, so the page is served over http on
loopback:

    node v3/tools/serve.mjs [port]

serves the v3 folder (port 8130 by default) until stopped; open
`http://127.0.0.1:8130/v3/play.html`. Any static server of the repo's root
does as well.

- **Play and pause:** the button, or the space bar.
- **Scrub:** drag the bar; left and right step one frame (1/30 s), with
  shift one second; home goes to the start.
- `play.html?t=12.8` opens paused at movie second 12.8, and
  `play.html?still` shows the picture alone (the frames tool's mode).
- The line under the bar names each pane's shot and story second, and the
  stubs drawn (props and gestures not drawn yet, captioned).

**Choosing the story:** `play.html` imports `story` from one module
(`./story/scene1-shots.mjs`; `./demo/demo.mjs` with `?demo`). A story module exports
`story = { title, solve, edit }`: `solve()` gives the solved story, and
`edit` is the edit list with the crew's shots (`layout/layout.mjs`).
`screen/screen.mjs` settles each tripod's fixed framing over the span it
is on screen, once, at load.

## Render frames and contact sheets

    node v3/tools/frames.mjs <out folder> <from> <to> [step]

renders movie seconds `from` to `to`, every `step` (default 0.5), as
`<out>/<movie second>.png` at 960 by 540, and contact sheets of 16 frames,
4 across, as `<out>/sheet-<first>-<last>.png`, each frame captioned with its
panes. It needs headless Chromium through roc-apps' `tools/chromium.mjs`
(a sibling checkout), and fails on any error in the page. For one frame,
give the same second twice: `node v3/tools/frames.mjs /tmp/f 12.8 12.8`.

## Tests

    node --test --test-reporter=dot "v3/**/tests/*.test.mjs"

from the repo's root. The crew's tests run every pane of every demo frame
through the crew's checks; the drawing's run on a stand-in canvas, so no
browser is needed.
