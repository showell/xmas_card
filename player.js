// The player: a clock, play and pause, a slider to scrub, and a strip of the
// script's beats to jump between. Each frame asks the beat on screen and
// hands the second to its scene. When the script names a cut, the timeline
// ends there: the last frame holds (snow still falling, steam still rising),
// then a "to be continued" card (`?full` plays past it). It starts playing on load. `showAt(t)`
// pauses on movie second `t`, for the frame tool. The player's clock is the
// movie's; CARD.clockAt turns it into the story's, through the holds.
// With `?director` in the address it loads director.js (director's mode),
// which drives the player through `window.Player`; without it nothing more
// is loaded or shown.
"use strict";

(() => {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const slider = document.getElementById("scrub");
  const button = document.getElementById("play");
  const clock = document.getElementById("clock");
  const strip = document.getElementById("beats");
  // `?full` in the address plays the whole story, past the cut.
  const CUT = new URLSearchParams(location.search).has("full") ? null : CARD.cut;
  // The movie second the cut lands on, after the holds before it.
  const CUT_AT = CUT ? CARD.movieAt(CUT.end) : null;
  const LENGTH = CUT ? CUT_AT + CUT.hold + CUT.card : CARD.movieAt(CARD.length);
  slider.max = LENGTH;

  // The scenes the rough cut draws; every other beat shows its placeholder.
  const DRAWN = { 1: Scene1, 2: Indoors, 3: Indoors, 4: Indoors };
  let t = 0, playing = true, last = null;
  let debug = new URLSearchParams(location.search).has("debug");
  Scene1.showMap = new URLSearchParams(location.search).has("map");

  // What is on screen at movie second `m`: the story's clock, the beat, the
  // shot (the very object whose camera draws it, from Scene1.shotAt, as the
  // scenes ask it; none on a placeholder or the "to be continued" card) and
  // whether the card is up.
  function frameAt(m) {
    const clock = CUT && m >= CUT_AT ? { story: CUT.end } : CARD.clockAt(m);
    const beat = CARD.beatAt(clock.story);
    const card = !!CUT && m > CUT_AT + CUT.hold;
    const shot = beat.drawn && !card ? Scene1.shotAt(clock.story) : null;
    return { movie: m, story: clock.story, clock, beat, shot, card };
  }

  function render() {
    const frame = frameAt(t);
    const clock = frame.clock;
    const story = clock.story;
    const beat = frame.beat;
    const scene = beat.drawn ? DRAWN[beat.scene] : null;
    if (scene) {
      const s = scene.at(story);
      // Holding on the cut's last frame, the snow and steam keep moving.
      s.t = t; if (s.pose) s.pose.time = t;
      s.hold = clock.hold ? clock : null;
      // In a hold he isn't a statue: his head sways a touch, easing in and
      // out with the hold so nothing jumps at its ends.
      const he = s.pose || (s.he && s.he.pose);
      if (he && s.hold) he.headTilt = (he.headTilt || 0) + 0.035 * Math.sin(t * 1.9) * Math.sin(Math.PI * s.hold.u);
      scene.draw(ctx, s, W, H);
    } else Placeholder.draw(ctx, story, beat, W, H);
    if (CUT && t > CUT_AT + CUT.hold) toBeContinued(Motion.progress(t, CUT_AT + CUT.hold, CUT_AT + CUT.hold + 0.6));
    // The second and the beat's title in the corner, only with ?debug in
    // the address or after pressing D.
    if (debug) {
      ctx.fillStyle = "rgba(20,30,45,0.7)"; ctx.fillRect(10, 10, 360, 30);
      ctx.fillStyle = "#fff"; ctx.font = "15px sans-serif";
      ctx.fillText(`${t.toFixed(1)} s  ·  ${beat.title}`, 20, 30);
    }
    slider.value = t;
    clock.textContent = `${t.toFixed(1)} / ${LENGTH.toFixed(1)} s`;
    for (const el of strip.children) el.classList.toggle("on", el.beat === beat);
    if (Player.onFrame) Player.onFrame(frame);
  }

  function toBeContinued(fade) {
    ctx.fillStyle = `rgba(20,30,45,${0.85 * fade})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#fff"; ctx.font = "italic bold 44px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("To be continued…", W / 2, H / 2);
    ctx.textAlign = "left"; ctx.globalAlpha = 1;
  }

  function tick(now) {
    // A long gap (a hidden tab) doesn't jump the movie ahead.
    if (playing && last !== null) t = Math.min(LENGTH, t + Math.min(0.1, (now - last) / 1000));
    if (t >= LENGTH) playing = false;
    last = now;
    button.textContent = playing ? "Pause" : "Play";
    render();
    requestAnimationFrame(tick);
  }

  const seek = (s) => { t = Motion.clamp(s, 0, LENGTH); render(); };
  button.onclick = () => { if (t >= LENGTH) t = 0; playing = !playing; };
  slider.oninput = () => { playing = false; seek(Number(slider.value)); };
  for (const beat of CARD.beats) {
    if (CUT && beat.start >= CUT.end) break;
    const el = document.createElement("div");
    el.beat = beat; el.className = beat.drawn ? "beat drawn" : "beat";
    el.style.flex = String(CARD.movieAt(Math.min(beat.end, CUT ? CUT.end : beat.end)) - CARD.movieAt(beat.start));
    el.textContent = beat.title; el.title = beat.see;
    el.onclick = () => { playing = false; seek(CARD.movieAt(beat.start)); };
    strip.appendChild(el);
  }
  if (CUT) {
    const el = document.createElement("div");
    el.className = "beat"; el.style.flex = String(CUT.hold + CUT.card); el.textContent = "to be continued";
    el.onclick = () => { playing = false; seek(CUT_AT + CUT.hold); };
    strip.appendChild(el);
  }
  // What director.js may do to the player; `step` is what an arrow key moves.
  const Player = {
    get t() { return t; },
    get playing() { return playing; },
    length: LENGTH,
    play(on) { if (on && t >= LENGTH) t = 0; playing = on; },
    seek,
    frameAt,
    step: 0.1,
    onFrame: null,
  };
  window.Player = Player;

  addEventListener("keydown", (e) => {
    // Typing a note isn't steering the player.
    if (e.target.closest && e.target.closest("textarea, input[type=text], input[type=password]")) return;
    if (e.code === "Space") { playing = !playing; e.preventDefault(); }
    if (e.code === "KeyD") { debug = !debug; render(); }
    if (e.code === "KeyM") { Scene1.showMap = !Scene1.showMap; render(); }
    if (e.code === "ArrowLeft") { playing = false; seek(t - Player.step); }
    if (e.code === "ArrowRight") { playing = false; seek(t + Player.step); }
  });

  if (new URLSearchParams(location.search).has("director")) {
    const tag = document.createElement("script");
    tag.src = "director.js";
    document.body.appendChild(tag);
  }

  window.showAt = (s) => { playing = false; seek(s); return CARD.beatAt(CARD.clockAt(s).story).title; };
  requestAnimationFrame(tick);
})();
