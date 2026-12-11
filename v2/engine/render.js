// A frame: the movie's clock gives the story second, the crew the camera
// (or a split's panes); world.js draws the world and stage.js the
// placeholder figures, once per pane, each in its own part of the frame
// with a white rule between. With `caption`, a strip at the bottom names
// the shot, its operators and the two clocks (for the frame tool and the
// player's debug view); and each event's sound effects are lettered over
// its actor for a moment, so a noise-timed swipe reads on the placeholders.
"use strict";

const Render = (() => {
  // A split's rule between panes (pixels), and how long (story seconds) a
  // sound effect's lettering stays up.
  const RULE = 4, SOUND_FOR = 0.6;

  // The sound effects sounding at `story`: { text, who } for each event mark
  // with a sound in the last SOUND_FOR story seconds.
  function soundsAt(solved, story) {
    const out = [];
    for (const e of solved.events) for (const [mark, text] of Object.entries(e.sounds || {})) {
      const t = mark === "start" ? e.start : mark === "end" ? e.end : e.marks[mark];
      if (t != null && story >= t && story < t + SOUND_FOR) out.push({ text, who: e.actor });
    }
    return out;
  }

  function frame(ctx, movie, m, W, H, { caption = false } = {}) {
    const f = movie.frameAt(m);
    let cam = null;
    for (const v of f.views) {
      const x0 = Math.round(v.rect[0] * W), w = Math.round(v.rect[1] * W) - x0;
      if (w < 1) continue;
      ctx.save();
      ctx.translate(x0, 0);
      ctx.beginPath(); ctx.rect(0, 0, w, H); ctx.clip();
      cam = World.render(ctx, { story: f.story, t: m }, v.camera, w, H,
        (front, c, back) => Stage.figures(movie.solved, f.story, c, front, back));
      if (caption) for (const s of soundsAt(movie.solved, f.story)) {
        const b = Stage.THINGS.includes(s.who) ? Stage.bounds(movie.solved, s.who, f.story) : null;
        const p = b && cam.project([(b.x0 + b.x1) / 2, b.y1 + 0.35, (b.z0 + b.z1) / 2]);
        if (!p || Stage.hidden(cam.C, Stage.centreOf(b), f.story)) continue;
        ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff"; ctx.strokeText(s.text, p.x, p.y); ctx.fillStyle = "#c0392b"; ctx.fillText(s.text, p.x, p.y); ctx.textAlign = "left";
      }
      ctx.restore();
      if (x0 > 0) { ctx.fillStyle = "#fff"; ctx.fillRect(x0 - RULE / 2, 0, RULE, H); }
    }
    if (caption) {
      const s = f.shot, takes = f.views.map((v) => `${v.operator} @ ${v.take.position}, fov ${v.camera.fov.toFixed(0)}`).join("  |  ");
      const shows = s.takes.map((t) => t.shows.map((x) => (typeof x === "string" ? x : x.what)).join(", ")).join(" | ");
      ctx.fillStyle = "rgba(15,20,30,0.75)"; ctx.fillRect(0, H - 44, W, 44);
      ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif";
      ctx.fillText(`${s.id} ${s.title}  ·  ${takes}`, 10, H - 26);
      ctx.font = "13px sans-serif";
      ctx.fillText(`movie ${m.toFixed(1)} s  ·  story ${f.story.toFixed(2)} s${f.hold ? "  ·  hold" : ""}  ·  shows ${shows}`, 10, H - 8);
    }
    return { frame: f, cam };
  }
  return { frame, soundsAt };
})();
