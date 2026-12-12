// The beat sheet: a scene's events, solved on the card's world, one line per
// event in story time: when it starts and ends, its actor, its name, its
// moves (each at its story second), its reason, and its gesture and face.
// Then the solve status: solved or not, the story's length, the audit.
//
//   node v3/story/tools/beats.mjs [scene]        (scene 1 is the only one yet)

import { buildInventory } from "../../world/inventory.mjs";
import { buildWorld } from "../../world/machines.mjs";
import { buildFloorPlan } from "../../world/floorplan.mjs";
import { solveStory } from "../../world/events.mjs";
import { auditStory } from "../../world/audit.mjs";
import { inventory } from "../inventory.mjs";
import { machines, GROUPS } from "../machines.mjs";
import { floorPlan } from "../floorplan.mjs";

const SCENES = { 1: () => import("../scene1.mjs") };

const s = (x) => x.toFixed(2).padStart(6);

export async function beatSheet(scene) {
  if (!(scene in SCENES)) throw new Error(`no scene ${scene}; the scenes: ${Object.keys(SCENES).join(", ")}`);
  const { events, reasons } = await SCENES[scene]();
  const why = reasons();
  const world = buildWorld({ inventory: buildInventory(inventory()), machines: machines(), groups: GROUPS });
  const plan = buildFloorPlan(world, floorPlan());
  const out = [`Scene ${scene}: the beat sheet (story seconds; each move at its own second)`, ""];
  let solved;
  try {
    solved = solveStory(world, events(), plan);
  } catch (err) {
    out.push(`NOT SOLVED: ${err.message}`);
    return { text: out.join("\n"), solved: null };
  }
  const evs = [...solved.events.values()].sort((a, b) => a.startSeconds - b.startSeconds);
  for (const ev of evs) {
    const e = ev.event;
    const law = e.law ?? "instant";
    out.push(`${s(ev.startSeconds)} to ${s(ev.endSeconds)}  ${e.actor.padEnd(5)}  ${e.name}  [${law}${e.of ? `, of "${e.of}"` : ""}${ev.mood ? `, ${ev.mood}` : ""}]`);
    for (const m of solved.moves.filter((x) => x.event.name === e.name)) out.push(`${" ".repeat(24)}${s(m.seconds)}  ${m.key}`);
    if (why.get(e.name)) out.push(`${" ".repeat(24)}why: ${why.get(e.name)}`);
    const shows = [e.gesture && `gesture: ${e.gesture}`, e.face && `face: ${e.face}`, e.facing && `faces: ${e.facing}`].filter(Boolean);
    if (shows.length) out.push(`${" ".repeat(24)}${shows.join("; ")}`);
  }
  const violations = auditStory(solved);
  out.push("", `SOLVED: ${evs.length} events, ${solved.moves.length} moves, ${solved.endSeconds.toFixed(2)} story seconds; the physics audit: ${violations.length === 0 ? "passes" : `${violations.length} violations`}`);
  for (const v of violations) out.push(`  ${v.message}`);
  return { text: out.join("\n"), solved };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { text } = await beatSheet(process.argv[2] ?? "1");
  console.log(text);
}
