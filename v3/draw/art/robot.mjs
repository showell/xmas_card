// A copy of v1's robot.js (repo root), the art the showrunner likes, made a
// module: cribbed, never imported. Only the lines marked v3 differ.
import { Motion } from "./motion.mjs"; // v3
// The robot man, side on. A pose says where he stands and how he holds
// himself; this module works out the joints and draws him. Lengths are
// pixels, measured up from his feet.
//
// A pose: x (between the feet, on the ground), facing (+1 right, -1 left),
// turn (0..1, how side-on he is, narrow mid-turn), hip (hip height), lean
// (radians, forward positive, bending at the hip), feet ([far, near], each
// { dx, lift } forward of x), hands ([far, near], each a world point, or a
// point in his own frame as { local: true, x, y }, or null to hang), tilt
// (radians, the whole body falling forward about the feet), steam (0..1),
// mood ("calm", "strain" or "cross"), time (seconds, for steam and blinks).
"use strict";

const Robot = {
  size: { thigh: 27, shin: 27, torso: 46, width: 32, neck: 5, headW: 30, headH: 26, upper: 26, fore: 26 },
  paint: "#9fb3c8", trim: "#4f6378", dark: "#7a8da3",

  // The joints, in his own frame: x forward, y down, origin between his feet.
  joints(pose, ground) {
    const S = Robot.size;
    const hip = { x: -pose.lean * 20, y: -pose.hip }; // leaning in, the hips go back to balance
    const up = { x: Math.sin(pose.lean), y: -Math.cos(pose.lean) };
    const shoulder = { x: hip.x + up.x * (S.torso - 8), y: hip.y + up.y * (S.torso - 8) };
    const neck = { x: hip.x + up.x * (S.torso + S.neck), y: hip.y + up.y * (S.torso + S.neck) };
    const legs = pose.feet.map((f) => {
      const foot = { x: f.dx, y: -f.lift };
      return { foot, ...Motion.reach(hip, foot, S.thigh, S.shin, -1) };
    });
    const arms = pose.hands.map((h, i) => {
      let target;
      if (!h) {
        const swing = pose.armSwing ? pose.armSwing * (i === 0 ? 1 : -1) : 0;
        target = { x: shoulder.x + swing * 14, y: shoulder.y + 48 };
      } else if (h.local) {
        target = { x: h.x, y: h.y };
      } else {
        target = Robot.toLocal(pose, ground, h);
      }
      return Motion.reach(shoulder, target, S.upper, S.fore, 1);
    });
    return { hip, up, shoulder, neck, legs, arms };
  },

  // A world point in his own frame.
  toLocal(pose, ground, p) {
    const lift = Robot.lyingLift(pose);
    const lx = (p.x - pose.x) * pose.facing / Robot.turnScale(pose);
    const ly = p.y - ground + lift;
    const c = Math.cos(pose.tilt), s = Math.sin(pose.tilt);
    return { x: lx * c + ly * s, y: -lx * s + ly * c };
  },

  // A point in his own frame, in the world.
  localToWorld(pose, ground, p) {
    const c = Math.cos(pose.tilt), s = Math.sin(pose.tilt);
    return { x: pose.x + pose.facing * Robot.turnScale(pose) * (p.x * c - p.y * s), y: ground - Robot.lyingLift(pose) + p.x * s + p.y * c };
  },

  // Where his hand `i` (0 far, 1 near) is, in the world.
  handAt(pose, ground, i) {
    return Robot.localToWorld(pose, ground, Robot.joints(pose, ground).arms[i].end);
  },

  // Spots on his body an ornament can stick to, in the world: "chest",
  // "head", "brow" (the top front corner of his head, clear of the eye),
  // "belly", "back" and "bolt".
  spot(pose, ground, name) {
    const J = Robot.joints(pose, ground);
    const fwd = { x: Math.cos(pose.lean), y: Math.sin(pose.lean) };
    const at = (base, up, out) => ({ x: base.x + J.up.x * up + fwd.x * out, y: base.y + J.up.y * up + fwd.y * out });
    // "bolt" is the bolt on his back's edge; "back" is where an ornament
    // hooked on it hangs, against his back below it.
    const local = { chest: at(J.hip, 30, 17), belly: at(J.hip, 12, 17), bolt: at(J.hip, 42, -16), back: at(J.hip, 30, -25), head: at(J.neck, 14, 16), brow: at(J.neck, 27, 13) }[name];
    return Robot.localToWorld(pose, ground, local);
  },

  turnScale: (pose) => Math.max(0.45, pose.turn == null ? 1 : pose.turn),
  // Falling forward, his front would sink into the floor; this keeps him on it.
  // How far to lift him so the lowest point of him (feet, the corners of
  // his torso and head, as tilted) just touches the ground: lying flat
  // either way, he rests on it rather than floating or sinking.
  lyingLift(pose) {
    if (!pose.tilt) return 0;
    const S = Robot.size, hx = -pose.lean * 20, hy = -pose.hip;
    const ux = Math.sin(pose.lean), uy = -Math.cos(pose.lean), px = -uy, py = ux;
    const pts = [[0, 0]];
    for (const [along, half] of [[0, S.width / 2], [S.torso, S.width / 2], [S.torso + S.neck + S.headH, S.headW / 2]]) {
      for (const sgn of [-1, 1]) pts.push([hx + ux * along + px * half * sgn, hy + uy * along + py * half * sgn]);
    }
    const c = Math.cos(pose.tilt), s = Math.sin(pose.tilt);
    return Math.max(0, ...pts.map(([x, y]) => x * s + y * c));
  },

  frame(ctx, pose, ground) {
    ctx.translate(pose.x, ground - Robot.lyingLift(pose));
    ctx.scale(pose.facing * Robot.turnScale(pose), 1);
    ctx.rotate(pose.tilt);
  },

  limb(ctx, a, j, b, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(j.x, j.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = Robot.trim;
    ctx.beginPath(); ctx.arc(j.x, j.y, width * 0.55, 0, 7); ctx.fill();
  },

  foot(ctx, p, color) {
    ctx.fillStyle = color;
    ctx.fillRect(p.x - 6, p.y - 6, 17, 7);
  },

  // The far leg and far arm, behind the body and behind anything he carries.
  drawBack(ctx, pose, ground) {
    const J = Robot.joints(pose, ground);
    ctx.save(); Robot.frame(ctx, pose, ground);
    const leg = J.legs[0];
    Robot.limb(ctx, J.hip, leg.joint, leg.end, pose.dark || Robot.dark, 9);
    Robot.foot(ctx, leg.end, Robot.trim);
    const arm = J.arms[0];
    Robot.limb(ctx, J.shoulder, arm.joint, arm.end, pose.dark || Robot.dark, 8);
    Robot.hand(ctx, arm.end, pose);
    ctx.restore();
  },

  // His magnetism control, on the near forearm (`dial` 0..1, how strong): a
  // magnet, three level bars, a slider and an amber light. A point on the
  // panel, `a` along the forearm from its middle and `o` up off it, in his
  // own frame.
  panelPoint(arm, a, o) {
    const dx = arm.end.x - arm.joint.x, dy = arm.end.y - arm.joint.y, n = Math.hypot(dx, dy) || 1, v = { x: dx / n, y: dy / n };
    const m = { x: (arm.joint.x + arm.end.x) / 2, y: (arm.joint.y + arm.end.y) / 2 };
    return { x: m.x + v.x * a + v.y * o, y: m.y + v.y * a - v.x * o };
  },
  // Where his far hand takes the slider: just above its knob, so the bars
  // and the light stay in view.
  dialGrip(pose, ground) {
    return Robot.panelPoint(Robot.joints(pose, ground).arms[1], 1 + 6 * pose.dial, 8.5);
  },
  dialPanel(ctx, arm, dial) {
    const P = (a, o) => Robot.panelPoint(arm, a, o);
    const ang = Math.atan2(arm.end.y - arm.joint.y, arm.end.x - arm.joint.x), c = P(0, 2);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(ang);
    ctx.fillStyle = "#2b3440"; ctx.strokeStyle = "#cfd8e2"; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.roundRect(-10, -5, 20, 8, 1.5); ctx.fill(); ctx.stroke();
    // The magnet: a red horseshoe, silver tips.
    ctx.strokeStyle = "#d63a2f"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(-7, -1.6, 1.8, Math.PI * 0.5, Math.PI * 1.5, true); ctx.stroke();
    ctx.fillStyle = "#e8eef4"; ctx.fillRect(-7.2, -4.2, 1.6, 1); ctx.fillRect(-7.2, 0.0, 1.6, 1);
    // Three bars, lit by strength.
    for (let k = 0; k < 3; k++) { ctx.fillStyle = dial > k / 3 + 0.05 ? "#f2b632" : "#4a5562"; ctx.fillRect(-4 + k * 1.8, -0.5 - k * 1.1, 1.3, 1.6 + k * 1.1); }
    // The slider: its track, the knob at the strength.
    ctx.fillStyle = "#11161c"; ctx.fillRect(1, -1.8, 7, 1.2);
    ctx.fillStyle = "#e8eef4"; ctx.fillRect(1 + 6 * dial - 0.6, -3.2, 1.6, 4);
    // The light: amber, bright with the strength.
    ctx.fillStyle = `rgba(255,190,60,${0.15 + 0.85 * dial})`; ctx.beginPath(); ctx.arc(9, -3.2, 1.3, 0, 7); ctx.fill();
    ctx.restore();
  },

  // The body, head and near leg: after the far limbs, before a carried load.
  drawBody(ctx, pose, ground) {
    const S = Robot.size;
    const J = Robot.joints(pose, ground);
    ctx.save(); Robot.frame(ctx, pose, ground);
    const leg = J.legs[1];
    // Torso: a box tilted with the lean, a chest panel and a belt.
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y); ctx.rotate(pose.lean);
    ctx.fillStyle = (pose.paint || Robot.paint); ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.width / 2, -S.torso, S.width, S.torso + 4, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = Robot.trim; ctx.fillRect(-S.width / 2, -4, S.width, 6);
    ctx.fillStyle = "#d9e4ee"; ctx.fillRect(2, -S.torso + 10, 10, 14);
    if (pose.wife) {
      // Her apron, with a heart on it.
      ctx.fillStyle = "#fffaf0"; ctx.fillRect(-2, -S.torso + 14, S.width / 2 + 3, S.torso - 6);
      ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.arc(7, -S.torso + 26, 3, 0, 7); ctx.arc(12, -S.torso + 26, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4.2, -S.torso + 27); ctx.lineTo(9.5, -S.torso + 33); ctx.lineTo(14.8, -S.torso + 27); ctx.fill();
    }
    ctx.fillStyle = pose.mood === "cross" ? "#e04848" : "#5fc96a";
    ctx.beginPath(); ctx.arc(7, -S.torso + 30, 2.5, 0, 7); ctx.fill();
    ctx.restore();
    Robot.head(ctx, pose, J);
    Robot.limb(ctx, J.hip, leg.joint, leg.end, (pose.paint || Robot.paint), 10);
    ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5;
    Robot.foot(ctx, leg.end, Robot.trim);
    ctx.restore();
  },

  // The near arm, drawn last so a hand grips over what it holds.
  drawFront(ctx, pose, ground) {
    const J = Robot.joints(pose, ground);
    ctx.save(); Robot.frame(ctx, pose, ground);
    const arm = J.arms[1];
    Robot.limb(ctx, J.shoulder, arm.joint, arm.end, (pose.paint || Robot.paint), 9);
    Robot.hand(ctx, arm.end, pose);
    // The magnetism panel on this forearm, and the far hand at its slider,
    // drawn over it (the far arm itself stays behind).
    if (pose.dial != null) {
      // Pinching the slider's knob: finger and thumb down on either side of
      // it, the hand just above.
      Robot.dialPanel(ctx, arm, pose.dial);
      const h = J.arms[0].end;
      ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2.4; ctx.lineCap = "round";
      for (const side of [-1.6, 1.6]) { const f = Robot.panelPoint(arm, 1 + 6 * pose.dial + side, 2.6); ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(f.x, f.y); ctx.stroke(); }
      Robot.hand(ctx, h, pose);
    }
    // A finger up, wagging (`finger`, its tilt in radians), for a telling-off.
    if (pose.finger != null) {
      ctx.save(); ctx.translate(arm.end.x, arm.end.y); ctx.rotate(pose.finger);
      ctx.fillStyle = Robot.trim; ctx.beginPath(); ctx.roundRect(-2, -15, 4.5, 13, 2.2); ctx.fill(); ctx.restore();
    }
    ctx.restore();
    Robot.steam(ctx, pose, ground, J);
    if (pose.bang) {
      // The penny drops: a "!" over his head, or the words given ("aha!").
      const p = Robot.localToWorld(pose, ground, { x: J.neck.x + J.up.x * 52, y: J.neck.y + J.up.y * 52 });
      const text = typeof pose.bang === "string" ? pose.bang : "!";
      ctx.fillStyle = "#e8b923"; ctx.strokeStyle = "#7a5a10"; ctx.lineWidth = 2; ctx.font = text === "!" ? "bold 64px sans-serif" : "bold 44px sans-serif";
      // Never mirrored, whichever way the figure's drawn.
      ctx.save(); const m = ctx.getTransform();
      if (m.a * m.d - m.b * m.c < 0) { ctx.translate(p.x, p.y); ctx.scale(-1, 1); ctx.translate(-p.x, -p.y); }
      ctx.textAlign = "center"; ctx.strokeText(text, p.x, p.y); ctx.fillText(text, p.x, p.y); ctx.restore();
    }
  },

  draw(ctx, pose, ground) {
    Robot.drawBack(ctx, pose, ground);
    Robot.drawBody(ctx, pose, ground);
    Robot.drawFront(ctx, pose, ground);
  },

  // A hand, or an oven mitt if he has them on.
  hand(ctx, p, pose) {
    ctx.fillStyle = pose.mitts ? "#d63a2f" : Robot.trim;
    ctx.beginPath();
    if (pose.mitts) ctx.roundRect(p.x - 7, p.y - 8, 14, 16, 6); else ctx.arc(p.x, p.y, pose.palm ? 9 : 5, 0, 7);
    ctx.fill();
    // A thumb up, when he gives one.
    if (pose.thumb) { ctx.fillRect(p.x - 2, p.y - 12, 4, 9); }
  },

  head(ctx, pose, J) {
    const S = Robot.size;
    ctx.save();
    ctx.translate(J.neck.x, J.neck.y);
    ctx.rotate(pose.lean * 0.5 + (pose.headTilt || 0));
    ctx.fillStyle = Robot.trim; ctx.fillRect(-4, 0, 8, S.neck + 2);
    ctx.fillStyle = (pose.paint || Robot.paint); ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.headW / 2, -S.headH, S.headW, S.headH, pose.wife ? 12 : 5); ctx.fill(); ctx.stroke();
    // Antenna: it droops when he's glum; its light red when he's cross,
    // flickering bright yellow on an idea.
    const droop = pose.droop || 0;
    ctx.beginPath(); ctx.moveTo(-2, -S.headH); ctx.quadraticCurveTo(-4 - 4 * droop, -S.headH - 10 + 4 * droop, -4 - 12 * droop, -S.headH - 12 + 12 * droop); ctx.stroke();
    const blink = pose.mood === "cross" && Math.sin(pose.time * 20) > 0, flicker = pose.mood === "aha" && Math.sin(pose.time * 30) > 0;
    ctx.fillStyle = blink ? "#ff3030" : pose.mood === "cross" ? "#902020" : flicker ? "#fff6a0" : "#f2c230";
    ctx.beginPath(); ctx.arc(-4 - 12 * droop, -S.headH - 12 + 12 * droop, pose.mood === "aha" ? 4.5 : 3, 0, 7); ctx.fill();
    if (flicker) { ctx.fillStyle = "rgba(255,240,120,0.5)"; ctx.beginPath(); ctx.arc(-4, -S.headH - 12, 9, 0, 7); ctx.fill(); }
    // The eye, on the side he faces; a brow that slants down when he strains.
    // Fogged by oven steam, the eye goes grey and blind.
    ctx.fillStyle = pose.fog ? `rgb(${255 - 70 * pose.fog},${255 - 70 * pose.fog},${255 - 65 * pose.fog})` : "#fff";
    ctx.beginPath(); ctx.arc(7, -14, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5; ctx.stroke();
    const squint = pose.mood === "strain" || pose.mood === "cross" ? 1 : 0;
    ctx.fillStyle = `rgba(28,36,48,${1 - (pose.fog || 0)})`; ctx.beginPath(); ctx.arc(9, -14 + squint, 3, 0, 7); ctx.fill();
    if (pose.wife) {
      // Her glasses, and a smile.
      ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(8, -14, 8, 0, 7); ctx.moveTo(0, -15); ctx.lineTo(-10, -17); ctx.stroke();
      ctx.beginPath(); ctx.arc(8, -7, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    if (pose.beam && !pose.wife) {
      // Beaming (v2's first smile): the eye a happy crescent, the brow
      // lifted and soft.
      ctx.fillStyle = (pose.paint || Robot.paint); ctx.beginPath(); ctx.arc(7, -14, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(1, -12); ctx.quadraticCurveTo(7, -20, 13, -12); ctx.stroke();
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(1, -24); ctx.quadraticCurveTo(8, -28, 15, -24); ctx.stroke();
    } else if (pose.blink) {
      // A blink: the lid down over the eye.
      ctx.fillStyle = (pose.paint || Robot.paint); ctx.beginPath(); ctx.arc(7, -14, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1, -14); ctx.lineTo(13, -14); ctx.stroke();
    } else if (pose.mood === "aha") {
      // Aha: the eye wide, the brow high. (v2's `eyeAt: "up"`: the pupil
      // rolled up and in, cross-eyed at his own brow.)
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(7, -14, 8, 0, 7); ctx.fill(); ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#1c2430"; ctx.beginPath(); if (pose.eyeAt === "up") ctx.arc(3, -19, 2.6, 0, 7); else ctx.arc(8, -14, 2.2, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -25); ctx.quadraticCurveTo(8, -31, 15, -26); ctx.stroke();
    } else if (pose.mood === "glum") {
      // Glum: the lid half down, the brow flat.
      ctx.fillStyle = (pose.paint || Robot.paint); ctx.fillRect(0, -21, 15, 7);
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(14, -14); ctx.stroke();
    } else if (squint) {
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(1, -23); ctx.lineTo(14, -19); ctx.stroke();
    } else if (pose.mood === "puzzled") {
      // Puzzled: the brow goes up.
      ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(1, -23); ctx.quadraticCurveTo(8, -29, 14, -25); ctx.stroke();
    }
    // Mouth: a grille, gritted when he strains.
    ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (pose.wife) { /* her smile is drawn with her glasses */ }
    else if (pose.beam) { ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.6; ctx.moveTo(1, -8); ctx.quadraticCurveTo(7.5, 0, 14, -8); }
    else if (pose.smile) { ctx.lineWidth = 2.6; ctx.moveTo(0, -8); ctx.quadraticCurveTo(8, 1, 15, -9); }
    else if (pose.mood === "strain") { for (let i = 0; i < 4; i++) { ctx.moveTo(2 + i * 3, -7); ctx.lineTo(2 + i * 3, -3); } ctx.moveTo(1, -5); ctx.lineTo(13, -5); }
    else { ctx.moveTo(3, -5); ctx.lineTo(12, -5); }
    ctx.stroke();
    ctx.restore();
  },

  // Seen from behind (the camera behind his facing): drawn square on to
  // the camera, origin between his feet, y up negative. No face: the back
  // of his head and its antenna, his back panel, both arms swinging,
  // fists, the legs stepping (from `feet`), and steam off his head. Walking
  // (`armSwing`, the stride's phase), his shoulders dip side to side and his
  // upper body bobs; cross, his shoulders hunch up round his head.
  backView(ctx, pose) {
    const S = Robot.size, hip = pose.hip, paint = pose.paint || Robot.paint;
    const ph = pose.armSwing || 0, hunch = pose.mood === "cross" ? 4 : 0;
    const top = -hip - S.torso - 2.5 * Math.abs(ph), headTop = top - S.neck - S.headH + hunch;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    pose.feet.forEach((f, i) => {
      const x = i ? 8 : -8, lift = f.lift;
      ctx.strokeStyle = i ? paint : Robot.dark; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(x, -hip); ctx.lineTo(x * 1.1, -hip / 2 - lift * 0.6); ctx.lineTo(x, -lift - 3); ctx.stroke();
      ctx.fillStyle = Robot.trim; ctx.fillRect(x - 7, -lift - 6, 14, 7);
    });
    // The upper body leans with the stride: the shoulder over the planted
    // leg dips.
    ctx.save(); ctx.translate(0, -hip); ctx.rotate(0.07 * ph); ctx.translate(0, hip);
    // The arms swing with the stride, seen end on: the fist going back
    // (toward us) rises and grows, the one going forward drops and shrinks.
    for (const side of [-1, 1]) {
      if (pose.reach) {
        // Arms full (`reach`): both arms forward round what he carries, the
        // forearms hidden by his body; no fists swing.
        ctx.strokeStyle = side < 0 ? Robot.dark : paint; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(side * 18, top + 8 - hunch); ctx.lineTo(side * 24, top + 26); ctx.lineTo(side * 12, top + 36); ctx.stroke();
        continue;
      }
      const back = ph * side, sh = { x: side * 18, y: top + 8 - hunch }, hand = { x: side * (23 + 2 * Math.abs(ph)), y: top + 48 - 9 * back };
      ctx.strokeStyle = side < 0 ? Robot.dark : paint; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(side * 22, top + 28 - 4 * back); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      ctx.fillStyle = Robot.trim; ctx.beginPath(); ctx.arc(hand.x, hand.y, 6 + 1.5 * back, 0, 7); ctx.fill();
    }
    // The torso from behind: a back panel with vents, the belt.
    ctx.fillStyle = paint; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.width / 2, top, S.width, S.torso + 4, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = Robot.dark; ctx.fillRect(-9, top + 8, 18, 22);
    ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-6, top + 12 + k * 5); ctx.lineTo(6, top + 12 + k * 5); ctx.stroke(); }
    ctx.fillStyle = Robot.trim; ctx.fillRect(-S.width / 2, -hip - 4, S.width, 6);
    // The back of his head: plain, a seam down its middle, a bolt in each
    // corner (nothing that could read as a face: three slots across it read
    // as a grille mouth), the antenna on top.
    ctx.fillStyle = Robot.trim; ctx.fillRect(-4, top - S.neck - 1 + hunch, 8, S.neck + 2 - hunch);
    ctx.fillStyle = paint; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.headW / 2, headTop, S.headW, S.headH, 5); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, headTop + 3); ctx.lineTo(0, headTop + S.headH - 3); ctx.stroke();
    ctx.fillStyle = Robot.trim; for (const [x, y] of [[-11, 4], [11, 4], [-11, S.headH - 4], [11, S.headH - 4]]) ctx.fillRect(x - 1.5, headTop + y - 1.5, 3, 3);
    ctx.beginPath(); ctx.moveTo(0, headTop); ctx.lineTo(0, headTop - 12); ctx.stroke();
    const blink = pose.mood === "cross" && Math.sin(pose.time * 20) > 0;
    ctx.fillStyle = blink ? "#ff3030" : pose.mood === "cross" ? "#902020" : "#f2c230";
    ctx.beginPath(); ctx.arc(0, headTop - 12, 3, 0, 7); ctx.fill();
    // Steam off the top of his head.
    const n = Math.round((pose.steam || 0) * 6);
    for (let i = 0; i < n; i++) {
      const age = (pose.time * 1.6 + i / n) % 1, drift = (Motion.random(3, i) - 0.5) * 30 * age;
      ctx.fillStyle = `rgba(235,240,245,${0.85 * (1 - age)})`;
      ctx.beginPath(); ctx.arc(drift, headTop - 6 - age * 45, 4 + age * 9, 0, 7); ctx.fill();
    }
    ctx.restore();
    return { back: { x: 4, y: top + 22 } };
  },

  // Seen from the front, square on, origin between his feet, y up negative:
  // the face-up figure the drawing lays on the ground when the camera looks
  // down at him lying (draw.mjs). Two eyes (shut in a blink), a grille
  // mouth, his chest panel and light, arms at his sides, legs straight.
  frontView(ctx, pose) {
    const S = Robot.size, hip = 52, paint = pose.paint || Robot.paint;
    const top = -hip - S.torso, headTop = top - S.neck - S.headH;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const side of [-1, 1]) {
      ctx.strokeStyle = side < 0 ? Robot.dark : paint; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(side * 8, -hip); ctx.lineTo(side * 9, -hip / 2); ctx.lineTo(side * 9, -3); ctx.stroke();
      ctx.fillStyle = Robot.trim; ctx.fillRect(side * 9 - 7, -6, 14, 7);
      ctx.strokeStyle = side < 0 ? Robot.dark : paint; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(side * 18, top + 8); ctx.lineTo(side * 23, top + 28); ctx.lineTo(side * 22, top + 48); ctx.stroke();
      ctx.fillStyle = Robot.trim; ctx.beginPath(); ctx.arc(side * 22, top + 50, 6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = paint; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.width / 2, top, S.width, S.torso + 4, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d9e4ee"; ctx.fillRect(-8, top + 10, 16, 14);
    ctx.fillStyle = Robot.trim; ctx.fillRect(-S.width / 2, -hip - 4, S.width, 6);
    ctx.fillStyle = pose.mood === "cross" ? "#e04848" : "#5fc96a"; ctx.beginPath(); ctx.arc(0, top + 32, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = Robot.trim; ctx.fillRect(-4, top - S.neck - 1, 8, S.neck + 2);
    ctx.fillStyle = paint; ctx.strokeStyle = Robot.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-S.headW / 2, headTop, S.headW, S.headH, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, headTop); ctx.lineTo(0, headTop - 12); ctx.stroke();
    ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.arc(0, headTop - 12, 3, 0, 7); ctx.fill();
    for (const ex of [-7, 7]) {
      if (pose.blink) { ctx.strokeStyle = "#1c2430"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - 6, headTop + 10); ctx.lineTo(ex + 6, headTop + 10); ctx.stroke(); continue; }
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, headTop + 10, 6, 0, 7); ctx.fill(); ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#1c2430"; ctx.beginPath(); ctx.arc(ex, headTop + 10, 3, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = Robot.trim; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, headTop + 20); ctx.lineTo(6, headTop + 20); ctx.stroke();
    return { headTop };
  },

  // Puffs of steam rising off his head, more of them the crosser he is.
  steam(ctx, pose, ground, J) {
    if (!pose.steam) return;
    const top = { x: J.neck.x + J.up.x * 30, y: J.neck.y + J.up.y * 30 };
    const c = Math.cos(pose.tilt), s = Math.sin(pose.tilt);
    const wx = pose.x + pose.facing * Robot.turnScale(pose) * (top.x * c - top.y * s);
    const wy = ground - Robot.lyingLift(pose) + top.x * s + top.y * c;
    const n = Math.round(pose.steam * 6);
    for (let i = 0; i < n; i++) {
      const age = (pose.time * 1.6 + i / n) % 1;
      const drift = (Motion.random(3, i) - 0.5) * 30 * age;
      ctx.fillStyle = `rgba(235,240,245,${0.85 * (1 - age)})`;
      ctx.beginPath(); ctx.arc(wx + drift, wy - 6 - age * 45, 4 + age * 9, 0, 7); ctx.fill();
    }
  },
};

export { Robot }; // v3
