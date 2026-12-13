// study.mjs: a study (scenes/studies/) frame by frame from three sides, for
// working out one piece of action away from the story. It shoots
// tools/study.html as one 1600 by 900 PNG (tools/shoot.mjs) and exits 1 on
// any page error. Seconds are sim seconds from the study's first frame.
//
//   node v4/tools/study.mjs <study> <out.png> <from> <to> <step> [aim x,y,z] [back metres]
import { shootPage } from "./shoot.mjs";

const [study, out, from, to, step, aim, back] = process.argv.slice(2);
if (!study || !out || !(Number(step) > 0)) { console.error("usage: node v4/tools/study.mjs <study> <out.png> <from> <to> <step> [aim x,y,z] [back metres]"); process.exit(2); }
const extra = `${aim ? `&aim=${aim}` : ""}${back ? `&back=${back}` : ""}`;
await shootPage({ label: `${study} study`, path: `/v4/tools/study.html?study=${study}&from=${from}&to=${to}&step=${step}${extra}`, out, tries: 100 });
