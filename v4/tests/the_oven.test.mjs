// Scene the-oven, his haste at the oven (scenes/the_oven.mjs): its invariants, each traced to the
// director (Steve 12-24) or to a rule of the card (v4/README.md). The sim itself stops the take on any
// collision indoors (world/solids_indoors.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/the_oven.mjs";
import * as kitchen from "../scenes/kitchen.mjs";
import { CUT } from "../crew/editor.mjs";
import { inPicture } from "../crew/in_picture.mjs";
import { pointsOf } from "../crew/operator/subjects.mjs";
import { headingTo, wrap, dist } from "../world/ground.mjs";
import { roomAt } from "../world/places.mjs";
import { TRIPOD } from "../scenes/kitchen_marks.mjs";
import * as toTheKitchen from "../scenes/to_the_kitchen.mjs";
import { openingOf } from "../actors/husband.mjs";
import { OPENING, MITTS_KEEP, ON_THE_COUNTER, SIDE } from "../scenes/the_oven_marks.mjs";
import { kitchenObjects } from "../draw/kitchen.mjs";
import { paintOrderIndoors } from "../draw/indoors.mjs";
import { lens, pane } from "../crew/tripod.mjs";
import { inOven } from "../props/turkey.mjs";
import { SIZE as COUNTER } from "../furniture/counter.mjs";
import { STARTLE, JERK, lungeOf } from "../actors/husband/opens_oven.mjs";
import { OVEN } from "../house/oven_works.mjs";
import { DT } from "../world/clock.mjs";
import { rig } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { STANDING_HIP, PHYSIQUE, M, PALM } from "../actors/husband/lifting_body.mjs";
import { SIZE as MITT } from "../props/mitts.mjs";

const F = run(scene).frames, K = run(kitchen).frames, T = run(toTheKitchen).frames;
const when = (name) => F.findIndex((f) => (f.events ?? []).some((e) => e.name === name));
const opens = when("he opens the oven"), recoils = when("he recoils");
// How far an actor's facing is turned from the camera's line to him: 0, his back to us; pi, his face.
const turned = (f, n) => { const a = f.actors[n], C = f.camera.position; return Math.abs(wrap(a.heading - headingTo([C[0], C[2]], [a.x, a.z]))); };
const shows = (f, n) => inPicture(f.camera, pointsOf(f, n), true);
const RAD = Math.PI / 180;

test("Steve: \"We will do a fade cut\" after to-the-kitchen, \"they should be in roughly the same place\"", () => {
  assert.equal(CUT[CUT.indexOf(scene.name) - 1], "to-the-kitchen");
  assert.notEqual(scene.fade, false);
  const k = K[K.length - 1].actors.wife, w = F[0].actors.wife, h = F[0].actors.husband, was = T[T.length - 1].actors.husband;
  assert.ok(dist([k.x, k.z], [w.x, w.z]) < 1, "she is more than a metre from where scene kitchen left her");
  assert.equal(roomAt([h.x, h.z]), "kitchen", "he isn't in the kitchen");
  assert.ok(dist([h.x, h.z], [was.x, was.z]) < 0.5, "he is more than half a metre from where to-the-kitchen left him");
});

test("Steve: \"You can skip forward in time, but you don't want to go back in time\": he is no further from the oven than to-the-kitchen left him", () => {
  const away = (a) => OVEN.at[1] - a.z, h = F[0].actors.husband, was = T[T.length - 1].actors.husband;
  assert.ok(away(h) <= away(was) + 1e-9, `he starts ${away(h).toFixed(2)} m from the oven, having got to ${away(was).toFixed(2)} m`);
  assert.ok(F[0].mitts.every((m) => m.held), "the mitts aren't in her hands");
});

