// The adapter: the one seam between v2 and the old card's world.js. world.js
// reads the old story's timing from a global `CARD` in two places: when the
// truck stops (`CARD.scene1.parked`, in its truck curve) and the front
// door's keys (`World.doorOpen`, which swings the door for a fixed 0.45 s
// from each key). The adapter builds that `CARD` from v2's solved events
// alone: `parked` is the end of the drive, and each key is the start of
// one `swing` event of the front door, named by who acts on the door and
// which way it swings.
//
// The `CARD` it installs is a frozen Proxy that throws on any key but
// those, so a stray read of the old card's timing fails where it is
// written, at run time, in the page and in the checks alike.
"use strict";

const Adapter = (() => {
  // Which key each front-door swing fills: [the actor of its cause, the
  // state it swings to] -> [CARD's section, key]. world.js draws exactly
  // these four swings; any other front-door swing can't be drawn by it.
  const KEYS = [
    { actor: "wife", to: "open", section: "scene1", key: "wifeOpens" },
    { actor: "wife", to: "shut", section: "scene1", key: "wifeShuts" },
    { actor: "robot", to: "open", section: "scene1", key: "openDoor" },
    { actor: "robot", to: "shut", section: "indoors", key: "doorShut" },
  ];
  // The drive's event: the one event whose law is `drive`.
  const DRIVE_LAW = "drive";
  // How far past the story's end a swing that never comes is keyed.
  const NEVER = 1e6;

  // The front door's swing events, in story order, each { event, cause, to }.
  function frontDoorSwings(solved) {
    return solved.events
      .filter((e) => e.actor === "front door")
      .sort((a, b) => a.start - b.start)
      .map((e) => ({ event: e, cause: solved.byId.get(e.of), to: e.moves.find((m) => m.machine === "front door").to }));
  }

  // The plain timing world.js needs, { scene1: {...}, indoors: {...} }, from
  // the solved events. Throws on a swing world.js can't draw.
  function timing(solved) {
    const out = { scene1: {}, indoors: {} };
    const drives = solved.events.filter((e) => e.law === DRIVE_LAW);
    if (drives.length !== 1) throw new Error(`the adapter needs exactly one drive event, found ${drives.length}`);
    out.scene1.parked = drives[0].end;
    for (const s of frontDoorSwings(solved)) {
      const k = KEYS.find((x) => x.actor === s.cause.actor && x.to === s.to);
      if (!k) throw new Error(`${s.event.id} swings the front door ${s.to} because of ${s.cause.actor}; world.js draws no such swing`);
      if (k.key in out[k.section]) throw new Error(`${s.event.id} is a second ${s.cause.actor} swing to ${s.to}; world.js draws one`);
      out[k.section][k.key] = s.event.start;
    }
    // While the rebuild plays only the scenes converted so far, a swing of a
    // later scene isn't there: the door stays as it was left, to the end. Its
    // key goes NEVER story seconds past the end, a finite time (world.js's
    // swing arithmetic makes NaN of Infinity, which drew the shut door open).
    for (const k of KEYS) if (!(k.key in out[k.section]) && solved.byId.has("1.1") && !solved.events.some((e) => e.scene > 1)) out[k.section][k.key] = solved.end + NEVER;
    return out;
  }

  // A frozen object behind a Proxy that throws on any key it doesn't hold.
  function guarded(obj, name) {
    const allowed = new Set(Object.keys(obj));
    return new Proxy(Object.freeze(obj), {
      get(target, key) {
        if (typeof key === "string" && allowed.has(key)) return target[key];
        throw new Error(`${name}.${String(key)} is not part of v2's CARD (only ${[...allowed].join(", ")})`);
      },
      set() { throw new Error(`${name} is read-only`); },
      has(target, key) { return allowed.has(key); },
    });
  }

  // Builds CARD from the solved story and installs it as the global world.js reads.
  function install(solved) {
    const t = timing(solved);
    const card = guarded({ scene1: guarded(t.scene1, "CARD.scene1"), indoors: guarded(t.indoors, "CARD.indoors") }, "CARD");
    globalThis.CARD = card;
    // The front door swung open lies in the hall's shadow: drawn dark, its
    // free edge lit, so from beside the path (C) it reads as open, not as
    // the shut door's red face.
    World.DOOR.openFill = "#3b2418"; World.DOOR.openEdge = "#c9a27a";
    return card;
  }

  return { install, timing, frontDoorSwings, KEYS };
})();
