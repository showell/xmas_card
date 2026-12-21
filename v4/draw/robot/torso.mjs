// A robot's torso as a part for his figure (figure.mjs): a rounded box,
// and on whichever of its faces is turned to us, its features: his belt,
// chest panel and light (her apron and its heart), the back panel.
//
//   torsoPart(parts, P, S, T, torsoAt, look, normal, shows)   pushes { name: "torso", d, draw(ctx) }

export function torsoPart(parts, P, S, T, torsoAt, look, normal, shows) {
  const { depth, poly, dot, roundedBox } = P;
  const torsoMid = torsoAt(0, T.height / 2, 0);
  const halfD = S.torsoDepth / 2, halfW = S.width / 2, top = T.height;
  parts.push({ name: "torso", d: depth(torsoMid), draw: (ctx) => {
    roundedBox(ctx, torsoAt, halfD, top, halfW, 6);
    const front = normal(torsoAt, 1, 0, 0), back = normal(torsoAt, -1, 0, 0);
    if (shows(torsoAt, front, torsoAt(halfD, top / 2, 0))) {
      const f = halfD + 0.5;
      poly(ctx, [torsoAt(f, 0, -halfW + 3), torsoAt(f, 0, halfW - 3), torsoAt(f, 6, halfW - 3), torsoAt(f, 6, -halfW + 3)], look.trim);
      if (look.wife) {
        poly(ctx, [torsoAt(f, 7, -11), torsoAt(f, 7, 11), torsoAt(f, top - 14, 11), torsoAt(f, top - 14, -11)], "#fffaf0");
        dot(ctx, torsoAt(f + 0.3, top - 24, -2.6), 3, "#d63a2f"); dot(ctx, torsoAt(f + 0.3, top - 24, 2.6), 3, "#d63a2f");
        poly(ctx, [torsoAt(f + 0.3, top - 25, -5.4), torsoAt(f + 0.3, top - 25, 5.4), torsoAt(f + 0.3, top - 31, 0)], "#d63a2f");
      } else {
        poly(ctx, [torsoAt(f, top - 24, -8), torsoAt(f, top - 24, 8), torsoAt(f, top - 10, 8), torsoAt(f, top - 10, -8)], "#d9e4ee");
      }
      dot(ctx, torsoAt(f + 0.4, look.wife ? top - 34 : 18, 0), 2.5, "#5fc96a");
    }
    if (shows(torsoAt, back, torsoAt(-halfD, top / 2, 0))) {
      const f = -halfD - 0.5;
      poly(ctx, [torsoAt(f, top - 30, -9), torsoAt(f, top - 30, 9), torsoAt(f, top - 8, 9), torsoAt(f, top - 8, -9)], look.dark);
      for (let v = 0; v < 4; v++) poly(ctx, [torsoAt(f - 0.2, top - 26 + v * 5, -6), torsoAt(f - 0.2, top - 26 + v * 5, 6)], null, look.trim);
      poly(ctx, [torsoAt(f, 0, -halfW + 3), torsoAt(f, 0, halfW - 3), torsoAt(f, 6, halfW - 3), torsoAt(f, 6, -halfW + 3)], look.trim);
    }
  } });
}
