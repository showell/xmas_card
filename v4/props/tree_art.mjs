// The tree in the round: a cone of tiers from its base to its tip,
// each tier the outline of its two rims as the camera sees them, painted as
// primitives for the painter (draw/polygons.mjs). Netted (`net` 1), the
// tiers are pulled in tight and the netting's diamonds drawn over them
// (`loose` lets them bulge, a careless re-bag); unnetted, `open` is how far
// they have sprung (a number, or a function of `f`, the way from base to tip), with needles at their rims. At a doorway (`door`:
// { x0, x1, z, h }), a tier that doesn't fit bunches against the wall, and
// `squeeze` (0..1) folds the tiers by the base back as it is shoved in.
// `bands`: the rope's twine round the bundle; `bow`: tied in a bow.
// `floorAt(x, z)`: the floor's height under a point (the truck's bed).
//
//   Tree: { width, wrapped, cone(f), halfWidth(f) }   its size (art units, 100 to the metre)
//   treeFigures(prims, cam, base, tip, options)       base and tip [x, y, z] in metres
//   radiusAt(f, spread?) -> metres                    the bundle's radius `f` of the way from base to tip
//   envelopeAt(f, spread?) -> metres                  its smooth outer envelope there (its tiers' rims)
//
// Its drawn length is the distance from `base` to `tip`. `width` scales the cone's half width (art units); `wrapped` is
// how far the tiers spread when netted, where fully sprung (`open`) is 1.

import { fillPoly, centre } from "../draw/polygons.mjs";

export const Tree = {
  width: 75, wrapped: 0.26,
  // Its outline `f` of the way from base to tip: a cone, the tiers' rims.
  cone: (f) => Tree.width * Math.pow(1 - f, 0.95) * (f < 0.08 ? 0.7 + 3.75 * f : 1),
  // Its half width there: the cone, tiered.
  halfWidth(f) {
    return Tree.cone(f) * (0.74 + 0.26 * ((f * 7) % 1));
  },
};

// The bundle's radius `f` of the way from base to tip, in metres, its tiers
// spread by `spread` (Tree.wrapped when netted, 1 fully sprung).
export const radiusAt = (f, spread = Tree.wrapped) => (Tree.halfWidth(Math.min(f, 0.999)) / 100) * 1.35 * spread;
// Its outer envelope there, the tiers' rims, smooth along it: what it
// lies on and what hands hold, in metres.
export const envelopeAt = (f, spread = Tree.wrapped) => (Tree.cone(Math.min(f, 0.999)) / 100) * 1.35 * spread;

// The convex hull of screen points (monotone chain).
function hull(pts) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

