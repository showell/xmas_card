// A copy of v1's motion.js (repo root), the art the showrunner likes, made a
// module: cribbed, never imported. Only the lines marked v3 differ.
// Small helpers for motion: easing, a move's progress, two-bone reaching,
// and a seeded random so every frame is the same however you scrub to it.
"use strict";

const Motion = {
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  lerp: (a, b, u) => a + (b - a) * u,
  smooth: (u) => u * u * (3 - 2 * u),
  easeIn: (u) => u * u,
  easeOut: (u) => 1 - (1 - u) * (1 - u),
  // Overshoots past 1 and settles back: a spring.
  easeOutBack: (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },

  // How far through the move from `t0` to `t1` second `t` is, 0 to 1.
  progress: (t, t0, t1) => Motion.clamp((t - t0) / (t1 - t0), 0, 1),

  // The knee or elbow of a limb from `a` reaching for `b`, bones `l1` and
  // `l2`; `bend` +1 or -1 picks which side the joint goes. A target out of
  // reach is reached towards, the limb straight.
  reach(a, b, l1, l2, bend) {
    let dx = b.x - a.x, dy = b.y - a.y;
    let d = Math.hypot(dx, dy);
    const longest = l1 + l2 - 0.5;
    if (d > longest) { dx *= longest / d; dy *= longest / d; d = longest; }
    d = Math.max(d, 1e-3);
    const cos = Motion.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const th = Math.atan2(dy, dx) + bend * Math.acos(cos);
    return { joint: { x: a.x + l1 * Math.cos(th), y: a.y + l1 * Math.sin(th) }, end: { x: a.x + dx, y: a.y + dy } };
  },

  // The i-th number of the sequence named by `seed`, in [0, 1).
  random(seed, i) {
    const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
    return x - Math.floor(x);
  },

  // A list of keyframes, each `{ t, ...fields }`, with every field a key
  // leaves out carried forward from the key before it.
  keys(list) {
    const out = [];
    for (const k of list) out.push({ ...(out.length ? out[out.length - 1] : {}), ...k });
    return out;
  },

  // The keyframes' fields at second `t`, eased between the keys either side:
  // numbers and { x, y } points blend; anything else is the earlier key's.
  keyed(keys, t) {
    if (t <= keys[0].t) return { ...keys[0] };
    for (let i = 1; i < keys.length; i++) {
      if (t >= keys[i].t) continue;
      const a = keys[i - 1], b = keys[i], u = Motion.smooth((t - a.t) / (b.t - a.t));
      const out = { ...a };
      for (const k of Object.keys(a)) {
        const va = a[k], vb = b[k];
        if (typeof va === "number" && typeof vb === "number") out[k] = Motion.lerp(va, vb, u);
        else if (va && vb && typeof va === "object" && "x" in va && "x" in vb) out[k] = { x: Motion.lerp(va.x, vb.x, u), y: Motion.lerp(va.y, vb.y, u) };
      }
      return out;
    }
    return { ...keys[keys.length - 1] };
  },

  // Where the feet are for a body at `x` facing `facing`, a stride of
  // `stride` pixels, the swinging foot lifted `lift`. Each foot stands
  // planted while the body passes a stride over it (so it never slides,
  // whatever the speed, forwards or backwards), then swings a stride ahead.
  // The hips sit lowest with the feet apart.
  walkFeet(x, stride = 26, lift = 7, facing = 1) {
    const along = (x * facing) / (2 * stride);
    const feet = [0, 0.5].map((offset) => {
      const c = (((along + offset) % 1) + 1) % 1;
      if (c < 0.5) return { dx: stride / 2 - (c / 0.5) * stride, lift: 0 };
      const u = (c - 0.5) / 0.5;
      return { dx: -stride / 2 + Motion.smooth(u) * stride, lift: Math.sin(u * Math.PI) * lift };
    });
    const c0 = ((along % 1) + 1) % 1;
    return { feet, bob: -2.5 * Math.abs(Math.cos(c0 * 2 * Math.PI)) };
  },
};

export { Motion }; // v3
