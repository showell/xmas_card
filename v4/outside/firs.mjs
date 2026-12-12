// The snowy firs in a row behind the houses.

import { Motion } from "../../v3/draw/art/motion.mjs";

// Sixteen firs, starting west of the house and ten metres behind it.
export function place(house) {
  const out = [];
  for (let i = 0; i < 16; i++) out.push([house.x0 - 24 + i * 4.6 + 2 * Motion.random(71, i), house.z1 + 10 + 3 * Motion.random(72, i)]);
  return out;
}

export function draw(prims, cam, firs) {
  for (const [x, z] of firs) {
    const base = [x, 0, z], tip = [x, 7, z];
    prims.push({ d: cam.depth(base), draw: (ctx) => {
      const pb = cam.project(base), pt = cam.project(tip); if (!pb || !pt) return;
      const ht = pb.y - pt.y;
      ctx.fillStyle = "#5f8a6a"; ctx.beginPath(); ctx.moveTo(pb.x - ht * 0.3, pb.y); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pb.x + ht * 0.3, pb.y); ctx.fill();
      ctx.fillStyle = "#eef3f6"; ctx.beginPath(); ctx.moveTo(pt.x - ht * 0.08, pt.y + ht * 0.25); ctx.lineTo(pt.x, pt.y); ctx.lineTo(pt.x + ht * 0.08, pt.y + ht * 0.25); ctx.fill();
    } });
  }
}
