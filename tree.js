// The Christmas tree, lying or carried: a cone of branches along the line
// from its base (where the branches start, just above the trunk) to its
// tip. Its outline is pressed by whatever it touches: the floor under it
// (the ground, or the truck's bed) and a doorway's frame, which squashes the
// branches as they pass and lets them fan out again on the far side.
"use strict";

const Tree = {
  length: 195,
  width: 75, // half the width across its widest tier
  trunk: 18,

  // The tip for a tree held at `base`, pointing `dir` (+1 right, -1 left),
  // its tip resting on `floorAt(x)`; `spin` (-1..1) foreshortens it as it
  // swings round in depth.
  tipResting(base, dir, floorAt, spin = 1) {
    let tip = { x: base.x + dir * Tree.length, y: floorAt(base.x + dir * Tree.length) - 8 };
    for (let k = 0; k < 4; k++) {
      const dy = tip.y - base.y;
      const d = Math.sqrt(Math.max(0, Tree.length * Tree.length - dy * dy));
      const x = base.x + dir * d;
      tip = { x: base.x + (x - base.x) * spin, y: floorAt(x) - 8 };
    }
    return tip;
  },

  // Half the tree's width a fraction `f` of the way from base to tip: the
  // cone, a little narrow at the very bottom, sawtoothed by its tiers.
  halfWidth(f) {
    const cone = Tree.width * Math.pow(1 - f, 0.95) * (f < 0.08 ? 0.7 + 3.75 * f : 1);
    return cone * (0.74 + 0.26 * ((f * 7) % 1));
  },

  // The outline as two edges, upper and lower, each pressed by the floor and
  // the door. Returns the points and how hard the door squashed it.
  outline(base, tip, scene) {
    const ux = tip.x - base.x, uy = tip.y - base.y;
    const len = Math.max(1, Math.hypot(ux, uy));
    const u = { x: ux / len, y: uy / len };
    // Carried, the width is up and down, so it keeps its size as the tree
    // swings round in depth; stood up (`scene.upright`), it is square to the
    // trunk, as the tree turns in the picture's plane.
    const n = scene.upright ? { x: -u.y, y: u.x } : { x: 0, y: -1 };
    const upper = [], lower = [];
    let squash = 0;
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const a = { x: base.x + ux * f, y: base.y + uy * f };
      const h = Tree.halfWidth(f) * Tree.spread(scene, f);
      for (const [edge, sign] of [[upper, 1], [lower, -1]]) {
        const p = { x: a.x + n.x * h * sign, y: a.y + n.y * h * sign };
        p.y = Math.min(p.y, scene.floorAt(p.x) - 1);
        if (scene.door) {
          const dist = Math.abs(p.x - scene.door.x);
          const cap = scene.door.top + 3 - Math.max(0, dist - 9) * 1.5;
          if (p.y < cap) { squash = Math.max(squash, (cap - p.y) / (1 + Math.max(0, dist - 9) / 10)); p.y = cap; }
        }
        edge.push(p);
      }
    }
    return { upper, lower, squash, u };
  },

  draw(ctx, base, tip, scene) {
    const o = Tree.outline(base, tip, scene);
    // Trunk stub behind the base.
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 10; ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(base.x - o.u.x * Tree.trunk, base.y - o.u.y * Tree.trunk);
    ctx.lineTo(base.x + o.u.x * 30, base.y + o.u.y * 30); ctx.stroke();
    ctx.fillStyle = "#2f7a3a"; ctx.strokeStyle = "#1d5226"; ctx.lineWidth = 2; ctx.lineJoin = "round";
    ctx.beginPath();
    o.upper.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = o.lower.length - 1; i >= 0; i--) ctx.lineTo(o.lower[i].x, o.lower[i].y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // The netting over the wrapped part: a criss-cross of twine.
    if (scene.net > 0) {
      ctx.strokeStyle = "rgba(245,240,225,0.9)"; ctx.lineWidth = 1.5;
      const last = Math.round(scene.net * (o.upper.length - 1));
      for (let i = 0; i + 3 <= last; i += 2) {
        ctx.beginPath(); ctx.moveTo(o.upper[i].x, o.upper[i].y); ctx.lineTo(o.lower[i + 3].x, o.lower[i + 3].y);
        ctx.moveTo(o.lower[i].x, o.lower[i].y); ctx.lineTo(o.upper[i + 3].x, o.upper[i + 3].y); ctx.stroke();
      }
    }
    // A few lighter tier lines down the middle, for texture.
    ctx.strokeStyle = "#3f9a4c"; ctx.lineWidth = 2;
    for (let k = 1; k < 7; k++) {
      const i = Math.round((k / 7) * (o.upper.length - 1));
      const a = o.upper[i], b = o.lower[i];
      ctx.beginPath(); ctx.moveTo(a.x + (b.x - a.x) * 0.2, a.y + (b.y - a.y) * 0.2);
      ctx.lineTo(a.x + (b.x - a.x) * 0.8, a.y + (b.y - a.y) * 0.8); ctx.stroke();
    }
    return o.squash;
  },

  // How far the branches spread at `f`, 1 fully open: wrapped in netting
  // (`scene.net`, the fraction from the base that's covered) they are pulled
  // in tight; `scene.open` is how far the unwrapped part has sprung out.
  wrapped: 0.26,
  spread(scene, f) {
    if (scene.net != null && f < scene.net) return Tree.wrapped;
    return scene.open == null ? 1 : scene.open;
  },

  // A point on a stood-up tree: `f` of the way from base to tip, `side` (-1..1)
  // of the way out to the branch tips on one side or the other.
  pointOn(base, tip, f, side) {
    const ux = tip.x - base.x, uy = tip.y - base.y, len = Math.max(1, Math.hypot(ux, uy));
    const h = Tree.halfWidth(f) * side;
    return { x: base.x + ux * f - (uy / len) * h, y: base.y + uy * f + (ux / len) * h };
  },
};
