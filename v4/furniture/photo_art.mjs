// The holiday photo's picture (furniture/photo.mjs): the family on a sunny beach under palm
// trees, the husband waving, the wife holding a beach drink with a little umbrella, and the
// dog, side by side (Steve 12-24: "husband, wife, and dog, but no cat"; "The wife should be
// holding some kind of beach-themed drink with an umbrella"). A cheerful flat picture, seen
// small: drawn in its own units (100 up its height, as many across as its shape gives), every
// point mapped into the wall's plane by the frame and projected through the camera.
//
//   paintPicture(ctx, cam, at, aspect, ink)   at(a, b) -> [x, y, z] the world point a across and
//                                             b up the picture (0 to 1); aspect its width over its
//                                             height; ink(hex) -> colour, the face's light

import { screenPoly, fillPoly } from "../draw/polygons.mjs";
import { COLOURS as HIS, WIFE as HERS } from "../draw/robot/build.mjs";
import { COLOURS as DOG } from "../draw/dog/figure.mjs";
import { SIZE as BODY } from "../world/robot_body.mjs";
import { PHYSIQUE } from "../actors/husband/lifting_body.mjs";
import { scaleOf } from "../world/robot_scale.mjs";

// The picture's units to the metre of the people in it: him about 60% of its height.
const PER_METRE = 29;
const SKY = "#6cc6ff", HAZE = "#bfeeff", SUN = "#ffe14d", SEA = "#12c2d0", SURF = "#b5f2f0", SAND = "#ffe2a0", WET = "#eccb85";
const TRUNK = "#9a6432", FROND = "#27b04a", FROND_LIGHT = "#5fd36a", NUT = "#5a3a1a", CLOUD = "#ffffff";
const INK = "#2b2b2b", PUPIL = "#1c2430", BULB = "#f2c230";

// A pen in the picture's units: shapes as polygons of world points in its plane.
function penFor(ctx, cam, at, width, ink) {
  const w = (x, y) => at(x / width, y / 100);
  const poly = (pts, fill, stroke) => { const sp = screenPoly(cam, pts.map(([x, y]) => w(x, y))); if (sp) fillPoly(ctx, sp, ink(fill), stroke); };
  const ellipse = (cx, cy, rx, ry, fill, stroke, n = 18) => poly(Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * 2 * Math.PI), cy + ry * Math.sin((i / n) * 2 * Math.PI)]), fill, stroke);
  const rect = (x0, y0, x1, y1, fill, stroke) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, stroke);
  const rounded = (x0, y0, x1, y1, r, fill, stroke) => {
    r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
    const pts = [];
    for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 0.5], [x0 + r, y0 + r, 1], [x1 - r, y0 + r, 1.5]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 8) * Math.PI; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    poly(pts, fill, stroke);
  };
  // A stroke from a to b, `thick` wide, as a quad.
  const line = ([ax, ay], [bx, by], thick, fill) => { const dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1, ox = (-dy / n) * thick / 2, oy = (dx / n) * thick / 2; poly([[ax + ox, ay + oy], [bx + ox, by + oy], [bx - ox, by - oy], [ax - ox, ay - oy]], fill); };
  return { poly, ellipse, rect, rounded, line };
}

// A palm tree rooted at [x, y], its trunk curving `lean` across as it rises `tall`.
function palm(P, x, y, tall, lean) {
  const at = (k) => [x + lean * k * k, y + tall * k];
  for (let i = 0; i < 6; i++) P.line(at(i / 6), at((i + 1) / 6), 2.6 - i * 0.2, TRUNK);
  const [tx, ty] = at(1);
  // Its fronds, arching out and down from the crown.
  for (const [a, len, c] of [[0.15, 16, FROND], [0.55, 14, FROND_LIGHT], [1.0, 12, FROND], [1.5, 13, FROND_LIGHT], [2.0, 14, FROND], [2.55, 15, FROND_LIGHT], [3.0, 16, FROND]]) {
    const dx = Math.cos(a), dy = Math.sin(a) * 0.6 + 0.2, mid = [tx + dx * len * 0.5, ty + dy * len * 0.5 + 2.5], tip = [tx + dx * len, ty + dy * len - 3];
    const nx = -dy * 2, ny = dx * 2;
    P.poly([[tx, ty], [mid[0] + nx, mid[1] + ny], tip, [mid[0] - nx * 0.4, mid[1] - ny * 0.4]], c);
  }
  P.ellipse(tx - 1.2, ty - 1.2, 1.3, 1.3, NUT); P.ellipse(tx + 1.0, ty - 1.6, 1.3, 1.3, NUT);
}

