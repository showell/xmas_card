// Director's mode: welcome.js loads this file once the director has given the
// password (or the browser kept it), and only then. A director pauses on any frame, steps
// a frame at a time, and leaves a note on it. The note carries where it was
// made: the movie and story seconds, and the shot on screen with its words
// (camera, technique, why), read from the shot object itself, the one whose
// numbers drive that frame's camera (Player.frameAt, through Scene1.shotAt).
//
// The password is welcome.js's: kept in localStorage, it is checked only when
// a note is sent, and a 403 forgets it and shows the welcome again.
//
// The director's page is laid out side by side for a short screen: the scene
// on the left, as tall as the window allows, with a thin scrubber under it;
// a narrow column on the right with the controls, the beats and the comment
// panel. Nothing covers the scene.
//
// Send POSTs the note as JSON to this site's /animation_feedback, with the
// password in the X-Director-Key header. A note the server didn't take (any
// reply but 2xx, or no reply) stays in localStorage, listed as not sent with
// why, until a retry sends it or the director discards it.
// docs/how-to-direct.md is the guide.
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
  const WRONG = "wrong password";
  // The column's least width; the scene takes the rest, up to the window's height.
  const COLUMN = 300;
  // The scrubber's height under the scene.
  const SCRUB = 16;

  const keyOf = () => localStorage.getItem(KEY_STORE) || "";

  const css = document.createElement("style");
  css.textContent = `
    body.directing { overflow: hidden; }
    body.directing main { width: auto; margin: 0; display: flex; height: 100vh; }
    body.directing .stage { flex: none; align-self: flex-start; }
    body.directing canvas { width: min(calc((100vh - ${SCRUB}px) * 16 / 9), calc(100vw - ${COLUMN}px)); height: auto; }
    body.directing #scrub { display: block; width: 100%; height: ${SCRUB}px; margin: 0; }
    body.directing .controls { display: none; }

    #director { flex: 1; min-width: 0; height: 100vh; box-sizing: border-box; padding: 6px 10px;
      display: flex; flex-direction: column; gap: 6px; }
    #director button { font: inherit; }
    #director a { color: #f2c230; }
    #director .bar { flex: none; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    #director .where { flex: none; color: #9fb3c8; font-size: 12px; }
    #director #beats { flex: 0 1000 auto; min-height: 48px; overflow-y: auto; flex-direction: column; gap: 1px; }
    #director #beats .beat { flex: none !important; padding: 3px 6px; }
    #director #beats .beat.on { outline-offset: -2px; }
    #director .panel { flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column;
      background: #1b2636; padding: 8px 10px; border-radius: 4px; }
    #director .panel[hidden], #director .unsent[hidden] { display: none; }
    #director dl { flex: 0 1 auto; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: 70px 1fr;
      gap: 2px 8px; margin: 0 0 6px; font-size: 12px; }
    #director dt { color: #9fb3c8; }
    #director dd { margin: 0; }
    #director textarea { flex: none; width: 100%; box-sizing: border-box; height: 52px; font: inherit; }
    #director .send { flex: none; display: flex; gap: 8px; align-items: center; margin-top: 6px; flex-wrap: wrap; }
    #director .status { color: #9fb3c8; font-size: 12px; }
    #director .unsent { flex: none; max-height: 96px; overflow-y: auto; font-size: 12px; }
    #director .unsent ul { margin: 2px 0; padding-left: 16px; }
    #director .unsent li { margin: 3px 0; }
    #director .bad { color: #ff9a7a; }
    #director .foot { flex: none; margin-top: auto; display: flex; justify-content: space-between; font-size: 12px; }
  `;
  document.head.appendChild(css);

  // ---- Director's mode ----

  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    P.step = FRAME;

    // The commit the published page was built from, when the site says so
    // (the publish script writes PROVENANCE beside index.html).
    let commit = null;
    fetch("PROVENANCE").then((r) => (r.ok ? r.text() : "")).then((text) => {
      const m = text.match(/^xmas_card ([0-9a-f]{7,40})\b/m);
      if (m) commit = m[1];
    }).catch(() => {});

    // The side-by-side page: the scene and its scrubber on the left, the
    // column on the right. The player's own controls move into the column;
    // the player holds them by reference, so they keep working.
    document.body.classList.add("directing");
    const main = document.querySelector("main");
    const canvas = document.getElementById("stage");
    const stage = document.createElement("div");
    stage.className = "stage";
    main.insertBefore(stage, canvas);
    stage.append(canvas, document.getElementById("scrub"));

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
      <div class="beats"></div>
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
          <button data-do="send">Send</button>
          <button data-do="close">Close</button>
          <span class="status"></span>
        </div>
      </div>
      <div class="unsent" hidden>
        <b class="bad">Not sent</b> (kept in this browser):
        <ul></ul>
      </div>
      <div class="foot">
        <a class="guide" target="_blank" rel="noopener">How to direct</a>
        <a href="#" data-do="watch" title="Play the card without director's mode, for this visit">Just watch</a>
        <a href="#" data-do="forget">Forget my password</a>
      </div>`;
    main.appendChild(box);
    box.querySelector(".guide").href = GUIDE;
    box.querySelector(".play").replaceWith(document.getElementById("play"));
    const beats = document.getElementById("beats");
    box.querySelector(".beats").replaceWith(beats);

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

    // The beat on screen, kept in view in the column's list.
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
      if (f.beat !== shownBeat) { shownBeat = f.beat; keepBeatInView(); }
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
      show(P.frameAt(P.t));
      keepBeatInView();
      note.focus();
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
      if (!text) { status.textContent = "Write a note first."; return; }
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
        if (why === WRONG) refused();
      } else {
        status.textContent = `Sent (${secs(a.movie_time)}). Thank you.`;
      }
      note.value = "";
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
      if (why === WRONG) refused();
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
      if (act === "forget") { e.preventDefault(); localStorage.removeItem(KEY_STORE); Welcome.show(); }
      if (act === "watch") { e.preventDefault(); Welcome.justWatch(); }
      if (act === "retry") retry(Number(e.target.dataset.i));
      if (act === "discard") { const l = unsent(); l.splice(Number(e.target.dataset.i), 1); keepUnsent(l); showUnsent(); }
    });
    // The play button moved into the column; blur it too, for the space bar.
    document.getElementById("play").addEventListener("click", (e) => e.target.blur());
    addEventListener("keydown", (e) => {
      if (e.target.closest && e.target.closest("textarea, input")) return;
      if (e.code === "KeyC") openPanel();
    });

    showUnsent();
    show(P.frameAt(P.t));
  }

  enter();
})();
