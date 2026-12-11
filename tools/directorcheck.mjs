// directorcheck.mjs checks director's mode end to end in headless Chromium,
// against a small local server that serves the card's folder and stands in
// for the site's /animation_feedback route.
//
// 1. Without ?director: no director's mode on the page, and no request for
//    director.js, PROVENANCE or /animation_feedback.
// 2. With ?director: paused at a mid-scene frame, the comment panel shows
//    the shot's own words (CARD.shots); screenshot <out>/panel.png.
// 3. Send with a key while the route is missing (404): the note is kept as
//    "not sent: server unreachable"; screenshot <out>/not-sent.png.
// 4. The route live, the key wrong: a retry says "wrong key" (403).
// 5. The key changed to the right one: a retry sends it (204), and the
//    server got every field, the commit read from PROVENANCE among them.
// Prints each step and exits 1 on the first failure or any page error.
//
//   node tools/directorcheck.mjs <out folder>
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { withBrowser, tab, load, evaluate, shot, sleep } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
import { CARD_DIR } from "./card.mjs";

const [outDir] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: directorcheck.mjs <out folder>");
  process.exit(2);
}

const RIGHT_KEY = "right-key";
const COMMIT = "abcdef12";
let route = "missing";
const requests = [];
const received = [];
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  requests.push(path);
  if (path === "/animation_feedback") {
    let data = "";
    req.on("data", (c) => { data += c; });
    req.on("end", () => {
      if (route === "missing" || req.method !== "POST") { res.writeHead(404); res.end(); return; }
      if (req.headers["x-director-key"] !== RIGHT_KEY) { res.writeHead(403); res.end(); return; }
      received.push(JSON.parse(data));
      res.writeHead(204); res.end();
    });
    return;
  }
  if (path === "/xmas-card/PROVENANCE") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end(`published 2026-12-11T00:00:00Z\nxmas_card ${COMMIT} https://example.invalid/commit/${COMMIT}\n`);
    return;
  }
  const file = join(CARD_DIR, path.replace(/^\/xmas-card\//, ""));
  if (!path.startsWith("/xmas-card/") || !existsSync(file) || file.includes("..")) { res.writeHead(404); res.end(); return; }
  const type = { ".html": "text/html", ".js": "text/javascript" }[extname(file)] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  res.end(readFileSync(file));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const base = `http://127.0.0.1:${server.address().port}/xmas-card/index.html`;

let failed = null;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok && !failed) failed = what;
  return ok;
};
const settle = () => sleep(400);

await withBrowser(async (link) => {
  // 1. A viewer's page.
  const plain = await tab(link, { width: 960, height: 1000 });
  await load(link, plain, base);
  check(await evaluate(plain, `!document.getElementById("director")`), "without ?director, no director's mode on the page");
  check(!requests.some((p) => /director\.js|PROVENANCE|animation_feedback/.test(p)), `without ?director, no extra requests (${[...new Set(requests)].join(" ")})`);
  const errors = (page) => [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
  check(errors(plain).length === 0, `without ?director, no page errors ${errors(plain).join(" | ")}`);

  // 2. The comment panel at a mid-scene frame.
  const page = await tab(link, { width: 960, height: 1000 });
  await load(link, page, `${base}?director`);
  check(await evaluate(page, `!!document.getElementById("director")`), "with ?director, director's mode is on the page");
  const m = 53.5;
  await evaluate(page, `Player.play(false); Player.seek(${m}); document.querySelector('[data-do=comment]').click(); 1`);
  await settle();
  const shown = await evaluate(page, `(() => {
    const f = Player.frameAt(Player.t), get = (n) => document.querySelector('[data-f=' + n + ']').textContent;
    return { paused: !Player.playing, name: f.shot.name, camera: f.shot.camera, why: f.shot.why,
             panelShot: get("shot"), panelCamera: get("camera"), panelWhy: get("why"), panelTime: get("time") };
  })()`);
  check(shown.paused, "Comment leaves the player paused");
  check(shown.panelShot === shown.name && shown.panelCamera === shown.camera && shown.panelWhy === shown.why,
    `the panel shows the shot's own words: "${shown.panelShot}", camera "${shown.panelCamera}"`);
  console.log(`      ${shown.panelTime}`);
  await shot(page, `${outDir}/panel.png`);
  console.log(`      ${outDir}/panel.png`);

  // 3. Send while the route is missing.
  await evaluate(page, `document.querySelector('#director textarea').value = "what's the green stick?";
    document.querySelector('#director .key input').value = "dummy-key";
    document.querySelector('[data-do=send]').click(); 1`);
  await settle();
  let state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    unsent: JSON.parse(localStorage.getItem("xmas-card.director.unsent") || "[]"),
    listed: document.querySelectorAll('#director .unsent li').length, key: localStorage.getItem("xmas-card.director.key") })`);
  check(/Not sent: server unreachable/.test(state.status) && state.unsent.length === 1 && state.listed === 1,
    `the route missing, the note is kept as not sent: "${state.status}"`);
  check(state.key === "dummy-key", "the key is kept in localStorage");
  await shot(page, `${outDir}/not-sent.png`);
  console.log(`      ${outDir}/not-sent.png`);

  // 4. The route live, the key wrong.
  route = "live";
  await evaluate(page, `document.querySelector('#director [data-do=retry]').click(); 1`);
  await settle();
  state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    item: document.querySelector('#director .unsent li').textContent })`);
  check(/wrong key/.test(state.status) && /wrong key/.test(state.item), `a wrong key says so: "${state.status}"`);

  // 5. The right key: change it, retry, and it is sent.
  await evaluate(page, `document.querySelector('[data-do=forget]').click();
    document.querySelector('#director .key input').value = "${RIGHT_KEY}";
    localStorage.setItem("xmas-card.director.key", "${RIGHT_KEY}");
    document.querySelector('#director [data-do=retry]').click(); 1`);
  await settle();
  state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    unsent: JSON.parse(localStorage.getItem("xmas-card.director.unsent") || "[]") })`);
  check(state.unsent.length === 0 && /Sent/.test(state.status), `with the right key the retry is sent: "${state.status}"`);
  const body = received[0] || {};
  const fields = ["card", "commit", "movie_time", "story_time", "shot", "camera", "technique", "why", "note", "url", "viewport", "user_agent"];
  check(fields.every((k) => k in body), `the server got every field: ${Object.keys(body).join(", ")}`);
  check(body.card === "xmas-card" && body.commit === COMMIT && body.note === "what's the green stick?" && body.shot === shown.name && body.movie_time === m,
    `the note names its frame: movie ${body.movie_time}, story ${body.story_time}, "${body.shot}", commit ${body.commit}`);
  check(errors(page).filter((e) => !/Failed to load resource/.test(e)).length === 0, `with ?director, no page errors ${errors(page).join(" | ")}`);
});
server.close();
if (failed) {
  console.error(`directorcheck: failed: ${failed}`);
  process.exit(1);
}
console.log("directorcheck: all passed");
