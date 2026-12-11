// Prints the solved scenes: each event's story seconds and movie seconds,
// actor, kind and reason, the states it changes (and when), and every mark
// its law publishes (`#` and `@`), resolved; then the computed places, the
// holds, and each scene's length on both clocks.
//   node v2/tools/events.mjs
import { load } from "./load.mjs";

const { Events, Clock, FloorPlan, Story, Movie } = load();
const solved = Events.solve(Story);
const holds = [];
for (const n of Object.keys(Story.scenes)) holds.push(...(Story.scenes[n].holds || []));
const clock = Clock.make(Clock.resolve(holds, solved));

const s = (t) => t.toFixed(2);
const both = (t) => `${s(t)} (movie ${s(clock.movieAt(t))})`;
const pt = (p) => `${p[0].toFixed(2)}, ${p[1].toFixed(2)}`;

for (const n of Object.keys(Story.scenes).map(Number).sort((a, b) => a - b)) {
  const list = solved.events.filter((e) => e.scene === n).sort((a, b) => a.start - b.start);
  const from = Math.min(...list.map((e) => e.start)), to = Math.max(...list.map((e) => e.end));
  console.log(`\nSCENE ${n}: story ${s(from)} to ${s(to)} (${s(to - from)} s); movie ${s(clock.movieAt(from))} to ${s(clock.movieAt(to))} (${s(clock.movieAt(to) - clock.movieAt(from))} s); ${list.length} events`);
  for (const e of list) {
    const kind = e.reason != null ? `choice, ${e.reason}` : e.answers != null ? `reply to ${e.answers}` : e.of != null ? `consequence of ${e.of}` : `consequence, because ${e.because}`;
    const flags = [e.story && "story", e.heard && `heard: ${e.heard}`, e.offscreen && `offscreen: ${e.offscreen}`, e.problem && `problem: ${e.problem}`, e.solves && `solves: ${e.solves}`, e.layer && e.layer !== "body" && `layer: ${e.layer}`].filter(Boolean);
    console.log(`${e.id.padEnd(6)} ${s(e.start).padStart(7)} to ${s(e.end).padStart(7)}  movie ${s(clock.movieAt(e.start)).padStart(7)}  ${e.actor}: ${e.name}`);
    console.log(`         ${kind}${flags.length ? "; " + flags.join("; ") : ""}`);
    for (const m of e.moves) console.log(`         ${m.machine}: ${m.from} -> ${m.to} at ${both(m.time)}`);
    const marks = Object.entries(e.marks).sort((a, b) => a[1] - b[1]);
    if (marks.length) console.log(`         marks: ${marks.map(([k, v]) => `${k} ${both(v)}`).join("; ")}`);
    if (e.to) console.log(`         ${e.mover} ends at ${pt(e.to)} (${FloorPlan.roomAt(e.to)})`);
  }
}

console.log("\nCOMPUTED PLACES (the plan's expected place in brackets)");
for (const [name, w] of Object.entries(solved.computed)) {
  const e = solved.byId.get(w.at);
  console.log(`${name}: ${pt(w.point ? e.motion.at(1)[w.point] : e.to)} [${FloorPlan.expected[name] ? pt(FloorPlan.expected[name]) : "none"}], from ${w.at}`);
}

console.log("\nHOLDS AND SKIPS");
for (const h of clock.holds) console.log(`${Clock.describe(h.anchor).padEnd(22)} story ${s(h.at)}  movie ${s(clock.shownAt(h.at))}  ${h.skip ? `skip ${s(h.skip)}` : `for ${h.for}, rate ${h.rate}`}  ${h.why || ""}`);

console.log("\nSHOTS (movie seconds; what each claims to show)");
// A take: its operator, position, lens and what it claims; a split lists its panes, left to right.
const take = (t) => `${t.operator} @ ${t.position}, fov ${t.fov}${t.move ? " (moves)" : ""}: ${t.shows.map((x) => (typeof x === "string" ? x : x.what)).join(", ")}`;
for (const sh of Movie.make(Story).crew.shots)
  console.log(`${sh.id.padEnd(3)} ${s(sh.movieStart).padStart(7)} to ${s(sh.movieEnd).padStart(7)}  ${sh.title}${sh.panes ? " (split)" : ""}  ${sh.takes.map(take).join("  |  ")}`);

console.log(`\nTOTAL: story ${s(solved.end)} s, movie ${s(clock.movieAt(solved.end))} s, ${solved.events.length} events`);
