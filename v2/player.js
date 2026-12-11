// The v2 player: the movie clock, play and pause, and a slider to scrub.
// Each frame is drawn on its own from the movie second (Render.frame), so
// scrubbing anywhere is exact. `showAt(m)` pauses on movie second m and
// answers the shot on screen, for the frame tool.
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

  function render() {
    const { frame } = Render.frame(ctx, movie, t, W, H, { caption });
    slider.value = t;
    clock.textContent = `${t.toFixed(1)} / ${movie.length.toFixed(1)} s  ·  ${frame.shot.id} ${frame.shot.title}`;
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
  addEventListener("keydown", (e) => {
    if (e.code === "Space") { playing = !playing; e.preventDefault(); }
    if (e.code === "KeyC") { caption = !caption; render(); }
    if (e.code === "ArrowLeft") { playing = false; seek(t - 0.1); }
    if (e.code === "ArrowRight") { playing = false; seek(t + 0.1); }
  });

  window.showAt = (m) => { playing = false; caption = true; seek(m); const s = movie.frameAt(m).shot; return `${s.id} ${s.title}`; };
  window.movieLength = movie.length;
  requestAnimationFrame(tick);
})();