test("Steve: \"We want the camera in the same SW corner as the earlier split-screen shot\", till his mitts are on; then (Steve 12-24) it eases round to his side, and stays there", () => {
  const on = when("his mitts are on"), last = F[F.length - 1].camera.position;
  for (const f of F.slice(0, on + 1)) assert.deepEqual(f.camera.position, TRIPOD);
  assert.deepEqual(last, SIDE);
  for (let i = on + 1; i < F.length; i++) assert.ok(dist([F[i].camera.position[0], F[i].camera.position[2]], [F[i - 1].camera.position[0], F[i - 1].camera.position[2]]) <= 0.45 * DT + 1e-9, `the camera jumps at ${F[i].t} s`);
});

test("Steve: \"He opens at a slightly wider angle than she does\", \"with a greater lean down toward the oven\"", () => {
  const widest = (G) => Math.max(...G.map((f) => f.oven.door)), deepest = (G, n) => Math.max(...G.map((f) => f.actors[n].pose.lean ?? 0));
  // (His first opening, bare-handed, before the recoil; later, his mitts on, he opens it wide.)
  const first = F.slice(0, recoils);
  assert.ok(widest(first) > widest(K) && widest(first) < 1.5 * widest(K), `he opens it ${widest(first).toFixed(2)} rad, she ${widest(K).toFixed(2)}`);
  assert.ok(deepest(first, "husband") > deepest(K, "wife"), `he leans ${deepest(first, "husband").toFixed(2)} rad, she ${deepest(K, "wife").toFixed(2)}`);
});

test("he opens it with his bare hands; \"we need just enough time for the steam to actually hit his face and startle him\"", () => {
  assert.ok(opens > 0 && recoils > opens, "no opening, then a recoil");
  assert.ok(F[recoils].mitts.every((m) => m.held), "a mitt left her hands");
  assert.ok(Math.max(...F.slice(opens, recoils + 1).map((f) => f.steam.length)) >= 30, "hardly any steam");
  // (His head as he peers in, from his plan: the steam at it a startled beat before he recoils.)
  const head = openingOf(OPENING).frames.at(-1).head, at = (f) => f.steam.some((p) => dist([p.x, p.z], [head[0], head[2]]) < p.r + 0.15 && Math.abs(p.y - head[1]) < p.r + 0.15);
  const hit = F.findIndex((f, i) => i > opens && at(f));
  assert.ok(hit > 0 && (recoils - hit) * DT >= STARTLE - DT, `the steam is at his face ${((recoils - hit) * DT).toFixed(2)} s before he recoils`);
});

test("Steve: \"He is tall and knows his own height, so he does know to step back from the oven to have a natural lean to open the oven\"", () => {
  const away = (f) => OVEN.at[1] - f.actors.husband.z;
  assert.ok(away(F[opens]) > away(F[0]) + 0.2, `he opens it ${away(F[opens]).toFixed(2)} m from the oven, having started ${away(F[0]).toFixed(2)} m from it`);
});

test("Steve: \"he should be generally leaning forward, and he should lunge and twist enough that his right foot comes almost directly south of his [left] foot ... we will see his full face during the lunge\"; he catches himself", () => {
  const lunge = lungeOf(OPENING.stance), [l, r] = lunge.feet, caught = when("he catches himself");
  assert.ok(Math.abs(r[0] - l[0]) < 0.1 && l[1] - r[1] > 0.5, "his right foot doesn't land almost due south of his left");
  assert.ok(caught > recoils, "he doesn't catch himself after his recoil");
  for (const f of F.slice(recoils)) assert.ok((f.actors.husband.pose.lean ?? 0) >= 0, `he leans back at ${f.t.toFixed(2)} s`);
  assert.ok(F[caught].actors.husband.pose.lean > 0.2, "he isn't leaning forward into the lunge");
  // (Due south, from the south-west corner: both his eyes to us.)
  assert.ok(turned(F[caught], "husband") > 130 * RAD, `his full face isn't to us in the lunge (${(turned(F[caught], "husband") / RAD).toFixed(0)} degrees)`);
});

test("Steve: \"He needs to appear startled and slightly irritated by the steam\": his mouth pops open, then shuts, his antenna a little down", () => {
  const caught = when("he catches himself"), last = F[F.length - 1].actors.husband.pose;
  assert.ok(F[caught].actors.husband.pose.mouth > 0.5, "he isn't startled");
  assert.ok((last.mouth ?? 0) < 0.05 && last.droop > 0.2, "he isn't put out after");
});

