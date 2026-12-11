// Scene 1, the doorway: the tree comes home wrapped tight in netting, easy
// to carry. On the lawn he cuts it free and it springs open, knocking him
// into the snow. Then it won't go through the door, however he shoves. The
// penny drops: he wrestles the netting back on, the bundle slides in with
// ease, and he cuts it free again inside. `Scene1.at(t)` works out where
// everything is at second `t` from the move times in CARD.scene1;
// `Scene1.draw` paints it. World coordinates are pixels, the ground at
// GROUND; the camera pans along x.
"use strict";

const GROUND = 470;

const Scene1 = {
  truck: { x: 20, cab: 110, tailgate: 330, bedFloor: GROUND - 50, bedTop: GROUND - 82 },
  door: { x: 1900, top: GROUND - 118, wall: 16 },
  houseEnd: 2510,
  holdY: GROUND - 92, // the trunk's height while he pushes it
  jam: 1885, // where the base is when the open tree sticks: its wide tiers right at the wall round the door
  grip: 88, // how far up the bundle from its base he shoulders it, its balance point
  rebagSproing: 3.2, // seconds into the re-bag when the branches burst out of the netting

  // Where the tree rests: the truck's bed over the bed, the ground elsewhere.
  floorAt(x) {
    const T = Scene1.truck;
    return x > T.cab && x < T.tailgate ? T.bedFloor : GROUND;
  },

  // The branches springing open from the netting, `u` seconds after the cut:
  // they overshoot and wobble before they settle.
  spring(u) {
    return 1 - (1 - Tree.wrapped) * Math.exp(-7 * u) * Math.cos(16 * u);
  },
  // How high the trunk sits off the ground with the tree lying down, its
  // branches `open` wide.
  lyingY(open) {
    return GROUND - Motion.lerp(20, 58, Motion.clamp((open - Tree.wrapped) / (1 - Tree.wrapped), 0, 1.15));
  },

  // Where everything is at second `t`, with the jumps at the move
  // boundaries smoothed away. Each move is written on its own (`moment`), so
  // where one move ends and the next begins there can be a jump: a foot in a
  // new place, a hand that switches from hanging to holding. For BLEND
  // seconds after each boundary, the jump is added back and faded out, so
  // nothing pops and the motion carries on at its own pace; a foot that has
  // to shift steps (lifts) rather than sliding.
  at(t) {
    const K = CARD.scene1, BLEND = 0.3, G = GROUND, L = Motion.lerp;
    const cur = Scene1.moment(t);
    let b = null;
    for (const k of Object.values(K)) if (k > 0 && t >= k && t < k + BLEND && (b === null || k > b)) b = k;
    if (b === null) return cur;
    const before = Scene1.moment(b - 1e-4), after = Scene1.moment(b);
    const P = before.pose, A = after.pose, C = cur.pose;
    if (P.facing !== A.facing) return cur;
    const fade = 1 - Motion.smooth((t - b) / BLEND);
    const step = Math.sin(fade * Math.PI);
    const hands = [0, 1].map((i) => {
      const p = Robot.handAt(P, G, i), a = Robot.handAt(A, G, i), c = Robot.handAt(C, G, i);
      return { x: c.x + (p.x - a.x) * fade, y: c.y + (p.y - a.y) * fade };
    });
    for (const f of ["x", "hip", "lean", "tilt", "headTilt"]) C[f] = (C[f] || 0) + ((P[f] || 0) - (A[f] || 0)) * fade;
    C.feet = C.feet.map((f, i) => {
      const jump = P.feet[i].dx - A.feet[i].dx;
      return { dx: f.dx + jump * fade, lift: f.lift + (P.feet[i].lift - A.feet[i].lift) * fade + (Math.abs(jump) > 3 ? step * Math.min(8, Math.abs(jump) / 3) : 0) };
    });
    C.hands = hands;
    const shift = (c, p, a) => ({ x: c.x + (p.x - a.x) * fade, y: c.y + (p.y - a.y) * fade });
    cur.base = shift(cur.base, before.base, after.base);
    cur.tip = shift(cur.tip, before.tip, after.tip);
    cur.cam = cur.cam + (before.cam - after.cam) * fade;
    return cur;
  },

  moment(t) {
    const K = CARD.scene1, M = Motion, G = GROUND;
    const pose = { x: 60, facing: 1, turn: 1, hip: 52, lean: 0, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }],
      hands: [null, null], tilt: 0, steam: 0, mood: "calm", time: t };
    const s = { t, pose, base: { x: 125, y: G - 70 }, level: true, net: 1, open: 1, heap: null, netInHand: false, whistle: false, stars: false, snip: false, twitch: 0, springs: [] };
    const walking = (x, stride = 24, lift = 6) => { const w = M.walkFeet(x, stride, lift, pose.facing); pose.feet = w.feet; pose.hip += w.bob; };
    const p = (a, b) => M.progress(t, a, b);
    const both = (h) => { pose.hands = [{ x: h.x + 4, y: h.y - 4 }, h]; };
    // Hands moving from hanging at his sides to `target`, `w` of the way.
    const reachFor = (target, w) => {
      if (w <= 0) return;
      const e = M.smooth(Math.min(1, w));
      const rest = [0, 1].map((i) => Robot.handAt({ ...pose, hands: [null, null] }, G, i));
      pose.hands = rest.map((r, i) => ({ x: M.lerp(r.x, target.x + (i ? 0 : 4), e), y: M.lerp(r.y, target.y - (i ? 0 : 4), e) }));
    };
    const heapAt = { x: 1012 + 96, y: G - 3 };
    if (t >= K.spring) { s.heap = heapAt; s.springs.push({ t: K.spring, x: 1012 + 98 }); }
    if (t >= K.fetch + 0.45) s.heap = null;

    if (t < K.walk) {
      // Just out of the cab.
    } else if (t < K.turn) {
      pose.x = M.lerp(60, 360, M.smooth(p(K.walk, K.turn))); walking(pose.x);
      pose.armSwing = Math.sin((pose.x / 24) * Math.PI);
    } else if (t < K.reach) {
      const u = p(K.turn, K.reach);
      pose.x = 360; pose.facing = u < 0.5 ? 1 : -1; pose.turn = Math.abs(Math.cos(Math.PI * u));
    } else if (t < K.pullOut) {
      // Leaning in to take the bundle by its tip end.
      const u = M.smooth(p(K.reach, K.pullOut));
      pose.x = 360; pose.facing = -1; pose.hip = M.lerp(52, 46, u); pose.lean = M.lerp(0, 0.3, u);
      reachFor({ x: 305, y: G - 68 }, p(K.reach, K.pullOut) * 1.4);
    } else if (t < K.hoist) {
      // Sliding it out of the bed, walking backwards: it's light, wrapped.
      pose.facing = -1; pose.x = M.lerp(360, 560, M.smooth(p(K.pullOut, K.hoist))); walking(pose.x, 20, 5);
      pose.lean = -0.05;
      s.base = { x: pose.x - 45 - 180, y: G - 70 };
      both({ x: pose.x - 45, y: G - 68 });
    } else if (t < K.turnRight) {
      // Hands slide to its middle and up it goes onto his shoulder: first a
      // dip at the knees (the wind-up), then the lift, which overshoots a
      // little and settles as he steps in under it.
      const u = p(K.hoist, K.turnRight);
      const dip = M.smooth(Math.min(1, u / 0.35)), r = Math.max(0, (u - 0.35) / 0.65);
      const rise = 1 - Math.pow(1 - r, 3) + 0.1 * Math.sin(Math.PI * r);
      pose.facing = -1; pose.x = M.lerp(560, 520, M.smooth(r));
      pose.hip = 52 - 10 * Math.max(0, dip - Math.min(1, rise * 1.3)); pose.lean = 0.15 * dip * (1 - r);
      walking(pose.x, 20, 5);
      s.base = { x: M.lerp(335, 520 - Scene1.grip, M.smooth(r)), y: M.lerp(G - 70, G - 104, rise) };
      both({ x: s.base.x + Scene1.grip, y: s.base.y + 7 });
    } else if (t < K.carry) {
      const u = p(K.turnRight, K.carry);
      pose.x = 520; pose.facing = u < 0.5 ? -1 : 1; pose.turn = Math.abs(Math.cos(Math.PI * u));
      s.base = { x: 520 - Scene1.grip, y: G - 104 };
      both({ x: 520, y: G - 97 });
    } else if (t < K.setDown) {
      // Off across the lawn, bouncing, whistling.
      pose.x = M.lerp(520, 1100, M.smooth(p(K.carry, K.setDown))); walking(pose.x, 26, 9);
      s.base = { x: pose.x - Scene1.grip, y: G - 104 + pose.feet[0].lift * 0.5 };
      pose.hands = [null, { x: pose.x + 4, y: s.base.y + 7 }]; pose.armSwing = Math.sin((pose.x / 26) * Math.PI);
      // He sees the dog trotting up: the whistling stops, a smile.
      const sees = t > K.setDown - 0.9;
      s.whistle = !sees; pose.smile = sees;
      if (sees && t < K.setDown - 0.4) s.say = { text: "!", x: pose.x + 20, y: G - 165 };
    } else if (t < K.greet) {
      // Down onto the lawn.
      const u = M.smooth(p(K.setDown, K.greet));
      pose.x = 1100; pose.hip = M.lerp(52, 38, u); pose.lean = M.lerp(0, 0.35, u);
      pose.feet = [{ dx: -14, lift: 0 }, { dx: 10, lift: 0 }];
      s.base = { x: 1012, y: M.lerp(G - 104, Scene1.lyingY(Tree.wrapped), u) };
      both({ x: s.base.x + Scene1.grip, y: s.base.y + 6 });
      pose.smile = true;
    } else if (t < K.snip) {
      Scene1.greet(t, pose, s);
    } else if (t < K.spring) {
      Scene1.unwrap(t, pose, s);
    } else if (t < K.toDoor) {
      // The tree bursts open and bowls him over: up in the air, then sitting
      // in the snow, seeing stars, then back on his feet.
      s.net = 0; s.open = Scene1.spring(t - K.spring);
      s.base = { x: 1012, y: Scene1.lyingY(s.open) };
      pose.facing = -1;
      const fall = M.smooth(p(K.spring, K.sit)), up = M.smooth(p(K.getUp, K.toDoor));
      // Bowled back a metre into the snow.
      pose.x = M.lerp(1100, 1200, M.easeOut(p(K.spring, K.sit)));
      if (t > K.sit - 0.1 && t < K.sit + 0.6) s.springs.push({ t: K.sit - 0.1, x: 1215 });
      pose.hip = M.lerp(M.lerp(38, 12, fall), 52, up); pose.lean = M.lerp(M.lerp(0.35, -0.3, fall), 0, up) + (t > K.getUp ? 0.5 * Math.sin(up * Math.PI) : 0);
      // Thrown off his feet, then legs drawn back under him to stand.
      const air = Math.sin(Math.PI * Math.min(1, p(K.spring, K.sit) / 0.7)) * 12, tuck = Math.sin(up * Math.PI) * 10;
      pose.feet = [{ dx: M.lerp(M.lerp(-14, 26, fall), -7, up), lift: air + tuck }, { dx: M.lerp(M.lerp(10, 36, fall), 7, up), lift: air + tuck * 0.6 }];
      // A real arc through the air on the way back.
      const arc = Math.sin(Math.PI * M.clamp(p(K.spring, K.sit), 0, 1)) * 28;
      pose.hip += arc; pose.feet = pose.feet.map((f) => ({ dx: f.dx, lift: f.lift + arc }));
      pose.hands = t < K.sit ? [{ local: true, x: 4, y: -150 }, { local: true, x: 14, y: -150 }] : t < K.getUp ? [{ local: true, x: -22, y: -6 }, { local: true, x: -18, y: -6 }] : [null, null];
      s.stars = t > K.sit && t < K.getUp + 0.2;
      // Still beyond the bundle until he lands.
      s.robotBehind = t < K.sit;
      // Sitting in the snow, he looks up at the huge tree, slowly.
      if (t > K.sit + 0.6 && t < K.toDoor) pose.headTilt = -0.35 * Motion.smooth(Math.min(1, (t - K.sit - 0.6) / 0.5)) * (1 - Motion.smooth(p(K.getUp + 0.3, K.toDoor)));
    } else if (t < K.doorBack) {
      // The front door is shut. Straight over to it at a run, a hand out,
      // and a shove that swings it wide open; he leaves it open.
      s.net = 0; s.open = Scene1.spring(t - K.spring);
      s.base = { x: 1012, y: Scene1.lyingY(s.open) };
      const arrive = K.openDoor - 0.35, k = M.clamp((t - K.toDoor) / 0.25, 0, 1);
      pose.facing = k < 0.5 ? -1 : 1; pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * k)));
      const push = M.smooth(p(K.openDoor, K.openDoor + 0.45));
      // A steady run, easing only a little at its ends.
      const run = (u) => M.lerp(u, M.smooth(u), 0.3);
      pose.x = M.lerp(1200, 1840, run(p(K.toDoor + 0.1, arrive))) + 14 * push; walking(pose.x, 34, 10);
      pose.lean = t < arrive ? 0.15 : 0.15 * push;
      const reach = M.smooth(p(arrive - 0.15, K.openDoor)) * (1 - M.smooth(p(K.openDoor + 0.45, K.doorBack - 0.05)));
      if (reach > 0) pose.hands = [null, { local: true, x: M.lerp(-6, 42, reach), y: M.lerp(-48, -100, reach) }];
    } else if (t < K.push) {
      // Back for the tree, hurrying, round to its trunk end and up with it.
      s.net = 0; s.open = Scene1.spring(t - K.spring);
      const u = p(K.doorBack, K.push);
      // Round from the door to face back across the lawn, then at the
      // trunk end round again to face the house.
      const k = M.clamp((t - K.doorBack) / 0.25, 0, 1);
      pose.facing = u >= 0.85 ? 1 : k < 0.5 ? 1 : -1;
      pose.turn = Math.max(0.45, Math.min(Math.abs(Math.cos(Math.PI * k)), Math.abs(Math.cos(Math.PI * M.clamp((u - 0.75) / 0.2, 0, 1)))));
      pose.x = M.lerp(1854, 972, M.lerp(Math.min(1, u / 0.8), M.smooth(Math.min(1, u / 0.8)), 0.3)); walking(pose.x, 34, 10);
      const lift = M.smooth(p(K.push - 0.25, K.push));
      s.base = { x: 1012, y: M.lerp(Scene1.lyingY(s.open), Scene1.holdY, lift) };
      s.level = 1 - 0.25 * lift;
      reachFor({ x: 1000, y: s.base.y }, (u - 0.85) / 0.1);
    } else if (t < K.bounce) {
      // Held nearly level, the whole tree shows: branches both sides.
      s.net = 0; s.open = 1; s.level = 0.75;
      Scene1.doorway(t, pose, walking, s);
      both({ x: s.base.x - 12, y: s.base.y });
    } else if (t < K.realize) {
      // The branches fling it back at him: it drops, and he goes over flat
      // on his back in the snow, well clear of it: stars, held. Then he sits
      // up, and gets to his feet.
      s.net = 0; s.open = 1; s.level = false;
      const u = p(K.bounce, K.bounce + 0.6);
      s.base = { x: M.lerp(1886, 1680, M.easeOut(u)), y: M.lerp(Scene1.holdY, Scene1.lyingY(1), M.easeIn(u)) };
      const fly = M.easeOut(p(K.bounce, K.bounce + 0.45));
      const sit = M.smooth(p(K.realize - 0.8, K.realize - 0.4)), stand = M.smooth(p(K.realize - 0.4, K.realize));
      pose.x = M.lerp(1842, 1500, fly); pose.mood = "cross"; pose.steam = 0.6 * (1 - stand);
      // Flat on his back, then up to sitting, then standing.
      pose.tilt = M.lerp(M.lerp((-Math.PI / 2) * M.easeIn(Math.min(1, fly * 1.2)), -0.15, sit), 0, stand);
      pose.hip = M.lerp(M.lerp(M.lerp(52, 30, Math.min(1, fly * 1.5)), 14, sit), 52, stand);
      const lift = Math.sin(Math.PI * Math.min(1, fly)) * 10 + Math.sin(stand * Math.PI) * 8;
      pose.feet = [{ dx: M.lerp(M.lerp(-7, 18, fly), -7, stand), lift }, { dx: M.lerp(M.lerp(7, 30, fly), 7, stand), lift }];
      pose.lean = 0.5 * Math.sin(stand * Math.PI);
      pose.hands = [{ local: true, x: M.lerp(M.lerp(-10, -22, sit), 0, stand), y: M.lerp(M.lerp(-150, -6, sit), -pose.hip + 6, stand) }, { local: true, x: M.lerp(M.lerp(4, -18, sit), 6, stand), y: M.lerp(M.lerp(-150, -6, sit), -pose.hip + 6, stand) }];
      s.stars = t > K.bounce + 0.45 && t < K.realize - 0.6;
      if (t > K.bounce + 0.4 && t < K.bounce + 0.9) s.springs.push({ t: K.bounce + 0.4, x: 1460 });
    } else if (t < K.fetch) {
      // The penny drops, slowly, over cuts. He turns to the netting on the
      // lawn (an insert of it), to the stuck tree, to the netting again; the
      // idea (a bubble: the open tree bumping the door frame, the wrapped
      // bundle sliding through); "aha!"; then a slow hand over his face,
      // head sinking, antenna drooping, held.
      s.net = 0; s.open = 1; s.level = false; s.base = { x: 1680, y: Scene1.lyingY(1) };
      pose.x = 1500;
      const r = t - K.realize;
      s.look = r < 1.9 ? "heap" : "tree";
      pose.headTilt = s.look === "heap" ? 0.3 * M.smooth(Math.min(1, r / 0.4)) : -0.1;
      if (r > 3.0 && r < 6.0) { s.idea = (r - 3.0) / 3.0; pose.headTilt = -0.3; }
      if (r > 6.0 && r < 6.8) { pose.bang = "aha!"; pose.mood = "aha"; pose.headTilt = -0.15; }
      if (r > 6.8) {
        // Palm flat over his eye, and his head drops into it.
        const u = M.smooth(p(K.realize + 6.8, K.realize + 7.2));
        pose.hands = [null, { local: true, x: M.lerp(6, 18, u), y: -pose.hip + M.lerp(8, -57, u) }];
        pose.headTilt = 0.6 * u; pose.palm = u > 0.5; pose.hip = 52 - 4 * u; pose.lean = 0.12 * u;
        pose.mood = "glum"; pose.droop = u;
      }
    } else if (t < K.rebag) {
      // Back for the netting, in two shots: scooping it up off the lawn,
      // then coming back to the tree with it.
      s.net = 0; s.open = 1; s.level = false; s.base = { x: 1680, y: Scene1.lyingY(1) };
      if (t < K.fetch + 0.8) {
        const u = M.smooth(p(K.fetch, K.fetch + 0.25));
        pose.facing = -1; pose.x = 1125; walking(pose.x, 30, 8); pose.hip = M.lerp(36, 36, u); pose.lean = 0.6; pose.mood = "cross";
        if (t < K.fetch + 0.45) reachFor({ x: heapAt.x, y: G - 8 }, 1);
        else { s.netInHand = true; const w = M.smooth(p(K.fetch + 0.45, K.fetch + 0.8)); pose.hip = M.lerp(36, 52, w); pose.lean = M.lerp(0.6, 0, w); pose.hands = [null, { local: true, x: M.lerp(30, 24, w), y: M.lerp(-20, -64, w) }]; }
      } else {
        pose.facing = 1; pose.x = M.lerp(1580, 1750, M.smooth(p(K.fetch + 0.8, K.rebag))); walking(pose.x, 32, 9); pose.mood = "cross";
        // Narrowing as he turns to the tree at the end.
        pose.turn = Math.max(0.45, Math.min(1, (K.rebag - t) / 0.3));
        // He arrives at a dash: a puff of snow kicked up behind him.
        s.springs.push({ t: K.fetch + 0.8, x: 1500 });
        s.netInHand = true; pose.hands = [null, { local: true, x: 24, y: -64 }];
      }
    } else if (t < K.wriggle) {
      // Re-bagging. Beside the tree he hugs its branches in and works the
      // netting up it: the tree narrows, the netting crawls two-thirds up.
      // Almost: a thumbs-up to us with a smile, and a beat of stillness.
      // SPROING: the branches burst out past full width, shoving him back a
      // stumble; the netting flies off the tree on an arc and drops over
      // HIM, cinched tight. Bagged like the tree was: two stiff hops, and he
      // tips over like a log; one eye blinks through the mesh. (The cut
      // holds on that.) Then he wriggles out and the long squeeze gets it on.
      const r = t - K.rebag, R = Scene1.rebagSproing, F = R + 0.1;
      s.level = false;
      let c, open = 1;
      if (r < 2.0) { const u = M.smooth(r / 2.0); c = 0.66 * u; open = M.lerp(1, 0.72, u); }
      else if (r < R) { c = 0.66; open = 0.72; }
      else if (r < F) { c = 0.66; open = M.lerp(0.72, 1.15, (r - R) / 0.25); }
      else if (r < 7.2) { const v = r - R; c = 0; open = v < 0.25 ? M.lerp(0.72, 1.15, v / 0.25) : 1 + 0.15 * Math.exp(-(v - 0.25) * 8) * Math.cos((v - 0.25) * 18); }
      else { c = M.smooth(p(K.rebag + 7.6, K.slide - 0.2)); }
      s.net = c; s.open = open;
      s.base = { x: 1680, y: M.lerp(Scene1.lyingY(1), Scene1.lyingY(Tree.wrapped), c) };
      const front = s.base.x + c * Tree.length * 0.97, hugX = Math.min(Math.max(s.base.x + 0.66 * Tree.length * 0.97, s.base.x + 40), 1840);
      pose.facing = -1; pose.turn = Math.max(0.45, Math.min(1, r / 0.3));
      pose.x = Math.min(Math.max(front, s.base.x + 40), 1840) + 30; walking(pose.x, 22, 6);
      const hug = () => { pose.hip = 44; pose.lean = 0.3; pose.hands = [{ x: pose.x - 28, y: s.base.y - 46 }, { x: pose.x - 34, y: s.base.y + 6 }]; };
      if (r < R) {
        hug(); pose.mood = "strain"; pose.steam = M.clamp(r / 1.5, 0, 1) * 0.6;
        if (r < 0.6) { s.netInHand = true; s.netShrink = 1 - r / 0.6; }
        if (r > 2.0) {
          // Almost! Up a little, a smile, and a thumbs-up to us; then still.
          const w = M.smooth(M.clamp((r - 2.0) / 0.25, 0, 1));
          pose.mood = "calm"; pose.steam = 0; pose.smile = true; pose.lean = M.lerp(0.3, 0.1, w); pose.hip = M.lerp(44, 50, w);
          // His arm out to the side, toward us, thumb up, face clear.
          pose.hands[1] = { local: true, x: M.lerp(-6, -34, w), y: M.lerp(-30, -pose.hip - 46, w) }; pose.thumb = w > 0.6;
        }
      } else if (r < 7.2) {
        const v = r - R;
        // The burst throws him back through the air in an arc, tilted back,
        // and he lands in two staggering steps, clear of the tree.
        const fly = M.clamp(v / 0.5, 0, 1), stag = M.smooth(M.clamp((v - 0.5) / 0.35, 0, 1));
        pose.x = hugX + 30 - 230 * M.easeOut(fly) - 70 * stag;
        s.springs.push({ t: K.rebag + R, x: hugX });
        if (v < 0.5) {
          const air = Math.sin(Math.PI * fly) * 70;
          pose.hip += air; pose.feet = pose.feet.map((f) => ({ dx: f.dx, lift: f.lift + air })); pose.tilt = -0.4 * Math.sin(Math.PI * fly);
        } else if (v < 0.85) walking(pose.x, 26, 8);
        if (v < 0.6) s.say = { text: "SPROING!", x: s.base.x + 60, y: G - 160, big: true };
        // The netting's flight from the tree to him, then bagged.
        s.bagged = M.clamp((r - F) / 0.35, 0, 1);
        s.bagFrom = { top: { x: s.base.x + 0.33 * Tree.length, y: G - 90 }, bot: { x: s.base.x + 0.1 * Tree.length, y: G - 20 } };
        pose.hands = [{ local: true, x: -6, y: -pose.hip + 12 }, { local: true, x: 8, y: -pose.hip + 12 }];
        pose.mood = v > 0.8 ? "glum" : "puzzled";
        // Two stiff hops (a squash on each landing), then over like a log:
        // a thump, a puff of snow, a small bounce, and stillness.
        if (v > 0.85) pose.feet = pose.feet.map((f) => ({ dx: f.dx * 0.3, lift: f.lift }));
        for (const h0 of [0.95, 1.45]) {
          const q = (v - h0) / 0.3, hop = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0, squash = q >= 1 && q < 1.4 ? Math.sin(Math.PI * (q - 1) / 0.4) : 0;
          pose.hip += 28 * hop - 8 * squash; pose.feet = pose.feet.map((f) => ({ dx: f.dx, lift: f.lift + 28 * hop }));
        }
        const fall = M.easeIn(M.clamp((v - 2.0) / 0.4, 0, 1)), bounce = v > 2.4 && v < 2.65 ? Math.sin(Math.PI * (v - 2.4) / 0.25) : 0;
        pose.tilt = (-Math.PI / 2) * fall + 0.12 * bounce;
        if (v > 2.4 && v < 3.0) s.springs.push({ t: K.rebag + R + 2.4, x: pose.x + 40 });
        // He blinks, even while the cut holds on him: by the clock.
        pose.blink = v > 2.9 && (pose.time % 1.3) < 0.25;
      }
    } else if (t < K.tipFirst) {
      // Wriggling free: a beat lying there, a blink; he inches along like a
      // caterpillar, the bag slips off and drops in a heap; he sits up,
      // gets to his feet, fuming, and turns to glare at the tree.
      const r = t - K.wriggle, x0 = 1534.8;
      s.net = 0; s.open = 1; s.level = false; s.base = { x: 1680, y: Scene1.lyingY(1) };
      pose.facing = -1; pose.mood = r < 1.2 ? "glum" : "cross";
      const inch = r > 0.4 && r < 1.2 ? Math.max(0, Math.sin((r - 0.4) * 4 * Math.PI)) : 0;
      const sit = M.smooth(p(K.wriggle + 1.2, K.wriggle + 1.55)), stand = M.smooth(p(K.wriggle + 1.55, K.wriggle + 1.95));
      pose.x = x0 - 12 * M.clamp((r - 0.4) / 0.8, 0, 1);
      pose.tilt = M.lerp(M.lerp(-Math.PI / 2 + 0.06 * inch, -0.15, sit), 0, stand);
      pose.hip = M.lerp(M.lerp(52 - 10 * inch, 14, sit), 52, stand);
      const lift = Math.sin(stand * Math.PI) * 8;
      pose.feet = [{ dx: M.lerp(-7 + 6 * inch, -7, stand), lift }, { dx: M.lerp(7 + 6 * inch, 7, stand), lift }];
      pose.lean = 0.5 * Math.sin(stand * Math.PI);
      pose.hands = r < 1.2 ? [{ local: true, x: -6, y: -pose.hip + 12 }, { local: true, x: 8, y: -pose.hip + 12 }]
        : [{ local: true, x: M.lerp(-22, 0, stand), y: M.lerp(-6, -pose.hip + 6, stand) }, { local: true, x: M.lerp(-18, 6, stand), y: M.lerp(-6, -pose.hip + 6, stand) }];
      pose.blink = r < 0.4 && r > 0.15;
      // The bag rides up as he inches, then it's off: a heap by his feet.
      if (r < 1.05) { s.bagged = 1; s.bagSlip = M.clamp((r - 0.4) / 0.65, 0, 1); }
      else s.heap = { x: 1600, y: G - 3 };
      if (r > 1.3) pose.steam = 0.8;
      // He turns round to the tree, narrowing through the turn.
      if (r > 1.95) { const u = p(K.wriggle + 1.95, K.wriggle + 2.2); pose.facing = u < 0.5 ? -1 : 1; pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * u))); }
    } else if (t < K.slide) {
      // The smart way: from the TIP this time. The netting slides down the
      // tree toward the trunk and the branches fold back flat as it goes.
      // A knot at the trunk; he dusts his hands; a suspicious glance: it holds.
      const r = t - K.tipFirst;
      s.level = false; s.net = 0; s.open = 1;
      const cover = M.smooth(p(K.tipFirst + 1.2, K.tipFirst + 2.6));
      s.netTip = cover;
      s.base = { x: 1680, y: M.lerp(Scene1.lyingY(1), Scene1.lyingY(Tree.wrapped), cover) };
      const front = s.base.x + Tree.length * (1 - cover);
      pose.mood = "cross"; pose.steam = Math.max(0, 0.6 - r);
      if (r < 0.35) {
        // Scoop up the heap.
        pose.facing = 1; pose.x = 1534.8; const u = M.smooth(r / 0.35);
        pose.hip = M.lerp(52, 40, Math.sin(u * Math.PI)); pose.lean = 0.6 * Math.sin(u * Math.PI);
        reachFor({ x: 1600, y: G - 8 }, Math.min(1, r / 0.15));
        if (r < 0.2) s.heap = { x: 1600, y: G - 3 }; else s.netInHand = true;
      } else if (r < 1.2) {
        // Round to the tip, the netting in hand.
        pose.x = M.lerp(1534.8, 1905, M.smooth(p(K.tipFirst + 0.35, K.tipFirst + 1.05))); walking(pose.x, 30, 8);
        const u = p(K.tipFirst + 1.0, K.tipFirst + 1.2);
        pose.facing = u < 0.5 ? 1 : -1; pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * u)));
        s.netInHand = true; pose.hands = [null, { local: true, x: 24, y: -64 }];
      } else if (r < 2.6) {
        // Hands on the netting's front, working it down toward the trunk.
        pose.facing = -1; pose.mood = "calm"; pose.steam = 0;
        pose.x = Math.max(1700, front + 28); walking(pose.x, 22, 5);
        pose.hip = 46; pose.lean = 0.3;
        pose.hands = [{ x: front + 4, y: s.base.y - 22 }, { x: front, y: s.base.y + 6 }];
      } else {
        pose.facing = -1; pose.x = 1708; pose.hip = 46; pose.lean = 0.25; pose.mood = "calm"; pose.steam = 0;
        if (r < 3.0) {
          // The knot.
          pose.hands = [{ x: 1684 + Math.sin(t * 40) * 3, y: s.base.y - 6 }, { x: 1680, y: s.base.y + 2 + Math.sin(t * 36) * 3 }];
        } else if (r < 3.3) {
          // Dusting his hands.
          const u = M.smooth(p(K.tipFirst + 3.0, K.tipFirst + 3.1));
          pose.hip = M.lerp(46, 52, u); pose.lean = M.lerp(0.25, 0, u);
          const k = Math.sin(t * 50) * 5;
          pose.hands = [{ local: true, x: 16 + k, y: -pose.hip + 4 }, { local: true, x: 18 - k, y: -pose.hip + 2 }];
          pose.smile = true;
        } else {
          // A suspicious look at it, sideways.
          pose.hip = 52; pose.lean = 0; pose.mood = "puzzled"; pose.headTilt = 0.25;
        }
      }
    } else {
      // In it slides, easy as you like; he ducks under the lintel after it,
      // and the door swings shut behind him.
      s.net = 1; s.level = false;
      const u = p(K.slide, K.end);
      if (u < 0.2) {
        pose.facing = u < 0.1 ? -1 : 1; pose.turn = Math.max(0.45, Math.abs(Math.cos(Math.PI * M.clamp(u / 0.1, 0, 1)))); pose.x = M.lerp(1708, 1640, M.smooth(Math.min(1, u / 0.1))); walking(pose.x, 28, 6);
        s.base = { x: 1680, y: M.lerp(Scene1.lyingY(Tree.wrapped), Scene1.holdY, M.smooth(M.clamp((u - 0.1) / 0.1, 0, 1))) };
        if (u > 0.1) both({ x: 1668, y: s.base.y });
      } else {
        // In to just past the doorway; there, arms full, a quick backward
        // kick of his heel shuts the door behind him (CARD.indoors.doorShut
        // is the moment it lands); then on down the hall.
        const shut = CARD.indoors.doorShut, t0 = K.slide + 0.2 * (K.end - K.slide), stop = shut - 0.3, STOP = 1972;
        // (He stays there behind the shut door; indoors takes him on.)
        const bx = M.lerp(1680, STOP, M.smooth(p(t0, stop)));
        s.base = { x: bx, y: Scene1.holdY };
        pose.x = s.base.x - 40;
        walking(pose.x);
        const duck = Math.exp(-Math.pow((pose.x + 15 - Scene1.door.x) / 40, 2));
        pose.lean = 0.1 + 0.55 * duck; pose.hip -= 6 * duck;
        if (t >= stop) {
          // Feet settle under him; then the kick: the near heel swings back
          // and up to the door, and down.
          const w = M.smooth(p(stop, shut - 0.2)), k = Math.max(0, Math.sin(Math.PI * p(shut - 0.2, shut + 0.2)));
          const f = pose.feet;
          pose.feet = [{ dx: M.lerp(f[0].dx, 4, w), lift: M.lerp(f[0].lift, 0, w) }, { dx: M.lerp(f[1].dx, -6, w) + (-38) * k, lift: M.lerp(f[1].lift, 0, w) + 18 * k }];
          pose.lean += 0.15 * k;
        }
        both({ x: s.base.x - 12, y: s.base.y });
        s.whistle = true;
      }
    }

    // `level` 1 holds the tree horizontal, 0 lets its tip rest on the
    // ground; between, it's being lifted from one to the other.
    const level = s.level === true ? 1 : s.level === false ? 0 : s.level;
    const flat = { x: s.base.x + Tree.length, y: s.base.y };
    const resting = level < 1 ? Tree.tipResting(s.base, 1, Scene1.floorAt) : flat;
    s.tip = { x: M.lerp(resting.x, flat.x, level), y: M.lerp(resting.y, flat.y, level) };
    s.cam = 0;
    s.story = t;
    // His depth in the street shots, metres from the street: along the
    // truck's near side, then round behind the tailgate to the bundle's line.
    s.z = t < K.turn ? (pose.x < 300 ? 7.0 : M.lerp(7.0, 8.5, M.clamp((pose.x - 300) / 60, 0, 1))) : 8.5;
    return s;
  },

  // The greeting: the dog has come out to meet him, which is why the bundle
  // went down here. He comes up off it, crouches and pats the dog's head
  // ("hi, buddy!"), watches him trot off to sit, rubs his hands, and gets
  // down to the bundle right where it lies. Keys in seconds from K.greet;
  // the last is the unwrapping's first, so nothing jumps.
  greet(t, pose, s) {
    const K = CARD.scene1, M = Motion, G = GROUND, r = t - K.greet;
    const k = M.keyed(Scene1.greetKeys, r);
    pose.x = 1100; pose.facing = 1; pose.hip = k.hip; pose.lean = k.lean; pose.headTilt = k.headTilt; pose.mood = "calm";
    const w = M.walkFeet(pose.x, 22, 6, 1), low = M.clamp((50 - k.hip) / 12, 0, 1);
    pose.feet = w.feet.map((f, i) => ({ dx: f.dx * (1 - low) + (i ? 12 : -16) * low, lift: f.lift * (1 - low) }));
    const near = { ...k.near }, far = { ...k.far };
    // Three soft pats on the top of his head.
    if (r > 0.8 && r < 2.2) near.y -= 5 * Math.abs(Math.sin((r - 0.8) * Math.PI * 2.2));
    // Rubbing his hands: right, now.
    if (r > 2.9 && r < 3.4) { near.x += Math.sin(r * 40) * 3; far.x -= Math.sin(r * 40) * 3; }
    pose.hands = [far, near];
    pose.smile = r < 3.0;
    s.base = { x: 1012, y: Scene1.lyingY(Tree.wrapped) };
    if (r > 0.6 && r < 2.4) s.say = { text: "hi, buddy!", x: pose.x + 40, y: G - 128, mid: true };
  },
  greetKeys: (() => {
    const G = GROUND, head = { x: 1156, y: G - 70 };
    return Motion.keys([
      { t: 0, hip: 38, lean: 0.35, headTilt: 0, near: { x: 1100, y: G - 14 }, far: { x: 1104, y: G - 18 } },
      { t: 0.5, hip: 44, lean: 0.2, headTilt: 0.15, near: { x: 1140, y: G - 64 }, far: { x: 1094, y: G - 46 } },
      { t: 0.8, near: head },
      { t: 2.2, near: head },
      // Up, watching the dog go and sit.
      { t: 2.6, hip: 52, lean: 0, headTilt: 0.05, near: { x: 1110, y: G - 52 }, far: { x: 1100, y: G - 46 } },
      // A look down at the bundle, rubbing his hands.
      { t: 2.9, headTilt: 0.3, near: { x: 1116, y: G - 66 }, far: { x: 1112, y: G - 68 } },
      { t: 3.4, headTilt: 0.3 },
      { t: 4.0, hip: 38, lean: 0.35, headTilt: 0, near: { x: 1100, y: G - 14 }, far: { x: 1104, y: G - 18 } },
    ]);
  })(),

  // The unwrapping, the long hard way: a knot that won't give to three
  // tugs; the netting snagged on his fingers, then on his antenna; scissors
  // that bend; a wipe of the brow; off for the pruning shears; SNIP. The
  // body moves by the keyframes in Scene1.unwrapKeys (seconds from the
  // start of the unwrapping), eased between, so nothing pops; tugs, shakes
  // and the strain's tremble ride on top.
  unwrap(t, pose, s) {
    // The keys are written over 15 s; the unwrapping plays them faster.
    const K = CARD.scene1, M = Motion, G = GROUND, u = ((t - K.snip) * 15) / (K.spring - K.snip);
    const k = M.keyed(Scene1.unwrapKeys, u);
    pose.x = k.x; pose.facing = k.dirn === "R" ? 1 : -1; pose.turn = k.turn; pose.hip = k.hip; pose.lean = k.lean; pose.headTilt = k.headTilt;
    pose.mood = k.mood; pose.steam = k.steam;
    const w = M.walkFeet(pose.x, 22, 6, pose.facing);
    const low = M.clamp((50 - k.hip) / 12, 0, 1);
    pose.feet = w.feet.map((f, i) => ({ dx: f.dx * (1 - low) + (i ? 12 : -16) * low, lift: f.lift * (1 - low) }));
    let near = { ...k.near }, far = { ...k.far };
    s.base = { x: 1012, y: Scene1.lyingY(Tree.wrapped) };
    // Three tugs at the knot: he leans back, the tree drags after him.
    // Each a quick heave back, then an eased lean in again, no snap.
    const ph = ((u - 1.4) / 1.2) * 3 % 1, tug = u > 1.4 && u < 2.6 ? (ph < 0.35 ? M.smooth(ph / 0.35) : 1 - M.smooth((ph - 0.35) / 0.65)) : 0;
    near.x -= 30 * tug; far.x -= 30 * tug; pose.lean -= 0.45 * tug; s.base.x -= 30 * tug;
    if (tug > 0.6) s.say = { text: "tug!", x: pose.x - 10, y: G - 150 };
    // Picking at the knot.
    if (u > 11.3 && u < 12.0) { near.y += Math.sin(u * 30) * 3; far.x += Math.sin(u * 26) * 3; }
    // Strain on the shears.
    if (u > 14.3 && u < 14.5) { near.x += Math.sin(u * 70) * 2; far.x += Math.sin(u * 70) * 2; }
    pose.hands = [far, near];
    // The tools. The scissors from the hatch on his chest, his tool stash
    // (`s.hatch`, how far its lid is open). Two snips at the knot, each a
    // close of the blades on the twine: nothing; he lifts it to look, and
    // his head vents a puff of steam. Then three hard ones, straining, and
    // the dull blades bend; a bigger puff; tossed; then shears.
    s.hatch = M.smooth(M.progress(u, 3.2, 3.45)) * (1 - M.smooth(M.progress(u, 3.85, 4.1)));
    const snip1 = M.progress(u, 4.8, 6.2), snip2 = M.progress(u, 7.8, 9.6);
    let open = 0.3;
    if (snip1 > 0 && snip1 < 1) open = 0.15 + 0.6 * Math.abs(Math.cos(snip1 * 2 * Math.PI));
    if (snip2 > 0 && snip2 < 1) { open = 0.1 + 0.7 * Math.abs(Math.cos(snip2 * 3 * Math.PI)); near.x += Math.sin(u * 60) * 1.5; }
    if (u > 3.6 && u < 10.7) s.tool = { kind: u > 9.8 ? "bent" : "scissors", at: Robot.handAt(pose, G, 1), open, facing: pose.facing };
    if (snip1 > 0 && snip1 < 1 && open < 0.3) s.say = { text: "snip?", x: pose.x + 55, y: G - 135, mid: true };
    if (snip2 > 0 && snip2 < 1 && open < 0.3) s.say = { text: "hnnf!", x: pose.x + 55, y: G - 135, mid: true };
    if (u > 12.1 && u < 12.8) s.say = { text: "Shears!", x: pose.x, y: G - 130 };
    if (u >= 10.7 && u < 11.8) {
      const f = (u - 10.7) / 1.1;
      s.tool = { kind: "bent", at: { x: pose.x - 40 - 420 * f, y: G - 140 - 160 * f + 300 * f * f }, spin: f * 12 };
    }
    // He's behind the bundle with the shears, so it hides his knees.
    if (u > 13.9) s.robotBehind = true;
    if (u > 13.0) s.tool = { kind: "shears", a: Robot.handAt(pose, G, 0), b: Robot.handAt(pose, G, 1), facing: pose.facing, open: u > 14.0 && u < 14.5 ? 0.5 : u >= 14.5 ? 0 : 0.2 };
    if (u > 14.5) s.say = { text: "SNIP!", x: pose.x - 40, y: G - 120, big: true };
    if (u > 14.5) s.base.y += Math.sin(u * 60) * 1.5; // a shiver before it goes
  },

  // The unwrapping's keyframes: seconds from its start, where he stands
  // (x), which way he faces, how low (hip) and bent (lean) he is, and where
  // his near and far hands are, in the world.
  unwrapKeys: (() => {
    // He works from the bundle's trunk side, facing the knot at its tip, so
    // he never turns his back on it; he only turns to go for the shears.
    const G = GROUND, knot = { x: 1205, y: G - 20 };
    const rest = (x) => ({ x: x - 2, y: G - 44 });
    const atKnot = { x: 1168, hip: 40, lean: 0.45, near: knot, far: { x: knot.x - 4, y: knot.y - 5 } };
    const up = (x, more = {}) => ({ x, hip: 52, lean: 0, near: rest(x), far: rest(x - 4), ...more });
    const on = (x, y = G - 22) => ({ x, y }); // a hand on the netting at x
    return Motion.keys([
      // From where he set the bundle down, working his hands along the
      // netting to the knot at its tip, crouched beside it all the way.
      { t: 0, x: 1100, hip: 38, lean: 0.35, near: { x: 1100, y: G - 14 }, far: { x: 1104, y: G - 18 }, dirn: "R", turn: 1, headTilt: 0, mood: "calm", steam: 0 },
      { t: 0.5, x: 1130, hip: 40, lean: 0.4, near: on(1150), far: on(1136) },
      { t: 1.0, x: 1160, hip: 40, lean: 0.42, near: on(1186), far: on(1172) },
      { t: 1.4, ...atKnot },
      { t: 2.6, ...atKnot, mood: "strain", steam: 0 },
      // Up, a hand to the hatch on his chest, his tool stash: scissors.
      { t: 3.0, x: 1168, hip: 50, lean: 0.05, headTilt: 0.2, near: { x: 1176, y: G - 92 }, far: { x: 1170, y: G - 60 }, mood: "calm", steam: 0 },
      { t: 3.4, near: { x: 1180, y: G - 96 } },
      { t: 3.9, near: { x: 1182, y: G - 94 }, headTilt: 0.25 },
      { t: 4.2, near: { x: 1196, y: G - 70 }, headTilt: 0.1 },
      // Down to the knot, the blades on it: snip, snip. Nothing.
      { t: 4.6, ...atKnot, mood: "calm", headTilt: 0, steam: 0 },
      { t: 6.2, ...atKnot, mood: "puzzled" },
      // He lifts the netting to look: not a strand cut. A puff of steam.
      { t: 6.6, x: 1168, hip: 44, lean: 0.35, headTilt: 0.3, near: { x: 1200, y: G - 50 }, far: { x: 1196, y: G - 46 }, mood: "puzzled" },
      { t: 7.2, steam: 0.9, mood: "cross" },
      // Harder: down low, everything he has, three snips; the blades bend.
      { t: 7.6, ...atKnot, hip: 34, lean: 0.55, mood: "strain", steam: 0.2, headTilt: 0 },
      { t: 9.6, ...atKnot, hip: 34, lean: 0.55, mood: "strain", steam: 0.4 },
      // He stares at them, and the bigger puff.
      { t: 10.2, ...atKnot, near: { x: 1212, y: G - 66 }, far: on(1196), headTilt: 0.2, mood: "strain", steam: 1.0 },
      { t: 10.5, ...atKnot, near: { x: 1212, y: G - 66 }, far: on(1196), headTilt: 0.2, mood: "strain", steam: 0.6 },
      { t: 10.7, near: { x: 1150, y: G - 118 }, headTilt: 0 },
      { t: 10.95, near: knot },
      // Back to picking at the knot with his fingers, fuming.
      { t: 11.3, ...atKnot, steam: 0.8, mood: "strain" },
      { t: 12.0, steam: 0.6 },
      // Off for the pruning shears, out of the picture, and back at a run.
      { t: 12.1, ...up(1168) },
      { t: 12.9, ...up(1400), steam: 0.3, mood: "calm" },
      { t: 13.05, turn: 0.45 },
      { t: 13.1, dirn: "L" },
      { t: 13.15, turn: 1 },
      { t: 14.0, ...up(1100, { near: { x: 1072, y: G - 52 }, far: { x: 1080, y: G - 60 } }) },
      // Down behind the middle of the bundle, shears in, everything he has.
      { t: 14.3, x: 1100, hip: 38, lean: 0.35, near: { x: 1076, y: G - 36 }, far: { x: 1084, y: G - 44 }, mood: "strain", steam: 1 },
      { t: 15.0, x: 1100, hip: 38, lean: 0.35, near: { x: 1078, y: G - 34 }, far: { x: 1086, y: G - 42 } },
    ]);
  })(),

  // The doorway fight, from the push to the last strain: the jam, three
  // shoves, the spring-back, the fume, the charge.
  doorway(t, pose, walking, s) {
    const K = CARD.scene1, M = Motion, jam = Scene1.jam;
    pose.facing = 1;
    let bx;
    if (t < K.shove) {
      bx = M.lerp(1012, jam, M.smooth(M.progress(t, K.push, K.shove)));
      pose.x = bx - 40; pose.lean = 0.12; walking(pose.x, 24, 6);
      if (t > K.shove - 0.5) pose.mood = "strain";
    } else if (t < K.recoil) {
      // Three shoves, legs braced, each a little harder.
      const u = M.progress(t, K.shove, K.recoil);
      // Each a distinct push and stop: drive in, hold, ease back.
      const k = Math.min(2, Math.floor(u * 3)), v = u * 3 - k;
      const shove = (v < 0.3 ? M.smooth(v / 0.3) : v < 0.6 ? 1 : 1 - M.smooth((v - 0.6) / 0.4)) * (0.6 + 0.25 * k);
      bx = jam + 12 * shove; pose.x = jam - 40;
      pose.lean = 0.35 + 0.2 * shove; pose.hip = 46; pose.mood = "strain"; pose.steam = 0.3 + 0.4 * u;
      pose.feet = [{ dx: -34, lift: 0 }, { dx: 6, lift: 0 }];
    } else if (t < K.fume) {
      // The branches spring back and shove him off the step.
      const u = M.progress(t, K.recoil, K.fume);
      bx = M.lerp(jam + 10, 1810, M.easeOutBack(u)); pose.x = bx - 40;
      pose.lean = M.lerp(-0.3, 0, u); pose.mood = "cross"; pose.steam = 0.6;
      walking(pose.x, 18, 8);
    } else if (t < K.backUp) {
      // Fuming: steam, a red light and a stomp.
      const u = M.progress(t, K.fume, K.backUp);
      bx = 1810; pose.x = 1770; pose.mood = "cross"; pose.steam = 1;
      pose.feet = [{ dx: -8, lift: 0 }, { dx: 8, lift: Math.max(0, Math.sin(u * 4 * Math.PI)) * 14 }];
      pose.hip = 52 - Math.max(0, Math.sin(u * 4 * Math.PI)) * 3;
    } else if (t < K.charge) {
      bx = M.lerp(1810, 1770, M.smooth(M.progress(t, K.backUp, K.charge)));
      pose.x = bx - 40; pose.mood = "cross"; pose.steam = 0.7; walking(pose.x, 20, 6);
    } else if (t < K.strain) {
      // The charge: head down, gathering speed.
      bx = M.lerp(1770, 1882, M.easeIn(M.progress(t, K.charge, K.strain)));
      pose.x = bx - 40; pose.lean = 0.5; pose.hip = 48; pose.mood = "cross"; pose.steam = 0.6;
      walking(pose.x, 34, 10);
    } else {
      // Everything he has: braced, trembling.
      bx = 1882 + 4 * M.progress(t, K.strain, K.bounce) + Math.sin(t * 80) * 1.5;
      pose.x = 1842; pose.lean = 0.6; pose.hip = 44; pose.mood = "strain"; pose.steam = 1;
      pose.feet = [{ dx: -42, lift: 0 }, { dx: 2, lift: 0 }];
    }
    s.base = { x: bx, y: Scene1.holdY };
  },

  // The shot on screen at story second `t`.
  shotAt(t) {
    let shot = CARD.shots[0];
    for (const sh of CARD.shots) if (t >= sh.start) shot = sh;
    return shot;
  },

  // A camera at second `t` of its shot: a slow push-in over the shot, when
  // it has one, its fields eased toward camTo's (until the next shot, or
  // over `camFor` seconds).
  eased(shot, t, list = CARD.shots) {
    if (!shot.camTo) return shot;
    const next = list[list.indexOf(shot) + 1];
    const u = Motion.smooth(Motion.progress(t, shot.start, shot.camFor ? shot.start + shot.camFor : next ? next.start : shot.start + 5));
    const eased = { ...shot };
    for (const k of Object.keys(shot.camTo)) {
      eased[k] = Array.isArray(shot[k]) ? shot[k].map((v, i) => Motion.lerp(v, shot.camTo[k][i], u)) : Motion.lerp(shot[k], shot.camTo[k], u);
    }
    return eased;
  },

  // The camera on screen: the shot eased, then moved by the hold in it, if
  // the hold has a `cam` (script.js, CARD.holds): slowly over the hold,
  // then kept there to the shot's end.
  live(shot, s) {
    const cam = Scene1.eased(shot, s.story);
    const h = CARD.holds.find((x) => x.cam && x.at <= s.story && Scene1.shotAt(x.at) === shot);
    if (!h) return cam;
    const u = Motion.smooth(s.hold && s.hold.hold === h ? s.hold.u : 1), out = { ...cam }, C = h.cam;
    if (C.push) out.pos = cam.pos.map((v, i) => Motion.lerp(v, cam.at[i], C.push * u));
    if (C.fov) out.fov = cam.fov + C.fov * u;
    if (C.look) out.at = cam.at.map((v, i) => v + C.look[i] * u);
    return out;
  },

  draw(ctx, s, W, H) {
    const shot = Scene1.shotAt(s.story);
    const live = Scene1.live(shot, s);
    if (Scene1.showMap) World.drawMap(ctx, s, W, H, CARD.shots, shot, Scene1.placed(s));
    else World.render(ctx, s, live, W, H, (prims, c, behind) => Scene1.figure(prims, c, s, behind));
    // No snow falls indoors.
    if (!Scene1.showMap && !(live.pos && World.interiorShot(live))) Scene1.snowfall(ctx, s.t, W, H);
  },

  // The top-down map, set by the player (?map, or the M key).
  showMap: false,

  // The story's lines laid into the world (world.js): pixels along a line,
  // 100 to the metre, and pixels up from GROUND. The driveway line runs
  // south down the truck's middle, so the bed is where the bundle lies;
  // from the turn with the bundle on, the line runs in two legs: across the
  // lawn to a point on the front path 3.5 m straight out from the door
  // (pixel 1550), then straight at the door (pixel 1900), square to the
  // wall, so the tree goes at the doorway head on.
  lines: (() => {
    const G = GROUND, at0 = (px, py) => [3.1, (G - py) / 100, 12.6 - (px - 110) / 100];
    const H = at0(520, G), Q = [(World.DOOR.x0 + World.DOOR.x1) / 2, 0, World.DOOR.z - 3.5];
    // Leg one is stretched (by a hair) so pixel 1550 lands on Q.
    const len = Math.hypot(Q[0] - H[0], Q[2] - H[2]), dir1 = [(Q[0] - H[0]) / len, 0, (Q[2] - H[2]) / len], k = len / 10.3;
    const at = (px, py) => px <= 1550
      ? [H[0] + (dir1[0] * (px - 520) * k) / 100, (G - py) / 100, H[2] + (dir1[2] * (px - 520) * k) / 100]
      : [Q[0], (G - py) / 100, Q[2] + (px - 1550) / 100];
    return {
      driveway: { at: at0, dir: [0, 0, -1] },
      toDoor: { at, dir: dir1, dirAt: (px) => (px <= 1550 ? dir1 : [0, 0, 1]) },
    };
  })(),
  lineAt(story) {
    return story < CARD.scene1.turnRight ? Scene1.lines.driveway : Scene1.lines.toDoor;
  },
  // His own line, the story's line moved aside where he isn't on it:
  // walking down the truck's side to the tailgate, 1.3 m west, by the
  // driver's door, until he steps round behind it; down behind the bundle
  // with the shears, half a metre beyond it (until he lands from the
  // spring-open); flung off the doorway, 1.2 m east, clear of the stuck
  // tree, until he walks off for the netting.
  robotLine(story, px) {
    const K = CARD.scene1, M = Motion, line = Scene1.lineAt(story);
    const off = [0, 0, 0];
    if (line === Scene1.lines.driveway) off[0] = px < 330 ? -1.3 : px < 360 ? -1.3 * (1 - (px - 330) / 30) : 0;
    else {
      const u = ((story - K.snip) * 15) / (K.spring - K.snip);
      const behind = story < K.snip ? 0 : story < K.spring ? M.smooth(M.clamp((u - 13.2) / 0.7, 0, 1)) : story < K.toDoor ? 1 - M.smooth(M.progress(story, K.sit, K.getUp)) : 0;
      off[0] += -0.39 * 0.5 * behind; off[2] += 0.92 * 0.5 * behind;
      const east = story < K.bounce ? 0 : story < K.realize ? M.smooth(M.progress(story, K.bounce, K.bounce + 0.45)) : story < K.fetch ? 1 : 0; // the cut to the scoop hides the move
      off[0] += 1.2 * east;
      // For the re-bag, beside the tree on the camera's (west) side.
      const west = story < K.rebag - 0.6 || story >= K.slide + 0.3 ? 0 : story >= K.slide ? 1 - M.smooth((story - K.slide) / 0.3) : M.smooth(M.clamp((story - K.rebag + 0.6) / 0.6, 0, 1));
      off[0] -= 0.9 * west;
    }
    return { at: (x, y) => { const p = line.at(x, y); return [p[0] + off[0], p[1], p[2] + off[2]]; }, dir: line.dir, dirAt: line.dirAt };
  },
  // Where the robot and the tree are in the world, for the map.
  placed(s) {
    const line = Scene1.lineAt(s.story), G = GROUND;
    return { robot: Scene1.robotLine(s.story, s.pose.x).at(s.pose.x, G), base: line.at(s.base.x, G), tip: line.at(s.tip.x, G) };
  },

  // The robot, the tree, the netting and the effects as the painter's
  // figures: each drawn in its line's plane at its depth. While the bundle
  // lies in the truck bed it's a figure of its own; once he has it, he and
  // it are one figure (his arms go round it). At the door, the part of the
  // tree past the doorway is a figure of its own, inside the house.
  figure(prims, cam, s, behind) {
    const G = GROUND, line = Scene1.lineAt(s.story), rline = Scene1.robotLine(s.story, s.pose.x);
    // Which way he looks: flung, toward the house; in the penny drop, at
    // the netting or the tree, whichever he's looking at.
    let faceDir = null;
    const me0 = rline.at(s.pose.x, G - 60);
    if (s.story >= CARD.scene1.bounce && s.story < CARD.scene1.realize) faceDir = [0, 0, 1];
    if (s.look) {
      const target = s.look === "heap" ? line.at(1108, G) : line.at((s.base.x + s.tip.x) / 2, G);
      faceDir = [target[0] - me0[0], 0, target[2] - me0[2]];
    }
    const Tr = World.stageTransform(cam, rline, s.pose.x, true, faceDir);
    const use = (ctx, T) => ctx.setTransform(T.a, T.b, T.c, T.d, T.e, T.f);
    // The tree in volume, at its place in the world.
    // Until the truck has parked, the bundle rides in its bed.
    let tb = line.at(s.base.x, s.base.y), tt = line.at(s.tip.x, s.tip.y);
    if (s.story < CARD.scene1.parked) { tb = World.inTruck(s.story, tb); tt = World.inTruck(s.story, tt); }
    // Sorted as one: in the truck, just ahead of the truck's middle (over the
    // bed's floor and walls); otherwise just behind him (or just in front,
    // when he's down behind it with the shears), so he's always on one side
    // of it, and it sorts against everything else where he is: at the door,
    // in front of the frame its branches press on.
    const me = rline.at(s.pose.x, G - 60);
    let depth;
    if (s.story < CARD.scene1.pullOut) depth = cam.depth(World.inTruck(s.story, [3.1, 0.7, 12.6])) - 1.2;
    else depth = cam.depth(me) + (s.robotBehind ? -0.05 : 0.05);
    // Sliding out of the bed, it lies behind the bed's near wall.
    if (s.story >= CARD.scene1.pullOut && s.story < CARD.scene1.hoist) depth = Math.max(depth, cam.depth([4.0, 0.75, 11.5]) + 0.05);
    // The knot at the tip, while the netting is on.
    if (s.net > 0.95 && s.story >= CARD.scene1.setDown && s.story < CARD.scene1.spring) {
      prims.push({ d: cam.depth(tt) - 0.2, at: tt, draw: (ctx) => {
        const q = cam.project(tt); if (!q) return;
        const r = Math.max(3, (cam.F * 0.06) / cam.view(tt)[2]);
        // A bunched knot of the netting itself: a dark green lump, twine
        // wound round it, two short frayed tails (no loops, which read as
        // a bone).
        ctx.fillStyle = "#24602d"; ctx.strokeStyle = "#173f1d"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 1.15, r * 0.85, 0.3, 0, 7); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#efe6cc"; ctx.lineWidth = Math.max(1, r * 0.25);
        for (const k of [-0.4, 0.15]) { ctx.beginPath(); ctx.ellipse(q.x + k * r, q.y, r * 0.25, r * 0.8, 0.3, 0, 7); ctx.stroke(); }
        ctx.strokeStyle = "#2f6b37"; ctx.lineWidth = Math.max(1, r * 0.3); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(q.x + r, q.y); ctx.quadraticCurveTo(q.x + r * 1.8, q.y - r * 0.2, q.x + r * 2.2, q.y + r * 0.5);
        ctx.moveTo(q.x + r * 0.9, q.y + r * 0.4); ctx.quadraticCurveTo(q.x + r * 1.5, q.y + r * 0.9, q.x + r * 1.7, q.y + r * 1.3); ctx.stroke();
      } });
    }
    // All the way in at the door, it's with the inside of the house, behind the front wall.
    const treeIn = tb[2] > World.DOOR.z + 0.3 && tt[2] > World.DOOR.z + 0.3;
    World.treeFigures(treeIn ? behind : prims, cam, tb, tt, { net: s.net, netTip: s.netTip || 0, open: s.open, depth, behind, at: me });
    if (s.heap) {
      const Th = World.stageTransform(cam, line, s.heap.x);
      // Under the sprung tree, the heap draws first.
      const dh = s.story < CARD.scene1.push ? Math.max(cam.depth(line.at(s.heap.x, G)), depth + 0.02) : cam.depth(line.at(s.heap.x, G));
      if (Th) prims.push({ d: dh, at: line.at(s.heap.x, G), draw: (ctx) => { ctx.save(); use(ctx, Th); Scene1.netting(ctx, s.heap); ctx.restore(); } });
    }
    Scene1.dogFigure(prims, cam, s.story, s.t);
    Scene1.wifeFigure(behind, cam, s.story, s.t);
    // He's in the cab until it stops and he gets out.
    if (!Tr || s.story < CARD.scene1.parked + 0.3) return;
    // He's one figure, at the depth of his middle.
    // Once he's in at the front door, he's with the inside of the house.
    // In there he is seen only through the doorway, less the door as it
    // swings shut in front of him (his heel kicks it shut); once it's shut,
    // he isn't drawn.
    const isIn = rline.at(s.pose.x, G - 60)[2] > World.DOOR.z + 0.2;
    const open = World.doorOpen(s.story);
    if (isIn && s.story >= CARD.indoors.doorShut && open < 0.01) return;
    const opening = isIn ? [[World.DOOR.x0, 0, World.DOOR.z], [World.DOOR.x1, 0, World.DOOR.z], [World.DOOR.x1, World.DOOR.h, World.DOOR.z], [World.DOOR.x0, World.DOOR.h, World.DOOR.z]].map(cam.project) : null;
    if (opening && opening.some((q) => !q)) return;
    const panel = isIn && open < 0.99 ? World.doorPanel((95 * Math.PI / 180) * open).map(cam.project) : null;
    const mine = isIn ? behind : prims;
    mine.push({ d: cam.depth(rline.at(s.pose.x, G - 60)), at: rline.at(s.pose.x, G - 60), draw: (ctx) => {
      ctx.save();
      const poly = (pts) => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      if (opening) { ctx.beginPath(); poly(opening); ctx.closePath(); ctx.clip(); }
      if (panel && panel.every((q) => q)) { ctx.beginPath(); poly(opening); ctx.closePath(); poly(panel); ctx.closePath(); ctx.clip("evenodd"); }
      use(ctx, Tr);
      // Lying, the shadow is under his torso, and long.
      if (Math.abs(s.pose.tilt) > 0.5) Scene1.shadow(ctx, Robot.localToWorld(s.pose, G, { x: 0, y: -s.pose.hip - 30 }).x, 75);
      else Scene1.shadow(ctx, s.pose.x, 30);
      Robot.draw(ctx, s.pose, G);
      if (s.tool) Scene1.tool(ctx, s.tool);
      if (s.netInHand) {
        // Going onto the tree: the bunch in his hand slides to its butt as it shrinks.
        const hand = Robot.handAt(s.pose, G, 1), k = s.netShrink == null ? 0 : 1 - s.netShrink;
        Scene1.netting(ctx, { x: Motion.lerp(hand.x, s.base.x, k), y: Motion.lerp(hand.y, s.base.y, k) }, false, s.netShrink == null ? 1 : s.netShrink);
      }
      if (s.bagged) Scene1.bag(ctx, s.pose, s.bagged, s.bagFrom, s.bagSlip || 0);
      if (s.hatch > 0.01) Scene1.hatch(ctx, s.pose, s.hatch);
      for (const sp of s.springs) Scene1.puff(ctx, s.story - sp.t, sp.x);
      if (s.stars) Scene1.stars(ctx, s.t, s.pose);
      if (s.whistle) Scene1.notes(ctx, s.t, s.pose);
      ctx.restore();
      if (s.idea != null) {
        const hx = s.pose.x, hy = GROUND - 170;
        const sx = Tr.a * hx + Tr.c * hy + Tr.e, door = cam.project([(World.DOOR.x0 + World.DOOR.x1) / 2, 1, World.DOOR.z]);
        Scene1.idea(ctx, sx, Tr.b * hx + Tr.d * hy + Tr.f, s.idea, !!door && door.x < sx);
      }
      if (s.say) {
        const x = Tr.a * s.say.x + Tr.c * s.say.y + Tr.e, y = Tr.b * s.say.x + Tr.d * s.say.y + Tr.f;
        ctx.font = s.say.big ? "bold 34px sans-serif" : s.say.mid ? "bold italic 26px sans-serif" : "italic 18px sans-serif";
        ctx.fillStyle = s.say.big ? "#c0392b" : "#333"; ctx.textAlign = "center"; ctx.fillText(s.say.text, x, y); ctx.textAlign = "left";
      }
    } });
  },

  // The dog, outdoors, the lawn sequence's second character. Out of the
  // front door (his wife lets him out) just after the robot gets out of the cab; he waits on
  // the front path, then trots across the lawn to meet the tree, which is
  // why it goes down on the lawn (the greeting, a pat). Then he sits a safe
  // way off, beyond the bundle, and watches it all for us: a head tilt at
  // the tugs, the hatch and the snips, up on his feet when the scissors
  // bend, a step back, a worried brow; his head follows the run for the
  // shears; at SNIP he's up, and when the tree springs he jumps, startled,
  // but stays: loyal, he watches the door opened, follows the drag to the
  // house and sits by it for the doorway gag, then moves to watch the
  // re-bag. Its SPROING, with the robot flung back toward him, is one too
  // many: he bolts in through the open door. In the house he isn't drawn
  // (indoors.js has him from there). A
  // point on the lawn ([x, z]), the way he faces, and Pets.dog's options;
  // `turning` while he turns (dogFigure narrows him through it).
  dogAt(t) {
    const K = CARD.scene1, M = Motion, G = GROUND;
    const line = Scene1.lines.toDoor, D = line.dir, N = [-D[2], D[0]];
    // A point `px` along the lawn's line, `n` metres north of it (beyond the bundle).
    const on = (px, n) => { const q = line.at(px, G); return [q[0] + N[0] * n, q[2] + N[1] * n]; };
    const DOORIN = [12.6, 16.8], DOOROUT = [12.6, 15.2], PATH = [12.1, 14.1], TRUCK = [4.0, 9.0];
    const GREET = on(1195, 0.5), WATCH = on(1270, 1.3), HIM = on(1130, 0), toHim = [-D[0], -D[2]];
    const seg = (a, b, u) => [M.lerp(a[0], b[0], u), M.lerp(a[1], b[1], u)];
    const dirTo = (a, b) => { const v = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    // Turning from one heading to another, the short way round.
    const turnTo = (a, b, u) => {
      const a0 = Math.atan2(a[1], a[0]); let d = Math.atan2(b[1], b[0]) - a0;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const g = a0 + d * M.smooth(u); return [Math.cos(g), Math.sin(g)];
    };
    const bump = (a, b) => Math.max(0, Math.sin(Math.PI * M.progress(t, a, b)));
    const ramp = (a, b) => M.smooth(M.progress(t, a, b));
    const uAt = (u) => K.snip + (u * (K.spring - K.snip)) / 15; // the second of an unwrapping key
    const out = 3.7, onPath = out + 1.2, met = K.setDown - 0.1, g = K.greet, sproing = K.rebag + Scene1.rebagSproing, bolt = sproing + 0.25, gone = bolt + 1.1;
    if (t < out || t > gone) return null;
    if (t < onPath) {
      // Out of the door and down the path a little, trotting.
      const u = M.progress(t, out, onPath), k = u < 0.4 ? u / 0.4 : (u - 0.4) / 0.6;
      return { p: u < 0.4 ? seg(DOORIN, DOOROUT, k) : seg(DOOROUT, PATH, k), dir: dirTo(DOOROUT, PATH), opts: { pose: "trot", u: t * 2.6, wag: 0.5, stride: 1 - M.progress(t, onPath - 0.3, onPath) } };
    }
    if (t < K.carry) {
      // Waiting on the path, tail going, turned toward the truck.
      const u = M.progress(t, onPath, onPath + 0.4);
      return { p: PATH, dir: turnTo(dirTo(DOOROUT, PATH), dirTo(PATH, TRUCK), u), turning: u > 0 && u < 1, opts: { pose: "stand", wag: 0.6, perk: 0.4 } };
    }
    if (t < g) {
      // Across the lawn to meet him, turning at the end to face him; then
      // waiting while the bundle goes down.
      const u = M.progress(t, K.carry, met), d0 = dirTo(PATH, GREET), v = M.progress(t, met - 0.4, met);
      const facing = turnTo(turnTo(dirTo(PATH, TRUCK), d0, M.progress(t, K.carry, K.carry + 0.3)), toHim, v);
      return { p: seg(PATH, GREET, u), dir: facing, opts: { pose: "trot", u: t * 2.6, wag: 0.7, perk: 0.5, stride: Math.min(M.progress(t, K.carry, K.carry + 0.25), 1 - M.progress(t, met - 0.35, met)) } };
    }
    if (t < g + 2.3) {
      // The pat: his nose up into the hand, tail going hard, ears up.
      const pat = bump(g + 0.6, g + 2.3);
      return { p: GREET, dir: toHim, opts: { pose: "stand", wag: t < g + 0.6 ? 0.7 : 1, perk: 0.5 + 0.5 * pat, tilt: -0.3 * pat + 0.06 * Math.sin(t * 14) * pat } };
    }
    const face = dirTo(WATCH, HIM), back = 0.3, WATCH2 = [WATCH[0] - face[0] * back, WATCH[1] - face[1] * back];
    if (t < g + 3.0) {
      // Off to a safe spot beyond the bundle, a quick trot.
      const u = M.progress(t, g + 2.3, g + 3.0), d1 = dirTo(GREET, WATCH), v = M.progress(t, g + 2.3, g + 2.55);
      return { p: seg(GREET, WATCH, u), dir: turnTo(toHim, d1, v), turning: v > 0 && v < 1, opts: { pose: "trot", u: t * 2.6, wag: 0.4, stride: Math.min(M.progress(t, g + 2.3, g + 2.45), 1 - M.progress(t, g + 2.8, g + 3.0)) } };
    }
    if (t < g + 3.3) {
      // Round to face him.
      const v = M.progress(t, g + 3.0, g + 3.3);
      return { p: WATCH, dir: turnTo(dirTo(GREET, WATCH), face, v), turning: true, opts: { pose: "stand", wag: 0.3 } };
    }
    // Where he watches the doorway from (on the lawn west of the path, clear
    // of the tree), and the re-bag (nearer the path, south of the tree, so
    // the re-bag's camera sees him clear of it); the door he looks at; the
    // tree's trunk end; the doorway's west half, past the tree's tip.
    const DOORSIDE = [10.0, 14.6], BAGSIDE = [10.3, 13.1], DOOR = [12.6, 15.4], TRUNK = [7.6, 10.4], BAGGED = [12.0, 14.6], DOOROUT2 = [12.25, 15.3];
    const tr = (a, b, t0, t1, more = {}) => {
      // A trot from a to b, easing in and out of the stride.
      const u = M.progress(t, t0, t1), v = M.progress(t, t0, t0 + 0.25);
      return { p: seg(a, b, M.smooth(u)), dir: v < 1 ? turnTo(face, dirTo(a, b), v) : dirTo(a, b), turning: v > 0 && v < 1, opts: { pose: "trot", u: t * 2.6, stride: Math.min(M.progress(t, t0, t0 + 0.2), 1 - M.progress(t, t1 - 0.25, t1)), ...more } };
    };
    if (t < K.toDoor) {
      // Watching: sat down, then the reactions, each on its gag.
      const step = ramp(uAt(9.9), uAt(10.6)), stepping = t > uAt(9.9) && t < uAt(10.6);
      // At the steam from his head ("the dog reacts"), a little shuffle back where he sits.
      const p = seg(WATCH, WATCH2, 0.35 * ramp(uAt(7.5), uAt(8.0)) + 0.65 * step);
      // Up on his feet when the scissors bend (a step back), down again
      // once they're tossed; up at SNIP, and down again once the robot is
      // up out of the snow.
      const rise = 1 - ramp(g + 3.3, g + 3.7) + ramp(uAt(9.8), uAt(10.2)) * (1 - ramp(uAt(11.2), uAt(11.6))) + ramp(uAt(14.2), uAt(14.6)) - ramp(K.getUp, K.getUp + 0.5);
      // Head tilts: at the tugs, at the hatch, the other way at the first
      // snips, and at the hard ones.
      const tilt = 0.45 * bump(uAt(1.3), uAt(2.8)) + 0.3 * bump(uAt(3.1), uAt(4.4)) - 0.3 * bump(uAt(4.8), uAt(6.4)) + 0.4 * bump(uAt(7.8), uAt(9.6)) - 0.4 * bump(uAt(10.6), uAt(11.9)) + 0.3 * bump(K.sit + 0.3, K.getUp);
      const perk = 0.2 + 0.5 * bump(uAt(1.3), uAt(2.8)) + 0.8 * bump(uAt(3.1), uAt(4.4)) + 0.7 * bump(uAt(10.6), uAt(11.9)) + 0.8 * ramp(uAt(14.3), uAt(14.6));
      const worried = Math.min(1, 1.3 * bump(uAt(6.9), uAt(8.9)) + 0.8 * bump(uAt(9.6), uAt(12.8)) + ramp(uAt(14.3), uAt(14.7))) * (1 - 0.4 * ramp(K.getUp, K.toDoor));
      // His head follows the run for the shears: round to watch, and back.
      const east = dirTo(WATCH2, on(1400, 0)), v1 = M.progress(t, uAt(12.25), uAt(12.7)), v2 = M.progress(t, uAt(13.2), uAt(13.65));
      const dir = turnTo(turnTo(face, east, v1), face, v2);
      // Bowled toward him by the spring: a startled hop, and he stays put.
      const hop = 14 * bump(K.spring + 0.05, K.spring + 0.35);
      const opts = { pose: "sit", rise: M.clamp(rise, 0, 1), tilt, perk: M.clamp(perk, 0, 1), worried, wag: worried > 0.2 ? 0 : 0.15, hop };
      if (stepping) Object.assign(opts, { pose: "trot", u: -t * 2.2, stride: 0.5 * bump(uAt(9.9), uAt(10.6)) });
      return { p, dir, turning: (v1 > 0 && v1 < 1) || (v2 > 0 && v2 < 1), opts };
    }
    if (t < K.push + 0.8) {
      // Sat where he was, he turns to watch him run to the door and open
      // it (ears up), and round again as he comes back for the tree.
      const v1 = M.progress(t, K.toDoor + 0.2, K.toDoor + 0.6), v2 = M.progress(t, K.doorBack + 1.6, K.doorBack + 2.0);
      const dir = turnTo(turnTo(face, dirTo(WATCH2, DOOR), v1), dirTo(WATCH2, TRUNK), v2);
      return { p: WATCH2, dir, turning: (v1 > 0 && v1 < 1) || (v2 > 0 && v2 < 1), opts: { pose: "sit", worried: 0.4, perk: 0.3 + 0.6 * bump(K.openDoor - 0.2, K.openDoor + 1.0), tilt: 0.25 * bump(K.openDoor, K.openDoor + 1.2), wag: 0.1 } };
    }
    if (t < K.push + 2.6) return tr(WATCH2, DOORSIDE, K.push + 0.8, K.push + 2.6, { wag: 0.3 });
    if (t < K.fetch - 1.6) {
      // Sat by the house, watching the doorway: up at the spring-back,
      // a jump at the fling, worried after.
      const v = M.progress(t, K.push + 2.6, K.push + 2.9);
      const rise = bump(K.recoil - 0.05, K.fume + 0.4) + bump(K.bounce, K.bounce + 1.2);
      const worried = Math.min(1, 0.3 + 0.7 * ramp(K.recoil, K.recoil + 0.2)) * (1 - 0.5 * ramp(K.realize + 3, K.realize + 5));
      return { p: DOORSIDE, dir: turnTo(dirTo(WATCH2, DOORSIDE), dirTo(DOORSIDE, DOOR), v), turning: v > 0 && v < 1,
        opts: { pose: "sit", rise: M.clamp(rise, 0, 1), worried, perk: 0.3 + 0.6 * bump(K.shove, K.recoil + 0.5), tilt: 0.3 * bump(K.fume, K.charge) - 0.3 * bump(K.realize + 1, K.realize + 4), hop: 12 * bump(K.bounce + 0.05, K.bounce + 0.3) } };
    }
    if (t < K.fetch - 0.4) return tr(DOORSIDE, BAGSIDE, K.fetch - 1.6, K.fetch - 0.4, { wag: 0.2, worried: 0.4 });
    if (t < sproing) {
      // Sat south of the tree for the re-bag, head tilting at the hug,
      // ears up and a wag at the thumbs-up.
      const v = M.progress(t, K.fetch - 0.4, K.fetch - 0.1);
      return { p: BAGSIDE, dir: turnTo(dirTo(DOORSIDE, BAGSIDE), dirTo(BAGSIDE, BAGGED), v), turning: v > 0 && v < 1,
        opts: { pose: "sit", worried: 0.3 * (1 - ramp(K.rebag + 2.0, K.rebag + 2.3)), tilt: 0.3 * bump(K.rebag + 0.4, K.rebag + 1.8), perk: 0.3 + 0.6 * ramp(K.rebag + 2.0, K.rebag + 2.3), wag: 0.5 * ramp(K.rebag + 2.0, K.rebag + 2.3) } };
    }
    if (t < bolt) {
      // SPROING, the netting flying, him flung back this way: a startled hop up.
      return { p: BAGSIDE, dir: dirTo(BAGSIDE, BAGGED), opts: { pose: "sit", rise: ramp(sproing, sproing + 0.15), worried: 1, perk: 1, hop: 16 * bump(sproing, bolt) } };
    }
    // The bolt: a flat-out gallop through the open door and in, ears flying.
    const u = M.progress(t, bolt, gone), a = u < 0.65 ? BAGSIDE : DOOROUT2, b = u < 0.65 ? DOOROUT2 : DOORIN, k = u < 0.65 ? u / 0.65 : (u - 0.65) / 0.35;
    // He spins round to run, and swings in square to the door at the step.
    const v = M.progress(t, bolt, bolt + 0.15), w = M.progress(u, 0.58, 0.74);
    const heading = turnTo(turnTo(dirTo(BAGSIDE, BAGGED), dirTo(BAGSIDE, DOOROUT2), v), dirTo(DOOROUT2, DOORIN), w);
    return { p: seg(a, b, k), dir: heading, turning: v < 1 || (w > 0 && w < 1), opts: { pose: "gallop", u: t * 3.4, worried: 1 } };
  },
  dogFigure(prims, cam, story, t) {
    const d = Scene1.dogAt(story);
    if (!d || d.p[1] > World.DOOR.z + 0.1) return;
    const G = GROUND, line = { at: (px, py) => [d.p[0] + (d.dir[0] * (px - 1000)) / 100, (G - py) / 100, d.p[1] + (d.dir[1] * (px - 1000)) / 100], dir: [d.dir[0], 0, d.dir[1]] };
    const Tr = World.stageTransform(cam, line, 1000, true);
    if (!Tr) return;
    const at = [d.p[0], 0.3, d.p[1]];
    // Turning through end on to the camera, he narrows, so the flip of
    // which way he faces on screen doesn't pop.
    // Never thinner than a three-quarter view, though: at least 0.6 as wide
    // as side on, however the plane and the turn narrow him together.
    const side = Math.abs(d.dir[0] * cam.r[0] + d.dir[1] * cam.r[2]), wideNow = Math.hypot(Tr.a, Tr.b) / Tr.scale;
    const squash = d.turning ? Math.min(1, Math.max(0.6 / Math.max(wideNow, 0.01), 0.35, Math.min(1, side / 0.5))) : 1;
    const hop = d.opts.hop || 0;
    // Going in at the door, the part of him past the wall's plane shows only
    // through the opening, so the jamb and the dark hall take him in stages.
    const D = World.DOOR, wallX = d.dir[1] > 0.3 ? 1000 + ((D.z - d.p[1]) / d.dir[1]) * 100 : null;
    const hole = [[D.x0, 0, D.z], [D.x1, 0, D.z], [D.x1, D.h, D.z], [D.x0, D.h, D.z]].map((q) => cam.project(q));
    prims.push({ d: cam.depth(at), at, draw: (ctx) => {
      const body = () => { ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f); ctx.translate(1000, 0); ctx.scale(squash, 1); ctx.translate(-1000, 0); Scene1.shadow(ctx, 1000, 32); Pets.dog(ctx, 1000, G - hop, t, d.opts); ctx.restore(); };
      const half = (inside) => { ctx.save(); ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f); ctx.beginPath(); if (inside) ctx.rect(wallX, -1e4, 1e5, 3e4); else ctx.rect(wallX - 1e5, -1e4, 1e5, 3e4); ctx.restore(); };
      // Out of the door, he barks at the truck: it says where to look. Once
      // he's on the step, and off to his west side, clear of the doorway
      // and his wife in it.
      const bark = story >= 4.2 && story < 5.4 ? cam.project([d.p[0] - 1.0, 0.8, d.p[1]]) : null;
      if (bark) {
        ctx.save(); ctx.font = "bold italic 24px sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round";
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.strokeText("woof! woof!", bark.x, bark.y - 10);
        ctx.fillStyle = "#5a3a1a"; ctx.fillText("woof! woof!", bark.x, bark.y - 10); ctx.restore();
      }
      if (wallX == null || wallX > 1100 || hole.some((q) => !q)) return body();
      ctx.save(); half(false); ctx.clip(); body(); ctx.restore();
      ctx.save(); ctx.beginPath(); hole.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.clip();
      half(true); ctx.clip(); body(); ctx.fillStyle = "rgba(20,15,10,0.35)"; ctx.fillRect(-1e4, -1e4, 3e4, 3e4); ctx.restore();
    } });
  },

  // His wife at the front door, seen only through the opening: she opens
  // it to let the dog out and, it being snowy, shuts it again once he's
  // down the path (CARD.scene1 `wifeOpens`, `wifeShuts`; the door's swing
  // is World's `doorOpen`). Standing just inside, looking out.
  wifeFigure(behind, cam, story, t) {
    const K = CARD.scene1, M = Motion, G = GROUND, D = World.DOOR;
    if (story < K.wifeOpens - 0.1 || story > K.wifeShuts + 0.6) return;
    // On the latch side (east), clear of the door as it swings in.
    const P = [12.75, 16.45];
    const line = { at: (px, py) => [P[0], (G - py) / 100, P[1] - (px - 1000) / 100], dir: [0, 0, -1] };
    const Tr = World.stageTransform(cam, line, 1000, true);
    const hole = [[D.x0, 0, D.z], [D.x1, 0, D.z], [D.x1, D.h, D.z], [D.x0, D.h, D.z]].map((q) => cam.project(q));
    if (!Tr || hole.some((q) => !q)) return;
    // A hand out to the door as it swings, then at her side; a look down
    // the path after the dog.
    const bumpOf = (x, a, b) => Math.max(0, Math.sin(Math.PI * M.progress(x, a, b)));
    const reach = Math.max(bumpOf(story, K.wifeOpens - 0.1, K.wifeOpens + 0.55), bumpOf(story, K.wifeShuts - 0.15, K.wifeShuts + 0.5));
    // Once the dog is out, a little shiver at the snow blowing in, arms
    // hugged to her; then she shuts it.
    const brr = bumpOf(story, K.wifeShuts - 0.6, K.wifeShuts - 0.05), hug = brr > 0.05 && reach < 0.3;
    const pose = { x: 1000 + 1.6 * brr * Math.sin(t * 75), facing: 1, turn: 1, hip: 52 - 3 * brr, lean: 0.08 * reach, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }], tilt: 0, steam: 0, mood: "calm", time: t,
      hands: hug ? [{ local: true, x: 14, y: -84 }, { local: true, x: 16, y: -80 }] : [null, reach > 0.05 ? { local: true, x: M.lerp(-6, 30, reach), y: M.lerp(-50, -88, reach) } : null],
      headTilt: 0.15 * M.smooth(M.progress(story, K.wifeOpens + 0.6, K.wifeOpens + 1.0)), paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };
    behind.push({ d: cam.depth([P[0], 1, P[1]]), at: [P[0], 1, P[1]], draw: (ctx) => {
      ctx.save();
      ctx.beginPath(); hole.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.clip();
      ctx.setTransform(Tr.a, Tr.b, Tr.c, Tr.d, Tr.e, Tr.f);
      Robot.draw(ctx, pose, G);
      ctx.restore();
    } });
  },

  // A soft shadow on the ground, centred at x.
  shadow(ctx, x, rx) {
    ctx.fillStyle = "rgba(60,80,100,0.16)";
    ctx.beginPath(); ctx.ellipse(x, GROUND + 1, rx, 6, 0, 0, 7); ctx.fill();
  },

  // Scissors (open by `open`), the same bent useless, or long-handled
  // pruning shears between his hands.
  tool(ctx, tl) {
    ctx.save();
    ctx.lineCap = "round";
    if (tl.kind === "shears") {
      const pivot = { x: (tl.a.x + tl.b.x) / 2 + 24 * tl.facing, y: (tl.a.y + tl.b.y) / 2 + 8 };
      ctx.strokeStyle = "#b03a2e"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(tl.a.x, tl.a.y); ctx.lineTo(pivot.x, pivot.y); ctx.moveTo(tl.b.x, tl.b.y); ctx.lineTo(pivot.x, pivot.y); ctx.stroke();
      ctx.strokeStyle = "#9aa3ab"; ctx.lineWidth = 4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(pivot.x, pivot.y);
        ctx.lineTo(pivot.x + 20 * tl.facing, pivot.y + 6 + sgn * 9 * tl.open); ctx.stroke();
      }
    } else {
      // The blades point the way he faces (onto the knot).
      // Scissors at first sight: two long grey blades crossing at a screw,
      // and behind it, in his hand, two short shanks to two loops, apart.
      const sc = tl.scale || 2.2;
      ctx.translate(tl.at.x, tl.at.y); ctx.rotate(tl.spin || 0); ctx.scale(tl.facing === 1 ? -sc : sc, sc);
      const droop = tl.kind === "bent" ? 0.9 : 0, open = tl.open || 0.3, P = 2;
      ctx.lineJoin = "round";
      for (const sgn of [-1, 1]) {
        // A blade: wide at the screw, tapering to a point 22 out; dull ones bend down.
        const tipY = sgn * 7 * open + droop * 10;
        ctx.beginPath(); ctx.moveTo(P + 1.5, -sgn * 1.6);
        ctx.quadraticCurveTo(-9, sgn * 3 * open - sgn * 1.2 + droop * 2, -20, tipY);
        ctx.quadraticCurveTo(-9, sgn * 3 * open + sgn * 1.2 + droop * 2, P - 1.5, sgn * 1.2);
        ctx.closePath(); ctx.fillStyle = sgn < 0 ? "#c9d0d6" : "#aeb7bf"; ctx.fill();
        ctx.strokeStyle = "#5f6870"; ctx.lineWidth = 0.6; ctx.stroke();
        // Its shank and loop, on the other side of the screw.
        const ly = -sgn * (3.4 + 2 * open);
        ctx.strokeStyle = tl.loops || "#d9772b"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(P + 1.5, -sgn * 1.2); ctx.lineTo(P + 4.5, ly * 0.7); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(P + 7.8, ly, 3.4, 2.1, -sgn * 0.35, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = "#3d454c"; ctx.beginPath(); ctx.arc(P, 0, 1.1, 0, 7); ctx.fill();
    }
    ctx.restore();
  },

  // The netting, cut off and crumpled in a heap (or bunched in his hand).
  netting(ctx, at, shadow = true, size = 1) {
    if (size <= 0.02) return;
    ctx.save(); ctx.translate(at.x, at.y); ctx.scale(size, size); ctx.translate(-at.x, -at.y);
    // Crumpled empty netting: loops and tangles of the dark green mesh it
    // had on the tree, cream twine through it, nothing inside, a shadow
    // under it on the ground.
    if (shadow) { ctx.fillStyle = "rgba(60,80,100,0.15)"; ctx.beginPath(); ctx.ellipse(at.x, at.y, 40, 6, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#1d5226"; ctx.lineWidth = 3.5; ctx.lineJoin = "round";
    for (let i = 0; i < 9; i++) {
      const cx = at.x + (Motion.random(33, i) - 0.5) * 56, cy = at.y - 6 - Motion.random(34, i) * 12;
      ctx.beginPath(); ctx.ellipse(cx, cy, 8 + Motion.random(35, i) * 12, 4 + Motion.random(36, i) * 6, (Motion.random(37, i) - 0.5) * 1.2, 0, 7); ctx.stroke();
    }
    ctx.strokeStyle = "#efe6cc"; ctx.lineWidth = 1.2; ctx.lineJoin = "round";
    for (let i = 0; i < 9; i++) {
      const cx = at.x + (Motion.random(33, i) - 0.5) * 56, cy = at.y - 6 - Motion.random(34, i) * 12;
      const rx = 8 + Motion.random(35, i) * 12, ry = 4 + Motion.random(36, i) * 6;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, (Motion.random(37, i) - 0.5) * 1.2, 0, 7); ctx.stroke();
    }
    ctx.strokeStyle = "#d8cba6"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      const x0 = at.x + (Motion.random(38, i) - 0.5) * 60, x1 = x0 + (Motion.random(39, i) - 0.5) * 30;
      ctx.beginPath(); ctx.moveTo(x0, at.y - 2); ctx.lineTo(x1, at.y - 12 - Motion.random(40, i) * 10); ctx.stroke();
    }
    ctx.restore();
  },

  // The netting over him: the same fine mesh as on the tree (a lighter
  // green, cream twine through it), cinched into a narrow bundle from over
  // his head to his knees, arms pinned, with a window at his face where
  // only a few fine strands cross and one eye peeks out. While `u` < 1 it's
  // still flying from `from` (the tree's netted middle, {top, bot}) onto
  // him, on an arc.
  bag(ctx, pose, u, from, slip = 0) {
    if (u >= 1) return Scene1.bagOn(ctx, pose, slip);
    const G = GROUND, M = Motion, J = Robot.joints(pose, G), w = (p) => Robot.localToWorld(pose, G, p);
    const fwd = { x: Math.cos(pose.lean), y: Math.sin(pose.lean) };
    const at = (b, up, out) => w({ x: b.x + J.up.x * up + fwd.x * out, y: b.y + J.up.y * up + fwd.y * out });
    let t = at(J.neck, 40, 0), k = w(J.legs[1].joint);
    let wt = 14, wk = 18;
    if (u < 1 && from) {
      const e = M.smooth(u), arc = 80 * Math.sin(Math.PI * u);
      t = { x: M.lerp(from.top.x, t.x, e), y: M.lerp(from.top.y, t.y, e) - arc };
      k = { x: M.lerp(from.bot.x, k.x, e), y: M.lerp(from.bot.y, k.y, e) - arc };
      wt = M.lerp(30, wt, e); wk = M.lerp(34, wk, e);
    }
    // The tube's sides, square to its own axis (it lies down with him).
    const ax = k.x - t.x, ay = k.y - t.y, n = Math.hypot(ax, ay) || 1, nx = -ay / n, ny = ax / n;
    const tube = () => { ctx.moveTo(t.x + nx * wt, t.y + ny * wt); ctx.lineTo(t.x - nx * wt, t.y - ny * wt); ctx.lineTo(k.x - nx * wk, k.y - ny * wk); ctx.lineTo(k.x + nx * wk, k.y + ny * wk); ctx.closePath(); };
    const hc = at(J.neck, 14, 16);
    // Diagonal strands both ways across the tube's box; the clip keeps
    // them to the tube (or the face window).
    const x0 = Math.min(t.x, k.x) - 70, x1 = Math.max(t.x, k.x) + 70, y0 = Math.min(t.y, k.y) - 70, y1 = Math.max(t.y, k.y) + 70, h = y1 - y0;
    const mesh = (color, width, step) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      for (let x = x0 - h; x < x1 + h; x += step) {
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + h, y1); ctx.moveTo(x + h, y0); ctx.lineTo(x, y1); ctx.stroke();
      }
    };
    ctx.save();
    // The tube, less a window at his face (once it's on him).
    ctx.beginPath(); tube();
    if (u >= 1) ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7);
    ctx.fillStyle = "rgba(63,143,74,0.22)"; ctx.fill("evenodd");
    ctx.clip("evenodd");
    mesh("#3f8f4a", 1.6, 12);
    mesh("#efe6cc", 1.0, 24);
    ctx.restore();
    if (u >= 1) {
      // Over his face, only a few fine strands.
      ctx.save(); ctx.beginPath(); ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7); ctx.clip();
      ctx.globalAlpha = 0.6; mesh("#efe6cc", 0.8, 14); ctx.restore();
    }
    // The cinch at the top: the knot of twine.
    ctx.fillStyle = "#efe6cc"; ctx.beginPath(); ctx.arc(t.x, t.y - 3, 4, 0, 7); ctx.fill();
  },

  // The netting on him: the outline of all of him side on (antenna tip,
  // head, torso, legs to his ankles) plus a margin, cinched at the
  // antenna and the ankles, in the tree's dark mesh, with a window at his
  // face where only a few fine strands cross.
  // `slip` 0..1: wriggling, it rides off over his head and fades.
  bagOn(ctx, pose, slip = 0) {
    const G = GROUND, S = Robot.size, J = Robot.joints(pose, G), w0 = (p) => Robot.localToWorld(pose, G, p);
    const up = J.up, side = { x: -up.y, y: up.x };
    const w = (p) => w0({ x: p.x + up.x * 90 * slip, y: p.y + up.y * 90 * slip });
    ctx.save(); ctx.globalAlpha = 1 - slip * slip;
    const pt = (b, a, o) => w({ x: b.x + up.x * a + side.x * o, y: b.y + up.y * a + side.y * o });
    const pts = [
      pt(J.neck, S.headH + 16, 0), // the antenna
      pt(J.neck, S.headH, -S.headW / 2 - 6), pt(J.neck, S.headH, S.headW / 2 + 6),
      pt(J.hip, S.torso, -S.width / 2 - 7), pt(J.hip, S.torso, S.width / 2 + 7),
      pt(J.hip, 0, -S.width / 2 - 7), pt(J.hip, 0, S.width / 2 + 7),
      w(J.legs[0].joint), w(J.legs[1].joint), w(J.legs[0].end), w(J.legs[1].end),
    ];
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const out = pts.map((p) => { const dx = p.x - cx, dy = p.y - cy, n = Math.hypot(dx, dy) || 1; return { x: p.x + (dx / n) * 6, y: p.y + (dy / n) * 6 }; });
    const sorted = out.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], hi = [];
    for (const q of sorted) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = sorted.length - 1; i >= 0; i--) { const q = sorted[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    const hull = lo.slice(0, -1).concat(hi.slice(0, -1));
    const hc = w({ x: J.neck.x + up.x * 14 + Math.cos(pose.lean) * 16, y: J.neck.y + up.y * 14 + Math.sin(pose.lean) * 16 });
    const xs = hull.map((p) => p.x), ys = hull.map((p) => p.y);
    const x0 = Math.min(...xs) - 10, x1 = Math.max(...xs) + 10, y0 = Math.min(...ys) - 10, y1 = Math.max(...ys) + 10, h = y1 - y0;
    const mesh = (color, width, step) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      for (let x = x0 - h; x < x1 + h; x += step) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + h, y1); ctx.moveTo(x + h, y0); ctx.lineTo(x, y1); ctx.stroke(); }
    };
    ctx.save();
    ctx.beginPath(); hull.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7);
    ctx.fillStyle = "rgba(29,82,38,0.2)"; ctx.fill("evenodd");
    ctx.clip("evenodd");
    mesh("#1d5226", 1.8, 11);
    mesh("#efe6cc", 1.0, 22);
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.ellipse(hc.x, hc.y, 13, 12, 0, 0, 7); ctx.clip();
    ctx.globalAlpha = 0.6; mesh("#efe6cc", 0.8, 14); ctx.restore();
    // The cinches: knots of twine at the antenna and the ankles.
    ctx.fillStyle = "#efe6cc";
    for (const p of [out[0], { x: (out[9].x + out[10].x) / 2, y: (out[9].y + out[10].y) / 2 }]) { ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); }
    ctx.restore();
  },

  // The idea, in a big thought bubble above him (at x, y on screen, kept
  // on screen): first the open tree going at the doorway and bumping the
  // frame, then the wrapped bundle, netting criss-crossed, sliding right
  // through. `u` 0..1 runs the two.
  idea(ctx, x, y, u, flip = false) {
    const W = 960, rx = 215, ry = 145;
    const cx = Math.min(W - rx - 20, Math.max(rx + 20, x - 60)), cy = Math.max(ry + 16, y - ry - 110);
    const M_lerp = Motion.lerp;
    ctx.save();
    ctx.fillStyle = "#f4f8fc"; ctx.strokeStyle = "#5f7890"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
    // The trail: from his head to the bubble's nearest edge, on top of it.
    const ang = Math.atan2(y - 10 - cy, x - cx), ex = cx + Math.cos(ang) * rx, ey = cy + Math.sin(ang) * ry;
    for (const [k, r] of [[0.15, 5], [0.4, 8], [0.7, 12]]) { ctx.beginPath(); ctx.arc(M_lerp(x, ex, k), M_lerp(y - 10, ey, k), r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 6, ry - 6, 0, 0, 7); ctx.clip();
    // Drawn the way the shot sees it: the door on the side it's really on.
    if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
    let bumpAt = null;
    // The house front and its door, the doorway dark.
    const g = cy + 70, dx = cx + 60;
    ctx.fillStyle = "#eef3f7"; ctx.fillRect(cx - rx, g, rx * 2, ry);
    ctx.fillStyle = "#e3ecf4"; ctx.fillRect(cx - rx, cy - ry, rx * 2, g - cy + ry);
    ctx.fillStyle = "#2a1d15"; ctx.fillRect(dx - 18, g - 90, 36, 90);
    ctx.fillStyle = "#fffaf0"; ctx.fillRect(dx - 24, g - 96, 6, 96); ctx.fillRect(dx + 18, g - 96, 6, 96); ctx.fillRect(dx - 24, g - 96, 48, 6);
    const tri = (tipX, half, len, netted) => {
      ctx.fillStyle = "#2f7a3a"; ctx.strokeStyle = "#1d5226"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tipX, g - 45); ctx.lineTo(tipX - len, g - 45 - half); ctx.lineTo(tipX - len, g - 45 + half); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#6b4423"; ctx.fillRect(tipX - len - 14, g - 49, 14, 8);
      if (!netted) {
        // Branch tips along both sides, like the real tree.
        ctx.fillStyle = "#26662f";
        for (let i = 10; i < len; i += 14) {
          const hh = half * (i / len);
          for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tipX - i - 5, g - 45 + sg * hh); ctx.lineTo(tipX - i, g - 45 + sg * (hh + 10)); ctx.lineTo(tipX - i + 5, g - 45 + sg * hh); ctx.fill(); }
        }
      }
      if (netted) {
        ctx.strokeStyle = "#f5f0e1"; ctx.lineWidth = 1.2;
        for (let i = 6; i < len; i += 9) { const h = half * (i / len); ctx.beginPath(); ctx.moveTo(tipX - i, g - 45 - h); ctx.lineTo(tipX - i - 9, g - 45 + h); ctx.moveTo(tipX - i, g - 45 + h); ctx.lineTo(tipX - i - 9, g - 45 - h); ctx.stroke(); }
      }
    };
    if (u < 0.5) {
      // The open tree: in it goes, and stops dead at the frame, wobbling.
      const v = Math.min(1, u / 0.3), bump = u > 0.3 ? Math.sin((u - 0.3) * 60) * 3 * (1 - (u - 0.3) / 0.2) : 0;
      tri(dx - 150 + 150 * v + bump - (u > 0.3 ? 0 : 0), 56, 120, false);
      if (u > 0.3) bumpAt = { x: flip ? 2 * cx - (dx - 70) : dx - 70, y: cy - 40 };
    } else {
      // The wrapped bundle: straight through.
      // All the way through, and gone inside.
      const v = Math.min(1, (u - 0.5) / 0.45);
      tri(dx - 120 + 300 * v, 14, 120, true);
    }
    // Inside the house, past the door, it's out of sight.
    ctx.fillStyle = "#e3ecf4"; ctx.fillRect(dx + 24, cy - ry, cx + rx - dx, g - cy + ry);
    ctx.restore();
    if (bumpAt) { ctx.fillStyle = "#c0392b"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.fillText("bump!", bumpAt.x, bumpAt.y); ctx.textAlign = "left"; }
  },

  // His tool stash: a hatch in his chest, its lid swung up `open` (0..1),
  // the dark inside showing, a glint of tools.
  hatch(ctx, pose, open) {
    const q = Robot.spot(pose, GROUND, "chest"), f = pose.facing * Robot.turnScale(pose);
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(f, 1);
    ctx.fillStyle = "#1f2732"; ctx.fillRect(-2, -6, 13, 11);
    ctx.strokeStyle = "#9aa3ab"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, 3); ctx.lineTo(8, -3); ctx.stroke();
    // The lid, hinged at the top, swinging up and out.
    ctx.fillStyle = "#b8c6d4"; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.rect(-2, -6 - 11 * open, 13, 11 * (1 - 0.15 * open)); ctx.fill(); ctx.stroke();
    ctx.restore();
  },

  // A puff of snow and needles thrown off when the branches burst open, `dt`
  // seconds after.
  puff(ctx, dt, x) {
    if (dt < 0 || dt > 0.7) return;
    for (let i = 0; i < 14; i++) {
      const a = Motion.random(41, i) * Math.PI - Math.PI, r = 30 + dt * (90 + Motion.random(42, i) * 80);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - dt / 0.7)})`;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 1.3, GROUND - 40 + Math.sin(a) * r * 0.6, 5 + dt * 10, 0, 7); ctx.fill();
    }
  },

  // Music notes over his head while things are going well.
  notes(ctx, t, pose) {
    ctx.fillStyle = "#123"; ctx.font = "bold 28px sans-serif";
    for (let i = 0; i < 2; i++) {
      const age = (t * 0.9 + i / 2) % 1;
      ctx.globalAlpha = 1 - age;
      ctx.fillText(i ? "♫" : "♪", pose.x + 10 + age * 20 + i * 8, GROUND - 150 - age * 40);
    }
    ctx.globalAlpha = 1;
  },

  // Snow falling over every shot, the same flakes at the same second
  // however you scrub.
  snowfall(ctx, t, W, H) {
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 80; i++) {
      const x = Motion.random(1, i) * W, speed = 20 + Motion.random(2, i) * 25;
      const y = (Motion.random(4, i) * H + t * speed) % H;
      ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 6, y, 1.2 + Motion.random(5, i) * 1.6, 0, 7); ctx.fill();
    }
  },

  // Dazed stars circling over his head.
  stars(ctx, t, pose) {
    const head = Robot.localToWorld(pose, GROUND, { x: 0, y: -pose.hip - 60 });
    ctx.fillStyle = "#f2c230";
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * 2 * Math.PI) / 3;
      const x = head.x + Math.cos(a) * 22, y = head.y - 30 + Math.sin(a) * 7;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 2.5 : 6, b = (k * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(x + r * Math.cos(b), y + r * Math.sin(b));
      }
      ctx.closePath(); ctx.fill();
    }
  },
};
