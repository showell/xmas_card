// closeup.mjs: one actor close up, frame by frame, as the scene has them,
// for checking how they move. It shoots tools/closeup.html's grid as one
// 1600 by 900 PNG (tools/shoot.mjs) and exits 1 on any page error.
// Seconds are sim seconds (from the sim's first frame, not the movie's).
//
//   node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step> [scene]
//     scene: a name in scenes/index.mjs (truck-arrival if none)
import { shootPage } from "./shoot.mjs";

const [actor, out, from, to, step, scene = "truck-arrival"] = process.argv.slice(2);
if (!["dog", "cat", "wife", "husband"].includes(actor) || !out || !(Number(step) > 0)) { console.error("usage: node v4/tools/closeup.mjs <dog|cat|wife|husband> <out.png> <from> <to> <step> [scene]"); process.exit(2); }
await shootPage({ label: `${actor} close-up`, path: `/v4/tools/closeup.html?actor=${actor}&from=${from}&to=${to}&step=${step}&scene=${encodeURIComponent(scene)}`, out, tries: 100 });
