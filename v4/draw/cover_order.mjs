// The painter's order by construction (docs/depth-order.md): who covers
// whom, from geometry, for a frame's objects. Each object is { name,
// pieces }, its pieces boxes in the world (world/boxes.mjs). For every
// two objects whose pieces overlap on the pane, a plane between the
// pieces says which covers the other: the one on the camera's side. The
// order paints each object after everything it covers. It throws, naming
// them, if two objects overlap in space, if two can't be ordered whole
// (a piece of each covers a piece of the other), or if the order runs in
// a circle: each is a fault in the world or its pieces, never patched here.
//
//   covers(eye, a, b) -> "a" | "b" | null | "overlap"   for two boxes: which
//     can cover the other seen from `eye` ([x, y, z]); null if neither can
//     (some plane between them has the eye on a's side, and some on b's: the
//     eye between them, or two that touch seen along where they meet)
//   onPane(cam, b) -> { x0, x1, y0, y1 } or null   the box's extent on the
//     pane (crew/projection.mjs), null if any corner is behind the lens
//   coverOrder(cam, objects, stated?) -> objects, in the order to paint them.
//     Objects with the same `owner` (the parts of one body; a list for what two hold at once, as
//     the mitts handed over: an owner in common, then) meet at its
//     joints: two that touch there, or whose pieces cover each other both
//     ways across a joint, take no order between them (either is right).
//     An object that is `soft` (steam: see-through, no solid) may be where a
//     solid is, and takes no part in their order: it is painted after the
//     solids ordered so far, just before the first one nearer the eye than it
//     (their middles) that meets it on the pane.
//     `stated(A, B)`, if given, is a stated rule for two objects geometry
//     can't order, as a joint's is: "a" (A covers B), "b", or undefined
//     (geometry orders them).
//   sortCovers(names, edges, far) -> names   edges [under, over]; far(name), a
//     distance that breaks ties (furthest first); throws on a circle

import { separations, corners, CONTACT } from "../world/boxes.mjs";
import { convexHull } from "./polygons.mjs";
import { dot3 } from "../world/vectors.mjs";


// Which covers which, for two boxes seen from an eye, depends on nothing else: remembered for boxes
// that are kept from frame to frame (the house's slabs, the furniture, a tree that stands still), so
// a set that doesn't move is worked out once for the eye it's seen from.
const SEEN = new Map();
const seenFrom = (eye) => { const key = eye.join(","); return SEEN.get(key) ?? (SEEN.set(key, new WeakMap()), SEEN.get(key)); };
function coversSeen(byEye, eye, a, b) {
  const byA = byEye.get(a) ?? (byEye.set(a, new WeakMap()), byEye.get(a));
  if (!byA.has(b)) byA.set(b, covers(eye, a, b));
  return byA.get(b);
}

export function covers(eye, a, b) {
  const planes = separations(a, b);
  if (!planes.length) return "overlap";
  // A plane in a gap has the eye on a's side exactly when e < bMin, and on
  // b's when e > aMax. A plane with the eye on a's side means b can't cover
  // a; so with planes on both sides, no line from the eye meets both.
  let aSide = false, bSide = false;
  for (const s of planes) { const e = dot3(eye, s.axis); if (e < s.bMin) aSide = true; if (e > s.aMax) bSide = true; }
  return aSide && bSide ? null : aSide ? "a" : "b";
}

export function onPane(cam, b) {
  const q = corners(b).map((p) => cam.project(p));
  if (q.some((v) => !v)) return null;
  return { x0: Math.min(...q.map((v) => v.x)), x1: Math.max(...q.map((v) => v.x)), y0: Math.min(...q.map((v) => v.y)), y1: Math.max(...q.map((v) => v.y)), outline: convexHull(q) };
}
// Do two outlines on the pane meet? Their extents first; then, being
// convex, they are apart only if an edge of one has the other wholly
// outside it. An unknown one (behind the lens) meets everything.
function meet(p, q) {
  if (!p || !q) return true;
  if (!(p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1)) return false;
  return !(separates(p.outline, q.outline) || separates(q.outline, p.outline));
}
function separates(a, b) {
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length], nx = q.y - p.y, ny = p.x - q.x;
    // The outline runs counter-clockwise on the pane (y down), so outside an edge is where this is positive.
    if (b.every((v) => (v.x - p.x) * nx + (v.y - p.y) * ny >= 0)) return true;
  }
  return false;
}
// Two objects a plane parts whole, the eye on one's side ("a" for A, "b" for B), else null: the
// far one can't cover the near one anywhere, whatever their pieces. The plane is tried square to
// the line between their middles (the mean of their pieces'), at the far one's reach along it.
function parted(eye, A, B) {
  const mid = (o) => { const c = [0, 0, 0]; for (const b of o.pieces) for (let n = 0; n < 3; n++) c[n] += b.c[n] / o.pieces.length; return c; };
  const ca = mid(A), cb = mid(B), d = [ca[0] - cb[0], ca[1] - cb[1], ca[2] - cb[2]], l = Math.hypot(d[0], d[1], d[2]);
  if (l < 1e-9) return null;
  const n = [d[0] / l, d[1] / l, d[2] / l], e = dot3(eye, n);
  let aLo = Infinity, aHi = -Infinity, bLo = Infinity, bHi = -Infinity;
  for (const b of A.pieces) for (const p of b.pts) { const v = dot3(p, n); if (v < aLo) aLo = v; if (v > aHi) aHi = v; }
  for (const b of B.pieces) for (const p of b.pts) { const v = dot3(p, n); if (v < bLo) bLo = v; if (v > bHi) bHi = v; }
  // (A lies toward +n of B. With a gap between them, a plane in it at B's reach has the eye on A's
  // side if the eye is past B's reach; at A's, on B's side if short of A's. The gap is more than
  // a touch: two that touch meet on the pane only along where they touch, neither covering.)
  if (!(aLo - bHi > CONTACT)) return null;
  return e > bHi ? "a" : e < aLo ? "b" : null;
}

