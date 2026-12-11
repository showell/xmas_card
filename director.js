// Director's mode: the card's page with `?director` in its address (player.js
// loads this file then, and only then). A director pauses on any frame, steps
// a frame at a time, and leaves a note on it. The note carries where it was
// made: the movie and story seconds, and the shot on screen with its words
// (camera, technique, why), read from the shot object itself, the one whose
// numbers drive that frame's camera (Player.frameAt, through Scene1.shotAt).
//
// Send POSTs the note as JSON to this site's /animation_feedback, with the
// director's key in the X-Director-Key header. The key is asked for once and
// kept in this browser's localStorage, never in the code or the address. A
// note the server didn't take (any reply but 2xx, or no reply) stays in
// localStorage, listed as not sent with why, until a retry sends it or the
// director discards it. docs/how-to-direct.md is the guide.
"use strict";

(() => {
  const P = window.Player;
  const KEY_STORE = "xmas-card.director.key";
  const UNSENT_STORE = "xmas-card.director.unsent";
  // Absolute on purpose: the feedback route is the site's own, at its root,
  // wherever the card's folder is published. The guide link leaves the site.
  const FEEDBACK = new URL("/animation_feedback", location.href).href;
  const GUIDE = "https://github.com/showell/xmas_card/blob/main/docs/how-to-direct.md";
  const FRAME = 1 / 30;
  P.step = FRAME;

  // The commit the published page was built from, when the site says so
  // (the publish script writes PROVENANCE beside index.html).
  let commit = null;
  fetch("PROVENANCE").then((r) => (r.ok ? r.text() : "")).then((text) => {
    const m = text.match(/^xmas_card ([0-9a-f]{7,40})\b/m);
    if (m) commit = m[1];
  }).catch(() => {});

  const css = document.createElement("style");
  css.textContent = `
    #director { margin-top: 10px; border-top: 1px solid #2c3d54; padding-top: 8px; }
    #director .bar { display: flex; gap: 8px; align-items: center; }
    #director .where { flex: 1; color: #9fb3c8; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #director a { color: #f2c230; }
    #director .bar a { white-space: nowrap; padding-right: 6px; }
    #director button { font: inherit; }
    #director .panel { margin-top: 8px; background: #1b2636; padding: 10px 12px; border-radius: 4px; }
    #director .panel[hidden], #director .unsent[hidden] { display: none; }
    #director dl { display: grid; grid-template-columns: 80px 1fr; gap: 3px 10px; margin: 0 0 8px; }
    #director dt { color: #9fb3c8; }
    #director dd { margin: 0; }
    #director textarea { width: 100%; box-sizing: border-box; height: 52px; font: inherit; }
    #director .send { display: flex; gap: 8px; align-items: center; margin-top: 6px; }
    #director .status { color: #9fb3c8; }
    #director .unsent { margin-top: 8px; }
    #director .unsent li { margin: 3px 0; }
    #director .bad { color: #ff9a7a; }
  `;
  document.head.appendChild(css);

  const box = document.createElement("div");
  box.id = "director";
  box.innerHTML = `
    <div class="bar">
      <button data-do="back" title="Back one frame (Left arrow)">&#9664; frame</button>
      <button data-do="fwd" title="Forward one frame (Right arrow)">frame &#9654;</button>
      <button data-do="comment" title="Pause and leave a note on this frame (C)">Comment</button>
      <span class="where"></span>
      <a target="_blank" rel="noopener">How to direct</a>
    </div>
    <div class="panel" hidden>
      <dl>
        <dt>Time</dt><dd data-f="time"></dd>
        <dt>Shot</dt><dd data-f="shot"></dd>
        <dt>Camera</dt><dd data-f="camera"></dd>
        <dt>Technique</dt><dd data-f="technique"></dd>
        <dt>Why</dt><dd data-f="why"></dd>
      </dl>
      <textarea placeholder="Your note: what you see, what you feel, what puzzles you."></textarea>
      <div class="send">
        <span class="key"></span>
        <button data-do="send">Send</button>
        <button data-do="close">Close</button>
        <span class="status"></span>
      </div>
    </div>
    <div class="unsent" hidden>
      <b class="bad">Not sent</b> (kept in this browser):
      <ul></ul>
    </div>`;
  document.querySelector("main").appendChild(box);
  box.querySelector("a").href = GUIDE;

  const $ = (sel) => box.querySelector(sel);
  const panel = $(".panel"), note = $("textarea"), status = $(".status"), where = $(".where");
  const field = (name) => box.querySelector(`[data-f=${name}]`);

  const technique = (id) => CARD.techniques.find((x) => x.id === id);
  const secs = (x) => `${x.toFixed(2)} s`;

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

  function show(f) {
    const a = about(f);
    where.textContent = `movie ${secs(a.movie_time)} · story ${secs(a.story_time)} · ${a.beat} · ${a.shot}`;
    if (panel.hidden) return;
    field("time").textContent = `movie ${secs(a.movie_time)}, story ${secs(a.story_time)} (beat: ${a.beat})`;
    field("shot").textContent = a.shot;
    field("camera").textContent = a.camera;
    field("technique").textContent = a.technique_words;
    field("why").textContent = a.why;
  }
  P.onFrame = show;

  function step(d) { P.play(false); P.seek(P.t + d); }
  function openPanel() {
    P.play(false);
    panel.hidden = false;
    showKey();
    show(P.frameAt(P.t));
    note.focus();
  }

  // The key: a small field until one is kept, then a way to change it.
  const keyOf = () => localStorage.getItem(KEY_STORE) || "";
  function showKey() {
    const slot = $(".key");
    if (keyOf()) {
      slot.innerHTML = `key kept · <a href="#" data-do="forget">change</a>`;
    } else {
      slot.innerHTML = `<input type="password" placeholder="director key" size="14">`;
    }
  }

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
    if (r.status === 403) return "wrong key";
    if (r.status === 413) return "note too long";
    return "server unreachable";
  }

  async function send() {
    const text = note.value.trim();
    if (!text) { status.textContent = "Write a note first."; return; }
    const input = $(".key input");
    if (input) {
      if (!input.value.trim()) { status.textContent = "Type your director key first."; input.focus(); return; }
      localStorage.setItem(KEY_STORE, input.value.trim());
    }
    const a = about(P.frameAt(P.t));
    const body = {
      card: "xmas-card",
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
    } else {
      status.textContent = `Sent (${secs(a.movie_time)}). Thank you.`;
    }
    note.value = "";
    showKey();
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
  }

  box.addEventListener("click", (e) => {
    const act = e.target.dataset && e.target.dataset.do;
    if (!act) return;
    // A focused button would take the space bar from the player.
    if (e.target.tagName === "BUTTON") e.target.blur();
    if (act === "back") step(-FRAME);
    if (act === "fwd") step(FRAME);
    if (act === "comment") openPanel();
    if (act === "close") panel.hidden = true;
    if (act === "send") send();
    if (act === "forget") { e.preventDefault(); localStorage.removeItem(KEY_STORE); showKey(); }
    if (act === "retry") retry(Number(e.target.dataset.i));
    if (act === "discard") { const l = unsent(); l.splice(Number(e.target.dataset.i), 1); keepUnsent(l); showUnsent(); }
  });
  addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("textarea, input")) return;
    if (e.code === "KeyC") openPanel();
  });

  showUnsent();
  show(P.frameAt(P.t));
})();
