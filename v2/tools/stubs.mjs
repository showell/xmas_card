// stubs.mjs prints the card's stubbed gestures, by event, as STUBS.md
// keeps them: the gestures v2/art/gestures.js marks as stubs (drawn in the
// closest still pose under a caption), the pats the story puts out of his
// reach (captioned too), and the character events with no gesture of
// their own (drawn in their idle pose, no caption).
//
//   node v2/tools/stubs.mjs
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SCRIPTS } from "./load.mjs";

const V2 = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = vm.createContext({ console });
for (const s of [...SCRIPTS, join(V2, "art/gestures.js")]) vm.runInContext(readFileSync(s, "utf8"), ctx, { filename: s });
const { Events, Gestures, Story, Laws } = vm.runInContext("({ Events, Gestures, Story, Laws })", ctx);
const solved = Events.solve(Story);
const CHARACTERS = ["robot", "wife", "dog", "cat"];
// How far (metres) a pat can reach from where he stands.
const REACH = 1.0;

const stubs = [], far = [], idle = [];
for (const e of solved.events) {
  if (!CHARACTERS.includes(e.actor)) continue;
  const g = Gestures.of(e);
  if (g && g.stub) { stubs.push(`| ${e.id} | ${e.actor} | ${g.stub} |`); continue; }
  if (g && g.g === "pat") {
    const who = (g.on || "dog head").split(" ")[0], a = Events.positionAt(solved, e.actor, e.end - 1e-6), b = Events.positionAt(solved, who, e.end - 1e-6);
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d > REACH) { far.push(`| ${e.id} | ${e.actor} | ${e.name} (${d.toFixed(1)} m from the ${who}) |`); continue; }
  }
  const moves = Laws.PATH_LAWS.includes(e.law) || ["leap", "climb", "drive"].includes(e.law);
  if (!g && !moves) idle.push(`| ${e.id} | ${e.actor} | ${e.name} |`);
}
const table = (rows) => ["| event | who | what happens |", "|---|---|---|", ...rows].join("\n");
console.log(`## Captioned stubs (${stubs.length})\n\n${table(stubs)}\n`);
console.log(`## Pats out of his reach (${far.length}), captioned\n\n${table(far)}\n`);
console.log(`## Idle, no gesture of their own (${idle.length})\n\n${table(idle)}`);
console.log(`\nstubs: ${stubs.length + far.length} captioned, ${idle.length} idle`);
