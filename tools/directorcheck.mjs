// directorcheck.mjs checks the welcome and director's mode end to end in
// headless Chromium, against a small local server that serves the card's
// folder and stands in for the site's /animation_feedback route. The
// passwords are dummies; the server takes "right-key".
//
// 1. A visitor: the welcome is up over the paused first frame, its form a
//    login form (username "director", current-password); screenshots
//    <out>/welcome-1366x600.png and welcome-1920x1080.png. "Just watch"
//    plays the card with no director's mode, and nothing asks for
//    director.js, PROVENANCE or /animation_feedback.
// 2. `?director`: the welcome with the password field focused. A password
//    is kept and opens director's mode; the plain address loaded again goes
//    straight to director's mode, with no welcome.
// 3. At a mid-scene frame, the comment panel shows the shot's own words, at
//    1366x600, 1280x650 and 1920x1080: the scene whole and uncovered beside
//    the column, the note box and Send on screen, the beats listed down the
//    column with the current one in view; screenshots <out>/panel-WxH.png.
// 4. Send while the route is missing (404): kept as "server unreachable".
// 5. The route live, the password wrong: the retry's 403 forgets the
//    password and shows the welcome with "That password didn't work.";
//    screenshot <out>/wrong-password.png.
// 6. The right password typed there: the director stays on the frame, a
//    retry sends the note (204), and the server got every field, the commit
//    read from PROVENANCE among them.
// 7. The column's "Just watch": the plain card plays, for this visit.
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
const errors = (page) => [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)];
const size = async (page, width, height) => {
  await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await settle();
};
// A navigation the page starts itself (a reload), waited out.
const reloaded = async (page) => { await sleep(2500); };
const welcomeUp = (page) => evaluate(page, `!!document.getElementById("welcome")`);
const directing = (page) => evaluate(page, `!!document.getElementById("director")`);
const extra = () => requests.filter((p) => /director\.js|PROVENANCE|animation_feedback/.test(p));