test("Steve: \"he should recoil enough that he actually twists further away from the oven\"", () => {
  // (As his recoil leaves him, catching his breath: after it, he turns to her for the mitts.)
  const h = F[when("he catches his breath")].actors.husband, from = Math.abs(wrap(h.heading - headingTo([h.x, h.z], OVEN.at)));
  assert.ok(from > 100 * RAD, `he ends turned only ${(from / RAD).toFixed(0)} degrees from the oven`);
});

test("Steve: \"his head actually kind of turns before his body\"; \"his eyes should be turning away from the steam and then eventually looking at the ground\"; \"catch himself on the ground with his hands\"", () => {
  // (His head turned well round while his body has yet to: in the jerk away.)
  const h0 = F[recoils].actors.husband.heading, jerk = Math.round(JERK / DT);
  assert.ok(F.slice(recoils, recoils + jerk).some((f) => Math.abs(f.actors.husband.pose.headTurn ?? 0) > 0.5 && Math.abs(wrap(f.actors.husband.heading - h0)) < 0.1), "his head doesn't turn before his body");
  // (Down on his hands as he catches himself, a palm's thickness or so off the floor, his eyes down.)
  const caught = when("he catches himself"), h = F[caught].actors.husband, R = rig(h, robotPose("husband", h, SCALE), SCALE);
  assert.ok(R.arms.every((a) => a.hand[1] < 2 * PALM), "his hands aren't on the floor as he catches himself");
  assert.ok(h.pose.headTilt > 0.3, "his eyes aren't on the ground as he catches himself");
  // (Never her way, from the jerk away till his breath is caught: his head's yaw well off the line to her.)
  const caughtBreath = when("he catches his breath") + Math.round(2.8 / DT);
  for (const f of F.slice(recoils + jerk, caughtBreath + 1)) {
    const a = f.actors.husband, w = f.actors.wife, off = Math.abs(wrap(a.heading + (a.pose.headTurn ?? 0) - headingTo([a.x, a.z], [w.x, w.z])));
    assert.ok(off > 60 * RAD, `he looks her way at ${f.t.toFixed(2)} s (${(off / RAD).toFixed(0)} degrees off her)`);
  }
});

test("Steve: \"For most of the scene we don't really need to see his face ... seeing him from the back\"; the recoil \"allows us to see his face\"", () => {
  for (const f of F.slice(opens, recoils)) assert.ok(turned(f, "husband") < 90 * RAD, `his face to us at ${f.t.toFixed(2)} s`);
  // (His face to us as he recoils, till he is down on his hands.)
  const most = Math.max(...F.slice(recoils, when("he catches himself")).map((f) => turned(f, "husband")));
  assert.ok(most > 150 * RAD, `his face isn't to us in the recoil (${(most / RAD).toFixed(0)} degrees at most)`);
  for (const i of [opens, recoils]) assert.ok(shows(F[i], "husband"), `he is out of the picture at ${F[i].t.toFixed(2)} s`);
  // (At the mitts, the two of them from the waist up.)
  for (const f of F.slice(when("he takes the mitts") + Math.round(1 / DT))) for (const m of MITTS_KEEP) assert.ok(inPicture(f.camera, m.pts(f), true), `${m.name} is out of the picture at ${f.t.toFixed(2)} s`);
});

