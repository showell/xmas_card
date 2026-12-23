// run.mjs runs a scene and prints a line every `every` sim seconds
// (default 0.5): the objects it has (the truck, the tree, the door) and each
// actor, with its direction's index, place (x, z in metres), heading and
// speed. Then the scene's length and its end state as JSON. For checking
// the simulation by eye, without drawing.
//
//   node v4/tools/run.mjs [every] [scene]   scene: a name in scenes/index.mjs (truck-arrival if none)
import { run } from "../world/sim.mjs";
import { SCENES } from "../scenes/index.mjs";

const every = Number(process.argv[2] ?? 0.5), name = process.argv[3] ?? "truck-arrival", scene = SCENES[name];
if (!(every > 0) || !scene) { console.error("usage: node v4/tools/run.mjs [every] [scene]   (scenes: " + Object.keys(SCENES).join(", ") + ")"); process.exit(2); }
const out = run(scene);
const f2 = (v) => v.toFixed(2);
let next = 0;
for (const f of out.frames) {
  if (f.t + 1e-9 < next) continue;
  next += every;
  const a = f.actors, parts = [];
  if (f.truck) parts.push(`truck ${f2(f.truck.x)},${f2(f.truck.z)} h${f2(f.truck.heading)} v${f2(f.truck.speed)}`);
  if (f.tree) parts.push(`tree ${f2(f.tree.x)},${f2(f.tree.y)},${f2(f.tree.z)}`);
  if (f.door) parts.push(`door ${f2(f.door.angle)}`);
  for (const n of Object.keys(a)) parts.push(`${n}[${a[n].step}] ${f2(a[n].x)},${f2(a[n].z)} h${f2(a[n].heading)} v${f2(a[n].speed)}${a[n].posture ? " " + a[n].posture : ""}`);
  console.log(`${f2(f.t)}  ${parts.join(" | ")}`);
}
console.log(`seconds ${f2(out.seconds)}`);
console.log(JSON.stringify(out.end, null, 1));
