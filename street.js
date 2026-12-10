// The street shots: the front of the house, the driveway, the truck, the
// lawn and the street, in perspective. The world is in metres: x along the
// street, z from the street toward the house (the house front at z = 13),
// y up. The camera (from CARD.shots) is a pinhole at (x, h, z) looking down
// the z axis; nearer things are bigger and lower on screen. Everything is
// drawn far to near, so nothing lands inside what it should be in front of.
//
// The robot and the tree are scene 1's side-on drawings (pixels, 100 to the
// metre), set into the picture on the plane at their depth.
"use strict";

const Street = {
  houseZ: 13,
  truck: { x0: 0, x1: 3.3, cab: 1.15, z0: 7.6, z1: 9.4 },
  bundleZ: 8.5,

  draw(ctx, s, cam, W, H) {
    const P = (x, y, z) => ({ x: W / 2 + (cam.f * (x - cam.x)) / (z - cam.z), y: cam.horizon + (cam.f * (cam.h - y)) / (z - cam.z) });
    const poly = (pts, fill, stroke) => {
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    };
    // Ground pieces are cut off just in front of the camera: anything
    // behind it isn't in the picture.
    const flat = (x0, x1, z0, z1, y, fill, stroke) => {
      const near = Math.max(z0, cam.z + 0.5);
      if (z1 > near) poly([P(x0, y, near), P(x1, y, near), P(x1, y, z1), P(x0, y, z1)], fill, stroke);
    };
    const front = (x0, x1, y0, y1, z, fill, stroke) => poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], fill, stroke);
    const side = (x, y0, y1, z0, z1, fill, stroke) => poly([P(x, y0, z0), P(x, y0, z1), P(x, y1, z1), P(x, y1, z0)], fill, stroke);

    // Sky, the snowy ground, trees far behind the house.
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(cam.horizon, 1));
    sky.addColorStop(0, "#9cc3e6"); sky.addColorStop(1, "#e3eef7");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, cam.horizon);
    ctx.fillStyle = "#f3f6f9"; ctx.fillRect(0, cam.horizon, W, H - cam.horizon);
    for (let i = 0; i < 14; i++) {
      const x = -10 + i * 3.2, b = P(x, 0, 40), top = P(x, 7 + 3 * Motion.random(51, i), 40);
      poly([{ x: b.x - (b.y - top.y) * 0.3, y: b.y }, { x: b.x + (b.y - top.y) * 0.3, y: b.y }, top], "#5f8a6a");
    }
    // The street, its centre line, the kerb and the pavement; the driveway
    // and the front path.
    flat(-40, 60, -9, -1, 0, "#9aa3ab");
    for (let x = -40; x < 60; x += 4) flat(x, x + 2, -5.1, -4.9, 0.001, "#f2e9c4");
    flat(-40, 60, -1, 1.2, 0.002, "#d7dde2");
    flat(-0.8, 4.4, 1.2, 12, 0.003, "#c9d0d6");
    flat(14.4, 15.6, 1.2, 13, 0.003, "#d2d8dd");

    // The garage and the house front, the roof's gable, windows, the door
    // with its wreath, bushes with snow on them.
    side(4.6, 0, 3, 12, 13, "#cbb98f", "#8c7650");
    front(-1, 4.6, 0, 3, 12, "#d9cbb2", "#8c7650");
    front(-0.6, 4.2, 0, 2.4, 11.99, "#efe6d4", "#8c7650");
    for (let y = 0.6; y < 2.4; y += 0.6) poly([P(-0.6, y, 11.98), P(4.2, y, 11.98)], "none", "#b8ab92");
    flat(-1.1, 4.7, 11.6, 13, 3.05, "#f7f9fb");
    front(4.6, 18, 0, 5.4, this.houseZ, "#e8d6b0", "#8c7650");
    poly([P(4.3, 5.4, this.houseZ), P(18.3, 5.4, this.houseZ), P(11.3, 8.6, this.houseZ)], "#7a4a2a");
    poly([P(4.3, 5.4, this.houseZ), P(18.3, 5.4, this.houseZ), P(18.0, 5.7, this.houseZ), P(11.3, 8.9, this.houseZ), P(4.6, 5.7, this.houseZ)], "#f7f9fb");
    poly([P(5.0, 5.5, this.houseZ), P(17.6, 5.5, this.houseZ), P(11.3, 8.4, this.houseZ)], "#7a4a2a");
    for (const [x0, y0] of [[6, 3.1], [9.8, 3.1], [13.6, 3.1], [6, 0.9], [9.8, 0.9]]) {
      front(x0, x0 + 1.6, y0, y0 + 1.3, this.houseZ - 0.01, "#9cc3e6", "#fffaf0");
      poly([P(x0 + 0.8, y0, this.houseZ - 0.02), P(x0 + 0.8, y0 + 1.3, this.houseZ - 0.02)], "none", "#fffaf0");
    }
    front(14.5, 15.5, 0, 2.1, this.houseZ - 0.01, "#7a3b2a", "#4a2418");
    const wreath = P(15, 1.75, this.houseZ - 0.02), r = (cam.f * 0.22) / (this.houseZ - cam.z);
    ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = Math.max(2, r * 0.6); ctx.beginPath(); ctx.arc(wreath.x, wreath.y, r, 0, 7); ctx.stroke();
    flat(14.2, 15.8, 12.4, 13, 0.18, "#cfc3ad", "#8c7650");
    for (const x of [6.2, 12.2, 17.2]) {
      const b = P(x, 0, 12.6), rad = (cam.f * 0.7) / (12.6 - cam.z);
      ctx.fillStyle = "#4f7a55"; ctx.beginPath(); ctx.ellipse(b.x, b.y - rad * 0.6, rad, rad * 0.7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#f7f9fb"; ctx.beginPath(); ctx.ellipse(b.x, b.y - rad * 1.1, rad * 0.8, rad * 0.3, 0, 0, 7); ctx.fill();
    }

    // Far to near: the truck's far parts, the bundle and him, the truck's
    // near side; he walks along that near side, so then he's drawn last.
    const T = this.truck;
    Street.truckFar(T, flat, front, side);
    // In the bed, the bundle lies above the side walls' tops, so from up
    // at the window we see it over the near wall.
    const nearSide = s.z < T.z0, inBed = s.story < CARD.scene1.pullOut;
    if (inBed) {
      Street.truckNear(ctx, T, P, flat, front, side, cam);
      Street.action(ctx, s, cam, W, H, false, "tree");
      Street.action(ctx, s, cam, W, H, false, "robot");
      return;
    }
    if (!nearSide) Street.action(ctx, s, cam, W, H, true);
    else Street.action(ctx, s, cam, W, H, false, "tree");
    Street.truckNear(ctx, T, P, flat, front, side, cam);
    if (nearSide) Street.action(ctx, s, cam, W, H, false, "robot");
  },

  truckFar(T, flat, front, side) {
    flat(T.x0 - 0.7, T.x1, T.z0, T.z1, 0.45, "#3a3a3a");
    // The bed: its floor and the inside of its far wall.
    flat(T.cab, T.x1, T.z0, T.z1, 0.55, "#7d241a");
    front(T.cab, T.x1, 0.55, 0.95, T.z1, "#962d22", "#7d1f16");
    // Cab: its top and its tailgate-side end (we look from that side and above).
    side(T.cab, 0.5, 1.9, T.z0, T.z1, "#b0352a", "#7d1f16");
    flat(T.x0, T.cab, T.z0, T.z1, 1.9, "#d04a3c", "#7d1f16");
    flat(T.x0 - 0.7, T.x0, T.z0, T.z1, 1.15, "#d04a3c", "#7d1f16");
  },

  truckNear(ctx, T, P, flat, front, side, cam) {
    // Near side of hood, cab and bed; the open tailgate; the wheels.
    front(T.x0 - 0.7, T.x0, 0.45, 1.15, T.z0, "#c0392b", "#7d1f16");
    front(T.x0, T.cab, 0.45, 1.9, T.z0, "#c0392b", "#7d1f16");
    front(T.x0 + 0.12, T.cab - 0.1, 1.2, 1.8, T.z0 - 0.01, "#bfe0f5");
    front(T.cab, T.x1, 0.45, 0.95, T.z0, "#c0392b", "#7d1f16");
    flat(T.cab, T.x1, T.z0, T.z0 + 0.12, 0.95, "#d04a3c");
    flat(T.x1, T.x1 + 0.45, T.z0, T.z1, 0.5, "#a83024", "#7d1f16");
    for (const x of [T.x0 + 0.1, T.x1 - 0.6]) {
      const c = P(x, 0.4, T.z0 - 0.02), r = (cam.f * 0.4) / (T.z0 - cam.z);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fill();
      ctx.fillStyle = "#aaa"; ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.42, 0, 7); ctx.fill();
    }
  },

  // The robot and the tree on the plane at their depth: scene 1's side-on
  // drawing, scaled for distance. `only` draws just one of them.
  action(ctx, s, cam, W, H, together, only) {
    const plane = (z) => {
      const k = cam.f / (z - cam.z), sc = k / 100;
      ctx.setTransform(sc, 0, 0, sc, W / 2 - k * cam.x, cam.horizon + k * cam.h - sc * GROUND);
    };
    const G = GROUND;
    ctx.save();
    const tree = () => {
      plane(Street.bundleZ);
      Tree.draw(ctx, s.base, s.tip, { floorAt: Scene1.floorAt, net: s.net, open: s.open });
    };
    if (together || only === "tree") {
      if (only !== "tree") { plane(s.z); Scene1.shadow(ctx, s.pose.x, 30); Robot.drawBack(ctx, s.pose, G); }
      tree();
    }
    if (together || only === "robot") {
      plane(s.z);
      if (only === "robot") { Scene1.shadow(ctx, s.pose.x, 30); Robot.drawBack(ctx, s.pose, G); }
      Robot.drawBody(ctx, s.pose, G);
      Robot.drawFront(ctx, s.pose, G);
      if (s.whistle) Scene1.notes(ctx, s.t, s.pose);
    }
    ctx.restore();
  },
};
