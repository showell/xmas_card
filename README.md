# xmas_card

An animated Christmas e-card: a short cartoon drawn on a canvas in plain
JavaScript. A robot buys a Christmas tree, and nothing goes quite to plan.

## What is here

- **[v4/](v4/README.md)**: the card, shot the way a set does. Each scene is
  simulated frame by frame: four actors (the robot husband, the robot wife,
  their dog and their cat), all 3-D models, perceive, choose and move,
  following a call sheet, and a camera crew films them. Its README is the
  place to start, and lists the scenes shot so far; the editor's cut
  (`v4/crew/editor.mjs`) plays them in order.
- **[docs/story/](docs/story/README.md)**: the story, which every version
  of the card has told: the characters, the roles on the set, the props'
  machines, the shots, and the earlier tellings of the whole card.
- **[docs/review-personas.md](docs/review-personas.md)**: how a cut is
  reviewed, persona by persona.

[rocco-soccer](https://github.com/showell/rocco-soccer) is a close cousin:
in both animations the actors' behavior emerges from what each one
perceives and chooses, rather than being scripted move by move.

Earlier versions of the card (v1 to v3) are in the git history; their story
lives on in docs/story/.

## Running it

ES modules don't load from `file://`, so serve the repo's root (or the v4
folder) over http and open `v4/play.html`. The tests and tools run under
Node from the repo's root; v4/README.md lists them.

## Deploying

`shale scripts/deploy.shale`, from the repo's root, puts main as pushed
live at https://xmas.lynrummy.com (the card's page, `/play.html`), its modules bundled into one script by `v4/tools/bundle.mjs`. Its header says what it checks; the site
block it installs is `ops/xmas.lynrummy.com.caddy`.

## Authorship

The code is written by AI coding agents (Claude), with human supervision.

## License

The Universal Permissive License (UPL), Version 1.0; see [LICENSE](LICENSE).
