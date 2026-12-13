// robot_sheet.mjs: the robots' turnaround as a 1600 by 900 PNG, for looking
// at their art. It shoots tools/robot_sheet.html (tools/shoot.mjs) and exits
// 1 on any page error.
//
//   node v4/tools/robot_sheet.mjs <out.png>
import { shootPage } from "./shoot.mjs";

const out = process.argv[2];
if (!out) { console.error("usage: node v4/tools/robot_sheet.mjs <out.png>"); process.exit(2); }
await shootPage({ label: "robot sheet", path: "/v4/tools/robot_sheet.html", out });
