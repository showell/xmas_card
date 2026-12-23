// bundle.mjs: the card's page as two files, for the deploy
// (scripts/deploy.shale). The page's modules come over the network one
// request at a time, each found only once the one importing it has arrived:
// some 225 requests, 18 deep. Bundled, they are one file.
//
//   node v4/tools/bundle.mjs <out folder>
//   bundle() -> { page, card, modules }   the same, as text (tests/bundle.test.mjs)
//
// Writes <out>/play.html, v4/play.html with its module script swapped for
// <script type="module" src="card.js">, and <out>/card.js: every module the
// page reaches, each in its own function scope, dependencies first, the
// page's script last. Nothing is renamed or minified: each module's text is
// its own, but for its import and export lines, which become
//
//   import { a, b as c } from "./x.mjs";   const { a, b: c } = __m3;
//   import * as x from "./x.mjs";          const x = __m3;
//   export const a = 1, b = 2; / export const { a, b } = ... /
//   export function a ... / export { a as b };
//                                          the same without `export`; the module
//                                          returns its exports, an object (which
//                                          names a declaration exports, Node's own
//                                          import of the module says)
//   export { a } from "./x.mjs";           a: __m3.a, among them
//   export * as x from "./x.mjs";          x: __m3, among them
//
// That holds because of what the card's modules are, and the bundler refuses
// any that isn't: an import or export of another form, or a module importing
// itself through others (a cycle). With no cycle, every module's imports have
// run before it does, so taking their values (not live bindings) is exact,
// as no module exports a `let`. An exports object has its keys sorted, as
// a module namespace's are.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, normalize, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const V4 = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = "play.html";
const SCRIPT = /<script type="module">\n([\s\S]*?)<\/script>/;

// The forms, at a line's start (sticky, so matched only there); `what` is each one's shape.
const FROM = String.raw`\s+from\s+"([^"]+)";`;
const FORMS = [
  { what: "import list", re: new RegExp(String.raw`import\s+\{([^}]*)\}` + FROM, "y") },
  { what: "import star", re: new RegExp(String.raw`import\s+\*\s+as\s+([\w$]+)` + FROM, "y") },
  { what: "export list from", re: new RegExp(String.raw`export\s+\{([^}]*)\}` + FROM, "y") },
  { what: "export star from", re: new RegExp(String.raw`export\s+\*\s+as\s+([\w$]+)` + FROM, "y") },
  { what: "export list", re: /export\s+\{([^}]*)\};/y },
  { what: "export declaration", re: /export\s+(?=(?:const|function|async\s+function|class)\s)/y },
];

// "a, b as c" -> [["a", "a"], ["b", "c"]]: [name there, name here].
const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
  const m = x.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/);
  if (!m) throw new Error(`bundle: "${x}" is no name of an import or export list`);
  return [m[1], m[2] ?? m[1]];
});

// A module's text, its imports (by path from v4/) and exports, its import and export lines rewritten.
function parse(id, text) {
  const deps = [], exports = [], refs = [];
  let declares = false;
  const at = (spec) => {
    if (!spec.startsWith(".")) throw new Error(`bundle: ${id} imports "${spec}", not a path`);
    const dep = normalize(join(dirname(id), spec));
    deps.push(dep);
    const ref = { dep };
    refs.push(ref);
    return ref;
  };
  const lines = [];
  let i = 0;
  while (i < text.length) {
    const lineEnd = text.indexOf("\n", i) < 0 ? text.length : text.indexOf("\n", i) + 1;
    if (!/^(?:import|export)\b/.test(text.slice(i, i + 7))) { lines.push(text.slice(i, lineEnd)); i = lineEnd; continue; }
    let done = false;
    for (const { what, re } of FORMS) {
      re.lastIndex = i;
      const m = re.exec(text);
      if (!m) continue;
      i += m[0].length;
      if (what === "import list") { const ref = at(m[2]); lines.push({ ref, text: (v) => `const { ${list(m[1]).map(([a, b]) => (a === b ? a : `${a}: ${b}`)).join(", ")} } = ${v};` }); }
      else if (what === "import star") { const ref = at(m[2]); lines.push({ ref, text: (v) => `const ${m[1]} = ${v};` }); }
      else if (what === "export list from") { const ref = at(m[2]); for (const [a, b] of list(m[1])) exports.push({ name: b, value: (vars) => `${vars(ref)}.${a}` }); }
      else if (what === "export star from") { const ref = at(m[2]); exports.push({ name: m[1], value: (vars) => vars(ref) }); }
      else if (what === "export list") { for (const [a, b] of list(m[1])) exports.push({ name: b, value: () => a }); }
      else {
        declares = true;
      }
      done = true;
      break;
    }
    if (!done) throw new Error(`bundle: ${id}: an import or export of a form it doesn't take: ${text.slice(i, lineEnd).trim()}`);
  }
  return { id, deps, lines, exports, declares };
}

