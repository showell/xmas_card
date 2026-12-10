// Scene 3, decorating: frustration three. He hangs ornaments, crouching to
// the low branches and stretching on tiptoe to the high ones, while the dog
// follows each ornament like a ball and the cat naps. He is a little
// magnetic: when he bends close, ornaments leap off the branches and stick
// to him. He picks them off, they jump back; in the end he hangs them at
// arm's length, leaning away. As he turns to go, one leaps onto his back.
//
// The robot's moves are keyframes and the ornaments' are a list of where
// each one is from when, both data below; `Scene3.at(t)` reads them.
"use strict";

const Scene3 = (() => {
  const G = GROUND, M = Motion;
  const base = { x: Room.stand.x, y: Room.stand.y - 9 - Tree.trunk }; // three books under the stand now
  const tip = { x: base.x, y: base.y - Tree.length };
  const slot = {
    s0: Tree.pointOn(base, tip, 0.12, 0.75), s1: Tree.pointOn(base, tip, 0.42, 0.7),
    s2: Tree.pointOn(base, tip, 0.58, 0.7), s3: Tree.pointOn(base, tip, 0.22, 0.35),
    s4: Tree.pointOn(base, tip, 0.32, 0.85),
  };
  const BOX = { x: 535, y: G - 14 };
  const rest = (x) => ({ x: x - 2, y: G - 44 });

  // Key builders: standing, bending to the box, and reaching a slot close
  // up (crouched low, tiptoe high) or at arm's length, leaning away.
  const stand = (t, x, more = {}) => ({ t, x, hip: 52, lean: 0, near: rest(x), far: rest(x + 6), headTilt: 0, ...more });
  const bendBox = (t, x = 590) => ({ t, x, hip: 38, lean: 0.8, near: BOX, far: { x: x - 10, y: G - 30 }, headTilt: 0 });
  function reach(t, name, style, more = {}) {
    const s = slot[name], low = s.y > G - 80, high = s.y < G - 135;
    const close = style === "close";
    const x = s.x + (close ? 34 : 56);
    const hip = low ? (close ? 30 : 36) : high ? 58 : 52;
    const lean = close ? (low ? 0.4 : high ? -0.08 : 0.1) : low ? -0.05 : high ? -0.25 : -0.3;
    const far = close ? { x: x - 8, y: G - hip - 10 } : { x: x + 40, y: G - hip - 30 };
    return { t, x, hip, lean, near: s, far, headTilt: high ? -0.25 : low ? 0.2 : 0, ...more };
  }

  const keys = M.keys([
    stand(34.0, 600, { dirn: "L", mood: "calm", steam: 0 }),
    bendBox(34.4), bendBox(34.7),
    reach(35.3, "s0", "close"), reach(35.6, "s0", "close"),
    bendBox(35.9), bendBox(36.1),
    reach(36.8, "s1", "close"), reach(37.0, "s1", "close"),
    bendBox(37.4), bendBox(37.6),
    reach(38.4, "s2", "close"), reach(38.6, "s2", "close"),
    bendBox(39.0), bendBox(39.2),
    reach(40.0, "s3", "close"), reach(40.3, "s3", "close"),
    reach(40.9, "s3", "close", { headTilt: 0.45, mood: "cross", near: rest(slot.s3.x + 30) }),
    stand(41.4, 500, { mood: "cross" }),
    stand(41.7, 500, { near: { spot: "chest" } }),
    reach(42.3, "s0", "close"), reach(42.5, "s0", "close"),
    reach(42.9, "s0", "close", { steam: 0.8, headTilt: 0.45, near: rest(slot.s0.x + 34) }),
    stand(43.4, 590),
    stand(43.8, 590, { near: { spot: "chest" } }), bendBox(44.2),
    stand(44.6, 590, { near: { spot: "head" } }), bendBox(45.0),
    stand(45.4, 590, { near: { spot: "belly" } }), bendBox(45.8, 590),
    stand(46.0, 590, { steam: 0.3 }),
    bendBox(46.2),
    reach(46.9, "s0", "arm", { mood: "strain", steam: 0 }), reach(47.1, "s0", "arm"),
    bendBox(47.4),
    reach(48.2, "s1", "arm"), reach(48.4, "s1", "arm"),
    bendBox(48.7),
    reach(49.6, "s2", "arm"), reach(49.8, "s2", "arm"),
    bendBox(50.1),
    reach(51.0, "s4", "arm"), reach(51.2, "s4", "arm"),
    stand(51.8, 620, { mood: "calm" }),
    stand(52.6, 560, { lean: 0.25 }),
    stand(53.0, 580, { dirn: "R" }),
    stand(54.6, 700),
    stand(55.2, 700, { near: { x: 690, y: G - 74 }, far: { x: 712, y: G - 74 } }),
    stand(58.0, 700, { near: { x: 690, y: G - 74 }, far: { x: 712, y: G - 74 } }),
  ]);

  for (const k of keys) k.t += CARD.scene3Shift;

  // Each ornament: where it is from each second on. A place is the box, his
  // hand, a slot on the tree or a spot on his body; a leap flies there.
  const ornaments = [
    { color: "#d63a2f", at: [[34, "box"], [34.6, "hand"], [35.5, "s0"], [40.2, "chest", 0.25], [41.7, "hand"], [42.4, "s0"], [42.6, "chest", 0.2], [43.8, "hand"], [44.2, "box"], [46.2, "hand"], [47.0, "s0"]] },
    { color: "#e8b923", at: [[34, "box"], [36.0, "hand"], [37.0, "s1"], [40.35, "head", 0.25], [44.6, "hand"], [45.0, "box"], [47.5, "hand"], [48.3, "s1"]] },
    { color: "#2e6da4", at: [[34, "box"], [37.5, "hand"], [38.6, "s2"], [42.7, "belly", 0.3], [45.4, "hand"], [45.8, "box"], [48.8, "hand"], [49.7, "s2"]] },
    { color: "#8e44ad", at: [[34, "box"], [39.1, "hand"], [40.1, "s3"]] },
    { color: "#3c8d4a", at: [[34, "box"], [50.2, "hand"], [51.1, "s4"], [53.1, "back", 0.35]] },
  ];

  for (const o of ornaments) for (const e of o.at) e[0] += CARD.scene3Shift;

  function poseOf(k, t) {
    const facing = k.dirn === "R" ? 1 : -1;
    const pose = { x: k.x, facing, turn: 1, hip: k.hip, lean: k.lean, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }],
      hands: [k.far, k.near], tilt: 0, steam: k.steam, mood: k.mood, time: t, headTilt: k.headTilt };
    const w = M.walkFeet(k.x, 22, 6);
    pose.feet = w.feet;
    // Down low, the feet spread wide, one back on its toes, so the knees
    // have somewhere to go.
    const low = M.clamp((46 - k.hip) / 12, 0, 1);
    if (low > 0) pose.feet = [{ dx: M.lerp(w.feet[0].dx, -22, low), lift: 0 }, { dx: M.lerp(w.feet[1].dx, 14, low), lift: 0 }];
    return pose;
  }
  // A hand reaching for a spot on his own body: resolved against the pose
  // of the key it belongs to.
  for (const k of keys) if (k.near.spot) k.near = Robot.spot(poseOf({ ...k, near: rest(k.x) }, k.t), G, k.near.spot);

  function placeAt(name, pose) {
    if (name === "box") return { x: BOX.x, y: BOX.y - 4 };
    if (name === "hand") { const h = Robot.handAt(pose, G, 1); return { x: h.x, y: h.y + 8 }; }
    if (slot[name]) return { x: slot[name].x, y: slot[name].y + 7 };
    return Robot.spot(pose, G, name);
  }

  // Where an ornament is at second t: at its place, or flying to it.
  function ornamentAt(o, t, pose) {
    let i = 0;
    while (i + 1 < o.at.length && o.at[i + 1][0] <= t) i++;
    const [t0, place, fly = 0] = o.at[i];
    const here = placeAt(place, pose);
    if (fly && t < t0 + fly && i > 0) {
      const from = placeAt(o.at[i - 1][1], pose), u = (t - t0) / fly;
      return { x: M.lerp(from.x, here.x, u), y: M.lerp(from.y, here.y, u) - Math.sin(u * Math.PI) * 30, place, flying: true };
    }
    return { ...here, place, flying: false };
  }

  function drawOrnament(ctx, p, color) {
    ctx.fillStyle = color; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x, p.y, 8.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c8c8c8"; ctx.fillRect(p.x - 2.5, p.y - 11.5, 5, 4);
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, 2.5, 0, 7); ctx.fill();
    if (p.flying) {
      // Zing: arcs behind a leaping ornament.
      ctx.strokeStyle = "rgba(60,60,60,0.7)"; ctx.lineWidth = 2;
      for (const r of [13, 19]) { ctx.beginPath(); ctx.arc(p.x, p.y, r, Math.PI * 0.75, Math.PI * 1.25); ctx.stroke(); }
    }
  }

  return {
    base, tip, slot, drawOrnament,
    at(t) {
      const pose = poseOf(M.keyed(keys, t), t);
      const orn = ornaments.map((o) => ({ color: o.color, ...ornamentAt(o, t, pose) }));
      // The dog watches whatever ornament is moving; else the one on his back.
      const moving = orn.find((o) => o.flying || o.place === "hand") || orn.find((o) => o.place === "back");
      return { t, pose, orn, look: moving || Robot.handAt(pose, G, 1), keen: moving ? 1 : 0.3 };
    },
    draw(ctx, s, W, H) {
      Room.draw(ctx, s.t, W, H);
      Pets.dog(ctx, 200, G, s.t, { pose: "sitting", look: s.look, wag: s.keen });
      ctx.fillStyle = "#9a6b3c"; ctx.fillRect(BOX.x - 16, G - 18, 32, 18);
      ctx.fillStyle = "#7a5230"; ctx.fillRect(BOX.x - 16, G - 18, 32, 3);
      Robot.drawBack(ctx, s.pose, G);
      Tree.draw(ctx, base, tip, { floorAt: () => G, upright: true });
      Room.drawStand(ctx, 0, 3);
      const onTree = (o) => o.place === "box" || (slot[o.place] && !o.flying);
      for (const o of s.orn) if (onTree(o)) drawOrnament(ctx, o, o.color);
      Robot.drawBody(ctx, s.pose, G);
      Robot.drawFront(ctx, s.pose, G);
      for (const o of s.orn) if (!onTree(o)) drawOrnament(ctx, o, o.color);
    },
  };
})();
