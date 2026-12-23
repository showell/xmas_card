// run.mjs runs the arrival and prints a line every `every` sim seconds
// (default 0.5): the truck, the husband, the tree, the door, the wife and
// the dog, each actor with its direction's index, place (x, z in metres),
// heading and speed. Then the scene's length and its end state as JSON.
// For checking the simulation by eye, without drawing.
//
//   node v4/tools/run.mjs [every]
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/truck_arrival.mjs";

const every = Number(process.argv[2] ?? 0.5);
const out = run(scene);
const f2 = (v) => v.toFixed(2);
let next = 0;
for (const f of out.frames) {
  if (f.t + 1e-9 < next) continue;
  next += every;
  const a = f.actors;
  const who = (n) => `${n}[${a[n].step}] ${f2(a[n].x)},${f2(a[n].z)} h${f2(a[n].heading)} v${f2(a[n].speed)}`;
  console.log(`${f2(f.t)}  truck ${f2(f.truck.x)},${f2(f.truck.z)} h${f2(f.truck.heading)} v${f2(f.truck.speed)} | ${who("husband")} | tree ${f2(f.tree.x)},${f2(f.tree.y)},${f2(f.tree.z)} | door ${f2(f.door.angle)} | ${who("wife")} | ${who("dog")} ${a.dog.posture}`);
}
console.log(`seconds ${f2(out.seconds)}`);
console.log(JSON.stringify(out.end, null, 1));
