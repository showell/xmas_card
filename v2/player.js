// The v2 player: the movie clock, play and pause, and a slider to scrub.
// Each frame is drawn on its own from the movie second (Render.frame), so
// scrubbing anywhere is exact. `showAt(m)` pauses on movie second m, with
// the caption strip, and answers the shot on screen, for the frame tool.
//
// The card (the repo's index.html) loads welcome.js after this file, and
// welcome.js loads v2/director.js for a director; both drive the player
// through `window.Player`. Only directors see the shot's name and the
// caption: on the card, the clock shows the seconds alone and D (the
// caption) works in director's mode only. On the bare v2 page (v2/index.html,
// no welcome) the clock names the shot, and C or D shows the caption.
// `?play` starts playing; `?caption` starts with the caption up.
"use strict";

(() => {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const slider = document.getElementById("scrub"), button = document.getElementById("play"), clock = document.getElementById("clock");
  const params = new URLSearchParams(location.search);
  // Movie seconds a frame may advance at most (a hidden tab doesn't jump ahead).
  const LONGEST_FRAME = 0.1;
  let movie;
  try { movie = Movie.make(Story); }
  catch (x) { document.getElementById("error").textContent = `The card doesn't build: ${x.message}`; throw x; }
  slider.max = movie.length;
  let t = 0, playing = params.has("play"), last = null, caption = params.has("caption");
  // The bare v2 page: no welcome, so no plain viewers to keep the shots from.
  const bare = () => !window.Welcome;

  function render() {
    const { frame } = Render.frame(ctx, movie, t, W, H, { caption });
    slider.value = t;
    const shot = Player.directing || bare() ? `  ·  ${frame.shot.id} ${frame.shot.title}` : "";
    clock.textContent = `${t.toFixed(1)} / ${movie.length.toFixed(1)} s${shot}`;
    if (Player.onFrame) Player.onFrame(frame);
    return frame;
  }

  function tick(now) {
    if (playing && last !== null) t = Math.min(movie.length, t + Math.min(LONGEST_FRAME, (now - last) / 1000));
    if (t >= movie.length) playing = false;
    last = now;
    button.textContent = playing ? "Pause" : "Play";
    render();
    requestAnimationFrame(tick);
  }

  const seek = (s) => { t = Math.max(0, Math.min(movie.length, s)); render(); };
  button.onclick = () => { if (t >= movie.length) t = 0; playing = !playing; };
  slider.oninput = () => { playing = false; seek(Number(slider.value)); };

  // What welcome.js and director.js may do to the player. `step` is what
  // an arrow key moves (director.js sets a frame); `directing` is set by
  // director.js; `onFrame(frame)` is called with each frame drawn.
  const Player = {
    get t() { return t; },
    get playing() { return playing; },
    get caption() { return caption; },
    set caption(on) { caption = !!on; render(); },
    length: movie.length,
    movie,
    play(on) { if (on && t >= movie.length) t = 0; playing = on; },
    seek,
    frameAt: (m) => movie.frameAt(m),
    step: 0.1,
    onFrame: null,
    directing: false,
  };
  window.Player = Player;

  addEventListener("keydown", (e) => {
    // Typing a note or a name isn't steering the player.
    if (e.target.closest && e.target.closest("textarea, input[type=text], input[type=password]")) return;
    if (e.code === "Space") { playing = !playing; e.preventDefault(); }
    if ((e.code === "KeyD" && (Player.directing || bare())) || (e.code === "KeyC" && bare())) { caption = !caption; render(); }
    if (e.code === "ArrowLeft") { playing = false; seek(t - Player.step); }
    if (e.code === "ArrowRight") { playing = false; seek(t + Player.step); }
  });

  window.showAt = (m) => { playing = false; caption = true; seek(m); const s = movie.frameAt(m).shot; return `${s.id} ${s.title}`; };
  window.movieLength = movie.length;
  requestAnimationFrame(tick);
})();
