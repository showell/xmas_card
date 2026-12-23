// record.mjs: a scene as it is, for refactoring. It runs the scene, draws
// every frame (1600 by 900, every sim frame, not only the rolling ones) onto
// a canvas that only records what it is told (every call and every setting,
// numbers in full), and writes one line a frame: the sim second, a hash of
// the world, and a hash of the drawing; then the dog's turnaround, a line a
// drawing. A refactor that changes nothing writes the same file, byte for
// byte. It runs in plain node; no browser.
//
// With `pixels`, it also takes the picture at every director cue (a
// direction begins, for an actor or the operator, or an event or a sound is
// made) and at the movie's first and last frames, through play.html in
// headless Chromium (tools/shoot.mjs), 960 by 540: a line a cue, its movie
// second, what happened and a hash of the PNG's bytes, and the PNGs beside
// the out file, to look at.
//
//   node v4/tools/record.mjs <out file> [scene] [pixels]
//     scene: a name in scenes/index.mjs (1a if none), drawn with its own painter (its `draw`, or
//     draw/draw.mjs's)
import { createHash } from "node:crypto";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { run } from "../world/sim.mjs";
import { SCENES } from "../scenes/index.mjs";
import { drawFrame } from "../draw/draw.mjs";
import { lens } from "../crew/tripod.mjs";
import { dogFigure } from "../draw/dog/figure.mjs";
import { project } from "../crew/projection.mjs";

const args = process.argv.slice(2), out = args[0], flag = args.includes("pixels") ? "pixels" : undefined;
const name = args.slice(1).find((a) => a !== "pixels") ?? "1a", scene = SCENES[name];
if (!out || !scene || args.length > 3) { console.error("usage: node v4/tools/record.mjs <out file> [scene] [pixels]   (scenes: " + Object.keys(SCENES).join(", ") + ")"); process.exit(2); }
const draw = scene.draw ?? drawFrame;

const W = 1600, H = 900;
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);

// A canvas context that writes down everything done to it.
function recorder(log) {
  const said = (v) => (typeof v === "object" && v !== null ? (v.recorded ?? JSON.stringify(v)) : String(v));
  const gradient = (kind, args) => {
    const g = { recorded: `${kind}(${args.map(said).join(",")})` };
    g.addColorStop = (...a) => log.push(`${g.recorded}.addColorStop(${a.map(said).join(",")})`);
    return g;
  };
  return new Proxy({}, {
    get(_, k) {
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => gradient(k, a);
      return (...a) => { log.push(`${String(k)}(${a.map(said).join(",")})`); };
    },
    set(_, k, v) { log.push(`${String(k)}=${said(v)}`); return true; },
  });
}

const take = run(scene), lines = [];
for (const f of take.frames) {
  const log = [];
  draw(f, lens(f.camera), recorder(log), W, H);
  lines.push(`${f.t.toFixed(4)} ${hash(JSON.stringify(f))} ${hash(log.join("\n"))}`);
}
// And the dog's turnaround, close up, with dog_sheet.html's camera and pose
// but a full turn: lying, moving, standing and sitting, every sixteenth of a
// turn, in a 400 by 300 cell: one line a drawing.
const cam = project({ position: [0, 1.6, -3.2], aim: [0, 0.3, 0], fovDegrees: 22 }, 400, 300);
for (const [posture, down, odo] of [["lying", 1, 0], ["move", 0, 0.15], ["stand", 0, 0], ["sit", 0, 0]]) for (let k = 0; k < 16; k++) {
  const h = (k / 8 - 1) * Math.PI, log = [];
  const o = { x: 0, z: 0, heading: h, speed: odo ? 1 : 0, odometer: odo, posture, pose: { wag: 0.3, down }, gaze: { heading: h + 0.4, pitch: 0.35 }, look: [Math.sin(h + 0.4) * 3, 1.2, Math.cos(h + 0.4) * 3] };
  dogFigure(cam, o, 0.3).draw(recorder(log));
  lines.push(`dog ${posture} ${k} ${hash(log.join("\n"))}`);
}
// The cues, in the movie (play.html's: from the frame the camera rolls).
const first = take.frames.findIndex((f) => scene.rolling(f, project(lens(f.camera), W, H))), movie = take.frames.slice(first);
const cues = new Map(), cue = (i, what) => cues.set(i, [...(cues.get(i) ?? []), what]);
cue(0, "rolling");
for (let i = 1; i < movie.length; i++) {
  const now = movie[i], was = movie[i - 1];
  for (const [kind, who] of [["actors", now.actors], ["crew", now.crew]]) for (const n of Object.keys(who)) if (who[n].step !== was[kind][n].step) cue(i, `${n} begins direction ${who[n].step}`);
  for (const e of [...now.events, ...now.sounds]) cue(i, e.name);
}
cue(movie.length - 1, "cut");
const shots = [...cues.entries()].sort((p, q) => p[0] - q[0]).map(([i, what]) => ({ m: (i * take.dt).toFixed(4), what: what.join("; ") }));
if (flag === "pixels") {
  const { withPage, evaluate, shot, errorsSaid } = await import("./shoot.mjs");
  const folder = `${out}.cues`;
  mkdirSync(folder, { recursive: true });
  const errors = await withPage({ path: `/v4/play.html?still&scene=${name}`, width: 960, height: 540, tries: 100 }, async (page) => {
    for (const s of shots) {
      await evaluate(page, `showAt(${s.m})`);
      await evaluate(page, "new Promise((done) => requestAnimationFrame(() => done(1)))");
      const png = `${folder}/${s.m}.png`;
      await shot(page, png);
      s.png = hash(readFileSync(png));
    }
  });
  if (errors.length) { console.error(`record${errorsSaid(errors)}`); process.exit(1); }
}
for (const s of shots) lines.push(`cue ${s.m} ${s.png ?? "-"} ${s.what}`);
writeFileSync(out, lines.join("\n") + "\n");
console.log(`record: ${lines.length} lines, ${take.seconds.toFixed(2)} s, ${shots.length} cues${flag ? " pictured" : ""}, into ${out}`);
