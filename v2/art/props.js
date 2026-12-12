// Prop drawings for v2: the old card's small drawing helpers, copied from
// indoors.js (which v2 never loads) so nothing here reads CARD, plus a few
// new ones the old card never drew (the plate, a book, a dropped mitt, the
// glitter on the cat's paw, comic lettering and the stub caption box).
// Each draws in screen pixels, or in a figure's own plane when its caller
// has set the plane's transform (100 to the metre, y up from GROUND).
"use strict";

const Props = (() => {
  const M = Motion;

  // From indoors.js `ball`: an ornament, a shiny ball and its cap, `r`
  // pixels, the cap turned `ang` from straight up.
  function ball(ctx, x, y, r, c, ang = 0) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "#c9b458"; ctx.fillRect(-r * 0.3, -r * 1.2, r * 0.6, r * 0.35);
    ctx.restore();
  }
  // From indoors.js `hung`: an ornament hanging from its hook (screen
  // points: the ball's centre q, the hook `top`).
  function hung(ctx, q, top, r, c) {
    const ux = top.x - q.x, uy = top.y - q.y, n = Math.hypot(ux, uy) || 1, ang = Math.atan2(ux / n, -uy / n);
    if (n > r * 1.25) {
      ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = Math.max(0.8, r * 0.07); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q.x + (ux / n) * r * 1.2, q.y + (uy / n) * r * 1.2); ctx.lineTo(top.x, top.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(top.x + r * 0.12, top.y, r * 0.12, Math.PI, 2 * Math.PI); ctx.stroke();
    }
    ball(ctx, q.x, q.y, r, c, ang);
  }
  // From indoors.js `turkey`: the roast turkey on its pan, `r` pixels across.
  function turkey(ctx, x, y, r, carved = false) {
    ctx.fillStyle = "#8a9299"; ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 1.25, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#b8692e"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,220,160,0.5)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.18, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = "#a0571f"; ctx.lineWidth = Math.max(2, r * 0.28); ctx.lineCap = "round";
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sg * r * 0.5, y - r * 0.1); ctx.lineTo(x + sg * r * 1.05, y - r * 0.55); ctx.stroke(); ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.arc(x + sg * r * 1.1, y - r * 0.6, r * 0.16, 0, 7); ctx.fill(); }
    if (carved) { ctx.fillStyle = "#f1d9b5"; ctx.beginPath(); ctx.ellipse(x + r * 0.45, y + r * 0.05, r * 0.28, r * 0.42, 0.2, 0, 7); ctx.fill(); }
  }
  // From indoors.js `shards`: a broken ornament on the floor.
  function shards(ctx, x, y, r, c, seed = 0) {
    const rnd = (k) => M.random(91 + seed, k);
    const pieces = [[-1.0, 0.05, 0.75], [0.15, -0.1, 0.6], [0.9, 0.15, 0.5], [-0.35, 0.3, 0.35]];
    ctx.lineJoin = "round";
    pieces.forEach(([px, py, s], j) => {
      const cx = x + px * r, cy = y + py * r * 0.5, n = 3 + (j % 2), a0 = rnd(j) * 6;
      const pts = Array.from({ length: n }, (_, k) => { const a = a0 + (k / n) * Math.PI * 2 + (rnd(j * 9 + k) - 0.5) * 0.9, d = s * r * (0.6 + 0.5 * rnd(j * 7 + k)); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.45]; });
      ctx.fillStyle = c; ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = Math.max(0.8, r * 0.06);
      ctx.beginPath(); pts.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = Math.max(1, r * 0.09); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(M.lerp(pts[0][0], pts[1][0], 0.25), M.lerp(pts[0][1], pts[1][1], 0.25)); ctx.lineTo(M.lerp(pts[0][0], pts[1][0], 0.7), M.lerp(pts[0][1], pts[1][1], 0.7)); ctx.stroke();
    });
    ctx.save(); ctx.translate(x + r * 0.45, y - r * 0.12); ctx.rotate(0.5 + rnd(30));
    ctx.fillStyle = "#c9b458"; ctx.strokeStyle = "#8a7a3a"; ctx.lineWidth = Math.max(0.6, r * 0.05);
    ctx.fillRect(-r * 0.28, -r * 0.16, r * 0.56, r * 0.32); ctx.strokeRect(-r * 0.28, -r * 0.16, r * 0.56, r * 0.32);
    ctx.beginPath(); ctx.arc(r * 0.4, 0, r * 0.13, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.restore();
  }
  // From indoors.js `needles`: a branch's edge of needles in a figure's own
  // plane, across x-28..x+20 from just under the foot line `gy`.
  function needles(ctx, x, gy) {
    const rnd = (k) => M.random(37, k);
    ctx.lineCap = "round";
    [[-20, 2.5, 6, 0.5], [-4, 3.5, 15, 1.5]].forEach(([x0, y0, x1, y1], j) => {
      const ax = x + x0, ay = gy + y0, bx = x + x1, by = gy + y1, L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
      for (let s = 0; s <= L; s += 1.3) {
        const px = ax + dx * s, py = ay + dy * s, len = (4.5 + 2.5 * rnd(j * 40 + s)) * (1 - 0.35 * (s / L));
        for (const side of [-1, 1]) {
          const ang = side * (0.95 + 0.3 * rnd(j * 50 + s + side)) - (side < 0 ? 0.25 : 0), nx = dx * Math.cos(ang) - dy * Math.sin(ang), ny = dx * Math.sin(ang) + dy * Math.cos(ang);
          ctx.strokeStyle = (Math.round(s / 1.3) + side + j) % 3 ? "#1f5a29" : "#3f8f4a"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + nx * len, py + ny * len); ctx.stroke();
        }
      }
      ctx.strokeStyle = "#5a3b1e"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
  }
  // From indoors.js's robotPrim items: a big red oven mitt with a white
  // cuff at q (a figure's plane), and two books held at q.
  function mitt(ctx, q) {
    ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.roundRect(q.x - 6, q.y - 13, 20, 24, 8); ctx.fill();
    ctx.fillStyle = "#f4f4f4"; ctx.fillRect(q.x - 6, q.y + 7, 20, 6);
  }
  const BOOK_COLORS = ["#2e6da4", "#3c8d4a"];
  function books(ctx, q, n, first = 0) {
    for (let k = 0; k < n; k++) { ctx.fillStyle = BOOK_COLORS[first + k]; ctx.fillRect(q.x - 14, q.y - 4 - k * 7, 28, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(q.x - 14, q.y - 4 - k * 7, 28, 7); }
  }
  // A plate with a slice of turkey on it, `r` pixels across.
  function plate(ctx, x, y, r, full = true) {
    ctx.fillStyle = "#fbfbf7"; ctx.strokeStyle = "#9aa3ab"; ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (full) { ctx.fillStyle = "#e9c79a"; ctx.beginPath(); ctx.ellipse(x, y - r * 0.08, r * 0.55, r * 0.2, -0.1, 0, 7); ctx.fill(); ctx.fillStyle = "#b8692e"; ctx.fillRect(x - r * 0.55, y - r * 0.14, r * 1.1, r * 0.06); }
  }
  // Glitter: a few sparkles round (x, y), twinkling on the movie clock.
  function glitter(ctx, x, y, r, t) {
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + t * 0.7, d = r * (0.4 + 0.6 * M.random(61, k)), s = r * (0.25 + 0.2 * Math.abs(Math.sin(t * 5 + k * 2)));
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.6;
      ctx.strokeStyle = k % 2 ? "#ffe27a" : "#ffffff"; ctx.lineWidth = Math.max(0.6, s * 0.3); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(px - s, py); ctx.lineTo(px + s, py); ctx.moveTo(px, py - s); ctx.lineTo(px, py + s); ctx.stroke();
    }
  }
  // A light bulb over his head (2.14), lit, rays round it.
  function bulb(ctx, x, y, r, t) {
    ctx.fillStyle = "rgba(255,240,120,0.35)"; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#e8b923"; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.lineCap = "round";
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + 0.2 * Math.sin(t * 6); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); ctx.lineTo(x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8); ctx.stroke(); }
    ctx.fillStyle = "#fff6a0"; ctx.strokeStyle = "#7a5a10"; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#9aa3ab"; ctx.fillRect(x - r * 0.45, y + r * 0.85, r * 0.9, r * 0.5);
  }

  // Comic lettering: bold, slanted, a white outline, a dark edge, the fill
  // by kind (a noise red, a voice dark brown, a grunt grey-blue).
  const LETTER_FILL = { noise: "#c0392b", voice: "#5a3a1a", grunt: "#34495e", magic: "#d4a017" };
  function lettering(ctx, text, x, y, { size = 26, kind = "noise", tilt = -0.08 } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    ctx.font = `italic 900 ${size}px "Arial Black", Impact, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = size * 0.32; ctx.strokeText(text, 0, 0);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = size * 0.2; ctx.strokeText(text, 0, 0);
    ctx.fillStyle = LETTER_FILL[kind] || LETTER_FILL.noise; ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  // Her one line, a speech bubble with its tail toward (tx, ty), kept in
  // the frame W by H.
  function speech(ctx, text, tx, ty, W, H) {
    ctx.save();
    ctx.font = "bold italic 24px sans-serif";
    const w = ctx.measureText(text).width + 36, h = 50;
    const x = Math.max(8, Math.min(W - w - 8, tx - w / 2)), y = Math.max(8, Math.min(H - h - 70, ty - h - 46));
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#222"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
    const bx = Math.max(x + 24, Math.min(x + w - 24, tx));
    ctx.beginPath(); ctx.moveTo(bx - 10, y + h - 1); ctx.lineTo(tx, Math.max(y + h + 6, ty - 6)); ctx.lineTo(bx + 10, y + h - 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 10, y + h); ctx.lineTo(tx, Math.max(y + h + 6, ty - 6)); ctx.lineTo(bx + 10, y + h); ctx.stroke();
    ctx.fillStyle = "#222"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }
  // A stub's caption: a small readable box saying what happens, near the
  // actor (x, y the point it hangs from), kept in the frame; `row` stacks
  // several. Returns its box, so the next can avoid it.
  function caption(ctx, text, x, y, W, H, row = 0) {
    ctx.save();
    ctx.font = "italic 15px sans-serif";
    const w = Math.min(W - 16, ctx.measureText(text).width + 18), h = 24;
    const bx = Math.max(8, Math.min(W - w - 8, x - w / 2)), by = Math.max(8, Math.min(H - h - 52, y - h - 8 - row * (h + 4)));
    ctx.fillStyle = "rgba(255,253,240,0.94)"; ctx.strokeStyle = "#7a6a3a"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2b2b2b"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, bx + w / 2, by + h / 2 + 1, w - 10);
    ctx.restore();
    return { x: bx, y: by, w, h };
  }

  // The house lights (roles.md, set and props 6): one plain string he hung
  // himself along the front eave of his house, not skilled work. Clips at
  // uneven spacing, the wire sagging between them, one long sag where a clip
  // let go, and one dark bulb. World metres: the eave runs along z EAVE.z at
  // height EAVE.y from x EAVE.x0 to EAVE.x1. Pushed into the world's back
  // layer (drawn over the house, under everything out in front of it).
  const EAVE = { x0: 6.4, x1: 19.6, y: 5.42, z: 15.72 };
  const CLIPS = [6.4, 8.1, 9.6, 11.6, 15.4, 17.0, 18.3, 19.6]; // 11.6 to 15.4: a clip let go
  const SAG = 0.12, LONG_SAG = 0.45, BULB_EVERY = 0.4, DARK_BULB = 23;
  const BULB_COLORS = ["#e53935", "#43a047", "#fdd835", "#1e88e5"];
  function houseLights(layer, cam) {
    const pts = [];
    for (let i = 1; i < CLIPS.length; i++) {
      const a = CLIPS[i - 1], b = CLIPS[i], sag = b - a > 3 ? LONG_SAG : SAG;
      const n = Math.max(2, Math.round((b - a) / 0.1));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const u = k / n; pts.push([a + (b - a) * u, EAVE.y - 4 * sag * u * (1 - u), EAVE.z]); }
    }
    const bulbs = [];
    let next = EAVE.x0 + 0.2;
    for (const p of pts) if (p[0] >= next) { bulbs.push(p); next += BULB_EVERY; }
    layer.push({ d: 1e-3, draw(ctx) {
      const sp = pts.map((p) => cam.project(p));
      if (sp.some((q) => !q)) return;
      const r0 = cam.project([EAVE.x0, EAVE.y, EAVE.z]), r1 = cam.project([EAVE.x0, EAVE.y - 0.07, EAVE.z]);
      const r = Math.max(1.2, Math.min(7, Math.abs(r1.y - r0.y)));
      ctx.save();
      ctx.strokeStyle = "#2e3a2a"; ctx.lineWidth = Math.max(0.8, r * 0.35);
      ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
      bulbs.forEach((p, i) => {
        const q = cam.project([p[0], p[1] - 0.06, p[2]]);
        if (!q) return;
        const lit = i !== DARK_BULB;
        if (lit) { ctx.fillStyle = BULB_COLORS[i % 4] + "55"; ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.2, 0, 7); ctx.fill(); }
        ctx.fillStyle = lit ? BULB_COLORS[i % 4] : "#5a5a52";
        ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 0.8, r * 1.15, 0, 0, 7); ctx.fill();
      });
      ctx.restore();
    } });
  }

  return { ball, hung, turkey, shards, needles, mitt, books, plate, glitter, bulb, houseLights, lettering, speech, caption, BOOK_COLORS };
})();
