// The director's controller: reads the director's staging (director/staging/
// sceneN.js) against the solved story and writes the shot plan, one entry
// per beat: its start (an anchor), its owner and action, the marks, the
// scene's line, the takes (each a shot type, subjects, side, height,
// movement and reason) and the beat's reason. The camera crew
// (crew/cameras.js) and the editor (editor/edit_list.js) read the plan;
// nothing downstream changes it.
//
// It checks the director's principles on the plan (roles.md, the
// director): a beat with no owner or no reason (principles 1 and 2); a
// take of an unknown shot type or movement (principle 10, crew 4); a take
// on the wrong side of the scene's line (principle 9); a close-up with no
// reason (principle 8); a shake that is not the one declared jolt (the
// crew's exception). Each problem is { rule, beat, message }, owned by the
// director.
"use strict";

const Controller = (() => {
  const TYPES = ["establishing", "wide", "two-shot", "medium", "close-up"];
  const MOVEMENTS = ["still", "pan"];
  const BEAT_FIELDS = ["beat", "starts", "action", "owner", "payoff", "marks", "line", "shots", "reason"];
  const TAKE_FIELDS = ["take", "type", "subject", "over", "foreground", "side", "height", "movement", "shake", "why"];

  // The problems with the staging, before anything is resolved.
  function lint(story) {
    const out = [], add = (rule, beat, message) => out.push({ rule, beat, message });
    const scenes = story.staging || {};
    let shakes = 0;
    for (const n of Object.keys(scenes)) {
      const sc = scenes[n];
      for (const b of sc.beats) {
        const name = b.beat || "(unnamed)";
        for (const k of Object.keys(b)) if (!BEAT_FIELDS.includes(k)) add("plan", name, `has an unknown field "${k}"`);
        if (!b.owner || !story.characters[b.owner]) add("plan", name, `has no owner among the characters (owner: ${b.owner})`);
        if (!b.reason) add("plan", name, "gives no reason");
        if (!b.action) add("plan", name, "names no action");
        const line = sc.lines[b.line];
        if (!line) add("line", name, `names the line "${b.line}", which scene ${n} doesn't define`);
        if (!Array.isArray(b.shots) || !b.shots.length) { add("plan", name, "has no takes"); continue; }
        for (const t of b.shots) {
          for (const k of Object.keys(t)) if (!TAKE_FIELDS.includes(k)) add("plan", name, `take ${t.take} has an unknown field "${k}"`);
          if (!TYPES.includes(t.type)) add("plan", name, `take ${t.take} is a "${t.type}", not one of ${TYPES.join(", ")}`);
          if (!MOVEMENTS.includes(t.movement)) add("plan", name, `take ${t.take} moves "${t.movement}", not one of ${MOVEMENTS.join(", ")}`);
          if (!Array.isArray(t.subject) || !t.subject.length) add("plan", name, `take ${t.take} frames no subject`);
          if (line && t.side !== line.cameras) add("line", name, `take ${t.take} is on the ${t.side} side, but the line ${b.line} keeps cameras ${line.cameras}`);
          if (t.type === "close-up" && !t.why) add("plan", name, `take ${t.take} is a close-up with no reason`);
          // A foreground (the crew's ruling on the knock): a close-up's
          // character between the lens and its subject, who may crop at the
          // frame's edge; never one of the subjects, and with its reason.
          if (t.foreground) {
            const f = t.foreground, names = (f && f.what) || [];
            if (t.type !== "close-up" || !f.why || !names.length || names.some((n) => t.subject.includes(n) || !story.characters[n]))
              add("plan", name, `take ${t.take} has a foreground, but a foreground is a close-up's characters (not its subjects) with its why`);
          }
          if (t.shake) {
            shakes++;
            if (t.type !== "close-up" || !t.shake.why || !t.shake.on) add("shake", name, `take ${t.take} shakes, but the one jolt is a close-up with its on and its why`);
          }
        }
      }
    }
    if (shakes > 1) add("shake", "-", `declares ${shakes} shakes; the card has one jolt, the first sproing`);
    return out;
  }

  // The shot plan: every beat of every staged scene, in time order, with
  // its story start, its line resolved, and its takes, each with an id
  // ("1.the first sproing/A").
  function plan(story, solved) {
    const bad = lint(story);
    if (bad.length) { const x = new Error(`${bad[0].beat} ${bad[0].message}`); x.problems = bad; throw x; }
    const beats = [];
    for (const n of Object.keys(story.staging).map(Number).sort((a, b) => a - b)) {
      const sc = story.staging[n];
      for (const b of sc.beats) {
        const storyStart = Events.timeAt(solved, b.starts);
        const beat = { ...b, scene: n, storyStart, line: { name: b.line, ...sc.lines[b.line] } };
        beat.takes = b.shots.map((t) => ({ ...t, beat, id: `${n}.${b.beat}/${t.take}` }));
        beats.push(beat);
      }
    }
    beats.sort((a, b) => a.storyStart - b.storyStart);
    beats.forEach((b, i) => { b.storyEnd = i + 1 < beats.length ? beats[i + 1].storyStart : solved.end; });
    return { beats, takeOf: (beat, take) => { const b = beats.find((x) => x.beat === beat); return b && b.takes.find((t) => t.take === take); } };
  }

  return { lint, plan, TYPES, MOVEMENTS };
})();
