// A robot standing square on to the camera, facing it (v1's art has him
// face up only lying down: v3/draw/art/robot.mjs frontView): both eyes,
// his chest panel and light, arms at his sides, feet side by side (one
// lifted as he steps). The wife's are hers: a round head, glasses on both
// eyes, a smile, and her apron with its heart. Leaning toward us, his
// body shortens and his head comes down; tilting his head down (to the
// dog), his eyes look down.
//
//   frontView(ctx, pose): origin between his feet, y up negative, 100 units a metre.

import { Robot } from "../../v3/draw/art/robot.mjs";

export function frontView(ctx, pose) {
  const S = Robot.size, paint = pose.paint || Robot.paint, trim = pose.trim || Robot.trim, dark = pose.dark || Robot.dark;
  const hip = pose.hip ?? 52, lean = pose.lean ?? 0, shorten = 1 - 0.35 * lean;
  const top = -hip - S.torso * shorten, headTop = top - S.neck - S.headH;
  const look = 2.5 * Math.min(1, (pose.headTilt ?? 0) / 0.5);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // Legs and feet, side by side; a stepping foot lifts.
  (pose.feet ?? [{ lift: 0 }, { lift: 0 }]).forEach((f, i) => {
    const side = i ? 1 : -1, lift = f.lift ?? 0;
    ctx.strokeStyle = side < 0 ? dark : paint; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(side * 8, -hip); ctx.lineTo(side * 9, -hip / 2 - lift * 0.6); ctx.lineTo(side * 9, -3 - lift); ctx.stroke();
    ctx.fillStyle = trim; ctx.fillRect(side * 9 - 7, -6 - lift, 14, 7);
  });
  // Arms at the sides.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = side < 0 ? dark : paint; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(side * 18, top + 8); ctx.lineTo(side * 23, top + 28 * shorten); ctx.lineTo(side * 22, top + 48 * shorten); ctx.stroke();
    ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(side * 22, top + 50 * shorten, 6, 0, 7); ctx.fill();
  }
  // The torso, the belt, the chest panel and light; her apron and its heart.
  ctx.fillStyle = paint; ctx.strokeStyle = trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-S.width / 2, top, S.width, -hip - top + 4, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = trim; ctx.fillRect(-S.width / 2, -hip - 4, S.width, 6);
  if (pose.wife) {
    ctx.fillStyle = "#fffaf0"; ctx.fillRect(-S.width / 2 + 5, top + 14 * shorten, S.width - 10, -hip - top - 12 * shorten);
    ctx.fillStyle = "#d63a2f"; ctx.beginPath(); ctx.arc(-2.6, top + 24 * shorten, 3, 0, 7); ctx.arc(2.6, top + 24 * shorten, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5.4, top + 25 * shorten); ctx.lineTo(0, top + 31 * shorten); ctx.lineTo(5.4, top + 25 * shorten); ctx.fill();
  } else {
    ctx.fillStyle = "#d9e4ee"; ctx.fillRect(-8, top + 10, 16, 14);
  }
  ctx.fillStyle = pose.mood === "cross" ? "#e04848" : "#5fc96a"; ctx.beginPath(); ctx.arc(0, top + 34 * shorten, 2.5, 0, 7); ctx.fill();
  // The neck, the head (hers round), the antenna.
  ctx.fillStyle = trim; ctx.fillRect(-4, top - S.neck - 1, 8, S.neck + 2);
  ctx.fillStyle = paint; ctx.strokeStyle = trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-S.headW / 2, headTop, S.headW, S.headH, pose.wife ? 12 : 5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, headTop); ctx.lineTo(0, headTop - 12); ctx.stroke();
  ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.arc(0, headTop - 12, 3, 0, 7); ctx.fill();
  // Both eyes, looking down as the head tilts down.
  for (const ex of [-7, 7]) {
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, headTop + 10, 6, 0, 7); ctx.fill(); ctx.strokeStyle = trim; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#1c2430"; ctx.beginPath(); ctx.arc(ex, headTop + 10 + look, 3, 0, 7); ctx.fill();
  }
  if (pose.wife) {
    // Her glasses, both lenses and the bridge, and a smile.
    ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(-7, headTop + 10, 8, 0, 7); ctx.moveTo(1, headTop + 10); ctx.arc(7, headTop + 10, 8, Math.PI, Math.PI * 3); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, headTop + 17, 4, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    ctx.strokeStyle = trim; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, headTop + 20); ctx.lineTo(6, headTop + 20); ctx.stroke();
  }
}