// A robot face on, after his figure (draw/robot/): feet at [x, y], his body's sizes S (his units)
// at `s` picture units each, in his colours, his left on the left as we see him; `wave` the arm
// on the left up, `drink` the hand on the right up holding one; `wife` her round head, glasses and smile.
function robot(P, x, y, S, s, look, { wave = false, drink = false, wife = false }) {
  const X = (u) => x + u * s, Y = (v) => y + v * s;
  const hip = S.thigh + S.shin, top = hip + S.torso, neck = top + S.neck, head = neck + S.headH, half = S.width / 2;
  // Legs and feet.
  for (const side of [-1, 1]) {
    const lx = side * (S.hipSpread + 1);
    P.rect(X(lx - 4.5), Y(S.footHeight), X(lx + 4.5), Y(hip), look.paint);
    P.rounded(X(lx - 6), Y(0), X(lx + 6), Y(S.footHeight + 1), 2 * s, look.trim);
  }
  // Arms: from the shoulder, hanging, waving, or holding up a drink.
  const shoulderY = top - 5, armW = 9;
  const arm = (side, elbow, hand) => { const sh = [X(side * (half + 3)), Y(shoulderY)]; P.line(sh, elbow, armW * s, look.paint); P.line(elbow, hand, armW * s, look.paint); P.ellipse(hand[0], hand[1], 4.5 * s, 4.5 * s, look.trim); };
  for (const side of [-1, 1]) {
    const reach = S.upper + S.fore;
    if (wave && side === -1) arm(side, [X(-(half + 3 + S.upper * 0.7)), Y(shoulderY + S.upper * 0.7)], [X(-(half + 3 + S.upper * 0.7 + S.fore * 0.25)), Y(shoulderY + S.upper * 0.7 + S.fore * 0.95)]);
    else if (drink && side === 1) {
      const elbow = [X(half + 6), Y(shoulderY - S.upper)], hand = [X(half + 6 + S.fore * 0.45), Y(shoulderY - S.upper + S.fore * 0.8)];
      arm(side, elbow, hand);
      glass(P, hand[0], hand[1] + 3.5 * s, s);
    } else arm(side, [X(side * (half + 5)), Y(shoulderY - S.upper)], [X(side * (half + 6)), Y(shoulderY - reach)]);
  }
  // The torso, its trim, its chest panel and its light.
  P.rounded(X(-half), Y(hip - 4), X(half), Y(top), 6 * s, look.paint);
  P.rect(X(-half + 3), Y(hip - 4), X(half - 3), Y(hip + 2), look.trim);
  P.rect(X(-11), Y(hip + 3), X(11), Y(top - Math.min(14, S.torso / 3)), "#fffaf0");
  P.ellipse(X(0), Y(wife ? top - 9 : hip + 12), 2.5 * s, 2.5 * s, "#5fc96a");
  // The neck, the head, the antenna.
  P.rect(X(-4), Y(top - 1), X(4), Y(neck + 1), look.trim);
  P.rounded(X(-S.headW / 2), Y(neck), X(S.headW / 2), Y(head), (wife ? 11 : 6) * s, look.paint);
  P.line([X(0), Y(head)], [X(wife ? -2 : 2), Y(head + 11)], 1.6 * s, look.trim);
  P.ellipse(X(wife ? -2 : 2), Y(head + 11), 3 * s, 3 * s, BULB);
  // Eyes (hers behind glasses), and her smile or his grin.
  const eyeY = neck + Math.min(15, S.headH * 0.62), eyeX = wife ? 7 : S.headW / 2 - 4;
  for (const side of [-1, 1]) {
    if (wife) P.ellipse(X(side * eyeX), Y(eyeY), 8 * s, 8 * s, "#e6f2f0", INK);
    P.ellipse(X(side * eyeX), Y(eyeY), S.eye * s, S.eye * s, "#ffffff", look.trim);
    P.ellipse(X(side * eyeX), Y(eyeY - 1), 3 * s, 3 * s, PUPIL);
  }
  const smile = Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (1.15 + 0.7 * (i / 8)); return [X(4.5 * Math.cos(t)), Y(neck + (wife ? 8 : 5) + 3 * Math.sin(t))]; });
  for (let i = 0; i < smile.length - 1; i++) P.line(smile[i], smile[i + 1], 1.3 * s, INK);
}

