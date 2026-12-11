// Director's mode: welcome.js loads this file once the director has given the
// password (or the browser kept it), and only then. A director pauses on any frame, steps
// a frame at a time, and leaves a note on it. The note carries where it was
// made: the movie and story seconds, and the shot on screen with its words
// (camera, technique, why), read from the shot object itself, the one whose
// numbers drive that frame's camera (Player.frameAt, through Scene1.shotAt).
//
// The password and the director's name are welcome.js's, kept in
// localStorage. The password is checked when the notes are read and when a
// note is sent, and a 403 forgets it and shows the welcome again (the name
// stays). The column's foot says "Directing as <name>" beside "Log out",
// which forgets both and loads the page again, bringing the welcome back.
//
// The director's page is laid out side by side for a short screen: the scene
// on the left with a thin scrubber under it and the notes' lane under that,
// the column on the right with the controls, the beats and the notes. The
// beats' names show here and nowhere else (player.js draws none). The scene
// is shown at 5/6 of the size the window would allow, its width and height
// scaled alike (CSS only: the canvas still draws its 960x540 frame, whole),
// and the column takes the width it frees. Comment turns the column over to
// the note: the shot's words and a tall note box, with nothing else; Send,
// Cancel and Close bring the beats back. Nothing covers the scene.
//
// The notes already written are the whole team's: GET /animation_feedback
// gives every record, and the ones whose body is this card's JSON note are
// kept, each a mark in the lane at its movie second, sorted by time. "My
// notes" lists this director's own (their `director` field is this name, case
// aside); "Everyone" lists the whole team's. Each mark and line says who
// wrote it, "(no name)" for a note from before names were asked. Hovering a
// mark shows the note's writer and first line; a
// click on a mark or a line seeks to the note's frame, pauses, and shows the
// note in the column, read-only, with "New note here". Every note is shown,
// however short.
//
// Send POSTs the note as JSON to this site's /animation_feedback, the
// director's name in its `director` field and the password in the
// X-Director-Key header; a note the server took joins the
// lane at once. A note the server didn't take (any reply but 2xx, or no
// reply) stays in localStorage, listed as not sent with why, until a retry
// sends it or the director discards it.
// docs/how-to-direct.md is the guide.
"use strict";

