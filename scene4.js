// Scene 4, the turkey: the robot wife calls from the kitchen; he sets the
// ornament box down by the sleeping cat and goes. Then the split screen:
// on the left the kitchen (oven mitts, the oven's steam fogging his eye, a
// turkey heavier than it looks, his wife wiping his eye clear), on the
// right the living room (the cat wakes, stretches, leaps onto the tree and
// bats the ornaments off one by one while the dog watches, worried).
// `Scene4.at(t)` works out the moment; `Scene4.draw` paints it.
"use strict";

const Scene4 = (() => {
  const G = GROUND, M = Motion;
  const beat = (title) => CARD.beats.find((b) => b.title === title);
  const CALL = beat("The turkey call").start, SPLIT = beat("Split screen").start;
  const BOX_ON_CHAIR = { x: 786, y: G - 60 };
  const wifeLook = { paint: "#a9d8c8", trim: "#4a7a6a", dark: "#86b5a5", wife: true };

  function robot(x, facing, more = {}) {
    return { x, facing, turn: 1, hip: 52, lean: 0, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }], hands: [null, null],
      tilt: 0, steam: 0, mood: "calm", time: 0, ...more };
  }
  function walk(pose, stride = 24, lift = 6) {
    const w = M.walkFeet(pose.x, stride, lift); pose.feet = w.feet; pose.hip += w.bob;
    pose.armSwing = Math.sin((pose.x / stride) * Math.PI);
  }

  // The turkey call, in the living room.
  function call(t) {
    const p = (a, b) => M.progress(t, CALL + a, CALL + b);
    const pose = robot(700, 1, { time: t });
    let box = { x: 535, y: G - 10 };
    if (t < CALL + 0.7) {
      pose.hands = [{ x: 712, y: G - 74 }, { x: 690, y: G - 74 }];
    } else if (t < CALL + 1.5) {
      pose.facing = -1; pose.x = M.lerp(700, 572, M.smooth(p(0.7, 1.5))); walk(pose);
    } else if (t < CALL + 1.9) {
      const u = M.smooth(p(1.5, 1.75));
      pose.facing = -1; pose.x = 572; pose.hip = M.lerp(52, 38, u); pose.lean = M.lerp(0, 0.75, u);
      pose.feet = [{ dx: -20, lift: 0 }, { dx: 12, lift: 0 }];
      pose.hands = [{ x: 528, y: G - 14 }, { x: 542, y: G - 14 }];
      if (t > CALL + 1.75) box = { x: 535, y: G - 10 - 60 * M.smooth(p(1.75, 1.9)) };
    } else if (t < CALL + 2.9) {
      pose.x = M.lerp(572, 760, M.smooth(p(1.9, 2.9))); walk(pose);
      box = { x: pose.x + 24, y: G - 66 };
      pose.hands = [{ x: box.x - 6, y: box.y - 2 }, { x: box.x + 6, y: box.y - 2 }]; pose.armSwing = 0;
    } else if (t < CALL + 3.3) {
      const u = M.smooth(p(2.9, 3.2));
      pose.x = 760; pose.lean = 0.3 * u; box = { x: M.lerp(784, BOX_ON_CHAIR.x, u), y: M.lerp(G - 66, BOX_ON_CHAIR.y, u) };
      pose.hands = [{ x: box.x - 6, y: box.y - 2 }, { x: box.x + 6, y: box.y - 2 }];
    } else {
      box = BOX_ON_CHAIR; pose.x = M.lerp(760, 1020, M.easeIn(p(3.3, 5))); walk(pose);
    }
    return { kind: "call", t, pose, box, bubble: t > CALL + 0.1 && t < CALL + 2.4 };
  }

  // The kitchen half: where he, his wife, the oven door and the turkey are.
  function kitchen(u, t) {
    const p = (a, b) => M.progress(u, a, b);
    const he = robot(520, -1, { time: t });
    const she = robot(250, 1, { time: t, ...wifeLook });
    let door = 0, turkey = { x: 380, y: G - 52 }, steam = 0;
    if (u < 1.2) { he.x = M.lerp(720, 520, M.smooth(p(0, 1.2))); walk(he); }
    // She points him at the oven; he pulls the mitts on.
    if (u > 0.4 && u < 2.2) she.hands = [null, { local: true, x: 44, y: -100 }];
    if (u > 1.2) he.mitts = true;
    if (u > 1.2 && u < 1.8) he.hands = [{ local: true, x: 22, y: -76 }, { local: true, x: 26, y: -72 }];
    if (u > 1.8 && u < 3.4) {
      // Down to the oven; the door drops open; out rolls the steam.
      const b = M.smooth(p(1.8, 2.3));
      he.hip = M.lerp(52, 38, b); he.lean = M.lerp(0, 0.7, b); he.feet = [{ dx: -22, lift: 0 }, { dx: 12, lift: 0 }];
      door = M.smooth(p(2.1, 2.6));
      he.hands = [null, { x: M.lerp(440, 470, door), y: G - 50 + 30 * door }];
      steam = p(2.5, 2.8) * (1 - p(5.5, 7));
    }
    if (u > 2.6) he.fog = M.smooth(p(2.6, 3.4)) * (1 - M.smooth(p(10.6, 11.6)));
    if (u >= 3.4 && u < 5.4) {
      // He pulls: it barely moves. Knees dip, steam off his head.
      door = 1;
      const tug = Math.max(0, Math.sin((u - 3.4) * 6));
      turkey = { x: 380 + 12 * p(3.4, 5.4) + 2 * tug, y: G - 52 };
      he.hip = 40 - 4 * tug; he.lean = 0.6 - 0.15 * tug; he.feet = [{ dx: -24, lift: 0 }, { dx: 12, lift: 0 }];
      he.hands = [{ x: turkey.x + 16, y: turkey.y - 4 }, { x: turkey.x + 22, y: turkey.y + 2 }];
      he.mood = "strain"; he.steam = 0.6; steam = 1 - p(5.5, 7);
    }
    if (u >= 5.4 && u < 6.6) {
      // The heave: out it comes, and he staggers back with it.
      door = 1;
      const h = M.easeOut(p(5.4, 6.6));
      he.x = M.lerp(520, 565, h); he.hip = M.lerp(36, 46, h); he.lean = M.lerp(0.6, -0.3, h);
      he.feet = [{ dx: -18, lift: 0 }, { dx: 14, lift: 0 }];
      turkey = { x: M.lerp(392, he.x - 42, h), y: M.lerp(G - 52, G - 72, h) };
      he.hands = [{ x: turkey.x + 4, y: turkey.y - 2 }, { x: turkey.x + 12, y: turkey.y + 2 }];
      he.mood = "strain"; he.steam = 0.8; steam = 1 - p(5.5, 7);
    }
    if (u >= 6.6 && u < 9.6) {
      // Wobbling to the counter under the weight; she steps aside.
      door = 1 - p(6.6, 7.4);
      const w = M.smooth(p(6.6, 9.0));
      he.x = M.lerp(565, 300, w); walk(he, 16, 4); he.armSwing = 0;
      he.hip = 46 + Math.sin(u * 9) * 2; he.lean = -0.25 + Math.sin(u * 4.5) * 0.08; he.mood = "strain"; he.steam = 0.5;
      const set = M.smooth(p(9.0, 9.5));
      turkey = { x: M.lerp(he.x - 42, 236, set), y: M.lerp(G - 72, G - 98, set) };
      if (u < 9.5) he.hands = [{ x: turkey.x + 4, y: turkey.y - 2 }, { x: turkey.x + 12, y: turkey.y + 2 }];
      she.x = M.lerp(250, 140, M.smooth(p(6.8, 8)));
    }
    if (u >= 9.6) {
      he.x = 300; door = 0; turkey = { x: 236, y: G - 98 }; she.x = 140;
      // She wipes his fogged eye clear with a towel, then pats his shoulder.
      if (u > 10.3 && u < 11.8) she.hands = [null, { x: 302 + Math.sin(u * 14) * 5, y: G - 112 }];
      if (u > 12 && u < 12.8) she.hands = [null, { x: 296, y: G - 92 + Math.abs(Math.sin(u * 10)) * 4 }];
      if (u > 12.8) he.mitts = false;
    }
    return { he, she, door, turkey, steam, towel: u > 10.3 && u < 11.8 };
  }

  // The living-room half: the cat's progress, and each ornament's fall.
  const BAT = [["s2", 6.8], ["s1", 8.6], ["s0", 10.4], ["s3", 12.2]];
  const PERCH = { s2: { x: 436, y: G - 160 }, s1: { x: 446, y: G - 128 }, s0: { x: 456, y: G - 84 }, s3: { x: 438, y: G - 96 } };
  function livingRoom(u, t) {
    const p = (a, b) => M.progress(u, a, b);
    const cat = { x: 820, y: G - 60, pose: "curled", facing: -1, eye: 0, twitch: 0, paw: 0 };
    if (u > 2) { cat.eye = M.smooth(p(2, 2.4)); cat.twitch = p(2, 2.2) * (1 - p(2.6, 2.8)); }
    if (u > 3 && u < 4.5) { cat.pose = "stretch"; cat.eye = 0.4; }
    if (u >= 4.5 && u < 5.3) {
      const l = p(4.5, 5.3);
      cat.pose = "leap"; cat.eye = 1;
      cat.x = M.lerp(800, 470, l); cat.y = M.lerp(G - 60, G - 128, l) - Math.sin(l * Math.PI) * 60;
    }
    if (u >= 5.3) {
      cat.pose = "sit"; cat.eye = 1; cat.facing = 1;
      // From perch to perch along the branches, each ornament batted in turn.
      let at = { x: 470, y: G - 128 };
      for (const [name, tb] of BAT) if (u > tb - 1.4) at = PERCH[name];
      cat.x = at.x; cat.y = at.y;
      for (const [, tb] of BAT) if (u > tb - 0.45 && u < tb + 0.15) cat.paw = M.smooth(M.progress(u, tb - 0.45, tb));
      if (u > 13.6) { cat.x = 430; cat.y = G - 176; cat.eye = 0.5; }
    }
    const falls = BAT.map(([name, tb]) => {
      const s = Scene3.slot[name], dt = u - tb;
      if (dt < 0) return { name, x: s.x, y: s.y + 7, onTree: true };
      const vx = 70 + 20 * BAT.findIndex((b) => b[0] === name);
      const land = Math.sqrt((2 * (G - 9 - (s.y + 7))) / 900);
      if (dt < land) return { name, x: s.x + vx * dt, y: s.y + 7 + 450 * dt * dt, spin: dt * 9 };
      const roll = (vx * 0.8 * (1 - Math.exp(-2 * (dt - land)))) / 2;
      return { name, x: s.x + vx * land + roll, y: G - 9, landed: dt - land };
    });
    const worried = M.smooth(p(4.5, 5.5));
    return { cat, falls, worried, look: u > 4.5 ? { x: cat.x, y: cat.y - 20 } : null };
  }

  const colorOf = { s0: "#d63a2f", s1: "#e8b923", s2: "#2e6da4", s3: "#8e44ad" };

  function drawKitchen(ctx, k) {
    ctx.fillStyle = "#dfeee0"; ctx.fillRect(-400, -400, 1600, G + 400);
    ctx.fillStyle = "#cfc6b8"; ctx.fillRect(-400, G, 1600, 300);
    ctx.strokeStyle = "#b9b0a2"; ctx.lineWidth = 1;
    for (let x = -400; x < 1200; x += 40) { ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G + 300); ctx.stroke(); }
    // Counter, cupboards, the oven with its window and a door that drops open.
    ctx.fillStyle = "#8a6a4a"; ctx.fillRect(110, G - 88, 160, 88);
    ctx.fillStyle = "#e6e0d4"; ctx.fillRect(104, G - 96, 172, 8);
    ctx.fillStyle = "#8a6a4a"; ctx.fillRect(110, G - 260, 160, 70);
    ctx.fillStyle = "#555b63"; ctx.fillRect(330, G - 104, 104, 104);
    ctx.fillStyle = "#2b2f35"; ctx.fillRect(338, G - 90, 90, 72);
    if (k.door < 0.98) {
      ctx.save(); ctx.translate(434, G - 12); ctx.rotate(k.door * Math.PI / 2);
      ctx.fillStyle = "#6b727b"; ctx.fillRect(0, -80, 8, 80); ctx.fillStyle = "#c9a227"; ctx.fillRect(8, -70, 4, 30); ctx.restore();
    } else { ctx.fillStyle = "#6b727b"; ctx.fillRect(434, G - 20, 80, 8); }
    for (const x of [350, 372, 394, 416]) { ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x, G - 110, 5, 0, 7); ctx.fill(); }
  }

  function drawTurkey(ctx, p) {
    ctx.fillStyle = "#555"; ctx.beginPath();
    ctx.moveTo(p.x - 28, p.y - 6); ctx.lineTo(p.x + 28, p.y - 6); ctx.lineTo(p.x + 22, p.y + 6); ctx.lineTo(p.x - 22, p.y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b8652e"; ctx.beginPath(); ctx.ellipse(p.x, p.y - 16, 22, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#cf7a3c"; ctx.beginPath(); ctx.ellipse(p.x - 6, p.y - 21, 9, 5, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = "#b8652e"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x + 16, p.y - 20); ctx.lineTo(p.x + 26, p.y - 28); ctx.moveTo(p.x + 14, p.y - 12); ctx.lineTo(p.x + 27, p.y - 16); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x + 27, p.y - 29, 2.5, 0, 7); ctx.arc(p.x + 28, p.y - 16, 2.5, 0, 7); ctx.fill();
  }

  function ovenSteam(ctx, amount, t) {
    if (amount <= 0) return;
    for (let i = 0; i < 9; i++) {
      const age = (t * 0.9 + i / 9) % 1;
      ctx.fillStyle = `rgba(250,250,250,${0.8 * amount * (1 - age)})`;
      ctx.beginPath(); ctx.arc(440 + age * 40 + Math.sin(t * 3 + i) * 8, G - 60 - age * 90, 8 + age * 16, 0, 7); ctx.fill();
    }
  }

  function panel(ctx, x0, width, H, originX, scale, draw) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, 0, width, H); ctx.clip();
    ctx.translate(x0 - originX * scale, 505 - G * scale); // the floor low in the frame, so the rooms fill it
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  function label(ctx, x, text) {
    ctx.fillStyle = "rgba(20,30,45,0.7)"; ctx.fillRect(x, 48, 150, 26);
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif"; ctx.fillText(text, x + 10, 66);
  }

  return {
    at(t) {
      if (t < SPLIT) return call(t);
      const u = t - SPLIT;
      return { kind: "split", t, u, k: kitchen(u, t), r: livingRoom(u, t) };
    },

    draw(ctx, s, W, H) {
      if (s.kind === "call") {
        Room.draw(ctx, s.t, W, H);
        Pets.dog(ctx, 200, G, s.t, { pose: "sitting", look: { x: s.pose.x, y: G - 100 }, wag: 0.4 });
        Robot.drawBack(ctx, s.pose, G);
        Tree.draw(ctx, Scene3.base, Scene3.tip, { floorAt: () => G, upright: true });
        Room.drawStand(ctx, 0, 3);
        for (const name of ["s0", "s1", "s2", "s3"]) Scene3.drawOrnament(ctx, { ...Scene3.slot[name], y: Scene3.slot[name].y + 7 }, colorOf[name]);
        ctx.fillStyle = "#9a6b3c"; ctx.fillRect(s.box.x - 16, s.box.y - 8, 32, 18);
        Robot.drawBody(ctx, s.pose, G);
        Robot.drawFront(ctx, s.pose, G);
        Scene3.drawOrnament(ctx, Robot.spot(s.pose, G, "back"), "#3c8d4a");
        if (s.bubble) {
          // Her voice from the kitchen, off to the right.
          ctx.fillStyle = "#fff"; ctx.strokeStyle = "#4a7a6a"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(640, 70, 290, 56, 14); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(900, 126); ctx.lineTo(950, 150); ctx.lineTo(880, 126); ctx.fill();
          ctx.fillStyle = "#234"; ctx.font = "20px sans-serif"; ctx.fillText("Dear! The turkey's ready!", 660, 106);
        }
        return;
      }
      const { k, r } = s, half = W / 2;
      panel(ctx, 0, half - 3, H, 70, 0.68, () => {
        drawKitchen(ctx, k);
        Robot.draw(ctx, { ...k.she, time: s.t }, G);
        Robot.drawBack(ctx, k.he, G);
        Robot.drawBody(ctx, k.he, G);
        drawTurkey(ctx, k.turkey);
        Robot.drawFront(ctx, k.he, G);
        if (k.towel) { const h = Robot.handAt(k.she, G, 1); ctx.fillStyle = "#e8e2f0"; ctx.fillRect(h.x - 9, h.y - 6, 18, 14); }
        ovenSteam(ctx, k.steam, s.t);
      });
      panel(ctx, half + 3, half - 3, H, 170, 0.68, () => {
        ctx.fillStyle = "#f3e3c3"; ctx.fillRect(-400, -400, 1800, 400);
        Room.draw(ctx, s.t, 1100, 900, { cat: false });
        ctx.fillStyle = "#9a6b3c"; ctx.fillRect(BOX_ON_CHAIR.x - 16, BOX_ON_CHAIR.y - 8, 32, 18);
        Pets.dog(ctx, 240, G, s.t, { pose: "sitting", look: r.look, worried: r.worried });
        Tree.draw(ctx, Scene3.base, Scene3.tip, { floorAt: () => G, upright: true });
        Room.drawStand(ctx, 0, 3);
        for (const f of r.falls) {
          Scene3.drawOrnament(ctx, f, colorOf[f.name]);
          if (f.landed != null && f.landed < 0.35) {
            ctx.strokeStyle = "#f2c230"; ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.moveTo(f.x + 10 * Math.cos(a), f.y + 10 * Math.sin(a)); ctx.lineTo(f.x + 18 * Math.cos(a), f.y + 18 * Math.sin(a)); ctx.stroke(); }
          }
        }
        Pets.cat(ctx, r.cat.x, r.cat.y, s.t, r.cat);
      });
      // The divider, and which room is which.
      ctx.fillStyle = "#1f2a3a"; ctx.fillRect(half - 3, 0, 6, H);
      label(ctx, 10, "The kitchen"); label(ctx, half + 13, "The living room");
    },
  };
})();
