// dog_sheet.mjs: the dog's turnaround as a 1600 by 900 PNG, for looking at
// his art. It shoots tools/dog_sheet.html (tools/shoot.mjs) and exits 1 on
// any page error.
//
//   node v4/tools/dog_sheet.mjs <out.png>
import { shootPage } from "./shoot.mjs";

const out = process.argv[2];
if (!out) { console.error("usage: node v4/tools/dog_sheet.mjs <out.png>"); process.exit(2); }
await shootPage({ label: "dog sheet", path: "/v4/tools/dog_sheet.html", out });