(() => {
  const P = window.Player;
  const KEY_STORE = "xmas-card.director.key";
  const NAME_STORE = "xmas-card.director.name";
  const NO_NAME = "(no name)";
  const NAME_MOST = 40;
  const UNSENT_STORE = "xmas-card.director.unsent";
  // Absolute on purpose: the feedback route is the site's own, at its root,
  // wherever the card's folder is published. The guide link leaves the site.
  const FEEDBACK = new URL("/animation_feedback", location.href).href;
  const GUIDE = "https://github.com/showell/xmas_card/blob/main/docs/how-to-direct.md";
  // The card's own notes carry this in their `card` field.
  const CARD_NAME = "xmas-card";
  const FRAME = 1 / 30;
  const WRONG = "wrong password";
  // The column's least width before the scene's scaling; the scene's width is
  // the most the window allows (its height, or the width less the column),
  // times SCALE, the same for its height.
  const COLUMN = 300;
  const SCALE = "5 / 6";
  // The scrubber's height under the scene, and the notes' lane under it.
  const SCRUB = 16;
  const LANE = 14;
  // The note box's least height, in lines of its text.
  const NOTE_LINES = 10;

  const keyOf = () => localStorage.getItem(KEY_STORE) || "";
  const myName = () => localStorage.getItem(NAME_STORE) || "";
  const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

  const css = document.createElement("style");
  css.textContent = `
    body.directing { overflow: hidden; }
    body.directing main { width: auto; margin: 0; display: flex; height: 100vh; }
    body.directing .stage { flex: none; align-self: flex-start; position: relative; }
    body.directing canvas { width: calc(min((100vh - ${SCRUB + LANE}px) * 16 / 9, 100vw - ${COLUMN}px) * ${SCALE}); height: auto; }
    body.directing #scrub { display: block; width: 100%; height: ${SCRUB}px; margin: 0; }
    body.directing .controls { display: none; }

    #marks { position: relative; height: ${LANE}px; background: #1b2636; }
    #marks .mark { position: absolute; top: 2px; width: 8px; height: ${LANE - 4}px; margin-left: -4px; padding: 0; border: 0;
      background: #f2c230; border-radius: 2px; cursor: pointer; opacity: 0.85; }
    #marks .mark:hover { opacity: 1; background: #ffe27a; }
    #marks .mark.on { background: #fff; opacity: 1; }
    #mark-tip { position: absolute; top: 100%; margin-top: 4px; max-width: 420px; padding: 5px 9px; border-radius: 4px;
      background: #fdf8ee; color: #2a2a2a; font-size: 15px; line-height: 1.3; pointer-events: none; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; box-shadow: 0 2px 10px rgba(0,0,0,0.5); }

    #director { flex: 1; min-width: 0; height: 100vh; box-sizing: border-box; padding: 10px 16px;
      display: flex; flex-direction: column; gap: 10px; font-size: 16px; line-height: 1.35; }
    #director button { font: inherit; font-size: 16px; padding: 6px 14px; min-height: 36px; cursor: pointer; }
    #director a { color: #f2c230; }
    #director .bar { flex: none; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    #director .where { flex: none; color: #9fb3c8; font-size: 15px; }
    #director .status { flex: none; color: #9fb3c8; font-size: 15px; }
    #director .status:empty { display: none; }
    #director #beats { flex: 1 1 0; min-height: 60px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; font-size: 15px; }
    #director #beats .beat { flex: none; padding: 5px 10px; background: #2c3d54; overflow: hidden; white-space: nowrap; cursor: pointer; }
    #director #beats .beat.drawn { background: #2f7a3a; }
    #director #beats .beat.on { outline: 2px solid #f2c230; outline-offset: -2px; }
    #director .mine { flex: 1.3 1 0; min-height: 80px; display: flex; flex-direction: column; font-size: 15px; }
    #director .mine .head { flex: none; display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
    #director .mine .head .count { color: #9fb3c8; }
    #director .mine .head button { padding: 1px 10px; min-height: 0; }
    #director .mine ul { flex: 1 1 auto; min-height: 0; overflow-y: auto; margin: 0; padding: 0; list-style: none; }
    #director .mine li { padding: 4px 8px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-radius: 3px; }
    #director .mine li:hover { background: #22324a; }
    #director .mine li.on { background: #2c3d54; outline: 2px solid #f2c230; outline-offset: -2px; }
    #director .mine li .at { color: #f2c230; }
    #director .mine li .shot { color: #9fb3c8; }
    #director .mine li .by { color: #e8d9a8; }
    #director .mine .head .tools { display: flex; gap: 6px; }
    #director .panel, #director .view { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column;
      background: #1b2636; padding: 10px 14px; border-radius: 4px; }
    #director .view { flex: 1.3 1 0; }
    #director h2 { flex: none; margin: 0 0 8px; font-size: 17px; display: flex; justify-content: space-between; align-items: center; }
    #director h2 button { font-weight: normal; padding: 2px 10px; min-height: 0; }
    #director [hidden] { display: none !important; }
    #director.commenting > :not(.panel) { display: none !important; }
    #director.viewing > #beats, #director.viewing > .unsent { display: none !important; }
    #director dl { flex: 0 1 auto; min-height: 3em; overflow-y: auto; display: grid; grid-template-columns: 96px 1fr;
      gap: 4px 10px; margin: 0 0 10px; font-size: 15px; }
    #director dt { color: #9fb3c8; }
    #director dd { margin: 0; overflow-wrap: anywhere; }
    #director .view .text { flex: 1 1 auto; min-height: 2em; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere;
      background: #111822; padding: 6px 8px; border-radius: 3px; }
    #director textarea { flex: 1 0 auto; width: 100%; box-sizing: border-box; font: inherit; font-size: 16px;
      line-height: 1.35; padding: 6px 8px; min-height: calc(${NOTE_LINES} * 1.35em + 14px); resize: none; }
    #director .send { flex: none; display: flex; gap: 10px; align-items: center; margin-top: 10px; flex-wrap: wrap; }
    #director .send .hint { color: #ff9a7a; }
    #director .unsent { flex: none; max-height: 140px; overflow-y: auto; font-size: 15px; }
    #director .unsent ul { margin: 4px 0; padding-left: 18px; }
    #director .unsent li { margin: 4px 0; }
    #director .unsent button { padding: 2px 10px; min-height: 0; }
    #director .bad { color: #ff9a7a; }
    #director .foot { flex: none; margin-top: auto; display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap;
      font-size: 15px; }
    #director .foot a { flex: none; }
    /* The name beside Log out, at the right; on a narrow column the two take
       a row of their own rather than cut the name short. */
    #director .foot .me { flex: 0 1 auto; min-width: 0; max-width: 100%; margin-left: auto; display: flex; align-items: center; gap: 12px; }
    #director .foot .who { flex: 0 1 auto; min-width: 0; color: #9fb3c8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #director .foot .who b { color: #dde6ef; }
    #director .foot button { flex: none; }
  `;
  document.head.appendChild(css);

  // ---- Director's mode ----

  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    P.step = FRAME;
    P.directing = true;

    // The commit the published page was built from, when the site says so
    // (the publish script writes PROVENANCE beside index.html).
    let commit = null;
    fetch("PROVENANCE").then((r) => (r.ok ? r.text() : "")).then((text) => {
      const m = text.match(/^xmas_card ([0-9a-f]{7,40})\b/m);
      if (m) commit = m[1];
    }).catch(() => {});

    // The side-by-side page: the scene, its scrubber and the notes' lane on
    // the left, the column on the right. The player's own controls move into
    // the column; the player holds them by reference, so they keep working.
    document.body.classList.add("directing");
    const main = document.querySelector("main");
    const canvas = document.getElementById("stage");
    const stage = document.createElement("div");
    stage.className = "stage";
    main.insertBefore(stage, canvas);
    const lane = document.createElement("div");
    lane.id = "marks";
    const tip = document.createElement("div");
    tip.id = "mark-tip";
    tip.hidden = true;
    stage.append(canvas, document.getElementById("scrub"), lane, tip);

    const box = document.createElement("div");
    box.id = "director";
    box.innerHTML = `
      <div class="bar">
        <span class="play"></span>
        <button data-do="back" title="Back one frame (Left arrow)">&#9664; frame</button>
        <button data-do="fwd" title="Forward one frame (Right arrow)">frame &#9654;</button>
        <button data-do="comment" title="Pause and leave a note on this frame (C)">Comment</button>
      </div>
      <div class="where"></div>
      <div class="status"></div>
      <div id="beats"></div>
      <div class="view" hidden>
        <h2>A note <button data-do="view-close" title="Close (Esc)">Close</button></h2>
        <dl>
          <dt>Time</dt><dd data-v="time"></dd>
          <dt>By</dt><dd data-v="by"></dd>
          <dt>Shot</dt><dd data-v="shot"></dd>
          <dt>Sent</dt><dd data-v="sent"></dd>
        </dl>
        <div class="text"></div>
        <div class="send"><button data-do="new-here" title="Leave a note of your own on this frame">New note here</button></div>
      </div>
      <div class="panel" hidden>
        <h2>A note on this frame <button data-do="close" title="Close, keeping what you wrote (Esc)">Close</button></h2>
        <dl>
          <dt>Time</dt><dd data-f="time"></dd>
          <dt>Shot</dt><dd data-f="shot"></dd>
          <dt>Camera</dt><dd data-f="camera"></dd>
          <dt>Technique</dt><dd data-f="technique"></dd>
          <dt>Why</dt><dd data-f="why"></dd>
        </dl>
        <textarea placeholder="Your note: what you see, what you feel, what puzzles you."></textarea>
        <div class="send">
          <button data-do="send">Send</button>
          <button data-do="cancel" title="Throw this note away">Cancel</button>
          <span class="hint"></span>
        </div>
      </div>
      <div class="mine">
        <div class="head"><b><span class="whose">My notes</span> <span class="count"></span></b><span class="tools"><button data-do="whose" title="List the whole team's notes, or only yours">Everyone</button><button data-do="reload" title="Read the notes from the server again">Reload</button></span></div>
        <ul></ul>
      </div>
      <div class="unsent" hidden>
        <b class="bad">Not sent</b> (kept in this browser):
        <ul></ul>
      </div>
      <div class="foot">
        <a class="guide" target="_blank" rel="noopener">How to direct</a>
        <a href="#" data-do="watch" title="Play the card without director's mode, for this visit">Just watch</a>
        <span class="me">
          <span class="who">Directing as <b></b></span>
          <button data-do="logout" title="Forget your name and the password in this browser and go back to the welcome">Log out</button>
        </span>
      </div>`;
    main.appendChild(box);
    box.querySelector(".guide").href = GUIDE;
    // The foot shows the name notes are sent under; welcome.js may change it
    // after a refusal, so it is set again on "xmas-card:key".
    function showWho() {
      box.querySelector(".who b").textContent = myName();
      box.querySelector(".who").title = `Directing as ${myName()}`;
    }
    showWho();
    box.querySelector(".play").replaceWith(document.getElementById("play"));

    const $ = (sel) => box.querySelector(sel);
    const panel = $(".panel"), note = $("textarea"), status = $(".status"), hint = $(".send .hint"), where = $(".where");
    const view = $(".view"), mineList = $(".mine ul"), mineCount = $(".mine .head .count");
    const field = (name) => box.querySelector(`[data-f=${name}]`);
    const viewField = (name) => box.querySelector(`[data-v=${name}]`);

    const technique = (id) => CARD.techniques.find((x) => x.id === id);
    const secs = (x) => `${x.toFixed(2)} s`;

    // The beats, listed in the column: a click jumps to one.
    const beats = $("#beats");
    for (const seg of P.segments) {
      const el = document.createElement("div");
      el.beat = seg.beat;
      el.className = seg.beat && seg.beat.drawn ? "beat drawn" : "beat";
      el.textContent = seg.beat ? seg.beat.title : "to be continued";
      if (seg.beat) el.title = seg.beat.see;
      el.onclick = () => { P.play(false); P.seek(seg.start); };
      beats.appendChild(el);
    }

    // The words for frame `f`, as the note will carry them.
    function about(f) {
      const shot = f.shot;
      const tech = shot && technique(shot.technique);
      return {
        movie_time: Number(f.movie.toFixed(3)),
        story_time: Number(f.story.toFixed(3)),
        shot: shot ? shot.name : f.card ? "(the 'to be continued' card)" : `(not drawn yet: ${f.beat.title})`,
        camera: shot ? shot.camera : "",
        technique: shot ? shot.technique : "",
        technique_words: tech ? `${tech.name}: ${tech.meaning}` : "",
        why: shot ? shot.why : "",
        beat: f.beat.title,
      };
    }

    // The beat on screen, outlined and kept in view in the column's list.
    let shownBeat = null;
    function keepBeatInView() {
      const on = beats.querySelector(".on");
      if (!on) return;
      if (on.offsetTop < beats.scrollTop) beats.scrollTop = on.offsetTop;
      else if (on.offsetTop + on.offsetHeight > beats.scrollTop + beats.clientHeight) {
        beats.scrollTop = on.offsetTop + on.offsetHeight - beats.clientHeight;
      }
    }

    function show(f) {
      const a = about(f);
      where.textContent = `${secs(a.movie_time)} of ${secs(P.length)} · story ${secs(a.story_time)} · ${a.beat} · ${a.shot}`;
      if (f.beat !== shownBeat) {
        shownBeat = f.beat;
        for (const el of beats.children) el.classList.toggle("on", el.beat === f.beat);
        keepBeatInView();
      }
      if (panel.hidden) return;
      field("time").textContent = `movie ${secs(a.movie_time)}, story ${secs(a.story_time)} (beat: ${a.beat})`;
      field("shot").textContent = a.shot;
      field("camera").textContent = a.camera;
      field("technique").textContent = a.technique_words;
      field("why").textContent = a.why;
    }
    P.onFrame = show;

    function step(d) { P.play(false); P.seek(P.t + d); }
    // Comment gives the column to the note; closing it gives the beats back.
    function openPanel() {
      P.play(false);
      closeView();
      panel.hidden = false;
      box.classList.add("commenting");
      hint.textContent = "";
      show(P.frameAt(P.t));
      note.focus();
    }
    function closePanel() {
      panel.hidden = true;
      box.classList.remove("commenting");
      // A hidden note box keeping the focus would take the space bar.
      note.blur();
      keepBeatInView();
    }

    // ---- The notes already written ----

    // Each is { time, body }: the server's time and the parsed note.
    let notes = [];
    let openNote = null;
    let loaded = false;
    // "My notes" lists this director's own; `everyone`, the whole team's.
    let everyone = false;
    // The recorder keeps whatever was posted, so a name is cut to NAME_MOST here too.
    const byOf = (n) => (typeof n.body.director === "string" && n.body.director.trim().slice(0, NAME_MOST)) || NO_NAME;
    const isMine = (n) => typeof n.body.director === "string" && !!n.body.director.trim() && sameName(n.body.director, myName());
    const firstLine = (n) => String(n.body.note == null ? "" : n.body.note).split("\n")[0].trim() || "(empty note)";
    const shotOf = (n) => String(n.body.shot || "(no shot)");

    // This card's notes among the server's records: a body that is JSON with
    // this card's name and a movie second. Every other record is another's.
    function cardNotes(records) {
      const out = [];
      for (const rec of records) {
        let body;
        try { body = JSON.parse(rec.body); } catch (e) { continue; }
        if (!body || body.card !== CARD_NAME || typeof body.movie_time !== "number") continue;
        out.push({ time: rec.time, body });
      }
      return out;
    }

    const sentWhen = (iso) => {
      const d = new Date(iso);
      return isNaN(d) ? String(iso) : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    };

    // The lane's marks and the column's list, from `notes`, sorted by time.
    function drawNotes() {
      notes.sort((a, b) => a.body.movie_time - b.body.movie_time || String(a.time).localeCompare(String(b.time)));
      lane.innerHTML = "";
      mineList.innerHTML = "";
      const mine = notes.filter(isMine);
      const listed = everyone ? notes : mine;
      $(".mine .whose").textContent = everyone ? "Everyone's notes" : "My notes";
      $("[data-do=whose]").textContent = everyone ? "Mine" : "Everyone";
      mineCount.textContent = `· ${mine.length} yours, ${notes.length} in all`;
      for (const n of notes) {
        const mark = document.createElement("button");
        mark.className = "mark";
        mark.note = n;
        mark.style.left = `${(100 * Motion.clamp(n.body.movie_time, 0, P.length)) / P.length}%`;
        mark.setAttribute("aria-label", `${secs(n.body.movie_time)}, ${byOf(n)}: ${firstLine(n)}`);
        mark.onmouseenter = () => showTip(mark);
        mark.onmouseleave = () => { tip.hidden = true; };
        mark.onclick = (e) => { e.currentTarget.blur(); openView(n); };
        lane.appendChild(mark);
      }
      for (const n of listed) {
        const li = document.createElement("li");
        li.note = n;
        const at = document.createElement("span"); at.className = "at"; at.textContent = secs(n.body.movie_time);
        const by = document.createElement("span"); by.className = "by"; by.textContent = byOf(n);
        const shot = document.createElement("span"); shot.className = "shot"; shot.textContent = shotOf(n);
        li.append(at, " · ", by, " · ", shot, " · ", firstLine(n));
        li.title = firstLine(n);
        li.onclick = () => openView(n);
        mineList.appendChild(li);
      }
      if (!listed.length && loaded) {
        const li = document.createElement("li");
        li.textContent = everyone || !notes.length ? "None yet." : "None of yours yet.";
        li.style.cursor = "default";
        mineList.appendChild(li);
      }
      markOpen();
    }

    // The tip under the lane: the mark's note's time, writer and first line.
    function showTip(mark) {
      const n = mark.note;
      tip.textContent = `${secs(n.body.movie_time)}  ${byOf(n)}: ${firstLine(n)}`;
      tip.hidden = false;
      const x = mark.offsetLeft, w = tip.offsetWidth, most = stage.clientWidth - w;
      tip.style.left = `${Math.max(0, Math.min(most, x - w / 2))}px`;
    }

    function markOpen() {
      for (const el of lane.children) el.classList.toggle("on", el.note === openNote);
      for (const el of mineList.children) el.classList.toggle("on", !!el.note && el.note === openNote);
    }

    // A note opened from its mark or its line: its frame, paused, and the
    // note in the column, read-only.
    function openView(n) {
      P.play(false);
      if (!panel.hidden) closePanel();
      P.seek(n.body.movie_time);
      openNote = n;
      view.hidden = false;
      box.classList.add("viewing");
      viewField("time").textContent = `movie ${secs(n.body.movie_time)}` +
        (typeof n.body.story_time === "number" ? `, story ${secs(n.body.story_time)}` : "");
      viewField("by").textContent = byOf(n);
      viewField("shot").textContent = shotOf(n);
      viewField("sent").textContent = sentWhen(n.time) + (n.body.commit ? ` (cut ${String(n.body.commit).slice(0, 7)})` : "");
      $(".view .text").textContent = String(n.body.note == null ? "" : n.body.note);
      markOpen();
      const li = [...mineList.children].find((x) => x.note === n);
      if (li) li.scrollIntoView({ block: "nearest" });
    }
    function closeView() {
      if (view.hidden) return;
      view.hidden = true;
      openNote = null;
      box.classList.remove("viewing");
      markOpen();
      keepBeatInView();
    }

    // Reads the notes from the server. A 403 is the password refused.
    let loading = 0;
    async function loadNotes() {
      const mine = ++loading;
      mineCount.textContent = "· loading…";
      let r;
      try {
        r = await fetch(FEEDBACK, { headers: { "X-Director-Key": keyOf() }, cache: "no-store" });
      } catch (e) {
        r = null;
      }
      if (mine !== loading) return;
      if (r && r.status === 403) { mineCount.textContent = "· not loaded: wrong password"; refused(); return; }
      let records = null;
      if (r && r.ok) { try { records = await r.json(); } catch (e) { records = null; } }
      if (mine !== loading) return;
      if (!Array.isArray(records)) { mineCount.textContent = "· not loaded: server unreachable"; return; }
      notes = cardNotes(records);
      loaded = true;
      drawNotes();
    }
    // A note the server just took joins the lane at once.
    function added(body) {
      notes.push({ time: new Date().toISOString(), body });
      drawNotes();
    }

    // ---- Sending ----

    // Notes the server didn't take.
    const unsent = () => JSON.parse(localStorage.getItem(UNSENT_STORE) || "[]");
    const keepUnsent = (list) => localStorage.setItem(UNSENT_STORE, JSON.stringify(list));
    function showUnsent() {
      const list = unsent();
      $(".unsent").hidden = list.length === 0;
      const ul = $(".unsent ul");
      ul.innerHTML = "";
      list.forEach((item, i) => {
        const li = document.createElement("li");
        const text = item.body.note.length > 60 ? item.body.note.slice(0, 60) + "…" : item.body.note;
        li.textContent = `${secs(item.body.movie_time)} “${text}”: ${item.why} `;
        for (const [label, act] of [["Retry", "retry"], ["Discard", "discard"]]) {
          const b = document.createElement("button");
          b.textContent = label; b.dataset.do = act; b.dataset.i = i;
          li.append(" ", b);
        }
        ul.appendChild(li);
      });
    }

    // One POST. Answers null when the server took it, or why not.
    async function post(body) {
      let r;
      try {
        r = await fetch(FEEDBACK, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Director-Key": keyOf() },
          body: JSON.stringify(body),
        });
      } catch (e) {
        return "server unreachable";
      }
      if (r.ok) return null;
      if (r.status === 403) return WRONG;
      if (r.status === 413) return "note too long";
      return "server unreachable";
    }

    // The server refused the password: forget it and ask again.
    function refused() {
      localStorage.removeItem(KEY_STORE);
      Welcome.show("That password didn't work.");
    }

    async function send() {
      const text = note.value.trim();
      if (!text) { hint.textContent = "Write a note first."; note.focus(); return; }
      note.value = "";
      closePanel();
      const a = about(P.frameAt(P.t));
      const body = {
        card: CARD_NAME,
        director: myName(),
        ...(commit ? { commit } : {}),
        movie_time: a.movie_time,
        story_time: a.story_time,
        shot: a.shot,
        camera: a.camera,
        technique: a.technique,
        why: a.why,
        note: text,
        url: location.href,
        viewport: `${innerWidth}x${innerHeight}`,
        user_agent: navigator.userAgent,
      };
      status.textContent = "Sending…";
      const why = await post(body);
      if (why) {
        keepUnsent([...unsent(), { body, why }]);
        status.innerHTML = `<span class="bad">Not sent: ${why}.</span> It's kept below; retry when you can.`;
        showUnsent();
        if (why === WRONG) refused();
      } else {
        status.textContent = `Sent (${secs(a.movie_time)}). Thank you.`;
        added(body);
      }
    }

    // Log out: forget the password and the name in this browser and load the
    // page again, which shows the welcome (welcome.js finds neither kept).
    function logout() {
      localStorage.removeItem(KEY_STORE);
      localStorage.removeItem(NAME_STORE);
      location.reload();
    }

    async function retry(i) {
      const list = unsent();
      const item = list[i];
      if (!item) return;
      const why = await post(item.body);
      const now = unsent();
      const at = now.findIndex((x) => JSON.stringify(x.body) === JSON.stringify(item.body));
      if (at < 0) return;
      if (why) now[at].why = why; else now.splice(at, 1);
      keepUnsent(now);
      showUnsent();
      status.textContent = why ? `Still not sent: ${why}.` : "Sent. Thank you.";
      if (!why) added(item.body);
      if (why === WRONG) refused();
    }

    box.addEventListener("click", (e) => {
      const act = e.target.dataset && e.target.dataset.do;
      if (!act) return;
      // A focused button would take the space bar from the player.
      if (e.target.tagName === "BUTTON") e.target.blur();
      if (act === "back") step(-FRAME);
      if (act === "fwd") step(FRAME);
      if (act === "comment" || act === "new-here") openPanel();
      if (act === "close") closePanel();
      if (act === "view-close") closeView();
      if (act === "cancel") { note.value = ""; closePanel(); }
      if (act === "send") send();
      if (act === "reload") loadNotes();
      if (act === "whose") { everyone = !everyone; drawNotes(); }
      if (act === "logout") logout();
      if (act === "watch") { e.preventDefault(); Welcome.justWatch(); }
      if (act === "retry") retry(Number(e.target.dataset.i));
      if (act === "discard") { const l = unsent(); l.splice(Number(e.target.dataset.i), 1); keepUnsent(l); showUnsent(); }
    });
    // The play button moved into the column; blur it too, for the space bar.
    document.getElementById("play").addEventListener("click", (e) => e.target.blur());
    addEventListener("keydown", (e) => {
      if (e.code === "Escape" && !document.getElementById("welcome")) {
        if (!panel.hidden) { closePanel(); return; }
        if (!view.hidden) { closeView(); return; }
      }
      if (e.target.closest && e.target.closest("textarea, input")) return;
      if (e.code === "KeyC") openPanel();
    });
    // The password typed again after a refusal (the name perhaps changed):
    // show the name and read the notes with the password.
    addEventListener("xmas-card:key", () => { showWho(); loadNotes(); });

    showUnsent();
    show(P.frameAt(P.t));
    drawNotes();
    loadNotes();
  }

  enter();
})();
