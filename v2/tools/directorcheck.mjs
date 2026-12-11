// directorcheck.mjs checks the card (the repo's index.html, v2) end to end
// in headless Chromium: the welcome, the sign-in with a name, director's
// mode on v2 and what plain viewers never see. Adapted from the old card's
// tools/directorcheck.mjs. A small local server serves the repo under
// /xmas-card/ (as the site does) and stands in for /animation_feedback; the
// passwords are dummies, and the server takes "right-key". Its records are
// seeded with two v2 notes, two of the old card's (one `card: "xmas-card"`,
// one with no card), another card's note and a body that isn't JSON.
//
// 1. A visitor at 1280x600: the welcome over the paused first frame, "Your
//    name" and the password as a login form, Just watch focused
//    (<out>/welcome-1280x600.png). Just watch plays the card; nothing asks
//    for director.js or the notes; the page names no beat, no shot and none
//    of the screenplay, D shows no caption (<out>/plain-1280x600.png).
// 2. `?director`: the name field focused; a password with no name opens
//    nothing; a name and a password open director's mode and are kept.
// 3. Director's mode at 1280x600: the scene the same size as the old card's
//    director's mode at 1280x600 (old.html, measured here), 5/6 of what the
//    window allows, at the top, beside the column, and the page doesn't
//    scroll. The beats listed, the one on screen outlined; the beat's
//    screenplay shown, the same text as Screenplay.make gives, with an ON
//    line; Log out beside "Directing as <name>" (<out>/browse-1280x600.png).
// 4. Comment at a mid-scene frame: the popup shows the frame, the beat, the
//    shot's id and title, its operator and position, the technique, its own
//    why and the events in progress, every row shown whole, and its note
//    box (at least 5 lines) is on screen with Send and Cancel (<out>/panel-1280x600.png).
// 5. Send: the server gets card "v2", the director's name, the frame, both
//    clocks, the beat, the shot id and title, operator, position, camera,
//    technique, why and the events in progress (ids and names), and the
//    note.
// 6. The notes: the lane has a mark for each v2 note only; "Old card" adds
//    the old card's two, grey; "Everyone" lists them all; a click on a mark
//    opens its note (<out>/notes-1280x600.png).
// 7. Log out forgets the name and the password and shows the welcome.
// Prints each step and exits 1 on the first failure or any page error.
//
//   node v2/tools/directorcheck.mjs <out folder>
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { withBrowser, tab, load, evaluate, shot, sleep, press } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const [outDir] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: directorcheck.mjs <out folder>");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const RIGHT_KEY = "right-key";
const NAME = "Test director";
const W = 1280, H = 600;
const requests = [];
const received = [];
const v2note = (movie_time, shot, text, by) => JSON.stringify({ card: "v2", director: by, movie_time, story_time: movie_time, shot, note: text });
const records = [
  { time: "2026-12-11T20:00:00Z", body: v2note(30, "1e the snip, the spring, and the door", "the spring is great", "test DIRECTOR") },
  { time: "2026-12-11T20:01:00Z", body: v2note(120, "3b the books", "where is the cat?", "Another director") },
  { time: "2026-12-10T20:00:00Z", body: JSON.stringify({ card: "xmas-card", director: NAME, movie_time: 40, story_time: 40, shot: "Seed shot C", note: "an old card's note" }) },
  { time: "2026-12-09T20:00:00Z", body: JSON.stringify({ movie_time: 60, story_time: 60, shot: "Seed shot D", note: "an older note, no card" }) },
  { time: "2026-12-10T22:00:00Z", body: JSON.stringify({ card: "another-card", movie_time: 7, note: "not ours" }) },
  { time: "2026-12-10T22:01:00Z", body: "plain text, not json" },
];
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  requests.push(path);
  if (path === "/animation_feedback") {
    let data = "";
    req.on("data", (c) => { data += c; });
    req.on("end", () => {
      if (!["GET", "POST"].includes(req.method)) { res.writeHead(404); res.end(); return; }
      if (req.headers["x-director-key"] !== RIGHT_KEY) { res.writeHead(403); res.end(); return; }
      if (req.method === "GET") {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify(records));
        return;
      }
      received.push(JSON.parse(data));
      records.push({ time: new Date().toISOString(), body: data });
      res.writeHead(204); res.end();
    });
    return;
  }
  const file = join(ROOT, path.replace(/^\/xmas-card\//, ""));
  if (!path.startsWith("/xmas-card/") || path.includes("..") || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  const type = { ".html": "text/html", ".js": "text/javascript" }[extname(file)] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  res.end(readFileSync(file));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const site = `http://127.0.0.1:${server.address().port}/xmas-card/`;
const base = `${site}index.html`;

let failed = null;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok && !failed) failed = what;
  return ok;
};
const settle = () => sleep(400);
const errors = (page) => [...page.thrown, ...page.said.filter((x) => x.level === "error").map((x) => x.text)]
  .filter((e) => !/Failed to load resource/.test(e));
const welcomeUp = (page) => evaluate(page, `!!document.getElementById("welcome")`);
const directing = (page) => evaluate(page, `!!document.getElementById("director")`);
const saved = async (page, name) => { await shot(page, `${outDir}/${name}`); console.log(`      ${outDir}/${name}`); };
// The canvas as shown: [left, top, width, height], rounded to a tenth.
const canvasRect = (page) => evaluate(page, `(() => { const c = document.getElementById("stage").getBoundingClientRect();
  return [c.left, c.top, c.width, c.height].map((x) => Math.round(x * 10) / 10); })()`);

await withBrowser(async (link) => {
  // 1. A visitor.
  const plain = await tab(link, { width: W, height: H });
  await load(link, plain, base);
  check(await welcomeUp(plain), "a visitor gets the welcome");
  const w = await evaluate(plain, `(() => {
    const el = document.getElementById("welcome"), user = el.querySelector("input[name=username]"),
          pass = el.querySelector("input[type=password]"), watch = el.querySelector(".watch");
    return { text: el.textContent, userType: user && user.type, userPlace: user && user.placeholder, userAuto: user && user.autocomplete,
             passAuto: pass && pass.autocomplete, focused: document.activeElement === watch, t: Player.t, playing: Player.playing };
  })()`);
  check(/Welcome!/.test(w.text) && /Just watch/.test(w.text), "the welcome says hello and offers Just watch");
  check(w.userType === "text" && w.userPlace === "Your name" && w.userAuto === "username" && w.passAuto === "current-password",
    "the sign-in asks \"Your name\" and the password, a login form the browser can keep");
  check(w.focused, "Just watch has the focus");
  check(!w.playing && w.t === 0, `the card waits on its first frame behind the welcome (t ${w.t})`);
  await saved(plain, `welcome-${W}x${H}.png`);
  await evaluate(plain, `document.querySelector("#welcome .watch").click(); 1`);
  await settle();
  const watching = await evaluate(plain, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"), playing: Player.playing, t: Player.t })`);
  check(!watching.up && !watching.director && watching.playing && watching.t > 0, `Just watch plays the plain card (t ${watching.t.toFixed(2)})`);
  check(!requests.some((p) => /director\.js|PROVENANCE|animation_feedback/.test(p)), "a visitor makes no director's requests");
  await press(plain, "d", "KeyD");
  await press(plain, "c", "KeyC");
  await evaluate(plain, `Player.play(false); Player.seek(30); 1`);
  await settle();
  const hidden = await evaluate(plain, `(() => {
    const sp = Screenplay.make(Player.movie), text = document.body.innerText;
    const titles = [...document.querySelectorAll("[title]")].map((x) => x.title).join(" ");
    const words = [...sp.beats.map((b) => b.title), ...Player.movie.crew.shots.map((s) => s.title)];
    const lines = sp.beats.flatMap((b) => b.items.map((i) => i.text));
    return { named: words.filter((x) => text.includes(x) || titles.includes(x)), lines: lines.filter((x) => text.includes(x)).length,
      parts: ["beats", "screenplay", "marks", "director"].filter((id) => document.getElementById(id)), caption: Player.caption,
      clock: document.getElementById("clock").textContent };
  })()`);
  check(hidden.named.length === 0 && hidden.lines === 0 && hidden.parts.length === 0,
    `a visitor sees no beat, no shot and no screenplay (named: ${hidden.named.join(", ") || "none"}; parts: ${hidden.parts.join(", ") || "none"})`);
  check(!hidden.caption && /^[\d.]+ \/ [\d.]+ s$/.test(hidden.clock), `a visitor's D and C show no caption, and the clock no shot ("${hidden.clock}")`);
  await saved(plain, `plain-${W}x${H}.png`);
  check(errors(plain).length === 0, `a visitor's page has no errors ${errors(plain).join(" | ")}`);

  // The old card's director's mode at 1280x600, for the scene's size.
  const old = await tab(link, { width: W, height: H });
  await load(link, old, `${site}old.html`);
  await evaluate(old, `localStorage.setItem("xmas-card.director.key", "${RIGHT_KEY}"); localStorage.setItem("xmas-card.director.name", ${JSON.stringify(NAME)}); 1`);
  await load(link, old, `${site}old.html`);
  await settle();
  const oldRect = await canvasRect(old);
  check(await directing(old), `the old card (old.html) still opens its director's mode (canvas ${oldRect.join(",")})`);
  await evaluate(old, `localStorage.clear(); 1`);
  await old.send("Page.close");

  // 2. ?director: the name, the password.
  const page = await tab(link, { width: W, height: H });
  await load(link, page, `${base}?director`);
  check(await evaluate(page, `document.activeElement && document.activeElement.name === "username"`), "?director puts the focus in the name field");
  await evaluate(page, `document.querySelector("#welcome input[type=password]").value = "${RIGHT_KEY}";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(300);
  check((await welcomeUp(page)) && !(await directing(page)) && (await evaluate(page, `localStorage.getItem("xmas-card.director.key") === null`)),
    "a password with no name opens nothing and keeps nothing");
  await evaluate(page, `document.querySelector("#welcome input[name=username]").value = "  ${NAME}  ";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(1200);
  check(!(await welcomeUp(page)) && (await directing(page)), "a name and a password open director's mode");
  check(await evaluate(page, `localStorage.getItem("xmas-card.director.name") === ${JSON.stringify(NAME)}`), "the name, trimmed, is kept");

  // 3. Director's mode at 1280x600.
  const m = 120.5;
  await evaluate(page, `Player.play(false); Player.seek(${m}); 1`);
  await settle();
  const rect = await canvasRect(page);
  const l = await evaluate(page, `(() => {
    const r = (el) => el.getBoundingClientRect(), d = document.getElementById("director"), c = r(document.getElementById("stage"));
    const most = Math.min((innerHeight - 30) * 16 / 9, innerWidth - 300);
    const f = Player.frameAt(Player.t), sp = Screenplay.make(Player.movie), beat = sp.beatAt(f.story);
    const play = document.getElementById("screenplay"), on = document.querySelector("#beats .beat.on");
    const logout = r(d.querySelector("[data-do=logout]")), who = d.querySelector(".foot .who");
    return { scaled: Math.abs(c.width - most * 5 / 6) < 1.5, top: c.top, beside: r(d).left >= c.right - 1,
      intrinsic: [document.getElementById("stage").width, document.getElementById("stage").height],
      scroll: document.documentElement.scrollHeight <= innerHeight,
      beats: document.querySelectorAll("#beats .beat").length, want: sp.beats.length, on: on && on.textContent, beat: beat.title,
      play: play && play.textContent.replace(/\\s+/g, " ").trim(), playShown: !!play && r(play).height > 40 && r(play).bottom <= innerHeight,
      text: beat.text.replace(/\\s+/g, " "), now: document.querySelectorAll("#screenplay .now").length,
      who: who.textContent, logout: logout.bottom <= innerHeight };
  })()`);
  check(JSON.stringify(rect) === JSON.stringify(oldRect), `${W}x${H}: the scene is the size it was on the old card (${rect.join(",")}; old ${oldRect.join(",")})`);
  check(l.scaled && l.top === 0 && l.beside && l.scroll && l.intrinsic.join("x") === "960x540",
    `${W}x${H}: the scene at the top, 5/6 of what the window allows, beside the column, drawn at 960x540; the page doesn't scroll`);
  check(l.beats === l.want && l.on && l.on.endsWith(l.beat), `the ${l.beats} beats are listed, "${l.beat}" outlined`);
  check(l.playShown && l.play.includes(l.text) && /ON \w+/.test(l.play) && l.now > 0,
    `the beat's screenplay is shown, as generated, the lines in progress marked (${l.now}): "${l.play.slice(0, 90)}…"`);
  check(l.who === `Directing as ${NAME}` && l.logout, `"${l.who}" and Log out are on screen`);
  await saved(page, `browse-${W}x${H}.png`);

  // 4. The comment popup.
  await evaluate(page, `document.querySelector("[data-do=comment]").click(); 1`);
  await settle();
  const p = await evaluate(page, `(() => {
    const f = Player.frameAt(Player.t), s = f.shot, get = (n) => document.querySelector("[data-f=" + n + "]").textContent;
    const r = (el) => el.getBoundingClientRect(), inView = (x) => x.top >= 0 && x.bottom <= innerHeight && x.right <= innerWidth;
    const live = Player.movie.solved.events.filter((e) => f.story >= e.start && f.story < e.end);
    const note = document.querySelector("#director textarea"), ns = getComputedStyle(note);
    return { paused: !Player.playing, frame: Math.round(f.movie * 30), id: s.id, title: s.title, why: s.why, technique: s.technique,
      operator: s.operator, position: s.position, live: live.map((e) => e.id),
      time: get("time"), beat: get("beat"), shot: get("shot"), camera: get("camera"), tech: get("technique"), pwhy: get("why"), events: get("events"),
      shown: inView(r(note)) && inView(r(document.querySelector("[data-do=send]"))) && inView(r(document.querySelector("[data-do=cancel]"))),
      rows: (() => { const dl = document.querySelector("#director .panel dl"); return dl.scrollHeight <= dl.clientHeight + 1 && [...dl.children].every((x) => r(x).bottom <= r(note).top); })(),
      lines: (note.clientHeight - parseFloat(ns.paddingTop) - parseFloat(ns.paddingBottom)) / parseFloat(ns.lineHeight),
      only: [...document.getElementById("director").children].filter((x) => getComputedStyle(x).display !== "none").map((x) => x.className || x.id).join(" ") };
  })()`);
  check(p.paused, "Comment leaves the player paused");
  check(p.time.includes(`frame ${p.frame}`) && p.time.includes(`movie ${m.toFixed(2)} s`) && p.beat === l.beat, `the popup gives the frame, both clocks and the beat: "${p.time}"; "${p.beat}"`);
  check(p.shot === `${p.id} ${p.title}` && p.camera.startsWith(`${p.operator} at ${p.position}`) && p.tech.includes(":") && p.pwhy === p.why,
    `the popup gives the shot's own words: "${p.shot}", "${p.camera}", "${p.tech}"`);
  check(p.live.length > 0 && p.live.every((id) => p.events.includes(id)), `the popup lists the events in progress: ${p.events}`);
  check(p.rows, "every row of the popup's details shows, none cut off or scrolled");
  check(p.shown && p.lines >= 5 && p.only === "panel", `the note box (${p.lines.toFixed(1)} lines), Send and Cancel on screen, the panel alone in the column`);
  await saved(page, `panel-${W}x${H}.png`);

  // 5. Send.
  await evaluate(page, `document.querySelector("#director textarea").value = "what's the green stick?";
    document.querySelector("[data-do=send]").click(); 1`);
  await settle();
  const body = received[0] || {};
  const fields = ["card", "director", "frame", "movie_time", "story_time", "beat", "shot_id", "shot", "operator", "position", "camera", "technique", "why", "events", "note", "url", "viewport", "user_agent"];
  check(fields.every((k) => k in body), `the server got every field: ${Object.keys(body).join(", ")}`);
  check(body.card === "v2" && body.director === NAME && body.frame === p.frame && body.movie_time === m && body.shot_id === p.id && body.operator === p.operator
    && body.position === p.position && body.why === p.why && Array.isArray(body.events) && body.events.map((e) => e.id).join() === p.live.join() && body.events.every((e) => e.name),
    `the note says card "v2", who wrote it, and its frame: frame ${body.frame}, ${body.shot}, ${body.operator} at ${body.position}, events ${(body.events || []).map((e) => e.id).join(" ")}`);

  // 6. The notes on the timeline.
  const lane = `(() => ({ marks: [...document.querySelectorAll("#marks .mark")].map((x) => ({ old: x.classList.contains("old"), label: x.getAttribute("aria-label") })),
    list: [...document.querySelectorAll("#director .mine li")].map((x) => x.textContent) }))()`;
  let n = await evaluate(page, lane);
  check(n.marks.length === 3 && n.marks.every((x) => !x.old), `the lane marks this card's notes alone (${n.marks.length}: two seeded, one sent)`);
  check(n.list.length === 2 && n.list.every((t) => /green stick|spring is great/.test(t)), `"My notes" lists this director's v2 notes: ${n.list.join(" | ")}`);
  await evaluate(page, `document.querySelector("#director [data-do=old]").click(); document.querySelector("#director [data-do=whose]").click(); 1`);
  n = await evaluate(page, lane);
  check(n.marks.length === 5 && n.marks.filter((x) => x.old).length === 2, `"Old card" adds the old card's two notes, grey (${n.marks.filter((x) => x.old).length} grey of ${n.marks.length})`);
  check(n.list.length === 5 && n.list.some((t) => t.includes("old card: Seed shot C")) && !n.list.some((t) => /not ours/.test(t)),
    `"Everyone" lists all five, the old ones marked: ${n.list.join(" | ")}`);
  await evaluate(page, `document.querySelector("#director [data-do=old]").click(); 1`);
  check((await evaluate(page, lane)).marks.length === 3, "\"Old card\" pressed again hides them");
  await evaluate(page, `document.querySelector("#marks .mark").click(); 1`);
  await settle();
  check(await evaluate(page, `!document.querySelector("#director .view").hidden && Player.t === 30 && document.querySelector("#director .view .text").textContent === "the spring is great"`),
    "a click on a mark opens its note on its frame");
  await saved(page, `notes-${W}x${H}.png`);
  check(errors(page).length === 0, `in director's mode, no page errors ${errors(page).join(" | ")}`);

  // 7. Log out.
  await evaluate(page, `document.querySelector("#director [data-do=logout]").click(); 1`);
  await sleep(2500);
  const out = await evaluate(page, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"),
    key: localStorage.getItem("xmas-card.director.key"), name: localStorage.getItem("xmas-card.director.name") })`);
  check(out.up && !out.director && out.key === null && out.name === null, "Log out forgets the name and the password and shows the welcome");
});
server.close();
if (failed) {
  console.error(`directorcheck: failed: ${failed}`);
  process.exit(1);
}
console.log("directorcheck: all passed");
