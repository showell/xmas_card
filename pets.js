// The pets and the armchair: an ordinary orange cat and an ordinary brown
// dog, drawn by every scene set in the living room. The cat curls, opens an
// eye, stretches, leaps, sits and bats; the dog lies or sits, turns its head
// to follow something, wags, and can look worried.
"use strict";

const Pets = {
  armchair(ctx, x, ground) {
    const G = ground;
    ctx.fillStyle = "#6a8caf";
    ctx.fillRect(x - 40, G - 60, 90, 40); ctx.fillRect(x + 34, G - 110, 22, 90);
    ctx.fillRect(x - 40, G - 20, 8, 20); ctx.fillRect(x + 42, G - 20, 8, 20);
  },

  // The armchair with the cat curled on it asleep.
  armchairWithCat(ctx, x, ground, t, { twitch = 0 } = {}) {
    Pets.armchair(ctx, x, ground);
    Pets.cat(ctx, x, ground - 60, t, { pose: "curled", twitch });
  },

  // The cat, its feet (or its curled belly) at (x, y), facing left unless
  // `facing` is 1. `eye` 0..1 is how open its eye is (0 asleep); `twitch`
  // flicks an ear; `paw` 0..1 raises a front paw to bat.
  cat(ctx, x, y, t, { pose = "curled", facing = -1, eye = 0, twitch = 0, paw = 0 } = {}) {
    const fur = "#e08a3c", dark = "#a85a20";
    ctx.save(); ctx.translate(x, y); ctx.scale(-facing, 1);
    ctx.fillStyle = fur; ctx.strokeStyle = fur; ctx.lineCap = "round";
    let head;
    if (pose === "curled") {
      ctx.beginPath(); ctx.ellipse(0, -10, 24, 12, 0, 0, 7); ctx.fill();
      head = { x: -20, y: -14 };
    } else if (pose === "stretch") {
      // Front down, rear up, tail high: the long morning stretch.
      ctx.beginPath(); ctx.ellipse(0, -14, 28, 9, 0.25, 0, 7); ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-20, -10); ctx.lineTo(-32, 0); ctx.moveTo(18, -20); ctx.lineTo(16, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, -22); ctx.quadraticCurveTo(34, -40, 30, -52); ctx.stroke();
      head = { x: -30, y: -10 };
    } else if (pose === "leap") {
      ctx.beginPath(); ctx.ellipse(0, -10, 30, 8, -0.2, 0, 7); ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-36, -2); ctx.moveTo(20, -14); ctx.lineTo(36, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(28, -14); ctx.lineTo(48, -20); ctx.stroke();
      head = { x: -30, y: -16 };
    } else {
      // Sitting (on the floor or a branch), a paw raised to bat if `paw`.
      ctx.beginPath(); ctx.ellipse(0, -16, 13, 17, 0, 0, 7); ctx.fill();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-6, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -22);
      ctx.lineTo(-8 - 16 * Math.cos(paw * 1.2), -22 - 16 * Math.sin(paw * 1.2) + (1 - paw) * 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -4); ctx.quadraticCurveTo(26, -2, 24, -20); ctx.stroke();
      head = { x: -6, y: -36 };
    }
    ctx.beginPath(); ctx.arc(head.x, head.y, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(head.x - 7, head.y - 6); ctx.lineTo(head.x - 5, head.y - 16); ctx.lineTo(head.x + 1, head.y - 8); ctx.fill();
    // The far ear twitches.
    ctx.save(); ctx.translate(head.x + 2, head.y - 7); ctx.rotate(Math.sin(t * 40) * 0.6 * twitch);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, -9); ctx.lineTo(7, 3); ctx.fill(); ctx.restore();
    if (eye > 0.1) {
      ctx.fillStyle = "#f5d742"; ctx.beginPath(); ctx.ellipse(head.x - 4, head.y - 1, 3, 3 * eye, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#222"; ctx.fillRect(head.x - 4.6, head.y - 1 - 2.5 * eye, 1.2, 5 * eye);
    } else {
      ctx.strokeStyle = dark; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(head.x - 7, head.y - 1); ctx.lineTo(head.x - 2, head.y - 1); ctx.stroke();
    }
    ctx.restore();
    if (pose === "curled" && eye <= 0.1) {
      ctx.fillStyle = "#555"; ctx.font = "14px sans-serif"; ctx.fillText("z", x - 8, y - 36 - (t * 8) % 12);
    }
  },

  // The dog. `pose` "lying" (on its rug, head up by `up`, 0..1) or "sitting"
  // (facing right, head turned to `look`, a world point, if given). `wag`
  // 0..1 is how hard the tail goes; `worried` knits its brow and drops its
  // ears and tail.
  dog(ctx, x, ground, t, { pose = "lying", up = 0, look = null, wag = 0, worried = 0 } = {}) {
    const G = ground, fur = "#c79a5b", ear = "#8a6330";
    ctx.fillStyle = fur;
    let hx, hy, tail;
    if (pose === "lying") {
      ctx.fillStyle = "#b5523b"; ctx.fillRect(x - 50, G - 4, 100, 4);
      ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(x, G - 16, 30, 13, 0, 0, 7); ctx.fill();
      hx = x - 30; hy = G - 22 - 16 * up; tail = { x: x + 28, y: G - 18, a: -0.6 };
    } else {
      // Sitting, side on, facing right: haunch, chest, front legs.
      ctx.beginPath(); ctx.ellipse(x - 6, G - 18, 20, 17, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 8, G - 38, 12, 22, 0.25, 0, 7); ctx.fill();
      ctx.fillRect(x + 8, G - 26, 7, 26); ctx.fillRect(x + 16, G - 24, 7, 24);
      hx = x + 16; hy = G - 62; tail = { x: x - 24, y: G - 10, a: Math.PI + 0.3 - worried * 0.9 };
    }
    // The head turns toward what it watches, within what a neck allows.
    let tilt = 0;
    if (look) tilt = Motion.clamp(Math.atan2(look.y - hy, look.x - hx), -1.1, 0.7);
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(pose === "lying" ? 0 : tilt); ctx.scale(pose === "lying" ? -1 : 1, 1);
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, 3, 8, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(17, 2, 2.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -3, 2, 0, 7); ctx.fill();
    if (worried) {
      ctx.strokeStyle = "#5a3d1a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -7 + 2 * worried); ctx.lineTo(8, -9 - 2 * worried); ctx.stroke();
    }
    ctx.fillStyle = ear; ctx.beginPath(); ctx.ellipse(-6, 2 + 4 * worried, 5, 10, -0.3 + 0.5 * worried, 0, 7); ctx.fill();
    ctx.restore();
    const w = wag * Math.sin(t * 18) * 0.6;
    ctx.strokeStyle = fur; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(tail.x + 18 * Math.cos(tail.a + w), tail.y + 18 * Math.sin(tail.a + w)); ctx.stroke();
  },
};
