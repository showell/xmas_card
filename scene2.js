// Scene 2, standing it up: he walks the tree up hand over hand into its
// stand; it leans; he pushes it back; it leans again; he wedges a book under
// the stand and it leans the other way. `Scene2.at(t)` works out the moment
// from the move times in CARD.scene2; `Scene2.draw` paints it.
"use strict";

const Scene2 = {
  lying: 1.42, // the tree's angle lying on the floor, tip to the right

  // Tipping over from upright to angle `A`: slow, then quick, then a little
  // bounce as the branches take the weight.
  tipOver(u, A) {
    return u < 0.7 ? A * Motion.easeIn(u / 0.7) : A * (1 + 0.08 * Math.sin(((u - 0.7) / 0.3) * Math.PI));
  },

  // Where his hands hold the tree at angle `a` while he walks it up: far up
  // the trunk at first, nearer the base as it rises, on the branches' side.
  raiseGrip(a, base) {
    const r = Motion.lerp(110, 150, a / Scene2.lying), side = 22 * (1 - a / Scene2.lying);
    return { x: base.x + r * Math.sin(a) + side * Math.cos(a), y: base.y - r * Math.cos(a) + side * Math.sin(a) };
  },

  at(t) {
    const K = CARD.scene2, M = Motion, G = GROUND;
    const pose = { x: 700, facing: -1, turn: 1, hip: 52, lean: 0, feet: [{ dx: -7, lift: 0 }, { dx: 7, lift: 0 }],
      hands: [null, null], tilt: 0, steam: 0, mood: "calm", time: t };
    const walking = (x, stride = 24, lift = 6) => { const w = M.walkFeet(x, stride, lift); pose.feet = w.feet; pose.hip += w.bob; };
    const p = (a, b) => M.progress(t, a, b);
    let a = Scene2.lying, books = 0, standTilt = 0, book = null;
    const base = () => ({ x: Room.stand.x, y: Room.stand.y - 3 * books - Tree.trunk }); // the branches start a trunk's length above the stand

    // The tree's angle.
    if (t < K.raise) a = Scene2.lying;
    else if (t < K.letGo) a = M.lerp(Scene2.lying, 0, M.smooth(p(K.raise, K.letGo)));
    else if (t < K.lean1) a = 0;
    else if (t < K.push) a = Scene2.tipOver(p(K.lean1, K.lean1 + 1), -0.24);
    else if (t < K.letGo2) a = M.lerp(-0.24, 0, M.smooth(p(K.push + 0.4, K.letGo2)));
    else if (t < K.lean2) a = 0;
    else if (t < K.wedge) a = Scene2.tipOver(p(K.lean2, K.lean2 + 1), -0.24);
    else if (t < K.lean3) a = M.lerp(-0.24, 0, M.smooth(p(K.wedge + 0.4, K.admire)));
    else a = Scene2.tipOver(p(K.lean3, K.facepalm), 0.26);
    if (t > K.wedge + 0.5) { books = 1; standTilt = 0.07; }

    if (t < K.crouch) {
      pose.x = M.lerp(700, 610, M.smooth(p(K.start, K.crouch))); walking(pose.x);
    } else if (t < K.raise) {
      // Down to the tip end: knees bend, back stays straight-ish.
      const u = M.smooth(p(K.crouch, K.raise));
      pose.x = 610; pose.hip = M.lerp(52, 34, u); pose.lean = M.lerp(0, 0.55, u);
      pose.feet = [{ dx: -14, lift: 0 }, { dx: 8, lift: 0 }];
      const g = Scene2.raiseGrip(Scene2.lying, base());
      if (u > 0.3) pose.hands = [{ x: g.x - 4, y: g.y - 3 }, g];
    } else if (t < K.letGo) {
      // Walking it up: he steps in as it rises, hands going overhead.
      const u = p(K.raise, K.letGo);
      const g = Scene2.raiseGrip(a, base());
      pose.x = g.x + 32; pose.mood = "strain";
      pose.hip = M.lerp(34, 52, M.smooth(Math.min(1, u * 2.5))); pose.lean = M.lerp(0.55, -0.08, M.smooth(u));
      walking(pose.x * 2, 18, 4);
      const g2 = Scene2.raiseGrip(Math.max(0, a - 0.08), base());
      pose.hands = [g2, g];
    } else if (t < K.lean1) {
      const u = M.smooth(p(K.letGo, K.lean1));
      pose.x = M.lerp(484, 540, u); walking(pose.x);
    } else if (t < K.push) {
      // Watching it go: chin up.
      pose.x = 540; pose.headTilt = -0.15;
      if (t > K.lean1 + 0.8) pose.mood = "cross";
    } else if (t < K.letGo2) {
      const u = M.smooth(p(K.push, K.push + 0.5));
      pose.x = M.lerp(540, 480, u); walking(pose.x); pose.lean = 0.15 * u;
      const tip = { x: base().x + Tree.length * Math.sin(a), y: base().y - Tree.length * Math.cos(a) };
      if (u > 0.4) pose.hands = [null, Tree.pointOn(base(), tip, 0.5, 0.55)];
    } else if (t < K.lean2) {
      pose.x = M.lerp(480, 540, M.smooth(p(K.letGo2, K.lean2))); walking(pose.x);
    } else if (t < K.toShelf) {
      pose.x = 540; pose.headTilt = -0.15;
      if (t > K.lean2 + 0.6) { pose.mood = "cross"; pose.steam = 0.5; }
    } else if (t < K.book) {
      pose.facing = 1; pose.x = M.lerp(540, 690, M.smooth(p(K.toShelf, K.book))); walking(pose.x);
    } else if (t < K.toStand) {
      // A book off the shelf.
      const u = p(K.book, K.toStand);
      pose.facing = 1; pose.x = 690;
      pose.hands = [null, { x: Room.shelf.x - 8 + 4 * u, y: GROUND - 150 + 30 * M.smooth(u) }];
      if (u > 0.5) book = true;
    } else if (t < K.wedge) {
      pose.x = M.lerp(690, 355, M.smooth(p(K.toStand, K.wedge))); walking(pose.x); book = true;
      pose.hands = [null, { local: true, x: 22, y: -70 }];
      if (t > K.wedge - 0.25) pose.facing = 1;
    } else if (t < K.admire) {
      // Down on his haunches, sliding the book under the stand's left foot.
      const u = M.smooth(p(K.wedge, K.wedge + 0.4));
      pose.facing = 1; pose.x = 355; pose.hip = M.lerp(52, 30, u); pose.lean = M.lerp(0, 0.85, u);
      pose.feet = [{ dx: -14, lift: 0 }, { dx: 10, lift: 0 }];
      if (t < K.wedge + 0.5) { book = true; pose.hands = [null, { x: M.lerp(372, 398, u), y: GROUND - 8 }]; }
      else pose.hands = [null, { x: 400, y: GROUND - 10 }];
      pose.mood = "strain";
    } else if (t < K.facepalm) {
      const u = M.smooth(p(K.admire, K.admire + 0.5));
      pose.facing = 1; pose.x = M.lerp(355, 320, u); walking(pose.x);
      if (t > K.lean3 + 0.7) pose.mood = "cross";
    } else {
      // Hand to face.
      pose.facing = 1; pose.x = 320; pose.mood = "cross"; pose.steam = 1;
      const u = M.smooth(p(K.facepalm, K.facepalm + 0.3));
      pose.hands = [null, { local: true, x: M.lerp(16, 22, u), y: -pose.hip - M.lerp(20, 58, u) }];
      pose.headTilt = 0.25 * u;
    }
    if (book === true) book = Robot.handAt(pose, G, 1);
    const b = base();
    return { t, pose, a, books, standTilt, book, base: b, tip: { x: b.x + Tree.length * Math.sin(a), y: b.y - Tree.length * Math.cos(a) } };
  },

  draw(ctx, s, W, H) {
    Room.draw(ctx, s.t, W, H);
    Pets.dog(ctx, 200, GROUND, s.t, { pose: "sitting", look: { x: s.tip.x, y: s.tip.y + 60 }, wag: 0.3 });
    Robot.drawBack(ctx, s.pose, GROUND);
    Tree.draw(ctx, s.base, s.tip, { floorAt: () => GROUND, upright: true });
    Room.drawStand(ctx, s.standTilt, s.books);
    Robot.drawBody(ctx, s.pose, GROUND);
    if (s.book) { ctx.fillStyle = "#2e6da4"; ctx.fillRect(s.book.x - 13, s.book.y - 4, 26, 7); }
    Robot.drawFront(ctx, s.pose, GROUND);
  },
};
