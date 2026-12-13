// The husband's string of Christmas lights along the front eaves: a bulb
// every 0.45 m, red, yellow, green and blue in turn, sagging a little
// between, each with a glow; drawn as one item, 0.32 m out from the front
// wall and sorted 0.6 m nearer than its middle.
//
//   draw(prims, cam, box, eaves, F)   box: the house's { x0, x1 }; eaves: its height; F: the front wall's z

export function draw(prims, cam, house, eaves, F) {
  const h = house, y = eaves - 0.1, z = F - 0.32, bulbs = [];
  for (let x = h.x0 + 0.2, k = 0; x < h.x1; x += 0.45, k++) bulbs.push({ p: [x, y - 0.08 * Math.abs(Math.sin(x * 2.1)), z], c: ["#ff5a4a", "#ffd23a", "#4ad06a", "#4aa8ff"][k % 4] });
  prims.push({ d: cam.depth([(h.x0 + h.x1) / 2, y, z]) - 0.6, draw: (ctx) => {
    ctx.strokeStyle = "#2f3a2f"; ctx.lineWidth = 1; ctx.beginPath();
    bulbs.forEach((b, i) => { const p = cam.project(b.p); if (!p) return; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
    for (const b of bulbs) {
      const p = cam.project(b.p); if (!p) continue;
      const r = Math.max(1.5, (cam.F * 0.05) / cam.view(b.p)[2]);
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(p.x, p.y + r, r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,240,180,0.25)"; ctx.beginPath(); ctx.arc(p.x, p.y + r, r * 2.4, 0, 7); ctx.fill();
    }
  } });
}