test("Steve: \"When the steam comes out, she gently steps away from the oven in the general direction of his stumble to catch him\"; \"She knows not to lean toward the oven\"", () => {
  const caught = when("he catches himself"), at = (f) => [f.actors.wife.x, f.actors.wife.z], him = (f) => [f.actors.husband.x, f.actors.husband.z];
  const stepping = F.findIndex((f, i) => i > opens && f.actors.wife.step === 1), moving = F.findIndex((f, i) => i > stepping && Math.abs(f.actors.wife.speed) > 0.05);
  assert.ok(stepping > opens && moving < recoils, "she doesn't set off between the steam and his recoil");
  const last = F[F.length - 1], rest = him(F[when("he catches his breath")]);
  // (The way he stumbles: from where he stood to open it to where it leaves him.)
  const way = [rest[0] - him(F[opens])[0], rest[1] - him(F[opens])[1]], went = [at(last)[0] - at(F[stepping])[0], at(last)[1] - at(F[stepping])[1]];
  assert.ok(Math.hypot(...went) > 0.2 && (way[0] * went[0] + way[1] * went[1]) / Math.hypot(...way) / Math.hypot(...went) > 0.7, "she doesn't step the way he stumbles");
  assert.ok(dist(at(last), [OVEN.at[0], OVEN.at[1]]) > dist(at(F[stepping]), [OVEN.at[0], OVEN.at[1]]), "she steps toward the oven");
  assert.ok(dist(at(F[caught]), him(F[caught])) > 0.8, "she is at him as he catches himself: he catches himself");
  assert.ok(Math.max(...F.map((f) => f.actors.wife.pose.lean ?? 0)) < 0.05, "she leans");
});

test("Steve: \"She will see his impatience and back away slightly\"; \"We will see the wife's face mostly in profile\"", () => {
  const start = F[0].actors.wife, moved = F.findIndex((f) => dist([f.actors.wife.x, f.actors.wife.z], [start.x, start.z]) > 0.05);
  assert.ok(moved > when("he goes for the oven"), "she moves before he goes for the oven");
  const back = F[moved].actors.wife;
  assert.ok(back.speed < 0, "she doesn't back away");
  // (Backing off before he yanks it open; once she has, and turned to him, to the end.)
  assert.ok(moved < opens, "she is still where she was as he opens it");
  // (Watching him at the oven from out of his way, we see her three-quarters from behind; as he
  // recoils toward her and she follows him, in profile.)
  // (... and once she has turned to him, holding out the mitts (she turns as her arms come up), to the end.)
  const done = when("he takes the mitts");
  assert.ok(done > 0, "he never takes the mitts");
  // (Past 100 degrees her near eye goes round the back of her head: draw/robot/head.mjs.)
  // (Till he is back at the oven, opening it wide: then, as at first, three-quarters from behind.)
  for (const f of F.slice(done, when("he opens the oven wide"))) { const a = turned(f, "wife"); assert.ok(a > 60 * RAD && a < 100 * RAD, `she isn't in profile at ${f.t.toFixed(2)} s (${(a / RAD).toFixed(0)} degrees)`); }
  // (From the waist up, at the mitts: MITTS_KEEP.)
  for (const f of F.slice(done + Math.round(1 / DT))) assert.ok(inPicture(f.camera, MITTS_KEEP[1].pts(f), true), `she is out of the picture at ${f.t.toFixed(2)} s`);
});