// What a module's declarations export (`export const a = 1, b = 2;`, `export const { a, b } = ...`,
// `export function a`): what Node's own import of it says it exports, less the names its lists
// export; each declared name is its own local. Exports sorted by name, as a namespace's are.
async function named(m) {
  if (m.id !== PAGE) {
    const all = Object.keys(await import(pathToFileURL(join(V4, m.id)).href));
    const listed = new Set(m.exports.map((e) => e.name));
    if (listed.size !== m.exports.length) throw new Error(`bundle: ${m.id} exports a name twice`);
    const declared = all.filter((n) => !listed.has(n));
    if (declared.length > 0 && !m.declares) throw new Error(`bundle: ${m.id} exports ${declared.join(", ")}, none in its lists, with no export declaration`);
    for (const n of declared) m.exports.push({ name: n, value: () => n });
    if (m.exports.length !== all.length) throw new Error(`bundle: ${m.id}: its lists name exports Node doesn't see`);
  }
  m.exports.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// The bundle: { page, card, modules }, play.html's text and card.js's, and how many modules.
export async function bundle() {
  const page = readFileSync(join(V4, PAGE), "utf8");
  const entry = page.match(SCRIPT);
  if (!entry) throw new Error(`bundle: ${PAGE} has no <script type="module"> to bundle`);
  // Every module the page reaches, dependencies first; a cycle is refused.
  const seen = new Set(), order = [], visiting = [];
  const visit = (id, text) => {
    if (seen.has(id)) return;
    const k = visiting.indexOf(id);
    if (k >= 0) throw new Error(`bundle: a cycle: ${[...visiting.slice(k), id].join(" > ")}`);
    visiting.push(id);
    const m = parse(id, text ?? readFileSync(join(V4, id), "utf8"));
    for (const dep of m.deps) visit(dep);
    visiting.pop();
    seen.add(id);
    order.push(m);
  };
  visit(PAGE, entry[1]);
  for (const m of order) await named(m);

  const vars = new Map(order.map((m, k) => [m.id, `__m${k}`]));
  const varOf = (ref) => vars.get(ref.dep);
  const chunks = order.map((m) => {
    const body = m.lines.map((l) => (typeof l === "string" ? l : l.text(varOf(l.ref)) + "\n")).join("");
    if (m.id === PAGE) return `${ENTRY}\n{\n${body}}\n`;
    const ret = `return { ${m.exports.map((e) => { const v = e.value(varOf); return v === e.name ? v : `${e.name}: ${v}`; }).join(", ")} };`;
    return `// ${m.id}\nconst ${vars.get(m.id)} = (() => {\n${body}${ret}\n})();\n`;
  });
  return {
    page: page.replace(SCRIPT, () => `<script type="module" src="card.js"></script>`),
    card: `// card.js: the card's ${order.length - 1} modules and its page's script, bundled by v4/tools/bundle.mjs.\n` + chunks.join("\n"),
    modules: order.length - 1,
  };
}

// The line before the page's own script in card.js: what comes before it is the modules alone.
export const ENTRY = `// ${PAGE}'s script`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out || process.argv.length > 3) { console.error("usage: node v4/tools/bundle.mjs <out folder>"); process.exit(2); }
  const { page, card, modules } = await bundle();
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "card.js"), card);
  writeFileSync(join(out, PAGE), page);
  console.log(`bundle: ${modules} modules, ${card.length} bytes, to ${join(out, "card.js")} and ${PAGE}`);
}