// A beach drink in a hand at [x, y]: a tall glass of something orange and pink, a straw, a slice
// on the rim, and a little paper umbrella.
function glass(P, x, y, s) {
  const k = s * 1.5, X = (u) => x + u * k, Y = (v) => y + v * k;
  P.poly([[X(-4), Y(0)], [X(4), Y(0)], [X(6), Y(16)], [X(-6), Y(16)]], "#eaf8ff", "rgba(0,0,0,0.3)");
  P.poly([[X(-3.4), Y(1)], [X(3.4), Y(1)], [X(4.4), Y(8)], [X(-4.4), Y(8)]], "#ff6f61");
  P.poly([[X(-4.4), Y(8)], [X(4.4), Y(8)], [X(5.3), Y(14)], [X(-5.3), Y(14)]], "#ffb347");
  P.ellipse(X(6), Y(15), 3 * k, 3 * k, "#ffd23f");
  P.line([X(-2), Y(10)], [X(-5), Y(24)], 1 * k, "#e83f6f");
  // The umbrella: its stick, and its canopy in stripes.
  P.line([X(2), Y(10)], [X(5), Y(25)], 0.8 * k, "#8a5a2e");
  const c = [X(5.6), Y(27)], r = 8 * k, cols = ["#e83f6f", "#ffd23f", "#2fb5e0", "#e83f6f", "#ffd23f", "#2fb5e0"];
  for (let i = 0; i < 6; i++) { const a0 = Math.PI * (i / 6), a1 = Math.PI * ((i + 1) / 6); P.poly([c, [c[0] + r * Math.cos(a0), c[1] - r * 0.15 + r * 0.55 * Math.sin(a0)], [c[0] + r * Math.cos(a1), c[1] - r * 0.15 + r * 0.55 * Math.sin(a1)]], cols[i]); }
}

// The dog side on, standing, his feet on y, facing his family (to the left); body `len` long.
function dog(P, x, y, len) {
  const k = len / 20, X = (u) => x + u * k, Y = (v) => y + v * k;
  // Tail up and wagging, far legs, body, near legs, head.
  P.line([X(9), Y(13)], [X(13), Y(20)], 2 * k, DOG.fur);
  for (const lx of [-6, 6]) P.rect(X(lx - 0.5), Y(0), X(lx + 1.8), Y(9), DOG.far);
  P.ellipse(X(0), Y(12), 10.5 * k, 5 * k, DOG.fur);
  P.ellipse(X(-5), Y(10.5), 4.5 * k, 3.5 * k, DOG.chest);
  for (const lx of [-8, 4]) P.rect(X(lx - 1.2), Y(0), X(lx + 1.2), Y(10), DOG.fur);
  P.ellipse(X(-11), Y(19), 4.6 * k, 4.3 * k, DOG.fur);
  P.ellipse(X(-15), Y(17.5), 3 * k, 2 * k, DOG.chest);
  P.ellipse(X(-17.6), Y(18.2), 1 * k, 0.9 * k, DOG.nose);
  P.ellipse(X(-14.5), Y(15.6), 1.2 * k, 1.6 * k, "#e8707a");
  P.ellipse(X(-8.6), Y(18.5), 2 * k, 4 * k, DOG.ear);
  P.ellipse(X(-12.4), Y(20.4), 1 * k, 1 * k, DOG.eye);
}

export function paintPicture(ctx, cam, at, aspect, ink) {
  const W = 100 * aspect, P = penFor(ctx, cam, at, W, ink);
  // The sky, the sun and a cloud; the sea, its surf, the wet sand and the beach.
  P.rect(0, 0, W, 100, SKY);
  P.rect(0, 46, W, 62, HAZE);
  P.ellipse(W * 0.66, 84, 8, 8, SUN);
  P.ellipse(W * 0.3, 86, 9, 3.5, CLOUD); P.ellipse(W * 0.36, 88, 6, 3.5, CLOUD);
  P.rect(0, 34, W, 47, SEA);
  P.rect(0, 33, W, 35.5, SURF);
  P.rect(0, 29, W, 33, WET);
  P.rect(0, 0, W, 29, SAND);
  palm(P, 6, 14, 70, 9);
  palm(P, W - 7, 22, 56, -8);
  // The family, all three in it, no cat; their sizes the world's, at PER_METRE.
  const m = PER_METRE / 100, him = scaleOf("husband") * m, her = scaleOf("wife") * m;
  robot(P, W * 0.3, 7, PHYSIQUE, him, HIS, { wave: true });
  robot(P, W * 0.52, 7, BODY, her, HERS, { drink: true, wife: true });
  dog(P, W * 0.8, 5, 0.75 * PER_METRE);
}
