// The living room, seen square on, for every scene set in it: the wall with
// its snowy window, the floor, the bookshelf, the armchair with the cat on
// it, and the tree's stand. The stand sits on whatever books are under it.
"use strict";

const Room = {
  stand: { x: 430, y: GROUND - 24 }, // where the trunk meets the stand: the tree's pivot
  shelf: { x: 730 },
  chair: 820,

  draw(ctx, t, W, H, { cat = true } = {}) {
    const G = GROUND;
    ctx.fillStyle = "#f3e3c3"; ctx.fillRect(0, 0, W, G);
    ctx.fillStyle = "#e6d2ad"; ctx.fillRect(0, G - 90, W, 4);
    ctx.fillStyle = "#a0683a"; ctx.fillRect(0, G, W, H - G);
    ctx.strokeStyle = "#8c5830"; ctx.lineWidth = 1;
    for (let y = G + 14; y < H; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // The window, snow falling past it.
    ctx.fillStyle = "#9cc3e6"; ctx.fillRect(90, 140, 170, 150);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 18; i++) {
      const x = 90 + Motion.random(21, i) * 170, y = 140 + ((Motion.random(22, i) * 150 + t * 25) % 150);
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = 8; ctx.strokeRect(90, 140, 170, 150);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(175, 140); ctx.lineTo(175, 290); ctx.moveTo(90, 215); ctx.lineTo(260, 215); ctx.stroke();
    // The bookshelf, one gap where a book is taken.
    const S = Room.shelf.x;
    ctx.fillStyle = "#7a4a2a"; ctx.fillRect(S - 40, G - 170, 80, 170);
    ctx.fillStyle = "#5c3720"; for (const y of [G - 120, G - 70]) ctx.fillRect(S - 36, y, 72, 5);
    const colors = ["#c0392b", "#2e6da4", "#3c8d4a", "#d4a017", "#8e44ad", "#c0392b", "#2e6da4"];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
      ctx.fillStyle = colors[(i + r * 3) % 7];
      ctx.fillRect(S - 34 + i * 10, G - 160 + r * 50, 8, 38);
    }
    if (cat) Pets.armchairWithCat(ctx, Room.chair, G, t); else Pets.armchair(ctx, Room.chair, G);
  },

  // The tree's stand, a red bowl on three feet, tipped by `tilt` on the
  // books under its left foot.
  drawStand(ctx, tilt, books) {
    const P = Room.stand, G = GROUND;
    const bookColors = ["#2e6da4", "#3c8d4a", "#d4a017"];
    for (let i = 0; i < books; i++) {
      ctx.fillStyle = bookColors[i % 3]; ctx.fillRect(P.x - 38 + i * 2, G - 6 * (i + 1), 26, 6);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(P.x - 38 + i * 2, G - 6 * (i + 1), 26, 6);
    }
    ctx.save(); ctx.translate(P.x, G - 6 * books * 0.5); ctx.rotate(tilt);
    ctx.fillStyle = "#555"; ctx.fillRect(-28, -6, 6, 6); ctx.fillRect(22, -6, 6, 6);
    ctx.fillStyle = "#b03a2e"; ctx.beginPath();
    ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.lineTo(18, -5); ctx.lineTo(-18, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2f7a3a"; ctx.fillRect(-26, -26, 52, 3);
    ctx.restore();
  },
};