await withBrowser(async (link) => {
  // 1. A visitor.
  const plain = await tab(link, { width: 1366, height: 600 });
  await load(link, plain, base);
  check(await welcomeUp(plain), "a visitor gets the welcome");
  const w = await evaluate(plain, `(() => {
    const el = document.getElementById("welcome"), user = el.querySelector("input[name=username]"),
          pass = el.querySelector("input[type=password]"), watch = el.querySelector(".watch");
    return { text: el.textContent, user: user && user.value, userAuto: user && user.autocomplete,
             passAuto: pass && pass.autocomplete, focused: document.activeElement === watch,
             blue: getComputedStyle(watch).backgroundColor, t: Player.t, playing: Player.playing };
  })()`);
  check(/Welcome!/.test(w.text) && /This is Steve's Christmas card/.test(w.text) && /Just watch/.test(w.text),
    "the welcome says hello and offers Just watch");
  check(w.user === "director" && w.userAuto === "username" && w.passAuto === "current-password",
    "the password is a login form the browser can keep (username \"director\", current-password)");
  check(w.focused, "Just watch has the focus");
  check(!w.playing && w.t === 0, `the card waits on its first frame behind the welcome (t ${w.t})`);
  check(!(await directing(plain)), "the welcome alone: no director's mode");
  await shot(plain, `${outDir}/welcome-1366x600.png`);
  console.log(`      ${outDir}/welcome-1366x600.png`);
  await size(plain, 1920, 1080);
  await shot(plain, `${outDir}/welcome-1920x1080.png`);
  console.log(`      ${outDir}/welcome-1920x1080.png`);
  await evaluate(plain, `document.querySelector("#welcome .watch").click(); 1`);
  await settle();
  const watching = await evaluate(plain, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"), playing: Player.playing, t: Player.t })`);
  check(!watching.up && !watching.director && watching.playing && watching.t > 0,
    `Just watch plays the plain card (t ${watching.t.toFixed(2)})`);
  check(extra().length === 0, `a visitor makes no director's requests (${[...new Set(requests)].join(" ")})`);
  check(errors(plain).length === 0, `a visitor's page has no errors ${errors(plain).join(" | ")}`);

  // 2. ?director, a password, then the plain address again.
  const page = await tab(link, { width: 1366, height: 600 });
  await load(link, page, `${base}?director`);
  check(await welcomeUp(page), "?director shows the welcome");
  check(await evaluate(page, `document.activeElement && document.activeElement.type === "password"`), "?director puts the focus in the password field");
  await evaluate(page, `document.querySelector("#welcome input[type=password]").value = "dummy-key";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(1000);
  check(!(await welcomeUp(page)) && (await directing(page)), "a password opens director's mode");
  check(await evaluate(page, `localStorage.getItem("xmas-card.director.key") === "dummy-key"`), "the password is kept in localStorage");
  await load(link, page, base);
  check(!(await welcomeUp(page)) && (await directing(page)), "a browser with the password kept goes straight to director's mode");

  // 3. The comment panel, at three screens.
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
  for (const [width, height] of [[1366, 600], [1280, 650], [1920, 1080]]) {
    await size(page, width, height);
    const l = await evaluate(page, `(() => {
      const r = (el) => el.getBoundingClientRect(), d = document.getElementById("director");
      const c = r(document.getElementById("stage")), col = r(d), beats = document.getElementById("beats");
      const on = beats.querySelector(".on"), list = [...beats.children].map(r);
      const inView = (x) => x.top >= 0 && x.left >= 0 && x.bottom <= innerHeight && x.right <= innerWidth;
      return {
        canvas: [Math.round(c.left), Math.round(c.top), Math.round(c.width), Math.round(c.height)],
        whole: inView(c) && Math.abs(c.width / c.height - 16 / 9) < 0.01,
        tall: c.height >= innerHeight - 20 || c.right >= innerWidth - 310,
        beside: col.left >= c.right - 1,
        onTop: document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2) === document.getElementById("stage"),
        noteShown: inView(r(d.querySelector("textarea"))) && inView(r(d.querySelector("[data-do=send]"))),
        down: list.length > 2 && list[1].top > list[0].top && list[2].top > list[1].top && list[1].left === list[0].left,
        current: !!on && r(on).top >= r(beats).top - 1 && r(on).bottom <= r(beats).bottom + 1,
        scrolls: getComputedStyle(beats).overflowY,
        pageScroll: document.documentElement.scrollHeight <= innerHeight,
        column: Math.round(col.width),
      };
    })()`);
    const at = `${width}x${height}`;
    check(l.whole && l.tall && l.beside && l.onTop,
      `${at}: the scene is whole, uncovered, as tall as fits, beside the column (canvas ${l.canvas.join(",")}, column ${l.column}px)`);
    check(l.noteShown, `${at}: the note box and Send are on screen with the panel open`);
    check(l.down && l.current && l.scrolls === "auto", `${at}: the beats run down the column, the current one in view`);
    check(l.pageScroll, `${at}: the page itself doesn't scroll`);
    await shot(page, `${outDir}/panel-${at}.png`);
    console.log(`      ${outDir}/panel-${at}.png`);
  }
  await size(page, 1366, 600);

  // 4. Send while the route is missing.
  await evaluate(page, `document.querySelector('#director textarea').value = "what's the green stick?";
    document.querySelector('[data-do=send]').click(); 1`);
  await settle();
  let state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    unsent: JSON.parse(localStorage.getItem("xmas-card.director.unsent") || "[]"),
    listed: document.querySelectorAll('#director .unsent li').length, key: localStorage.getItem("xmas-card.director.key") })`);
  check(/Not sent: server unreachable/.test(state.status) && state.unsent.length === 1 && state.listed === 1,
    `the route missing, the note is kept as not sent: "${state.status}"`);
  check(state.key === "dummy-key" && !(await welcomeUp(page)), "an unreachable server keeps the password and asks nothing");

  // 5. The route live, the password wrong.
  route = "live";
  await evaluate(page, `document.querySelector('#director [data-do=retry]').click(); 1`);
  await settle();
  state = await evaluate(page, `({ item: document.querySelector('#director .unsent li').textContent,
    key: localStorage.getItem("xmas-card.director.key"),
    welcome: (document.getElementById("welcome") || {}).textContent || "" })`);
  check(state.key === null, "a 403 forgets the password");
  check(/That password didn't work\./.test(state.welcome), "a 403 shows the welcome again, saying the password didn't work");
  check(/wrong password/.test(state.item), `the note is still kept: "${state.item.trim()}"`);
  await shot(page, `${outDir}/wrong-password.png`);
  console.log(`      ${outDir}/wrong-password.png`);

  // 6. The right password, then the retry.
  await evaluate(page, `document.querySelector("#welcome input[type=password]").value = "${RIGHT_KEY}";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await settle();
  check(!(await welcomeUp(page)) && (await evaluate(page, `!Player.playing && Player.t === ${m}`)),
    "the right password: the welcome goes, the director is still on the frame");
  await evaluate(page, `document.querySelector('#director [data-do=retry]').click(); 1`);
  await settle();
  state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    unsent: JSON.parse(localStorage.getItem("xmas-card.director.unsent") || "[]") })`);
  check(state.unsent.length === 0 && /Sent/.test(state.status), `with the right password the retry is sent: "${state.status}"`);
  const body = received[0] || {};
  const fields = ["card", "commit", "movie_time", "story_time", "shot", "camera", "technique", "why", "note", "url", "viewport", "user_agent"];
  check(fields.every((k) => k in body), `the server got every field: ${Object.keys(body).join(", ")}`);
  check(body.card === "xmas-card" && body.commit === COMMIT && body.note === "what's the green stick?" && body.shot === shown.name && body.movie_time === m,
    `the note names its frame: movie ${body.movie_time}, story ${body.story_time}, "${body.shot}", commit ${body.commit}`);
  check(errors(page).filter((e) => !/Failed to load resource/.test(e)).length === 0, `in director's mode, no page errors ${errors(page).join(" | ")}`);

  // 7. The column's Just watch.
  await evaluate(page, `document.querySelector('#director [data-do=watch]').click(); 1`);
  await reloaded(page);
  state = await evaluate(page, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"),
    playing: Player.playing, key: localStorage.getItem("xmas-card.director.key") })`);
  check(!state.up && !state.director && state.playing && state.key === RIGHT_KEY,
    `the column's Just watch plays the plain card for this visit, the password still kept (${JSON.stringify(state)})`);
});
server.close();
if (failed) {
  console.error(`directorcheck: failed: ${failed}`);
  process.exit(1);
}
console.log("directorcheck: all passed");
