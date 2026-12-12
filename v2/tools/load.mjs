// Loads the old card's world and the v2 engine and story into one Node vm
// context, in the page's order, and returns their globals. Plain scripts
// share one global scope there, as they do in the browser.
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const V2 = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(V2, "..");

// The scripts, in load order: v2/scripts.js's list (the one home every
// page loads), less the scripts only a page runs.
const LISTED = (() => {
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(join(V2, "scripts.js"), "utf8"), ctx);
  return vm.runInContext("CARD_SCRIPTS", ctx);
})();
export const SCRIPTS = LISTED.filter((s) => !s.page).map((s) => join(ROOT, s.src));
// Every script, the drawing ones too (their functions run in Node; only
// calls that paint need a canvas): for the art checks.
export const ALL_SCRIPTS = LISTED.map((s) => join(ROOT, s.src));
const GLOBALS = ["Motion", "World", "FloorPlan", "Machines", "Laws", "Mood", "Events", "Clock", "Camera", "Controller", "Cameras", "EditList", "Adapter", "Stage", "Gaze", "Crew", "Movie", "Story", "Screenplay",
  "Poses", "Gestures", "Render", "Robot", "Pets", "GROUND"];

// Every global defined after running `scripts` (by default the Node ones;
// `page: true`, all of them).
export function load({ page = false, scripts = page ? ALL_SCRIPTS : SCRIPTS } = {}) {
  const ctx = vm.createContext({ console });
  for (const s of scripts) vm.runInContext(readFileSync(s, "utf8"), ctx, { filename: s });
  const names = GLOBALS.filter((g) => vm.runInContext(`typeof ${g}`, ctx) !== "undefined");
  return vm.runInContext(`({ ${names.join(", ")} })`, ctx);
}

// Only the engine (no scene files): for the law tests.
export const ENGINE_SCRIPTS = SCRIPTS.slice(0, SCRIPTS.indexOf(join(V2, "editor/clock.js")) + 1);
