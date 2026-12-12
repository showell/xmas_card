// A frame: the movie's clock gives the story second, the crew the camera
// (or a split's panes); world.js draws the world and stage.js the figures
// (the old card's art, v2/art/figures.js), once per pane, each in its own
// part of the frame with a white rule between. Over each pane, comic
// lettering for each entry of the lettering list (story/lettering.js), her
// one line in a speech bubble, his thought bubbles (pictures), and a
// caption for each stubbed gesture (none are left; the check refuses one). With `caption`, a strip at the bottom
// names the shot, its cameras and the two clocks (for the frame tool and
// the player's debug view).
"use strict";

const Render = (() => {
  // A split's rule between panes (pixels), and how long (story seconds) a
  // sound effect's lettering stays up.
  const RULE = 4, SOUND_FOR = 0.7;

  // The time a lettering key names in event e: "start", "end", a "#mark",
  // or a share of the event (0 to 1).
  function keyTime(e, at) {
    if (at === "start") return e.start;
    if (at === "end") return e.end;
    if (typeof at === "number") return e.start + at * (e.end - e.start);
    return e.marks[at] != null ? e.marks[at] : null;
  }
  // The sound effects sounding at `story`: { text, who, kind, age } for each
  // entry of the lettering list (story/lettering.js, the one home of words
  // on screen) in the last SOUND_FOR story seconds; her line is a bubble,
  // drawn from her pose. One event's letterings take turns: each goes when
  // the event's next one comes.
  function soundsAt(solved, story) {
    const out = [];
    for (const e of solved.events) {
      const keys = Story.lettering.filter((l) => l.id === e.id && l.kind !== "speech");
      if (!keys.length) continue;
      const timed = keys.map((k) => ({ k, t: keyTime(e, k.at) })).filter((x) => x.t != null).sort((a, b) => a.t - b.t);
      timed.forEach(({ k, t }, i) => {
        const next = i + 1 < timed.length ? timed[i + 1].t : Infinity;
        if (story >= t && story < Math.min(t + SOUND_FOR, next)) out.push({ text: k.text, who: e.mover || e.actor, kind: k.kind, age: (story - t) / SOUND_FOR, id: e.id });
      });
    }
    return out;
  }

  // Where to hang words over a thing in this view: a screen point above
  // its box, or null if it's hidden or off the view. A voice heard behind
  // the shut front door comes from the door.
  function anchor(cam, solved, story, who, w) {
    if (!Stage.THINGS.includes(who)) return null;
    const b = Stage.bounds(solved, who, story);
    if (!b) return null;
    const mid = Stage.centreOf(b);
    let p = cam.project([mid[0], b.y1 + 0.3, mid[2]]);
    if (Stage.hidden(cam.C, mid, story)) {
      const room = World.roomAt(mid[0], mid[2]);
      if (!room || room.name !== "hall" || World.interiorShot({ pos: cam.C })) return null;
      p = cam.project([World.DOOR.x0 + 0.5, World.DOOR.h + 0.3, World.DOOR.z]);
    }
    if (!p || p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > cam.H + 20) return null;
    return p;
  }

  // A small thought bubble at (cx, cy) on screen, its trail of puffs down
  // to his head at p, holding a picture: "shears", his red-handled
  // pruning shears from the truck.
  function thought(ctx, cx, cy, p, what) {
    const rx = 52, ry = 38;
    ctx.save();
    ctx.fillStyle = "#f4f8fc"; ctx.strokeStyle = "#5f7890"; ctx.lineWidth = 2.5;
    for (const [k, r] of [[0.25, 4], [0.55, 7]]) { ctx.beginPath(); ctx.arc(p.x + (cx - p.x) * k, p.y + (cy + ry - p.y) * k, r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 3, ry - 3, 0, 0, 7); ctx.clip();
    if (what === "shears") { ctx.translate(cx - 2, cy + 4); ctx.scale(1.8, 1.8); Scene1.tool(ctx, { kind: "shears", a: { x: -14, y: 7 }, b: { x: -8, y: -2 }, facing: 1, open: 0.45 }); }
    ctx.restore();
  }

  // The words over one view: lettering, the speech bubble, the thought
  // bubble and the stub captions.
  function overlay(ctx, cam, solved, story, movie, specs, w, H) {
    const full = w > 700, size = full ? 28 : 20;
    const robot = specs && specs.robot;
    if (robot && !robot.hidden && robot.extras.idea != null && full) {
      const p = anchor(cam, solved, story, "robot", w);
      if (p) { const door = cam.project([(World.DOOR.x0 + World.DOOR.x1) / 2, 1, World.DOOR.z]); Scene1.idea(ctx, p.x, p.y + 40, robot.extras.idea, !!door && door.x < p.x); }
    }
    // His thought bubble (1.25): the pruning shears, the right tool.
    if (robot && !robot.hidden && robot.extras.thought) {
      const p = anchor(cam, solved, story, "robot", w);
      if (p) thought(ctx, Math.min(w - 70, Math.max(70, p.x + 55)), Math.max(48, p.y - 70), p, robot.extras.thought);
    }
    const rows = {};
    for (const s of soundsAt(solved, story)) {
      const p = anchor(cam, solved, story, s.who, w);
      if (!p) continue;
      const r = (rows[s.who] = (rows[s.who] || 0) + 1) - 1;
      ctx.save(); ctx.globalAlpha = s.age > 0.7 ? 1 - (s.age - 0.7) / 0.3 : 1;
      Props.lettering(ctx, s.text, p.x + (r % 2 ? 40 : -10), p.y - 14 - r * size * 1.1 - 10 * s.age, { size: s.text.length > 10 ? size * 0.8 : size, kind: s.kind === "cry" ? "voice" : "noise" });
      ctx.restore();
    }
    const caps = {};
    for (const who of ["robot", "wife", "dog", "cat"]) {
      const sp = specs && specs[who];
      if (!sp) continue;
      for (const say of sp.says || []) { const p = anchor(cam, solved, story, who, w); if (p) Props.speech(ctx, say, p.x, p.y, w, H); }
      for (const c of sp.captions || []) {
        const p = anchor(cam, solved, story, who, w);
        if (!p) continue;
        caps[who] = (caps[who] || 0) + 1;
        Props.caption(ctx, c.text, p.x, p.y - 30, w, H, caps[who] - 1);
      }
    }
  }

  // An impact shakes the frame (a fall's #impact, the tree's fling) and a
  // magnetic snap flashes it white, for IMPACT_FOR story seconds after.
  const IMPACT_FOR = 0.25;
  function impactAt(solved, story) {
    let shake = 0, flash = 0;
    for (const e of solved.events) {
      if (e.law === "fall" && e.marks["#impact"] != null) { const a = (story - e.marks["#impact"]) / IMPACT_FOR; if (a >= 0 && a < 1) shake = Math.max(shake, 7 * (1 - a)); }
      if (e.law === "snap" && Story.ornaments.includes(e.actor)) { const a = (story - e.end) / IMPACT_FOR; if (a >= 0 && a < 1) { flash = Math.max(flash, 1 - a); shake = Math.max(shake, 4 * (1 - a)); } }
    }
    return { shake, flash };
  }

  // The title card at the end, `fade` (0 to 1) of the way in: night blue
  // over the last frame, snow falling, and the greeting.
  function titleCard(ctx, fade, m, W, H) {
    ctx.save();
    ctx.fillStyle = `rgba(18,30,52,${0.92 * fade})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#fff";
    for (let k = 0; k < 70; k++) {
      const x = (k * 137.5 + 13 * Math.sin(m * 0.9 + k)) % W, y = (k * 71.3 + 38 * m * (0.6 + (k % 5) * 0.15)) % H;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + (k % 3), 0, 7); ctx.fill();
    }
    const size = Math.round(H * 0.15);
    ctx.font = `italic bold ${size}px Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = size * 0.08; ctx.strokeStyle = "#7a1f1f"; ctx.strokeText("Merry Christmas", W / 2, H / 2);
    ctx.fillStyle = "#fbe9b7"; ctx.fillText("Merry Christmas", W / 2, H / 2);
    ctx.restore();
  }

  function frame(ctx, movie, m, W, H, { caption = false } = {}) {
    const f = movie.frameAt(m);
    let cam = null;
    const hit = impactAt(movie.solved, f.story);
    for (const v of f.views) {
      const x0 = Math.round(v.rect[0] * W), w = Math.round(v.rect[1] * W) - x0;
      if (w < 1) continue;
      ctx.save();
      ctx.translate(x0, 0);
      ctx.beginPath(); ctx.rect(0, 0, w, H); ctx.clip();
      if (hit.shake) { ctx.translate(w / 2 + hit.shake * Math.sin(m * 97), H / 2 + hit.shake * Math.cos(m * 83)); ctx.scale(1.03, 1.03); ctx.translate(-w / 2, -H / 2); }
      let specs = null;
      cam = World.render(ctx, { story: f.story, t: m }, v.camera, w, H,
        (front, c, back) => { specs = Stage.figures(movie.solved, f.story, c, front, back, m); });
      overlay(ctx, cam, movie.solved, f.story, m, specs, w, H);
      if (hit.flash) { ctx.fillStyle = `rgba(255,255,255,${0.3 * hit.flash})`; ctx.fillRect(-20, -20, w + 40, H + 40); }
      ctx.restore();
      if (x0 > 0) { ctx.fillStyle = "#fff"; ctx.fillRect(x0 - RULE / 2, 0, RULE, H); }
    }
    if (f.title > 0) titleCard(ctx, f.title, m, W, H);
    if (caption) {
      const s = f.shot, takes = f.views.map((v) => `${v.name ? v.name + ": " : ""}${v.camera.pos.map((x) => x.toFixed(1)).join(", ")}, fov ${v.camera.fov.toFixed(0)}`).join("  |  ");
      const shows = s.takes.map((t) => t.shows.map((x) => (typeof x === "string" ? x : x.what)).join(", ")).join(" | ");
      ctx.fillStyle = "rgba(15,20,30,0.75)"; ctx.fillRect(0, H - 44, W, 44);
      ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif";
      ctx.fillText(`${s.id} ${s.title}  ·  ${takes}`, 10, H - 26);
      ctx.font = "13px sans-serif";
      ctx.fillText(`movie ${m.toFixed(1)} s  ·  story ${f.story.toFixed(2)} s${f.hold ? "  ·  hold" : ""}  ·  shows ${shows}`, 10, H - 8);
    }
    return { frame: f, cam };
  }
  return { frame, soundsAt, keyTime };
})();
