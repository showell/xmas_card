// record.mjs: the scene as it is, for refactoring. It runs the scene, draws
// every frame (1600 by 900, every sim frame, not only the rolling ones) onto
// a canvas that only records what it is told (every call and every setting,
// numbers in full), and writes one line a frame: the sim second, a hash of
// the world, and a hash of the drawing; then the dog's turnaround, a line a
// drawing. A refactor that changes nothing writes the same file, byte for
// byte. It runs in plain node; no browser.
//
//   node v4/tools/record.mjs <out file>
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { run } from "../world/sim.mjs";
import * as scene from "../scenes/arrival.mjs";
import { drawFrame } from "../draw/draw.mjs";
import { lens } from "../crew/tripod.mjs";
import { dogFigure } from "../draw/dog/figure.mjs";
import { project } from "../crew/projection.mjs";

const out = process.argv[2];
if (!out) { console.error("usage: node v4/tools/record.mjs <out file>"); process.exit(2); }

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
  drawFrame(f, lens(f.camera), recorder(log), W, H);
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
writeFileSync(out, lines.join("\n") + "\n");
console.log(`record: ${lines.length} frames, ${take.seconds.toFixed(2)} s, into ${out}`);
