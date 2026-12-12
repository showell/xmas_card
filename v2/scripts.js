// The card's scripts, in load order: the one list every page and tool
// loads. Each path is relative to the repository's root. The old card's
// world and art modules come first, then v2's engine, its art, the story
// and the director-only screenplay. `page` marks a script only a page
// runs: drawing, the art and the screenplay need a canvas or the DOM, so
// the Node tools (tools/load.mjs) leave them out.
//
// In a page, this script writes a <script> tag for each, relative to where
// it was itself loaded from, so the card's page (index.html at the root)
// and the bare frame page (v2/index.html) load the same list. A page then
// loads v2/player.js (and the card's page welcome.js) after it.
"use strict";

var CARD_SCRIPTS = [
  { src: "motion.js" },
  { src: "tree.js" },
  { src: "world.js" },
  { src: "v2/engine/floorplan.js" },
  { src: "v2/engine/machines.js" },
  { src: "v2/engine/laws.js" },
  { src: "v2/engine/mood.js" },
  { src: "v2/engine/events.js" },
  { src: "v2/editor/clock.js" },
  { src: "v2/crew/projection.js" },
  { src: "v2/engine/adapter.js" },
  { src: "v2/engine/stage.js" },
  { src: "v2/engine/gaze.js" },
  { src: "v2/engine/crew.js" },
  { src: "v2/editor/movie.js" },
  { src: "v2/engine/render.js", page: true },
  { src: "robot.js", page: true },
  { src: "pets.js", page: true },
  { src: "scene1.js", page: true },
  { src: "v2/art/props.js", page: true },
  { src: "v2/art/gestures.js", page: true },
  { src: "v2/engine/poses.js", page: true },
  { src: "v2/art/figures.js", page: true },
  { src: "v2/engine/screenplay.js", page: true },
  { src: "v2/story/machines.js" },
  { src: "v2/story/crew.js" },
  { src: "v2/story/scene1.js" },
  { src: "v2/story/scene2.js" },
  { src: "v2/story/scene3.js" },
  { src: "v2/story/scene4.js" },
  { src: "v2/story/scene5.js" },
  { src: "v2/story/scene6.js" },
  { src: "v2/story/scene7.js" },
  { src: "v2/story/scene8.js" },
  { src: "v2/story/lettering.js" },
  { src: "v2/story/faces.js" },
  { src: "v2/director/beats.js", page: true },
];

if (typeof document !== "undefined") {
  const root = document.currentScript.src.replace(/v2\/scripts\.js(?:[?#].*)?$/, "");
  for (const s of CARD_SCRIPTS) document.write(`<script src="${root}${s.src}"></` + "script>");
}
