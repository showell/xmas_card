// shoot.mjs is the one home for how the card's page tools take pictures:
// closeup, dog_sheet, robot_sheet and frames. Each serves v4 on a loopback
// port, opens one of its pages in headless Chromium, waits for the page to
// set `window.ready`, saves PNGs, and fails on any uncaught exception or
// console error in the page.
import { withBrowser, tab, load, shot, evaluate, sleep } from "./chromium.mjs";
import { serveFolders } from "./server.mjs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export { tab, load, shot, evaluate };

/** The repository's root: v4 is served from here. */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Serves v4 (and `folders`, URL prefix to folder) and opens `path` in a
 * `width` by `height` tab; waits up to `tries` tenths of a second for
 * `window.ready`, then calls `use(page, { link, base })`. Answers the page's
 * uncaught exceptions and console errors, a list of texts.
 */
export async function withPage({ path, width = 1600, height = 900, folders = {}, tries = 50 }, use) {
  const server = await serveFolders({ "/v4/": join(ROOT, "v4"), ...folders });
  let errors = [];
  try {
    await withBrowser(async (link) => {
      const page = await tab(link, { width, height });
      await load(link, page, `${server.base}${path}`);
      for (let i = 0; i < tries && !(await evaluate(page, "window.ready === true")); i++) await sleep(100);
      await use(page, { link, base: server.base });
      errors = [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
    });
  } finally {
    server.close();
  }
  return errors;
}

/** The end of a tool's report line: its page errors, or that there were none. */
export const errorsSaid = (errors) => (errors.length ? `; page errors: ${errors.join(" | ")}` : "; no page errors");

/** One page, 1600 by 900, saved at `out`; prints `label: <file>` and exits 1 on any page error. */
export async function shootPage({ label, path, out, tries }) {
  const errors = await withPage({ path, tries }, (page) => shot(page, resolve(out)));
  console.log(`${label}: ${resolve(out)}${errorsSaid(errors)}`);
  process.exit(errors.length ? 1 : 0);
}
