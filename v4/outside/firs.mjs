// The snowy firs in a row behind the houses, each a 7 m triangle with a
// snowy tip. Metres; x east, z north.
//
//   place(houseBox) -> [[x, z], ...]
//   draw(prims, cam, firs)

import { random } from "../world/random.mjs";

// Sixteen firs about 4.6 m apart, from 24 m west of the house's west wall,
// 10 to 13 m behind its back wall; seeded, so the same every run.
export function place(house) {
  const out = [];
  for (let i = 0; i < 16; i++) out.push([house.x0 - 24 + i * 4.6 + 2 * random(71, i), house.z1 + 10 + 3 * random(72, i)]);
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
