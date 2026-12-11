// Loads the old card's world and the v2 engine and story into one Node vm
// context, in the page's order, and returns their globals. Plain scripts
// share one global scope there, as they do in the browser.
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const V2 = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(V2, "..");

// The scripts, in load order.
export const SCRIPTS = [
  join(ROOT, "motion.js"),
  join(ROOT, "tree.js"),
  join(ROOT, "world.js"),
  join(V2, "engine/floorplan.js"),
  join(V2, "engine/machines.js"),
  join(V2, "engine/laws.js"),
  join(V2, "engine/mood.js"),
  join(V2, "engine/events.js"),
  join(V2, "engine/clock.js"),
  join(V2, "engine/camera.js"),
  join(V2, "engine/adapter.js"),
  join(V2, "engine/stage.js"),
  join(V2, "engine/crew.js"),
  join(V2, "engine/movie.js"),
  join(V2, "story/machines.js"),
  join(V2, "story/crew.js"),
  join(V2, "story/scene1.js"),
  join(V2, "story/scene2.js"),
  join(V2, "story/scene3.js"),
  join(V2, "story/scene4.js"),
  join(V2, "story/scene5.js"),
  join(V2, "story/scene6.js"),
  join(V2, "story/scene7.js"),
  join(V2, "story/scene8.js"),
];
const GLOBALS = ["Motion", "World", "FloorPlan", "Machines", "Laws", "Mood", "Events", "Clock", "Camera", "Adapter", "Stage", "Crew", "Movie", "Story", "Screenplay"];

// Every global defined after running `scripts` (by default all of them).
export function load({ scripts = SCRIPTS } = {}) {
  const ctx = vm.createContext({ console });
  for (const s of scripts) vm.runInContext(readFileSync(s, "utf8"), ctx, { filename: s });
  const names = GLOBALS.filter((g) => vm.runInContext(`typeof ${g}`, ctx) !== "undefined");
  return vm.runInContext(`({ ${names.join(", ")} })`, ctx);
}

// Only the engine (no scene files): for the law tests.
export const ENGINE_SCRIPTS = SCRIPTS.slice(0, SCRIPTS.indexOf(join(V2, "engine/clock.js")) + 1);
