// The screenplay: the director-only direction for each beat, generated from
// the events (story-plan.md section 9; engine-design.md section 4). Nothing
// in it is written by hand but the beats' titles (story/beats.js).
//
// Per scene, a heading from where the shots look (EXT. for outdoors, INT.
// and the room, SPLIT SCREEN when two rooms share the frame). Per beat, in
// story order: an ON line for the shot on screen as the beat starts and for
// each shot that starts in it (where its camera is, the lens, the
// technique), and a sentence per event: its `line`, or its name, with
// the sound effects in capitals and the one spoken line in quotes; each
// character named in capitals the first time; a choice's reason in
// brackets; in a split, LEFT or RIGHT for the pane the actor is in.
// Replies on the head and face layers with no `line` fold into the sentence
// they answer, as a clause after a semicolon.
//
//   const sp = Screenplay.make(movie);   // movie: Movie.make(Story)
//   sp.beats                             // [{ title, scene, storyStart, storyEnd, movieStart, movieEnd, items, text }]
//   sp.beatAt(story)                     // the beat on screen at a story second
//   Screenplay.text(sp)                  // the whole screenplay, as text
"use strict";

const Screenplay = (() => {
  // How each character is named the first time, and the words in an event's
  // name that refer to them. The husband is "he" in his events' names.
  const ROLES = {
    robot: { first: "the HUSBAND, a robot,", he: true },
    wife: { word: "wife", caps: "WIFE" },
    dog: { word: "dog", caps: "DOG" },
    cat: { word: "cat", caps: "CAT" },
  };
  // The layers whose replies fold into the sentence they answer.
  const FOLDS = ["head", "face"];

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const roomName = (room) => (room === "outdoors" ? "EXT. THE FRONT LAWN" : `INT. THE ${room.toUpperCase()}`);
  // The room a take (with its shot, from Crew.plan) looks at: the floor
  // under its aim as its shot starts.
  const roomOfTake = (crew, t) => { const c = crew.cameraOf(t, t.shot.movieStart); return FloorPlan.roomAt([c.at[0], c.at[2]]); };
  // A character's floor point at story second t, as [x, z].
  function floorAt(solved, actor, t) {
    const p = Events.positionAt(solved, actor, t);
    if (!p) return null;
    return Array.isArray(p) ? [p[0], p[p.length - 1]] : [p.x, p.z];
  }

  // The ON line for shot s: its id and title, then each take's camera, lens
  // and the technique.
  function onLine(s) {
    const rig = (t) => Crew.rigOf({ ...t, name: null });
    if (s.panes) {
      const sides = s.panes.map((p, i) => `${i === 0 ? "LEFT" : i === s.panes.length - 1 ? "RIGHT" : "MIDDLE"}, ${rig(p)}`);
      return `ON ${s.id}, ${s.title.toUpperCase()}, SPLIT SCREEN: ${sides.join("; ")}.`;
    }
    return `ON ${s.id}, ${s.title.toUpperCase()}: ${rig(s)}, ${s.technique}.`;
  }

  function make(movie) {
    const { solved, crew, clock } = movie;
    const story = solved.story;
    if (!Array.isArray(story.beats) || !story.beats.length) throw new Error("the story has no beats (story/beats.js)");
    // The beats whose first event is in this cut, with their story starts.
    const beats = [];
    for (const b of story.beats) {
      const e = solved.byId.get(b.with);
      if (!e) continue;
      const storyStart = Events.timeAt(solved, { with: b.with });
      if (beats.length && storyStart <= beats[beats.length - 1].storyStart) throw new Error(`beat "${b.title}" starts (${storyStart.toFixed(2)}) no later than the beat before`);
      beats.push({ title: b.title, scene: e.scene, storyStart, movieStart: clock.shownAt(storyStart), events: [], items: [] });
    }
    beats.forEach((b, i) => {
      b.index = i;
      b.storyEnd = i + 1 < beats.length ? beats[i + 1].storyStart : solved.end;
      b.movieEnd = i + 1 < beats.length ? beats[i + 1].movieStart : movie.length;
    });
    // Each event to the last beat of its own scene that starts no later.
    const ordered = [...solved.events].sort((a, b) => a.start - b.start);
    for (const e of ordered) {
      let home = null;
      for (const b of beats) if (b.scene === e.scene && b.storyStart <= e.start + 1e-9) home = b;
      if (!home) home = beats.filter((b) => b.scene === e.scene)[0];
      if (!home) throw new Error(`event ${e.id} has no beat in scene ${e.scene}`);
      home.events.push(e);
    }

    const named = new Set();
    // An event's sentence.
    function sentence(e, shot) {
      let text = e.line || e.name;
      const role = ROLES[e.actor];
      if (role && !named.has(e.actor)) {
        if (role.he && /^he\b/.test(text)) { text = text.replace(/^he\b/, role.first); named.add(e.actor); }
        else if (role.word && new RegExp(`\\b${role.word}\\b`).test(text)) { text = text.replace(new RegExp(`\\b${role.word}\\b`), role.caps); named.add(e.actor); }
      }
      // A word for each character met in another's event, the first time.
      for (const [who, r] of Object.entries(ROLES)) {
        if (named.has(who) || !r.word || who === e.actor) continue;
        if (new RegExp(`\\b${r.word}\\b`).test(text)) { text = text.replace(new RegExp(`\\b${r.word}\\b`), r.caps); named.add(who); }
      }
      text = cap(text);
      if (e.heard) text = `Heard ${e.heard}: ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
      const sounds = Object.entries(e.sounds || {}).map(([, s]) => s.toUpperCase()).filter((s) => !text.includes(s));
      if (sounds.length) text += `: ${sounds.join(" ")}`;
      if (e.says) text += `: "${e.says}"`;
      if (e.offscreen) text += ` (off screen: ${e.offscreen})`;
      // The reason, a director's aside, before the full stop.
      if (e.reason) text += ` [${e.reason}]`;
      // In a split, the pane the actor is in.
      if (shot && shot.panes && story.characters[e.actor]) {
        const at = floorAt(solved, e.actor, e.start), room = at && FloorPlan.roomAt(at);
        const i = shot.takes.findIndex((p) => roomOfTake(crew, p) === room);
        if (i >= 0) text = `${i === 0 ? "LEFT" : "RIGHT"}: ${text}`;
      }
      return /[.!?"]$/.test(text) ? text : `${text}.`;
    }

    const shotAtStory = (t) => crew.liveAt(clock.shownAt(t)).shot;
    for (const b of beats) {
      const startShot = crew.liveAt(b.movieStart).shot;
      const items = [{ kind: "on", at: b.storyStart, shot: startShot, text: onLine(startShot) }];
      for (const s of crew.shots) {
        if (s === startShot || s.storyStart < b.storyStart - 1e-9 || s.storyStart >= b.storyEnd - 1e-9) continue;
        if (s.movieStart < b.movieStart || s.movieStart >= b.movieEnd) continue;
        items.push({ kind: "on", at: s.storyStart, shot: s, text: onLine(s) });
      }
      const lines = [];
      const byEvent = new Map();
      for (const e of b.events) {
        // Folded only into the sentence just written, so the order holds.
        const last = lines[lines.length - 1];
        const into = e.answers != null && FOLDS.includes(e.layer) && !e.line && last && byEvent.get(e.answers) === last ? last : null;
        if (into) {
          let clause = (e.name.charAt(0).toLowerCase() + e.name.slice(1));
          for (const [who, r] of Object.entries(ROLES)) {
            if (named.has(who) || !r.word) continue;
            if (new RegExp(`\\b${r.word}\\b`).test(clause)) { clause = clause.replace(new RegExp(`\\b${r.word}\\b`), r.caps); named.add(who); }
          }
          into.events.push(e);
          into.folds.push(clause);
          byEvent.set(e.id, into);
          continue;
        }
        const item = { kind: "line", at: e.start, events: [e], folds: [], base: sentence(e, shotAtStory(e.start)) };
        lines.push(item);
        byEvent.set(e.id, item);
      }
      for (const l of lines) {
        l.text = l.folds.length ? `${l.base.replace(/\.$/, "")}; ${l.folds.join("; ")}.` : l.base;
        delete l.base;
      }
      // ON lines first at a tie: the camera is set before the action.
      b.items = [...items, ...lines].sort((x, y) => x.at - y.at || (x.kind === "on" ? -1 : 1) - (y.kind === "on" ? -1 : 1));
      b.text = b.items.map((x) => x.text).join(" ");
    }

    // Each scene's heading, from the rooms the live shots look at over its
    // beats, sampled every SAMPLE movie seconds: a room on screen for at
    // least MOST_OF of the scene, in the order first seen; SPLIT SCREEN when
    // two rooms share the frame for that much of it.
    const SAMPLE = 0.1, MOST_OF = 0.2;
    const headings = {};
    for (const n of [...new Set(beats.map((b) => b.scene))]) {
      const mine = beats.filter((b) => b.scene === n), from = mine[0].movieStart, to = mine[mine.length - 1].movieEnd;
      const seen = new Map();
      let samples = 0, split = 0;
      for (let m = from; m < to; m += SAMPLE) {
        samples++;
        const rooms = new Set(crew.liveAt(m).views.map((v) => roomOfTake(crew, v.take)));
        for (const r of rooms) seen.set(r, (seen.get(r) || 0) + 1);
        if (rooms.size > 1) split++;
      }
      const rooms = [...seen.keys()].filter((r) => seen.get(r) >= MOST_OF * samples);
      headings[n] = `${rooms.map(roomName).join(" / ")}${split >= MOST_OF * samples ? ", SPLIT SCREEN" : ""}`;
    }
    for (const b of beats) b.heading = headings[b.scene];

    function beatAt(t) {
      let on = beats[0];
      for (const b of beats) if (t >= b.storyStart - 1e-9) on = b;
      return on;
    }
    return { beats, headings, beatAt };
  }

  // The whole screenplay as text: each scene's heading, then each beat's
  // title in asterisks and its direction.
  function text(sp) {
    const out = [];
    let scene = null;
    for (const b of sp.beats) {
      if (b.scene !== scene) { scene = b.scene; out.push(`Scene ${scene}. ${b.heading}`, ""); }
      out.push(`*${b.title}.* ${b.text}`, "");
    }
    return out.join("\n").trimEnd();
  }

  return { make, text, ROLES };
})();