const distance = (eye, p) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
const centreOf = (o) => { const c = [0, 0, 0]; for (const b of o.pieces) for (let n = 0; n < 3; n++) c[n] += b.c[n] / o.pieces.length; return c; };

// An object's owners: its `owner`, or each of them.
const ownersOf = (o) => (Array.isArray(o.owner) ? o.owner : o.owner ? [o.owner] : []);

export function coverOrder(cam, objects, stated) {
  // (Soft ones take no part in the solids' order: each goes in after it, before the first solid nearer
  // the eye than it that meets it on the pane.)
  const soft = objects.filter((o) => o.soft);
  if (soft.length) {
    let order = coverOrder(cam, objects.filter((o) => !o.soft), stated);
    for (const s of soft) {
      const d = distance(cam.C, centreOf(s)), sp = s.pieces.map((b) => onPane(cam, b));
      // (Only pieces with an outline on the pane count: one with a corner behind the lens, a wall
      // running back past the camera, "meets everything" and would put it under all the room.)
      const k = order.findIndex((o) => distance(cam.C, centreOf(o)) < d && o.pieces.some((b) => { const p = onPane(cam, b); return p && sp.some((q) => q && meet(p, q)); }));
      order = k < 0 ? [...order, s] : [...order.slice(0, k), s, ...order.slice(k)];
    }
    return order;
  }
  const eye = cam.C, byEye = seenFrom(eye), panes = objects.map((o) => o.pieces.map((b) => onPane(cam, b))), edges = [];
  for (let i = 0; i < objects.length; i++) for (let j = i + 1; j < objects.length; j++) {
    const A = objects[i], B = objects[j], found = { a: null, b: null };
    const said = stated?.(A, B);
    if (said) { edges.push(said === "a" ? [B.name, A.name] : [A.name, B.name]); continue; }
    const joined = ownersOf(A).some((o) => ownersOf(B).includes(o));
    // (Parted whole, the far one can't cover the near one: two of their pieces whose outlines meet on
    // the pane are the near one's covering the far one's, and the first such decides it.)
    const near = joined ? null : parted(eye, A, B);
    pairs: for (let ia = 0; ia < A.pieces.length; ia++) for (let ib = 0; ib < B.pieces.length; ib++) {
      // (Two pieces apart on the pane can neither cover nor pass into each other.)
      if (!meet(panes[i][ia], panes[j][ib])) continue;
      // (A piece behind the lens has no outline to meet by: geometry decides it.)
      if (near && panes[i][ia] && panes[j][ib]) { found[near] = [ia, ib]; break pairs; }
      const r = coversSeen(byEye, eye, A.pieces[ia], B.pieces[ib]);
      if (r === "overlap" && joined) continue;
      if (r === "overlap") throw new Error(`[cover] ${A.name} and ${B.name} overlap in space (${A.name}'s piece ${ia}, ${B.name}'s piece ${ib})`);
      if (r) found[r] = found[r] ?? [ia, ib];
    }
    // (Joined, the pieces that meet at the joint take no order; the rest, if they agree, order the two:
    // a mitt in her hand is behind her back, seen from behind.)
    if (joined && found.a && found.b) continue;
    if (found.a && found.b) throw new Error(`[cover] ${A.name} and ${B.name} can't be ordered whole: ${A.name}'s piece ${found.a[0]} covers ${B.name}'s piece ${found.a[1]}, and ${B.name}'s piece ${found.b[1]} covers ${A.name}'s piece ${found.b[0]}`);
    if (found.a) edges.push([B.name, A.name]);
    if (found.b) edges.push([A.name, B.name]);
  }
  const byName = new Map(objects.map((o) => [o.name, o]));
  if (byName.size !== objects.length) throw new Error("[cover] two objects share a name");
  const far = (n) => Math.max(...byName.get(n).pieces.map((b) => Math.hypot(b.c[0] - eye[0], b.c[1] - eye[1], b.c[2] - eye[2])));
  return sortCovers(objects.map((o) => o.name), edges, far).map((n) => byName.get(n));
}

export function sortCovers(names, edges, far) {
  const after = new Map(names.map((n) => [n, []])), waiting = new Map(names.map((n) => [n, 0]));
  for (const [under, over] of edges) { after.get(under).push(over); waiting.set(over, waiting.get(over) + 1); }
  const ready = names.filter((n) => waiting.get(n) === 0), out = [];
  while (ready.length) {
    ready.sort((p, q) => far(q) - far(p) || (p < q ? -1 : 1));
    const n = ready.shift();
    out.push(n);
    for (const m of after.get(n)) { waiting.set(m, waiting.get(m) - 1); if (waiting.get(m) === 0) ready.push(m); }
  }
  if (out.length < names.length) throw new Error(`[cover] the order runs in a circle: ${circle(names.filter((n) => !out.includes(n)), after).join(" is covered by ")}`);
  return out;
}

// A circle among the names left unpainted: walk on from any of them till
// one comes round again.
function circle(left, after) {
  // (Only those on a circle or behind one are left; drop, again and again, any with nothing after it
  // among them: what remains is on circles.)
  for (let changed = true; changed; ) { changed = false; for (const n of [...left]) if (!after.get(n).some((m) => left.includes(m))) { left = left.filter((x) => x !== n); changed = true; } }
  const path = [left[0]];
  for (;;) {
    const next = after.get(path[path.length - 1]).find((m) => left.includes(m));
    const k = path.indexOf(next);
    if (k >= 0) return [...path.slice(k), next];
    path.push(next);
  }
}
