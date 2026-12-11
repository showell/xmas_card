// The welcome: what every visitor sees first, over the card's first frame,
// with the card paused until they choose. A big "Just watch" plays the card;
// under it, small, a director enters their name and the password and gets
// director's mode (director.js, or the page's `data-director`, loaded only
// then). It serves the card (index.html, v2) and the old card (old.html). The name (trimmed, at most
// NAME_MOST characters) goes with every note, so several directors can note
// the card and each note says who wrote it.
//
// The name and the password are kept in this browser's localStorage (and,
// since the form is a real login form, the name its username, the browser's
// password manager may offer to keep them too). A browser that holds both
// skips the welcome and opens director's mode at once; one that holds only
// the password (kept before names were asked) is asked for the name once.
// Nothing checks the password until a note is sent: director.js calls
// Welcome.show("That password didn't work.") on a 403, after forgetting it;
// the name stays, filled in.
//
// `?director` in the address still works: it shows the welcome with the
// name (or, with a name kept, the password) ready to type in. The director's "Just watch" link plays the
// plain card for the rest of the visit (sessionStorage). `showAt`, the frame
// tool's call, takes the welcome away, so a frame is the bare picture.
"use strict";

(() => {
  const P = window.Player;
  const KEY_STORE = "xmas-card.director.key";
  const NAME_STORE = "xmas-card.director.name";
  const NAME_MOST = 40;
  const WATCH_STORE = "xmas-card.director.just-watch";
  const params = new URLSearchParams(location.search);
  // The director's mode this page loads: the old card's director.js, or the
  // file the page's script tag names (`data-director`, v2/director.js on the
  // card), relative to the page.
  const DIRECTOR = (document.currentScript && document.currentScript.dataset.director) || "director.js";

  const css = document.createElement("style");
  css.textContent = `
    #welcome { position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center;
      background: rgba(10,15,22,0.45); }
    #welcome .card { background: #fdf8ee; color: #2a2a2a; border-radius: 10px; padding: 26px 30px 18px;
      width: 380px; max-width: calc(100vw - 40px); text-align: center; border-top: 8px solid #b8262b;
      box-shadow: 0 8px 40px rgba(0,0,0,0.55); }
    #welcome h1 { margin: 0 0 6px; font: bold 30px Georgia, serif; color: #b8262b; }
    #welcome .hello { margin: 0 0 20px; font: 18px Georgia, serif; }
    #welcome .watch { font: bold 22px sans-serif; color: #fff; background: #1f6fd6; border: 0; border-radius: 8px;
      padding: 14px 0; width: 100%; cursor: pointer; box-shadow: 0 3px 0 #164f99; }
    #welcome .watch:hover { background: #2a7deb; }
    #welcome form { margin-top: 20px; padding-top: 12px; border-top: 1px solid #e3dccb; font-size: 12px; color: #6b6455; }
    #welcome label { display: block; margin-bottom: 6px; }
    #welcome .row { display: flex; gap: 6px; }
    #welcome input { flex: 1; min-width: 0; font: inherit; padding: 3px 5px; }
    #welcome input[hidden] { display: none; }
    #welcome form button { font: inherit; }
    #welcome .bad { color: #b8262b; font-weight: bold; margin: 0 0 6px; }
    #welcome .bad:empty { display: none; }
  `;
  document.head.appendChild(css);

  // The keys a visitor presses while the welcome is up are the welcome's
  // (Enter, Space on a button, typing), never the player's.
  function holdKeys(e) {
    if (document.getElementById("welcome")) e.stopPropagation();
  }
  addEventListener("keydown", holdKeys, true);

  let directorLoaded = false;
  function loadDirector() {
    if (directorLoaded) return;
    directorLoaded = true;
    const tag = document.createElement("script");
    tag.src = DIRECTOR;
    document.body.appendChild(tag);
  }

  // The welcome, with `message` over the form when there is one. With the
  // password kept and no name, the form asks for the name alone.
  function show(message) {
    if (document.getElementById("welcome")) return;
    const nameOnly = !!localStorage.getItem(KEY_STORE) && !localStorage.getItem(NAME_STORE);
    P.play(false);
    const welcome = document.createElement("div");
    welcome.id = "welcome";
    welcome.innerHTML = `
      <div class="card">
        <h1>Welcome!</h1>
        <p class="hello">This is Steve's Christmas card.</p>
        <button type="button" class="watch">Just watch</button>
        <form method="post" action="#">
          <p class="bad"></p>
          <label for="welcome-name"></label>
          <div class="row">
            <input type="text" id="welcome-name" name="username" autocomplete="username" placeholder="Your name"
              aria-label="Your name" maxlength="${NAME_MOST}">
            <input type="password" name="password" autocomplete="current-password" placeholder="Password" aria-label="Password">
            <button type="submit">Enter</button>
          </div>
        </form>
      </div>`;
    welcome.querySelector(".bad").textContent = message || "";
    welcome.querySelector("label").textContent = nameOnly
      ? "Directing? Please add your name, so your notes say who wrote them."
      : "Directing? Your name, and the password Steve gave you.";
    document.body.appendChild(welcome);
    const name = welcome.querySelector("input[name=username]");
    const password = welcome.querySelector("input[type=password]");
    name.value = localStorage.getItem(NAME_STORE) || "";
    password.hidden = nameOnly;
    welcome.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const who = name.value.trim().slice(0, NAME_MOST);
      if (!who) { welcome.querySelector(".bad").textContent = "Please add your name."; name.focus(); return; }
      const value = password.value.trim();
      if (!nameOnly && !value) { password.focus(); return; }
      localStorage.setItem(NAME_STORE, who);
      if (!nameOnly) localStorage.setItem(KEY_STORE, value);
      welcome.remove();
      // A password typed again after a refusal: the director stays on the
      // frame they were noting, and director.js reads the notes again.
      if (directorLoaded) { dispatchEvent(new Event("xmas-card:key")); return; }
      loadDirector();
      P.play(true);
    });
    welcome.querySelector(".watch").addEventListener("click", () => {
      // In director's mode already (a password that didn't work), the plain
      // card is the page loaded again without it.
      if (directorLoaded) { justWatch(); return; }
      welcome.remove();
      P.play(true);
    });
    const typeHere = !name.value ? name : password.hidden ? welcome.querySelector("form button") : password;
    (message || nameOnly || params.has("director") ? typeHere : welcome.querySelector(".watch")).focus();
  }

  // The plain card for the rest of this visit, director's mode or not.
  function justWatch() {
    sessionStorage.setItem(WATCH_STORE, "1");
    location.reload();
  }

  window.Welcome = { show, justWatch };

  // The frame tool's bare frame: no welcome over it.
  const bare = window.showAt;
  window.showAt = (s) => {
    const welcome = document.getElementById("welcome");
    if (welcome) welcome.remove();
    return bare(s);
  };

  if (sessionStorage.getItem(WATCH_STORE)) P.play(true);
  else if (localStorage.getItem(KEY_STORE) && localStorage.getItem(NAME_STORE)) loadDirector();
  else show();
})();