test("Steve: \"he leans down a bit and puts both of his hands on his knees to catch his breath\"; \"His head should be looking to the ground, not her\"; \"hold the crouch and then slowly straighten his legs and raise his arms and turn his gaze forward\" (\"more like 2800ms\"); \"then and only then does he start looking west again to his wife\"", () => {
  const down = when("he catches his breath"), breath = Math.round(2.8 / DT), crouch = F.slice(down, down + Math.round(1 / DT)), rise = F.slice(down + crouch.length + 1, down + breath + 1);
  const P = (f) => f.actors.husband.pose;
  assert.ok(down > when("he catches himself"), "he doesn't catch his breath after catching himself");
  // The crouch: bent over, his back heaving (not stiff), his eyes on the ground.
  assert.ok(crouch.every((f) => P(f).lean > 0.8 && P(f).headTilt > 0.3), "he isn't bent over, his eyes on the ground, as he catches his breath");
  const leans = crouch.map((f) => P(f).lean);
  // (A heave you can see: his back rising and falling more than a hair, a couple of degrees.)
  assert.ok(Math.max(...leans) - Math.min(...leans) > 0.03, "he is stiff as he catches his breath");
  // (Both hands on his knees as they are drawn, a palm's width off the joint at most; and balanced
  // (Steve 12-24): his shoulders over his feet, within half a foot's length of their middle, his hips
  // back behind them.)
  for (const f of crouch) {
    const h = f.actors.husband, R = rig(h, robotPose("husband", h, SCALE), SCALE), fw = [Math.sin(h.heading), 0, Math.cos(h.heading)];
    const feet = [0, 2].map((k) => (R.legs[0].foot[k] + R.legs[1].foot[k]) / 2), ahead = (p) => (p[0] - feet[0]) * fw[0] + (p[2] - feet[1]) * fw[2];
    for (const s of [0, 1]) assert.ok(dist([R.arms[s].hand[0], R.arms[s].hand[2]], [R.legs[s].knee[0], R.legs[s].knee[2]]) < 0.1 && Math.abs(R.arms[s].hand[1] - R.legs[s].knee[1] - 0.06) < 0.05, `his ${s ? "right" : "left"} hand isn't on his knee at ${f.t.toFixed(2)} s`);
    assert.ok(Math.abs(ahead(R.arms[0].shoulder)) < (PHYSIQUE.footLength * M) / 2 && ahead(R.legs[0].hip) < 0, `his weight isn't over his feet at ${f.t.toFixed(2)} s`);
  }
  // Then up, steadily, never bending again, to standing straight (STANDING_HIP) by the end of his
  // breath, his gaze level ahead.
  for (let i = 1; i < rise.length; i++) assert.ok(P(rise[i]).lean <= P(rise[i - 1]).lean + 1e-9, `he bends again as he straightens, at ${rise[i].t.toFixed(2)} s`);
  const up = F[down + breath];
  assert.ok(P(up).lean < 0.05 && P(up).hip > STANDING_HIP - 1 && Math.abs(P(up).headTilt) < 0.1 && Math.abs(P(up).headTurn) < 0.1, "he isn't standing straight, looking ahead, at the end of his breath");
  // Not a look her way, or a turn, from the crouch till his breath is caught.
  const h0 = crouch[0].actors.husband.heading;
  for (const f of F.slice(down, down + breath + 1)) assert.ok(Math.abs(wrap(f.actors.husband.heading - h0)) < 0.02 && Math.abs(P(f).headTurn) < 0.15, `he turns to her before his breath is caught, at ${f.t.toFixed(2)} s`);
});

test("Steve: \"She lets him catch his breath but starts extending her arms out to him with the mitts\"; he then \"turns his body to be pretty much square up to her to grab both mitts ... simultaneously\"", () => {
  const out = when("she holds out the mitts"), took = when("he takes the mitts"), down = when("he catches his breath");
  // (Her arms start out toward him while he catches his breath: her right hand going forward.)
  const reach = (f) => f.actors.wife.pose.h1x ?? 0, starts = F.findIndex((f, i) => i > down && reach(f) > reach(F[i - 1]) + 0.1);
  assert.ok(out > 0 && starts > down && starts < down + Math.round(2.8 / DT), "she doesn't start holding them out while he catches his breath");
  assert.ok(took >= down + Math.round(2.8 / DT), "he takes them before his breath is caught");
  // (Held out before his breath is caught: else he would stand frozen, waiting on her.)
  assert.ok(out < down + Math.round(2.8 / DT), "she holds them out only after his breath is caught");
  const h = F[took].actors.husband, w = F[took].actors.wife, off = Math.abs(wrap(h.heading - headingTo([h.x, h.z], [w.x, w.z])));
  assert.ok(off < 20 * RAD, `he isn't square to her as he takes them (${(off / RAD).toFixed(0)} degrees)`);
  // (Both at once: as he takes them, each of his hands is on a mitt, within half its length.)
  const R = rig(h, robotPose("husband", h, SCALE), SCALE), mitts = F[took].mitts;
  assert.ok(R.arms.every((a) => mitts.some((m) => Math.hypot(...[0, 1, 2].map((k) => a.hand[k] - m.at[k])) < MITT.long / 2)) && R.arms[0].hand !== R.arms[1].hand, "he doesn't take both at once");
});

