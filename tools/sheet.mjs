// sheet.mjs lays frames out four to a page (2 x 2) and saves each page as
// a PNG, so a run of frames can be looked at quickly. The frames are
// <frames dir>/<prefix><name>.png; the pages go to <out dir>.
//
//   node tools/sheet.mjs <frames dir> <out dir> <prefix> <name>...
import { withBrowser, tab, load, shot } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { writeFileSync } from "node:fs";

const [src, out, prefix, ...names] = process.argv.slice(2);
if (!src || !out || !names.length) {
  console.error("usage: sheet.mjs <frames dir> <out dir> <prefix> <name>...");
  process.exit(2);
}
await withBrowser(async (link) => {
  const page = await tab(link, { width: 960, height: 540 });
  for (let i = 0; i < names.length; i += 4) {
    const g = names.slice(i, i + 4);
    const cells = g.map((n) => `<div style="position:relative"><img src="file://${src}/${prefix}${n}.png" width=480 height=270><span style="position:absolute;left:4px;top:2px;background:#ff0;font:bold 14px sans-serif">${n}</span></div>`).join("");
    const f = `${out}/sheet-${prefix}${g[0]}.html`;
    writeFileSync(f, `<html><body style="margin:0;display:grid;grid-template-columns:480px 480px;background:#000">${cells}</body></html>`);
    await load(link, page, `file://${f}`);
    await shot(page, `${out}/sheet-${prefix}${g[0]}.png`);
    console.log(`sheet-${prefix}${g[0]}`);
  }
});
