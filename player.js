// The player: a clock, play and pause, a slider to scrub, and a strip of the
// script's beats to jump between. Each frame asks the beat on screen and
// hands the second to its scene. `showAt(t)` pauses on second `t`, for the
// frame tool.
"use strict";

(() => {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const slider = document.getElementById("scrub");
  const button = document.getElementById("play");
  const clock = document.getElementById("clock");
  const strip = document.getElementById("beats");
  slider.max = CARD.length;

  // The scenes the rough cut draws; every other beat shows its placeholder.
  const DRAWN = { 1: Scene1, 2: Scene2, 3: Scene3, 4: Scene4 };
  let t = 0, playing = true, last = null;

  function render() {
    const beat = CARD.beatAt(t);
    const scene = beat.drawn ? DRAWN[beat.scene] : null;
    if (scene) scene.draw(ctx, scene.at(t), W, H);
    else Placeholder.draw(ctx, t, beat, W, H);
    // The beat's title in the corner, for the rough cut.
    ctx.fillStyle = "rgba(20,30,45,0.7)"; ctx.fillRect(10, 10, 360, 30);
    ctx.fillStyle = "#fff"; ctx.font = "15px sans-serif";
    ctx.fillText(`${t.toFixed(1)} s  ·  ${beat.title}`, 20, 30);
    slider.value = t;
    clock.textContent = `${t.toFixed(1)} / ${CARD.length} s`;
    for (const el of strip.children) el.classList.toggle("on", el.beat === beat);
  }

  function tick(now) {
    if (playing && last !== null) t = Math.min(CARD.length, t + (now - last) / 1000);
    if (t >= CARD.length) playing = false;
    last = now;
    button.textContent = playing ? "Pause" : "Play";
    render();
    requestAnimationFrame(tick);
  }

  const seek = (s) => { t = Motion.clamp(s, 0, CARD.length); render(); };
  button.onclick = () => { if (t >= CARD.length) t = 0; playing = !playing; };
  slider.oninput = () => { playing = false; seek(Number(slider.value)); };
  for (const beat of CARD.beats) {
    const el = document.createElement("div");
    el.beat = beat; el.className = beat.drawn ? "beat drawn" : "beat";
    el.style.flex = String(beat.end - beat.start);
    el.textContent = beat.title; el.title = beat.see;
    el.onclick = () => { playing = false; seek(beat.start); };
    strip.appendChild(el);
  }
  addEventListener("keydown", (e) => {
    if (e.code === "Space") { playing = !playing; e.preventDefault(); }
    if (e.code === "ArrowLeft") { playing = false; seek(t - 0.1); }
    if (e.code === "ArrowRight") { playing = false; seek(t + 0.1); }
  });

  window.showAt = (s) => { playing = false; seek(s); return CARD.beatAt(s).title; };
  requestAnimationFrame(tick);
})();