test("Steve: \"he will tuck one under his shoulder, so that he can put the other one on ... Then he grabs the other mitt from under his shoulder to get it on\"", () => {
  const took = when("he takes the mitts"), one = when("he puts on a mitt"), on = when("his mitts are on");
  assert.ok(took < one && one < on, "not: takes them, one on, then the other");
  const tucked = F.slice(took, one).some((f) => f.mitts.some((m) => m.along && m.along[1] < -0.99));
  assert.ok(tucked, "no mitt is tucked under his arm while he puts the first on");
  assert.ok(F[on + 1].mitts.every((m) => m.owner === "husband" && m.along), "his mitts aren't both on");
});

test("Steve: \"She should be engaged the whole time\": from holding out the mitts on, she faces him", () => {
  for (const f of F.slice(when("she holds out the mitts"))) {
    const w = f.actors.wife, h = f.actors.husband, off = Math.abs(wrap(w.heading - headingTo([w.x, w.z], [h.x, h.z])));
    assert.ok(off < 35 * RAD, `she looks away from him at ${f.t.toFixed(2)} s (${(off / RAD).toFixed(0)} degrees)`);
  }
});

test("Steve: \"having him turn in the natural direction back to the oven and then fully opening the oven ... reveal the turkey\"; \"The steam will mostly have dissipated by then\"", () => {
  const on = when("his mitts are on"), wide = when("he opens the oven wide"), shows = when("the turkey shows");
  assert.ok(on < wide && wide < shows, "he doesn't open it wide after his mitts are on");
  assert.ok(F[shows].oven.door > 1.3, "the oven isn't wide open when the turkey shows");
  // (The shorter way round: his heading never turns further than straight from her to the oven.)
  const h0 = F[on].actors.husband.heading, h1 = F[shows].actors.husband.heading, most = Math.max(...F.slice(on, shows).map((f) => Math.abs(f.actors.husband.heading - h0)));
  assert.ok(Math.abs(wrap(h1 - h0)) <= Math.PI && most <= Math.abs(h1 - h0) + 0.05, "he doesn't turn back the shorter way");
  // (No gush: no puff of the wide opening's bigger than the oven's trickle.)
  assert.ok(F.slice(wide).every((f) => f.steam.every((p) => !p.big || p.age > 0.5 + (f.t - F[wide].t))), "a gush of steam comes out as he opens it wide");
});

test("Steve: \"We can make him struggle a bit with the turkey\"; \"The counter beside the oven is perfect\": it barely moves at first, then slides out, and ends on the counter", () => {
  const took = when("he takes hold of the turkey"), slid = when("the turkey slides out"), set = when("the turkey is on the counter");
  assert.ok(when("the turkey shows") < took && took < slid && slid < set, "he doesn't take it out in order");
  const at0 = inOven(OVEN).at, moved = (f) => dist([f.turkey.at[0], f.turkey.at[2]], [at0[0], at0[2]]);
  // (A second after he takes hold, it has barely moved: the tug, and the strain.)
  assert.ok(moved(F[took + Math.round(0.9 / DT)]) < 0.03, "the turkey comes out at the first tug: no struggle");
  const end = F.at(-1).turkey;
  assert.ok(dist([end.at[0], end.at[2]], ON_THE_COUNTER) < 0.01 && Math.abs(end.at[1] - COUNTER.tall) < 0.01 && !end.held, "the turkey isn't left on the counter beside the oven");
});

test("the turkey on the counter beside the oven is painted, out of the oven (props/turkey.mjs inside: between the oven's sides)", () => {
  for (const f of F.slice(when("the turkey is on the counter"))) assert.ok(kitchenObjects(f, null).some((o) => o.name === "turkey"), `the turkey isn't painted at ${f.t} s`);
});

test("every frame paints in the cover order, through the camera it was shot with (the turkey set down, his mitt still on it, included)", () => {
  for (const f of F) assert.doesNotThrow(() => paintOrderIndoors(f, lens(f.camera), ...pane(f.camera)), `at ${f.t} s`);
});
