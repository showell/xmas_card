// A robot's limbs as parts for his figure (figure.mjs): each thigh and
// shin (with its foot), each upper arm and forearm (with its hand), apart,
// so each can be in front of or behind what the other isn't. His far
// limbs are the darker paint.
//
//   limbParts(parts, P, R, S, look, far)   pushes { name, d, draw(ctx) } into parts
//     P his pen (pen.mjs); R his rig; S his sizes; far(side) -> is that side turned from us

import { limb } from "../shapes.mjs";

const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

export function limbParts(parts, P, R, S, look, far) {
  const { scr, depth, px, lw, dot } = P;
  for (const L of R.legs) {
    const pts = [L.hip, L.knee, L.foot].map(scr); if (pts.some((q) => !q)) continue;
    // The thigh and the shin (with its foot) apart, as the arm's two bones are.
    const side = L.side < 0 ? "left" : "right", colour = far(L.side) ? look.dark : look.paint;
    parts.push({ name: `${side} thigh`, d: depth(mid(L.hip, L.knee)), draw: (ctx) => limb(ctx, pts.slice(0, 2), [L.hip, L.knee].map((p) => px(p, 10)), colour, look.trim, lw) });
    parts.push({ name: `${side} shin`, d: depth(mid(L.knee, L.foot)), draw: (ctx) => {
      limb(ctx, pts.slice(1), [L.knee, L.foot].map((p) => px(p, 10)), colour, look.trim, lw);
      const hs = [L.heel, L.toe].map(scr); if (hs.every(Boolean)) limb(ctx, hs, [L.heel, L.toe].map((p) => px(p, S.footHeight)), look.trim, look.trim, 0);
    } });
  }
  for (const A of R.arms) {
    const pts = [A.shoulder, A.elbow, A.hand].map(scr); if (pts.some((q) => !q)) continue;
    // The upper arm and the forearm apart: each can be in front of or behind what the other isn't.
    const side = A.side < 0 ? "left" : "right", colour = far(A.side) ? look.dark : look.paint;
    parts.push({ name: `${side} upper arm`, d: depth(mid(A.shoulder, A.elbow)), draw: (ctx) => limb(ctx, pts.slice(0, 2), [A.shoulder, A.elbow].map((p) => px(p, 8)), colour, look.trim, lw) });
    parts.push({ name: `${side} forearm`, d: depth(mid(A.elbow, A.hand)), draw: (ctx) => {
      limb(ctx, pts.slice(1), [A.elbow, A.hand].map((p) => px(p, 8)), colour, look.trim, lw);
      dot(ctx, A.hand, 5, look.trim);
    } });
  }
}
