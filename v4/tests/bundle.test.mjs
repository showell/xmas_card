// The deployed card (tools/bundle.mjs) is the card: every module in the
// bundle exports what its own module does, the same names and, but for
// functions, the same values; and the page is play.html but for its script.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundle, ENTRY } from "../tools/bundle.mjs";

const V4 = join(dirname(fileURLToPath(import.meta.url)), "..");
const { page, card } = await bundle();

test("the bundled page is play.html, its script card.js", () => {
  const html = readFileSync(join(V4, "play.html"), "utf8");
  assert.equal(page, html.replace(/<script type="module">\n[\s\S]*?<\/script>/, '<script type="module" src="card.js"></script>'));
  assert.notEqual(page, html);
});

test("each bundled module exports what its module does", async () => {
  // card.js up to the page's script: the modules alone, each its variable; imported as one module.
  const ids = [...card.matchAll(/^\/\/ (\S+\.mjs)\nconst (__m\d+) =/gm)].map((m) => [m[1], m[2]]);
  const folder = mkdtempSync(join(tmpdir(), "bundle-"));
  try {
    const file = join(folder, "modules.mjs");
    writeFileSync(file, card.slice(0, card.indexOf(ENTRY)) + `export const ALL = { ${ids.map(([, v]) => v).join(", ")} };\n`);
    const { ALL } = await import(pathToFileURL(file).href);
    const value = (x) => JSON.stringify(x, (_, y) => (typeof y === "function" ? "function" : y));
    for (const [id, v] of ids) {
      const own = await import(pathToFileURL(join(V4, id)).href), bundled = ALL[v];
      assert.deepEqual(Object.keys(bundled), Object.keys(own), id);
      for (const k of Object.keys(own)) {
        assert.equal(typeof bundled[k], typeof own[k], `${id} ${k}`);
        if (typeof own[k] !== "function") assert.equal(value(bundled[k]), value(own[k]), `${id} ${k}`);
      }
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
