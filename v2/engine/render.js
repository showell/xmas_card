// A frame: the movie's clock gives the story second, the crew the camera;
// world.js draws the world and stage.js the placeholder figures. With
// `caption`, a strip at the bottom names the shot, its operator and the
// two clocks (for the frame tool and the player's debug view).
"use strict";

const Render = (() => {
  function frame(ctx, movie, m, W, H, { caption = false } = {}) {
    const f = movie.frameAt(m);
    const cam = World.render(ctx, { story: f.story, t: m }, f.camera, W, H,
      (front, c, back) => Stage.figures(movie.solved, f.story, c, front, back));
    if (caption) {
      const s = f.shot;
      ctx.fillStyle = "rgba(15,20,30,0.75)"; ctx.fillRect(0, H - 44, W, 44);
      ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif";
      ctx.fillText(`${s.id} ${s.title}  ·  ${s.operator} @ ${s.position}  ·  fov ${f.camera.fov.toFixed(0)}`, 10, H - 26);
      ctx.font = "13px sans-serif";
      ctx.fillText(`movie ${m.toFixed(1)} s  ·  story ${f.story.toFixed(2)} s${f.hold ? "  ·  hold" : ""}  ·  shows ${s.shows.map((x) => (typeof x === "string" ? x : x.what)).join(", ")}`, 10, H - 8);
    }
    return { frame: f, cam };
  }
  return { frame };
})();
