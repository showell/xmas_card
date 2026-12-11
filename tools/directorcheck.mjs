// directorcheck.mjs checks the welcome and director's mode end to end in
// headless Chromium, against a small local server that serves the card's
// folder and stands in for the site's /animation_feedback route. The
// passwords are dummies; the server takes "right-key".
//
// The stand-in answers a GET with its records, seeded with three of this
// card's notes and three records that are not (another card's, a body that
// isn't JSON, a note with no card), and keeps each POST as a record.
//
// 1. A visitor: the welcome is up over the paused first frame, its form a
//    login form (the director's name as username, current-password); screenshots
//    <out>/welcome-1366x600.png and welcome-1920x1080.png. "Just watch"
//    plays the card with no director's mode, and nothing asks for
//    director.js, PROVENANCE or /animation_feedback. The page names no
//    beat and has no beat strip or notes; <out>/plain-playing-1480x709.png.
// 2. `?director`: the welcome with the name field focused. No name, no
//    entry. A name and password are kept (the name trimmed) and open
//    director's mode; the plain address loaded again goes straight to
//    director's mode, with no welcome.
// 3. Browsing at the director's screen, 1480x709: the column's text at least
//    15-16px, the beats listed, Log out on screen; <out>/browse-1480x709.png.
//    At a mid-scene frame, the comment panel shows the shot's own words, at
//    1480x709, 1366x600, 1280x650 and 1920x1080: the scene whole, uncovered,
//    5/6 of the size the window allows, beside the column; the column shows
//    the panel alone (no beats), its note box at least 10 lines tall and
//    taller on a taller screen, Send and Cancel on screen; screenshots
//    <out>/panel-WxH.png. The scene as shown, captured back at 960x540,
//    matches the frame tool's render of the same second. Close (keeping the
//    note), Escape and Cancel (throwing it away) bring the beats back.
// 4. Send while the route is missing (404): kept as "server unreachable",
//    and the panel closes, the beats back.
// 5. The route live, the password wrong: the retry's 403 forgets the
//    password and shows the welcome with "That password didn't work.";
//    screenshot <out>/wrong-password.png.
// 6. The right password typed there (the name kept, filled in): the director
//    stays on the frame, a retry sends the note (204), and the server got
//    every field, the commit read from PROVENANCE and the director's name
//    among them.
// 6b. The notes, at 1480x709: the password typed again read them (a GET
//    with the key); a mark under the scrubber for each of this card's notes
//    and no other, each at its second's x; "My notes" lists this director's
//    alone (the name matched case aside); "Everyone" lists them all by time
//    with writer ("(no name)" for an old note), shot and first line, the
//    one-letter note too. Hovering a mark shows its writer and first line;
//    clicking it seeks there, pauses and opens the
//    note read-only with "New note here" (<out>/note-opened-1480x709.png);
//    a click on a line of the list does the same. "New note here" and Send
//    put a new mark and line up at once
//    (<out>/browse-with-notes-1480x709.png), and a reload gets them all back.
// 7. The column's "Just watch": the plain card plays, for this visit.
// 8. In a new tab, the column's "Log out": the password and the name
//    forgotten, the welcome back.
// 9. A kept password the notes' GET refuses: forgotten, the welcome back.
// 10. A browser that kept only the password (from before names were asked):
//    the welcome asks for the name alone (<out>/name-prompt-1280x600.png),
//    then opens director's mode, "Directing as" the name beside Log out,
//    the scene the same size as before (<out>/directing-1280x600.png).
// Prints each step and exits 1 on the first failure or any page error.
//
//   node tools/directorcheck.mjs <out folder>
import { createServer } from "node:http";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { withBrowser, tab, load, evaluate, shot, sleep, press } from "/home/steve/showell_repos/roc-apps/tools/chromium.mjs";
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
// The stand-in's records, as the essay server keeps them: each body the
// string that was posted. This card's notes (three, one of them a single
// letter, which is shown like any other), another card's, a body that isn't
// JSON and one with no card: only the first three are the card's.
// The director here is NAME; one seeded note is theirs (their name in
// another case), one another director's, one from before names were asked.
const NAME = "Test director";
const note = (movie_time, shot, text, by) => JSON.stringify({ card: "xmas-card", ...(by ? { director: by } : {}), commit: "1234567", movie_time, story_time: movie_time, shot, note: text });
const SEEDED = [
  { time: "2026-12-10T20:00:00Z", t: 40, shot: "Seed shot C", text: "the dog should look up here\nsecond line, not in the tip", by: "test DIRECTOR" },
  { time: "2026-12-10T19:00:00Z", t: 5, shot: "Seed shot A", text: "love the snow", by: "Another director" },
  { time: "2026-12-10T21:00:00Z", t: 20.5, shot: "Seed shot B", text: "x" },
];
const records = [
  ...SEEDED.map((s) => ({ time: s.time, body: note(s.t, s.shot, s.text, s.by) })),
  { time: "2026-12-10T22:00:00Z", body: JSON.stringify({ card: "another-card", movie_time: 7, note: "not ours" }) },
  { time: "2026-12-10T22:01:00Z", body: "plain text, not json" },
  { time: "2026-12-10T22:02:00Z", body: JSON.stringify({ movie_time: 9, note: "no card" }) },
];
let gets = 0;
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  requests.push(path);
  if (path === "/animation_feedback") {
    let data = "";
    req.on("data", (c) => { data += c; });
    req.on("end", () => {
      if (route === "missing" || !["GET", "POST"].includes(req.method)) { res.writeHead(404); res.end(); return; }
      if (req.headers["x-director-key"] !== RIGHT_KEY) { res.writeHead(403); res.end(); return; }
      if (req.method === "GET") {
        gets++;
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
    return { text: el.textContent, user: user && user.value, userType: user && user.type, userShown: !!user && user.getBoundingClientRect().width > 0,
             userAuto: user && user.autocomplete, userPlace: user && user.placeholder,
             passAuto: pass && pass.autocomplete, focused: document.activeElement === watch,
             blue: getComputedStyle(watch).backgroundColor, t: Player.t, playing: Player.playing };
  })()`);
  check(/Welcome!/.test(w.text) && /This is Steve's Christmas card/.test(w.text) && /Just watch/.test(w.text),
    "the welcome says hello and offers Just watch");
  check(w.user === "" && w.userType === "text" && w.userShown && w.userPlace === "Your name" && w.userAuto === "username" && w.passAuto === "current-password",
    "the sign-in asks \"Your name\" and the password, a login form the browser can keep (the name its username, current-password)");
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
  await size(plain, 1480, 709);
  const named = await evaluate(plain, `(() => {
    const text = document.body.innerText;
    return { names: CARD.beats.map((b) => b.title).filter((t) => text.includes(t)), strip: !!document.getElementById("beats"),
             marks: !!document.getElementById("marks"), scrub: document.getElementById("scrub").getBoundingClientRect().width > 0,
             overText: [...document.querySelectorAll("[title]")].map((x) => x.title).filter((t) => CARD.beats.some((b) => b.see === t || b.title === t)) };
  })()`);
  check(named.names.length === 0 && named.overText.length === 0 && !named.strip && !named.marks && named.scrub,
    `a visitor sees no beat names, no beat strip and no notes, only the play button, the slider and the clock (names shown: ${named.names.join(", ") || "none"})`);
  await shot(plain, `${outDir}/plain-playing-1480x709.png`);
  console.log(`      ${outDir}/plain-playing-1480x709.png`);
  check(errors(plain).length === 0, `a visitor's page has no errors ${errors(plain).join(" | ")}`);

  // 2. ?director, a password, then the plain address again.
  const page = await tab(link, { width: 1366, height: 600 });
  await load(link, page, `${base}?director`);
  check(await welcomeUp(page), "?director shows the welcome");
  check(await evaluate(page, `document.activeElement && document.activeElement.name === "username"`), "?director puts the focus in the name field");
  await evaluate(page, `document.querySelector("#welcome input[type=password]").value = "dummy-key";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(300);
  check((await welcomeUp(page)) && !(await directing(page)) && (await evaluate(page, `localStorage.getItem("xmas-card.director.key") === null
      && document.querySelector("#welcome .bad").textContent === "Please add your name."`)),
    "a password with no name opens nothing, keeps nothing, and asks for the name");
  await evaluate(page, `document.querySelector("#welcome input[name=username]").value = "  ${NAME}  ";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(1000);
  check(!(await welcomeUp(page)) && (await directing(page)), "a name and a password open director's mode");
  check(await evaluate(page, `localStorage.getItem("xmas-card.director.key") === "dummy-key" && localStorage.getItem("xmas-card.director.name") === ${JSON.stringify(NAME)}`),
    "the password and the name, trimmed, are kept in localStorage");
  await load(link, page, base);
  check(!(await welcomeUp(page)) && (await directing(page)), "a browser with the password kept goes straight to director's mode");

  // 3. Browsing at the director's own screen: big enough text, the beats,
  // Log out, and the scene at 5/6 of the size the window allows.
  const m = 53.5;
  await size(page, 1480, 709);
  await evaluate(page, `Player.play(false); Player.seek(${m}); 1`);
  await settle();
  const b = await evaluate(page, `(() => {
    const d = document.getElementById("director"), beats = document.getElementById("beats");
    const px = (el) => parseFloat(getComputedStyle(el).fontSize);
    const logout = d.querySelector("[data-do=logout]");
    const buttons = [...d.querySelectorAll(".bar button, .foot button")].map((x) => x.getBoundingClientRect());
    return { beats: beats.getBoundingClientRect().height > 0 && beats.children.length > 2, panelHidden: d.querySelector(".panel").hidden,
      body: px(d), where: px(d.querySelector(".where")), beat: px(beats.querySelector(".beat")),
      buttonPx: Math.min(...[...d.querySelectorAll("button")].map(px)),
      buttonH: Math.round(Math.min(...buttons.map((x) => x.height))),
      logout: !!logout && logout.textContent.trim() === "Log out" && logout.getBoundingClientRect().bottom <= innerHeight,
      forget: /Forget my password/.test(d.textContent) };
  })()`);
  check(b.beats && b.panelHidden, "1480x709, browsing: the beats are listed in the column, the panel closed");
  check(b.body >= 16 && b.where >= 15 && b.beat >= 15 && b.buttonPx >= 16 && b.buttonH >= 34,
    `1480x709: the column's text is big enough (body ${b.body}px, where ${b.where}px, beats ${b.beat}px, buttons ${b.buttonPx}px and ${b.buttonH}px tall)`);
  check(b.logout && !b.forget, "1480x709: Log out is in the column, on screen, and \"Forget my password\" is gone");
  const who = await evaluate(page, `(() => { const w = document.querySelector("#director .foot .who"), l = document.querySelector("#director [data-do=logout]").getBoundingClientRect(), r = w.getBoundingClientRect();
    return { text: w.textContent, near: Math.abs(r.top + r.height / 2 - (l.top + l.height / 2)) < 4 && r.right <= l.left + 1 && r.right > l.left - 40 }; })()`);
  check(who.text === `Directing as ${NAME}` && who.near, `"${who.text}" sits beside Log out`);
  await shot(page, `${outDir}/browse-1480x709.png`);
  console.log(`      ${outDir}/browse-1480x709.png`);

  // The comment panel, at four screens.
  await evaluate(page, `document.querySelector('[data-do=comment]').click(); 1`);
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
  const noteLines = {};
  for (const [width, height] of [[1480, 709], [1366, 600], [1280, 650], [1920, 1080]]) {
    await size(page, width, height);
    const l = await evaluate(page, `(() => {
      const r = (el) => el.getBoundingClientRect(), d = document.getElementById("director");
      const c = r(document.getElementById("stage")), col = r(d), beats = document.getElementById("beats");
      const inView = (x) => x.top >= 0 && x.left >= 0 && x.bottom <= innerHeight && x.right <= innerWidth;
      const note = d.querySelector("textarea"), ns = getComputedStyle(note);
      // The most the window allows, and 5/6 of it, director.js's SCALE.
      // The scrubber (16px) and the notes' lane (14px) are under the scene.
      const most = Math.min((innerHeight - 30) * 16 / 9, innerWidth - 300);
      const shownKids = [...d.children].filter((x) => getComputedStyle(x).display !== "none").map((x) => x.className || x.id);
      return {
        canvas: [Math.round(c.left), Math.round(c.top), Math.round(c.width), Math.round(c.height)],
        most: Math.round(most),
        whole: inView(c) && Math.abs(c.width / c.height - 16 / 9) < 0.01,
        scaled: Math.abs(c.width - most * 5 / 6) < 1.5,
        beside: col.left >= c.right - 1,
        onTop: document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2) === document.getElementById("stage"),
        noteShown: inView(r(note)) && inView(r(d.querySelector("[data-do=send]"))) && inView(r(d.querySelector("[data-do=cancel]"))),
        lines: (note.clientHeight - parseFloat(ns.paddingTop) - parseFloat(ns.paddingBottom)) / parseFloat(ns.lineHeight),
        noteText: parseFloat(ns.fontSize), dl: parseFloat(getComputedStyle(d.querySelector("dl")).fontSize),
        only: shownKids.join(" "), beatsGone: r(beats).height === 0,
        pageScroll: document.documentElement.scrollHeight <= innerHeight,
        column: Math.round(col.width),
      };
    })()`);
    const at = `${width}x${height}`;
    noteLines[at] = l.lines;
    check(l.whole && l.scaled && l.beside && l.onTop,
      `${at}: the scene is whole, uncovered, 5/6 of the ${l.most}px the window allows, beside the column (canvas ${l.canvas.join(",")}, column ${l.column}px)`);
    check(l.noteShown, `${at}: the note box, Send and Cancel are on screen with the panel open`);
    check(l.beatsGone && l.only === "panel", `${at}: commenting, the column shows the panel alone, no beats (shown: ${l.only})`);
    check(l.lines >= 10 && l.noteText >= 16 && l.dl >= 15,
      `${at}: the note box holds ${l.lines.toFixed(1)} lines of ${l.noteText}px text (at least 10); the shot's words ${l.dl}px`);
    check(l.pageScroll, `${at}: the page itself doesn't scroll`);
    await shot(page, `${outDir}/panel-${at}.png`);
    console.log(`      ${outDir}/panel-${at}.png`);
  }
  check(noteLines["1920x1080"] > noteLines["1480x709"] + 5, `the note box grows with the column (${noteLines["1480x709"].toFixed(1)} lines at 1480x709, ${noteLines["1920x1080"].toFixed(1)} at 1920x1080)`);

  // The scene is the frame, scaled, never cropped: at 1480x709 the canvas as
  // shown, captured back at 960 wide, matches the frame tool's render of the
  // same second (frames.mjs's way: a 960x540 tab, ?full, showAt).
  await size(page, 1480, 709);
  const c = await evaluate(page, `(() => { const c = document.getElementById("stage").getBoundingClientRect();
    return { x: c.left, y: c.top, width: c.width, height: c.height }; })()`);
  const shown960 = (await page.send("Page.captureScreenshot", { format: "png", clip: { ...c, scale: 960 / c.width } })).data;
  const frameTab = await tab(link, { width: 960, height: 540 });
  // From the folder, as frames.mjs loads it: this origin keeps no password.
  await load(link, frameTab, `file://${CARD_DIR}/index.html?full`);
  await evaluate(frameTab, `showAt(${m})`);
  await evaluate(frameTab, "new Promise((done) => requestAnimationFrame(() => done(1)))");
  const frame = (await frameTab.send("Page.captureScreenshot", { format: "png" })).data;
  writeFileSync(`${outDir}/scene-shown-at-960.png`, Buffer.from(shown960, "base64"));
  writeFileSync(`${outDir}/scene-frame-tool.png`, Buffer.from(frame, "base64"));
  console.log(`      ${outDir}/scene-shown-at-960.png, scene-frame-tool.png`);
  // Compared in the frame tool's tab, the one in front (a tab behind may not decode).
  const diff = await evaluate(frameTab, `(async () => {
    const pixels = async (data) => {
      const img = new Image(); img.src = "data:image/png;base64," + data; await img.decode();
      const cv = document.createElement("canvas"); cv.width = 960; cv.height = 540;
      const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, 960, 540);
      return { w: img.naturalWidth, h: img.naturalHeight, d: cx.getImageData(0, 0, 960, 540).data };
    };
    const a = await pixels(${JSON.stringify(shown960)}), b = await pixels(${JSON.stringify(frame)});
    let sum = 0, off = 0;
    for (let i = 0; i < a.d.length; i += 4) {
      const e = Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2]));
      sum += e; if (e > 48) off++;
    }
    return { size: [a.w, a.h, b.w, b.h], mean: sum / (960 * 540), off: off / (960 * 540) };
  })()`);
  await frameTab.send("Page.close");
  await page.send("Page.bringToFront");
  await settle();
  check(diff.size.join() === "960,540,960,540" && diff.mean < 2 && diff.off < 0.005,
    `the scene shown at ${Math.round(c.width)}x${Math.round(c.height)}, scaled back to 960x540, matches frames.mjs's render of ${m} s (mean difference ${diff.mean.toFixed(2)} of 255, ${(diff.off * 100).toFixed(2)}% of pixels off by more than 48)`);

  // Close keeps the note, Cancel throws it away, Escape closes; each brings the beats back.
  const beatsBack = `(() => { const d = document.getElementById("director");
    return d.querySelector(".panel").hidden && !d.classList.contains("commenting") && document.getElementById("beats").getBoundingClientRect().height > 0
      && document.activeElement !== d.querySelector("textarea"); })()`;
  await evaluate(page, `document.querySelector('#director textarea').value = "draft"; document.querySelector('#director [data-do=close]').click(); 1`);
  check(await evaluate(page, beatsBack) && await evaluate(page, `document.querySelector('#director textarea').value === "draft"`),
    "Close brings the beats back and keeps the note");
  await evaluate(page, `document.querySelector('[data-do=comment]').click(); 1`);
  await press(page, "Escape", "Escape");
  check(await evaluate(page, beatsBack), "Escape closes the panel and brings the beats back");
  await evaluate(page, `document.querySelector('[data-do=comment]').click(); document.querySelector('#director [data-do=cancel]').click(); 1`);
  check(await evaluate(page, beatsBack) && await evaluate(page, `document.querySelector('#director textarea').value === ""`),
    "Cancel brings the beats back and throws the note away");
  await evaluate(page, `document.querySelector('[data-do=comment]').click(); 1`);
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
  check(await evaluate(page, beatsBack), "Send closes the panel and brings the beats back");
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
  check(await evaluate(page, `document.querySelector("#director .foot .who").textContent === ${JSON.stringify("Directing as " + NAME)}`),
    "after the password is typed again, the foot shows the name notes are sent under");
  check(!(await welcomeUp(page)) && (await evaluate(page, `!Player.playing && Player.t === ${m}`)),
    "the right password: the welcome goes, the director is still on the frame");
  await evaluate(page, `document.querySelector('#director [data-do=retry]').click(); 1`);
  await settle();
  state = await evaluate(page, `({ status: document.querySelector('#director .status').textContent,
    unsent: JSON.parse(localStorage.getItem("xmas-card.director.unsent") || "[]") })`);
  check(state.unsent.length === 0 && /Sent/.test(state.status), `with the right password the retry is sent: "${state.status}"`);
  const body = received[0] || {};
  const fields = ["card", "director", "commit", "movie_time", "story_time", "shot", "camera", "technique", "why", "note", "url", "viewport", "user_agent"];
  check(fields.every((k) => k in body), `the server got every field: ${Object.keys(body).join(", ")}`);
  check(body.director === NAME, `the note says who wrote it: director "${body.director}"`);
  check(body.card === "xmas-card" && body.commit === COMMIT && body.note === "what's the green stick?" && body.shot === shown.name && body.movie_time === m,
    `the note names its frame: movie ${body.movie_time}, story ${body.story_time}, "${body.shot}", commit ${body.commit}`);
  // 6b. The notes already written, on the timeline. The right password
  // typed again read them (a GET with the key), and the note the retry sent
  // joined them.
  await size(page, 1480, 709);
  const ours = [...SEEDED.map((s) => ({ t: s.t, shot: s.shot, first: s.text.split("\n")[0], text: s.text, by: s.by || "(no name)" })),
    { t: m, shot: shown.name, first: "what's the green stick?", text: "what's the green stick?", by: NAME }].sort((a, b) => a.t - b.t);
  const mineOnly = ours.filter((o) => o.by.toLowerCase() === NAME.toLowerCase());
  const marks = `(() => {
    const lane = document.getElementById("marks").getBoundingClientRect();
    return { lane: [lane.left, lane.top, lane.width, lane.height],
      marks: [...document.querySelectorAll("#marks .mark")].map((el) => { const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }),
      list: [...document.querySelectorAll("#director .mine li")].map((li) => li.textContent),
      under: lane.top >= document.getElementById("scrub").getBoundingClientRect().bottom - 0.5 };
  })()`;
  let lane = await evaluate(page, marks);
  const length = await evaluate(page, "Player.length");
  check(gets >= 1, `the column read the notes with the key (${gets} GETs)`);
  check(lane.under && lane.lane[3] > 0, `the notes' lane sits under the scrubber (${lane.lane.map(Math.round).join(",")})`);
  check(lane.marks.length === ours.length, `a mark for each of this card's notes, and none for another card's or a non-note (${lane.marks.length} marks, ${ours.length} notes)`);
  const xs = ours.map((o) => lane.lane[0] + (o.t / length) * lane.lane[2]);
  check(lane.marks.every((mk, i) => Math.abs(mk.x - xs[i]) <= 1),
    `each mark at its note's second: ${ours.map((o, i) => `${o.t} s at x ${Math.round(lane.marks[i] ? lane.marks[i].x : -1)} (want ${Math.round(xs[i])})`).join(", ")}`);
  check(lane.list.length === mineOnly.length && mineOnly.every((o, i) => lane.list[i].includes(`${o.t.toFixed(2)} s`) && lane.list[i].includes(o.first)),
    `"My notes" lists this director's notes alone, their name matched case aside: ${lane.list.join(" | ")}`);
  await evaluate(page, `document.querySelector("#director [data-do=whose]").click(); 1`);
  lane = await evaluate(page, marks);
  check(lane.list.length === ours.length && ours.every((o, i) => lane.list[i].includes(`${o.t.toFixed(2)} s · ${o.by} · ${o.shot} · ${o.first}`) && !lane.list[i].includes("second line")),
    `"Everyone" lists each by time, with who wrote it, its shot and first line: ${lane.list.join(" | ")}`);
  check(await evaluate(page, `(() => { const r = document.querySelector("#director .mine").getBoundingClientRect(); return r.height > 60 && r.bottom <= innerHeight; })()`),
    "1480x709: \"My notes\" is on screen in the column");
  check(lane.list.some((t) => / · x$/.test(t)), "a one-letter note is listed like any other");

  // Hovering a mark shows its note's first line.
  const mouse = async (type, x, y) => page.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  const last = ours.length - 1;
  await mouse("mouseMoved", lane.marks[last].x, lane.marks[last].y);
  await sleep(200);
  const tip = await evaluate(page, `(() => { const t = document.getElementById("mark-tip"); const r = t.getBoundingClientRect();
    return { shown: !t.hidden && r.height > 0, text: t.textContent, inView: r.left >= 0 && r.bottom <= innerHeight }; })()`);
  check(tip.shown && tip.inView && tip.text.includes(`${ours[last].by}: ${ours[last].first}`) && !tip.text.includes("second line"),
    `hovering the mark at ${ours[last].t} s shows who wrote it and its first line: "${tip.text}"`);

  // A click on a mark: its frame, paused, the note in the column, read-only.
  await evaluate(page, `Player.seek(1); Player.play(true); 1`);
  await mouse("mousePressed", lane.marks[last].x, lane.marks[last].y);
  await mouse("mouseReleased", lane.marks[last].x, lane.marks[last].y);
  await settle();
  const opened = await evaluate(page, `(() => { const d = document.getElementById("director"), v = d.querySelector(".view");
    const r = (el) => el.getBoundingClientRect();
    return { t: Player.t, playing: Player.playing, shown: !v.hidden && r(v).height > 0, text: v.querySelector(".text").textContent,
      time: v.querySelector("[data-v=time]").textContent, shot: v.querySelector("[data-v=shot]").textContent, by: v.querySelector("[data-v=by]").textContent,
      editable: !!v.querySelector("textarea, input, [contenteditable]"),
      newHere: (() => { const b = v.querySelector("[data-do=new-here]"); return !!b && r(b).bottom <= innerHeight && b.textContent === "New note here"; })(),
      on: document.querySelectorAll("#marks .mark.on").length, onLine: (d.querySelector(".mine li.on") || {}).textContent || "" }; })()`);
  check(opened.t === ours[last].t && !opened.playing, `a click on the mark seeks to ${ours[last].t} s and pauses (t ${opened.t}, playing ${opened.playing})`);
  check(opened.shown && !opened.editable && opened.text === ours[last].text && opened.time.includes(`${ours[last].t.toFixed(2)} s`) && opened.shot === ours[last].shot && opened.by === ours[last].by,
    `the note opens in the column, read-only, whole, with its time, writer and shot: ${opened.time}; ${opened.by}; ${opened.shot}`);
  check(opened.newHere && opened.on === 1 && opened.onLine.includes(ours[last].first), "\"New note here\" is on screen; the mark and the list's line are marked open");
  await mouse("mouseMoved", 5, 5);
  await sleep(150);
  await shot(page, `${outDir}/note-opened-1480x709.png`);
  console.log(`      ${outDir}/note-opened-1480x709.png`);

  // A click on a line of the list seeks to its note.
  await evaluate(page, `document.querySelectorAll("#director .mine li")[0].click(); 1`);
  await settle();
  check(await evaluate(page, `Player.t === ${ours[0].t} && !Player.playing && document.querySelector("#director .view .text").textContent === ${JSON.stringify(ours[0].text)}`),
    `a click on the list's first line seeks to ${ours[0].t} s and opens its note`);

  // New note here: the comment panel on that frame; Send adds the note at once.
  await evaluate(page, `document.querySelector("#director [data-do=new-here]").click(); 1`);
  await settle();
  check(await evaluate(page, `!document.querySelector("#director .panel").hidden && document.querySelector("#director .view").hidden && Player.t === ${ours[0].t}`),
    "\"New note here\" opens the comment panel on the note's frame");
  const before = received.length;
  await evaluate(page, `document.querySelector('#director textarea').value = "a second look at the snow";
    document.querySelector('#director [data-do=send]').click(); 1`);
  await settle();
  lane = await evaluate(page, marks);
  check(received.length === before + 1 && received[before].movie_time === ours[0].t, `Send posted the new note at ${ours[0].t} s`);
  check(lane.marks.length === ours.length + 1 && lane.list.some((t) => t.includes("a second look at the snow")),
    `after Send the new note is on the timeline and in the list at once (${lane.marks.length} marks)`);
  await evaluate(page, `Player.seek(${m}); 1`);
  await settle();
  await shot(page, `${outDir}/browse-with-notes-1480x709.png`);
  console.log(`      ${outDir}/browse-with-notes-1480x709.png`);

  // Loaded again, the server's records give the same notes back.
  await load(link, page, base);
  await settle();
  lane = await evaluate(page, marks);
  check(lane.marks.length === ours.length + 1, `loaded again, the server gives back all ${lane.marks.length} of this card's notes`);
  check(errors(page).filter((e) => !/Failed to load resource/.test(e)).length === 0, `in director's mode, no page errors ${errors(page).join(" | ")}`);

  // 7. The column's Just watch.
  await evaluate(page, `document.querySelector('#director [data-do=watch]').click(); 1`);
  await reloaded(page);
  state = await evaluate(page, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"),
    playing: Player.playing, key: localStorage.getItem("xmas-card.director.key") })`);
  check(!state.up && !state.director && state.playing && state.key === RIGHT_KEY,
    `the column's Just watch plays the plain card for this visit, the password still kept (${JSON.stringify(state)})`);

  // 8. Log out, in a fresh tab (Just watch holds the last one for its visit).
  const out = await tab(link, { width: 1480, height: 709 });
  await load(link, out, base);
  check(await directing(out), "a new tab with the password kept opens director's mode");
  await evaluate(out, `document.querySelector('#director [data-do=logout]').click(); 1`);
  await reloaded(out);
  state = await evaluate(out, `({ up: !!document.getElementById("welcome"), director: !!document.getElementById("director"),
    playing: Player.playing, key: localStorage.getItem("xmas-card.director.key") })`);
  const nameGone = await evaluate(out, `localStorage.getItem("xmas-card.director.name") === null`);
  check(state.up && !state.director && !state.playing && state.key === null && nameGone,
    `Log out forgets the password and the name and shows the welcome (${JSON.stringify(state)})`);
  check(errors(out).length === 0, `logging out, no page errors ${errors(out).join(" | ")}`);

  // 9. A kept password the server refuses when the notes are read: forgotten,
  // and the welcome says so.
  await evaluate(out, `localStorage.setItem("xmas-card.director.key", "stale-key");
    localStorage.setItem("xmas-card.director.name", ${JSON.stringify(NAME)}); 1`);
  await load(link, out, base);
  await settle();
  state = await evaluate(out, `({ welcome: (document.getElementById("welcome") || {}).textContent || "",
    key: localStorage.getItem("xmas-card.director.key") })`);
  check(/That password didn't work\./.test(state.welcome) && state.key === null,
    "a kept password the notes' GET refuses (403) is forgotten, and the welcome says it didn't work");

  // 10. A browser that kept only the password, from before names were asked.
  const old = await tab(link, { width: 1280, height: 600 });
  await load(link, old, base);
  await evaluate(old, `localStorage.clear(); localStorage.setItem("xmas-card.director.key", "${RIGHT_KEY}"); 1`);
  await load(link, old, base);
  await settle();
  state = await evaluate(old, `(() => { const w = document.getElementById("welcome"); if (!w) return { up: false };
    const pass = w.querySelector("input[type=password]"), name = w.querySelector("input[name=username]");
    return { up: true, director: !!document.getElementById("director"), text: w.textContent,
      passShown: pass.getBoundingClientRect().width > 0, nameFocused: document.activeElement === name,
      watch: !!w.querySelector(".watch") }; })()`);
  check(state.up && !state.director && !state.passShown && state.nameFocused && state.watch && /add your name/.test(state.text),
    `a browser that kept only the password is asked for the name alone (${state.text && state.text.replace(/\s+/g, " ").trim()})`);
  await shot(old, `${outDir}/name-prompt-1280x600.png`);
  console.log(`      ${outDir}/name-prompt-1280x600.png`);
  await evaluate(old, `document.querySelector("#welcome input[name=username]").value = "Another director";
    document.querySelector("#welcome form").requestSubmit(); 1`);
  await sleep(1000);
  await evaluate(old, `Player.play(false); Player.seek(${m}); 1`);
  await settle();
  state = await evaluate(old, `(() => { const c = document.getElementById("stage").getBoundingClientRect();
    const most = Math.min((innerHeight - 30) * 16 / 9, innerWidth - 300);
    return { up: !!document.getElementById("welcome"), director: !!document.getElementById("director"),
      who: (document.querySelector("#director .foot .who") || {}).textContent, name: localStorage.getItem("xmas-card.director.name"),
      key: localStorage.getItem("xmas-card.director.key"), top: c.top, scaled: Math.abs(c.width - most * 5 / 6) < 1.5,
      scroll: document.documentElement.scrollHeight <= innerHeight }; })()`);
  check(!state.up && state.director && state.who === "Directing as Another director" && state.name === "Another director" && state.key === RIGHT_KEY,
    `with the name given, director's mode opens: "${state.who}"`);
  check(state.top === 0 && state.scaled && state.scroll, "1280x600: the scene is at the top, 5/6 of what the window allows, and the page doesn't scroll");
  await shot(old, `${outDir}/directing-1280x600.png`);
  console.log(`      ${outDir}/directing-1280x600.png`);
  check(errors(old).filter((e) => !/Failed to load resource/.test(e)).length === 0, `a password-only browser, no page errors ${errors(old).join(" | ")}`);
});
server.close();
if (failed) {
  console.error(`directorcheck: failed: ${failed}`);
  process.exit(1);
}
console.log("directorcheck: all passed");