export function treeFigures(prims, cam, base, tip, { net = 0, loose = 0, open = 1, door = null, floorAt = () => 0.02, bands = false, bow = false, squeeze = 0 } = {}) {
  const ax = [tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]], len = Math.hypot(...ax);
  if (len < 1e-3) return;
  const a = ax.map((v) => v / len);
  let p1 = [a[2], 0, -a[0]]; const n1 = Math.hypot(...p1);
  p1 = n1 < 1e-3 ? [1, 0, 0] : p1.map((v) => v / n1);
  const p2 = [a[1] * p1[2] - a[2] * p1[1], a[2] * p1[0] - a[0] * p1[2], a[0] * p1[1] - a[1] * p1[0]];
  const N = 14, K = 14;
  const rim = (f) => {
    const c = [base[0] + ax[0] * f, base[1] + ax[1] * f, base[2] + ax[2] * f];
    const spread = net > 0 ? Tree.wrapped * (1 + loose * (0.6 + 0.4 * Math.sin(f * 9))) : typeof open === "function" ? open(f) : open;
    const nearDoor = door && c[0] > door.x0 - 1.5 && c[0] < door.x1 + 1.5;
    // Shoved into the doorway (`squeeze` 0..1), the tiers by the base fold
    // back and squash: narrower, and pressed flat against the wall.
    const r = radiusAt(f, spread) * (nearDoor ? 1 - 0.3 * squeeze * Math.max(0, 1 - 1.5 * f) : 1);
    const fits = r <= 0.62;
    if (nearDoor && !fits) c[2] = Math.min(c[2], door.z - 0.06 - 0.4 * (r - 0.62));
    const inside = nearDoor && fits && c[2] >= door.z;
    const pts = [];
    for (let k = 0; k < K; k++) {
      const t = (k / K) * Math.PI * 2;
      const q = [c[0] + (p1[0] * Math.cos(t) + p2[0] * Math.sin(t)) * r, c[1] + (p1[1] * Math.cos(t) + p2[1] * Math.sin(t)) * r, c[2] + (p1[2] * Math.cos(t) + p2[2] * Math.sin(t)) * r];
      q[1] = Math.max(q[1], floorAt(q[0], q[2]));
      if (inside) { q[0] = Math.min(Math.max(q[0], door.x0 + 0.05), door.x1 - 0.05); q[1] = Math.min(q[1], door.h - 0.05); }
      else if (door && q[2] > door.z - 0.03 && c[0] > door.x0 - 2 && c[0] < door.x1 + 2) {
        const through = q[0] > door.x0 + 0.05 && q[0] < door.x1 - 0.05 && q[1] < door.h - 0.05;
        if (!through) q[2] = door.z - 0.03;
      }
      pts.push(q);
    }
    return { c, pts, inside, r };
  };
  const rims = [];
  for (let i = 0; i <= N; i++) rims.push(rim(i / N));
  const outside = [], inside = [];
  const butt = [base[0] - a[0] * 0.2, base[1] - a[1] * 0.2, base[2] - a[2] * 0.2];
  outside.push({ d: cam.depth(butt), draw: (ctx) => {
    const p = cam.project(butt), q = cam.project(base); if (!p || !q) return;
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = Math.max(3, (cam.F * 0.1) / cam.view(base)[2]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  } });
  for (let i = 0; i < N; i++) {
    const A = rims[i], B = rims[i + 1], netted = net > 0;
    const c = [(A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2];
    const through = A.inside && B.inside;
    if (!through && (A.inside || B.inside)) for (const R of [A, B]) if (R.inside) R.pts = R.pts.map((q) => [q[0], q[1], Math.min(q[2], door.z - 0.03)]);
    (through ? inside : outside).push({ d: cam.depth(c), c, draw: (ctx) => {
      const sp = A.pts.concat(B.pts).map(cam.project);
      if (sp.some((p) => !p)) return;
      fillPoly(ctx, hull(sp), i % 2 ? "#2f7a3a" : "#2b7035", "#1d5226");
      if (!netted) {
        const R = A.r >= B.r ? 0 : K, cx = sp.slice(R, R + K).reduce((s, p) => s + p.x, 0) / K, cy = sp.slice(R, R + K).reduce((s, p) => s + p.y, 0) / K;
        ctx.fillStyle = "#26662f";
        for (let k = 0; k < K; k++) {
          const q = sp[R + k], dx = q.x - cx, dy = q.y - cy, n = Math.hypot(dx, dy) || 1, l = Math.min(18, n * 0.22), tx = -dy / n, ty = dx / n, w = l * 0.45;
          ctx.beginPath(); ctx.moveTo(q.x + tx * w, q.y + ty * w); ctx.lineTo(q.x + (dx / n) * l, q.y + (dy / n) * l); ctx.lineTo(q.x - tx * w, q.y - ty * w); ctx.fill();
        }
      } else {
        ctx.strokeStyle = "rgba(245,240,225,0.9)"; ctx.lineWidth = 1.4;
        for (let k = 0; k < K; k++) {
          const q = A.pts[k], toCam = [cam.C[0] - q[0], cam.C[1] - q[1], cam.C[2] - q[2]], out = [q[0] - A.c[0], q[1] - A.c[1], q[2] - A.c[2]];
          if (toCam[0] * out[0] + toCam[1] * out[1] + toCam[2] * out[2] <= 0) continue;
          const s0 = sp[k], s1 = sp[K + ((k + 3) % K)], s2 = sp[K + ((k - 3 + K) % K)];
          ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
        }
        // The rope's twine round the bundle: bands at a third and two thirds.
        if (bands && (i === 4 || i === 9)) {
          const ring = A.pts.filter((q) => { const out = [q[0] - A.c[0], q[1] - A.c[1], q[2] - A.c[2]]; return (cam.C[0] - q[0]) * out[0] + (cam.C[1] - q[1]) * out[1] + (cam.C[2] - q[2]) * out[2] > 0; }).map(cam.project).filter(Boolean);
          ctx.strokeStyle = "#c9a45a"; ctx.lineWidth = Math.max(2, (cam.F * 0.03) / Math.max(0.5, cam.view(A.c)[2]));
          ctx.beginPath(); ring.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
        }
      }
    } });
  }
  if (bow) {
    // The shorter rope tied in a bow round the bundle's middle, on top.
    const m = rims[6], top = [m.c[0], m.c[1] + m.r + 0.02, m.c[2]];
    outside.push({ d: cam.depth(top) - 0.3, draw: (ctx) => {
      const p = cam.project(top); if (!p) return;
      const r = Math.max(4, (cam.F * 0.09) / cam.view(top)[2]);
      ctx.strokeStyle = "#c9a45a"; ctx.fillStyle = "#d8b56a"; ctx.lineWidth = Math.max(1.5, r * 0.25);
      for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(p.x + sgn * r * 0.8, p.y - r * 0.2, r * 0.8, r * 0.45, sgn * 0.4, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - r * 0.5, p.y + r * 1.1); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + r * 0.6, p.y + r * 1.0); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.25, 0, 7); ctx.fill();
    } });
  }
  const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
  outside.sort((p, q) => q.d - p.d);
  prims.push({ d: cam.depth(mid), at: mid, draw: (ctx) => { for (const part of outside) part.draw(ctx); } });
  if (inside.length) {
    inside.sort((p, q) => q.d - p.d);
    prims.push({ d: inside.reduce((s, p) => s + p.d, 0) / inside.length + 0.8, at: centre(inside.map((p) => p.c)), draw: (ctx) => { for (const part of inside) part.draw(ctx); } });
  }
}
