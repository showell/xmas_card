// The stage: where every character and prop is at a story second, as a
// box in the world. The checks ask these boxes whether a camera shows a
// thing, and the art (v2/art/figures.js, through `figures`) draws each
// thing where its box is, so what is drawn and what is checked are one
// geometry. A figure in the hall seen from outdoors goes through the
// front door's opening (`throughDoor`); one by a front window, through
// its glass (`throughWindow`).
//
// Metres: x east, y up, z north. A box is { x0, x1, y0, y1, z0, z1 }.
"use strict";

const Stage = (() => {
  // Each character's placeholder: its footprint's width (metres, square),
  // its height by body state, and its colour.
  const SIZES = {
    robot: { w: 0.7, h: { standing: 1.55, crouched: 1.1, sitting: 0.85, lying: 0.45, tangled: 1.55 }, lyingW: 1.4, color: "#7f8fa6" },
    wife: { w: 0.6, h: 1.5, color: "#c77dba" },
    dog: { w: 0.8, h: 0.6, color: "#b07a3c" },
    cat: { w: 0.45, h: 0.4, color: "#6d6d6d" },
  };
  // The robot in the cab: the driver's seat in the parked truck (x 2.2 to
  // 4.0, z 12.6 to 14.0 is the cab), carried by world.js's truck curve.
  const DRIVER_SEAT = [2.65, 0.55, 13.3];
  // The bundle in the truck bed, base to tip (the parked bed is z 10.4 to 12.6).
  const IN_BED = { base: [3.1, 0.75, 12.4], tip: [3.1, 0.75, 10.4] };
  // The parked truck's box, carried by the truck curve for its bounds.
  const TRUCK = { x0: 2.2, x1: 4.0, y0: 0, y1: 1.9, z0: 10.4, z1: 14.8 };
  // The front door's panel in its frame.
  const FRONT_DOOR = { x0: 12.1, x1: 13.1, y0: 0, y1: 2.1, z0: 15.95, z1: 16.05 };
  // The living room's front window (world.js's, x 14.0 to 15.4, y 1.0 to
  // 2.2), its frame a little round the glass, just in front of the wall:
  // the cat's sill is at its foot, inside.
  const FRONT_WINDOW = { x0: 13.9, x1: 15.5, y0: 0.9, y1: 2.3, z0: 15.9, z1: 15.97 };
  // The tree's radius (metres) about its axis, bagged and open, and the
  // height of its axis lying and carried.
  const TREE_R = { bagged: 0.3, open: 0.75 }, TREE_Y = { lying: 0.3, carried: 0.85 };
  // The tree states in which its branches are out.
  const TREE_OPEN = ["lying open", "jammed"];
  // A prop that lies on the ground in one state, where the robot was when
  // it got there, with its placeholder's size (metres) and colour.
  const DROPPED = {
    netting: { state: "heap", w: 0.6, h: 0.25, color: "#efe6cf", behind: -0.5 }, // the cut twine drops off the knot, ahead of him
    scissors: { state: "on the lawn", w: 0.25, h: 0.06, color: "#c0c0c0", behind: -0.35 }, // they fall from his hand at the third snip (1.28), just ahead of him
    shears: { state: "on the lawn", w: 0.45, h: 0.08, color: "#9a6b3a" },
  };
  // Netting states in which it is on the tree, or on him.
  const NET_ON_TREE = ["tight on the tree", "half on, from the base", "on the tree, tied"];
  const NET_ON_HIM = ["in his hands", "flying", "on him"];
  // Every thing the stage knows: what a shot may show, what an event's
  // actor is on screen. The ornaments (Story.ornaments) are added at their
  // first use, since the story loads after the engine.
  const BASE_THINGS = ["robot", "wife", "dog", "cat", "tree", "netting", "scissors", "shears", "truck", "front door", "front window",
    "ornament box", "fridge door", "oven door"];
  const things = () => [...BASE_THINGS, ...Story.ornaments];

  // The tree in its stand (scenes 3 to 8): its base on the stand, its tip
  // straight up; leaning, the tip is LEAN metres toward the rug (or away
  // from it, once one book is under the stand: "the other way", 3.25).
  const STANDING = { y0: 0.2, height: 2.0 }, LEAN = 0.5;
  // The floor area a character may not stand in: the lying tree tapers
  // from its radius at the base to TIP_R at the tip; standing, only its
  // stand is in the way (the branches are over a dog's head).
  const TIP_R = 0.15, STAND_R = 0.35;
  // The cat's seat heights (metres) by place, when no law of his is moving him.
  const CAT_SEATS = { "armchair": 0.45, "on the sill": 1.0, "treetop": 2.0 };
  // An ornament: a small box, its colour, and where it hangs on the tree:
  // round the south-west side (bearings -175 to -85 degrees, by its place
  // in Story.ornaments), high or low, on the tree's cone.
  const ORNAMENT = { w: 0.14, high: 1.6, low: 0.75, chest: 1.05 };
  const ORNAMENT_COLORS = { gold: "#d4a017", silver: "#c0c0c0", white: "#f5f5f5", green: "#2e8b57", red: "#c0392b", purple: "#8e44ad",
    blue: "#2e6da4", orange: "#e67e22", teal: "#16a085", bronze: "#a0522d", cream: "#f3e5ab", pink: "#ff69b4", stray: "#ffd700" };
  // The ornament box: on the floor at its mark, later on the side table.
  const ORN_BOX = { w: 0.45, h: 0.25, color: "#b5651d", tableTop: 0.6 };
  // The kitchen's doors, shut and open: the fridge's on its east face, the
  // oven's on the range's south face, dropping down to the floor when open.
  const KITCHEN_DOORS = {
    "fridge door": { shut: { x0: 6.75, x1: 6.85, y0: 0, y1: 1.9, z0: 21.0, z1: 21.8 }, open: { x0: 6.75, x1: 7.55, y0: 0, y1: 1.9, z0: 20.95, z1: 21.05 }, color: "#dfe6ec" },
    "oven door": { shut: { x0: 7.95, x1: 8.65, y0: 0.1, y1: 0.85, z0: 25.22, z1: 25.3 }, open: { x0: 7.95, x1: 8.65, y0: 0.08, y1: 0.16, z0: 24.55, z1: 25.3 }, color: "#2b3138" },
  };

  const boxAround = ([x, y, z], w, h, d = w) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
  const centreOf = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
  const boundsOfPoints = (pts) => ({
    x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])),
    y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])),
    z0: Math.min(...pts.map((p) => p[2])), z1: Math.max(...pts.map((p) => p[2])),
  });

  // How far the standing tree leans at `story`: 0 upright, 1 fully over
  // (a swing of the tree under way eases it; 6.19's sway is a few degrees).
  function leanAt(solved, story, state) {
    const sw = solved.events.find((e) => e.actor === "tree" && e.law === "swing" && e.start <= story && story < e.end);
    if (sw) {
      const u = (story - sw.start) / (sw.end - sw.start);
      if ((sw.moves || []).some((m) => m.machine === "tree" && m.to === "in the stand, leaning")) return u;
      return 0.15 * Math.sin(u * Math.PI * 3) * (1 - u);
    }
    return state === "in the stand, leaning" ? 1 : 0;
  }

  // The tree's base and tip (world points), and how it's dressed, at `story`.
  function treeAt(solved, story) {
    const state = Events.stateAt(solved, "tree", story), net = Events.stateAt(solved, "netting", story);
    let base, tip;
    if (state.startsWith("in the stand")) {
      const s = FloorPlan.marks.stand, rug = FloorPlan.marks.rug;
      const away = Events.stateAt(solved, "book 1", story) === "under the stand" && Events.stateAt(solved, "book 2", story) !== "under the stand" ? -1 : 1;
      const d = Math.hypot(rug[0] - s[0], rug[1] - s[1]), lean = LEAN * leanAt(solved, story, state) * away;
      base = [s[0], STANDING.y0, s[1]];
      tip = [s[0] + ((rug[0] - s[0]) / d) * lean, STANDING.y0 + STANDING.height, s[1] + ((rug[1] - s[1]) / d) * lean];
      return { base, tip, open: 1, state, standing: true, r: TREE_R.open, net: 0, netTip: 0 };
    }
    if (state === "in the truck") {
      base = World.inTruck(story, IN_BED.base); tip = World.inTruck(story, IN_BED.tip);
    } else {
      // The last event that moved it: a carry or drag, whose law gives its ends.
      let last = null;
      for (const e of solved.events) if (e.motion && e.motion.at && e.mover && e.start <= story && e.motion.at(0).base) if (!last || e.start > last.start) last = e;
      const m = last.motion.at(story < last.end ? (story - last.start) / (last.end - last.start) : 1);
      const y = state === "carried bagged" ? TREE_Y.carried : TREE_Y.lying;
      base = [m.base[0], y, m.base[1]]; tip = [m.tip[0], y, m.tip[1]];
    }
    // A spring under way opens it from 0 to 1; else open if its state is.
    const spring = solved.events.find((e) => e.actor === "tree" && e.law === "spring" && e.start <= story && story < e.end && e.moves.some((m) => m.machine === "tree" && m.to === "lying open"));
    const open = spring ? Math.max(0.2, spring.motion.at((story - spring.start) / (spring.end - spring.start)).value) : TREE_OPEN.includes(state) ? 1 : 0.2;
    // The second re-bag slides the netting on from the trunk (2.28).
    const bagging = solved.events.find((e) => e.start <= story && story < e.end && (e.moves || []).some((m) => m.machine === "netting" && m.from === "heap" && m.to === "half on, from the base"));
    return {
      base, tip, open, state, r: TREE_OPEN.includes(state) || open > 0.2 ? TREE_R.open : TREE_R.bagged,
      net: net === "tight on the tree" || net === "on the tree, tied" ? 1 : bagging ? 0.66 * (story - bagging.start) / (bagging.end - bagging.start) : net === "half on, from the base" ? 0.66 : 0,
      netTip: 0,
    };
  }

  // The floor footprint a character may not stand in: a segment a-b on the
  // floor and its radius at each end.
  function treeFootprint(solved, story) {
    const t = treeAt(solved, story);
    if (t.standing) return { a: [t.base[0], t.base[2]], b: [t.base[0], t.base[2]], ra: STAND_R, rb: STAND_R };
    return { a: [t.base[0], t.base[2]], b: [t.tip[0], t.tip[2]], ra: t.r, rb: TIP_R };
  }

  // The cat's height off the floor: a leap or a climb under way gives it;
  // else his seat, or the last height a climb or leap left him at in the tree.
  function catHeight(solved, story) {
    const now = Events.at(solved, "cat", story).body;
    if (now && now.event.motion && now.event.motion.at) { const m = now.event.motion.at(now.u); if (m.height != null) return m.height; }
    const place = Events.stateAt(solved, "cat place", story);
    if (place in CAT_SEATS) return CAT_SEATS[place];
    if (place === "in the tree") {
      let last = null;
      for (const e of solved.events) if (e.actor === "cat" && e.end <= story && e.motion && e.motion.at && e.motion.at(1).height != null && (!last || e.end > last.end)) last = e;
      return last ? last.motion.at(1).height : 0;
    }
    return 0;
  }

  // The top spot: where she hangs the pink one high (8.15), above the
  // empty hooks, on the side of the tree that faces the room's cameras.
  const TOP_SPOT = { pink: { deg: -165, y: 1.8 } };
  // Where an ornament hangs on the standing tree, high or low: [x, y, z].
  function hookPoint(name, high) {
    const i = Story.ornaments.indexOf(name), top = high && TOP_SPOT[name], b = (((top ? top.deg : -175 + i * 7.5)) * Math.PI) / 180;
    const y = top ? top.y : (high ? ORNAMENT.high : ORNAMENT.low) + 0.05 * (i % 3);
    // On the drawn tree's surface (its tier there), the ornament just outside it.
    const r = tierRadius({ net: 0, netTip: 0, open: 1 }, (y - STANDING.y0) / STANDING.height) + ORNAMENT.w / 2 + 0.01, s = FloorPlan.marks.stand;
    return [s[0] + r * Math.sin(b), y, s[1] + r * Math.cos(b)];
  }
  // The hook an ornament last hung from, before `story`: [x, y, z].
  function lastHook(solved, name, story) {
    const hung = solved.changes.get(name).filter((c) => c.time <= story && (c.to === "hung high" || c.to === "hung low"));
    return hookPoint(name, !hung.length || hung[hung.length - 1].to === "hung high");
  }
  // Which way he faces (radians, 0 north, toward east positive): the way
  // his last path took him; lecturing (`does: "lectures"`), toward the dog.
  const BACK = 0.4;
  function robotFacing(solved, story) {
    let last = null;
    for (const e of solved.events) if (e.actor === "robot" && e.start <= story && (e.layer || "body") === "body" && (!last || e.start >= last.start)) last = e;
    if (last && last.does === "lectures") { const p = Events.positionAt(solved, "robot", story), d = Events.positionAt(solved, "dog", story); return Math.atan2(d[0] - p[0], d[1] - p[1]); }
    let best = null;
    for (const e of solved.events) {
      if (e.actor !== "robot" || e.start > story || !e.motion || !e.motion.at || (best && e.start < best.start)) continue;
      const m = e.motion.at(Math.min(1, Math.max(0, (story - e.start) / Math.max(1e-9, e.end - e.start))));
      if (m && m.facing != null) best = { start: e.start, facing: m.facing };
    }
    return best ? best.facing : 0;
  }
  // An ornament's box at `story`, or null while it is in the box.
  function ornamentBox(solved, name, story) {
    const state = Events.stateAt(solved, name, story), w = ORNAMENT.w;
    const on = (b, y) => boxAround([(b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2], w, w);
    if (state === "in the box") return null;
    if (state === "hung high" || state === "hung low") return boxAround(hookPoint(name, state === "hung high"), w, w);
    if (state === "dangling from his back") {
      const r = robotBox(solved, story), f = robotFacing(solved, story), c = centreOf(r);
      // At his chest standing; crouched or sitting, just under his top.
      return boxAround([c[0] - BACK * Math.sin(f), Math.min(ORNAMENT.chest, r.y1 - 2 * w), c[2] - BACK * Math.cos(f)], w, w);
    }
    if (["in his hand", "stuck to him", "held up"].includes(state)) return on(robotBox(solved, story), ORNAMENT.chest);
    if (state === "in her hand") return on(bounds(solved, "wife", story), ORNAMENT.chest);
    if (state === "on the dog's ear") { const d = bounds(solved, "dog", story); return on(d, d.y1 - w / 2); }
    if (state === "falling") {
      // The last change so far is the one to "falling"; the next ends the fall.
      const c = solved.changes.get(name);
      let i = -1;
      for (let k = 0; k < c.length; k++) if (c[k].time <= story) i = k;
      const from = c[i].time, to = c[i + 1] ? c[i + 1].time : from + 0.5, h = lastHook(solved, name, story), u = Math.min(1, (story - from) / Math.max(1e-9, to - from));
      return boxAround([h[0], h[1] * (1 - u * u), h[2]], w, w);
    }
    if (state === "smashed") { const h = lastHook(solved, name, story); return boxAround([h[0], 0, h[2]], 0.3, 0.04); }
    // Rolling or by the rug: the roll's track.
    const roll = solved.events.filter((e) => e.actor === name && e.law === "roll" && e.start <= story).pop();
    if (roll) { const m = roll.motion.at(Math.min(1, (story - roll.start) / (roll.end - roll.start))); return boxAround([m.pos[0], 0, m.pos[1]], w, w); }
    const b = FloorPlan.marks["by the rug"];
    return boxAround([b[0], 0, b[1]], w, w);
  }

  // The robot's box: in the cab, riding the truck; else standing (or
  // crouched, sitting, lying) where the solve puts him.
  function robotBox(solved, story) {
    const S = SIZES.robot, body = Events.stateAt(solved, "robot body", story);
    if (Events.stateAt(solved, "robot place", story) === "in the cab") return boxAround(World.inTruck(story, DRIVER_SEAT), S.w, S.h.sitting);
    const p = Events.positionAt(solved, "robot", story), w = body === "lying" ? S.lyingW : S.w;
    return boxAround([p[0], 0, p[1]], w, S.h[body]);
  }

  // Where a dropped prop lies: where the robot stood when it got there, or
  // `behind` metres behind him, the way he faced (less than 0: ahead of him).
  function droppedBox(solved, name, story) {
    const D = DROPPED[name], changes = solved.changes.get(name).filter((c) => c.time <= story);
    const last = changes[changes.length - 1];
    if (!last || last.to !== D.state) return null;
    const p = Events.positionAt(solved, "robot", last.time), f = D.behind ? robotFacing(solved, last.time) : 0, back = D.behind || 0;
    return boxAround([p[0] - back * Math.sin(f), 0, p[1] - back * Math.cos(f)], D.w, D.h);
  }

  // The box of thing `name` at `story`, or null when it isn't on the stage
  // as a thing of its own (a prop in a hatch, or carried as part of him).
  function bounds(solved, name, story) {
    if (name === "robot") return robotBox(solved, story);
    if (SIZES[name]) {
      const p = Events.positionAt(solved, name, story), S = SIZES[name];
      const place = name === "cat" ? Events.stateAt(solved, "cat place", story) : null;
      // The armchair's seat, or the front window's sill (seen through the window).
      const seat = name === "cat" ? catHeight(solved, story) : 0;
      return boxAround([p[0], seat, p[1]], S.w, S.h);
    }
    if (Story.ornaments.includes(name)) return ornamentBox(solved, name, story);
    if (name === "ornament box") {
      const s = Events.stateAt(solved, "ornament box", story);
      if (s === "on the side table") { const t = FloorPlan.marks["side table"]; return boxAround([t[0], ORN_BOX.tableTop, t[1]], ORN_BOX.w, ORN_BOX.h); }
      const b = FloorPlan.marks.box;
      return s === "knocked" ? boxAround([b[0], 0, b[1]], ORN_BOX.w + 0.1, ORN_BOX.h - 0.1) : boxAround([b[0], 0, b[1]], ORN_BOX.w, ORN_BOX.h);
    }
    if (KITCHEN_DOORS[name]) return KITCHEN_DOORS[name][Events.stateAt(solved, name, story)];
    if (name === "tree") {
      const t = treeAt(solved, story), r = t.r, b = boundsOfPoints([t.base, t.tip]);
      // Standing, it is a cone: its branches spread round the base, its tip narrow.
      if (t.standing) {
        const lo = [t.base[0] - r, t.base[2] - r, t.tip[0] - TIP_R, t.tip[2] - TIP_R], hi = [t.base[0] + r, t.base[2] + r, t.tip[0] + TIP_R, t.tip[2] + TIP_R];
        return { x0: Math.min(lo[0], lo[2]), x1: Math.max(hi[0], hi[2]), y0: 0, y1: t.tip[1] + TIP_R, z0: Math.min(lo[1], lo[3]), z1: Math.max(hi[1], hi[3]) };
      }
      return { x0: b.x0 - r, x1: b.x1 + r, y0: Math.max(0, b.y0 - r), y1: b.y1 + r, z0: b.z0 - r, z1: b.z1 + r };
    }
    if (name === "netting") {
      const s = Events.stateAt(solved, "netting", story);
      if (NET_ON_TREE.includes(s)) return bounds(solved, "tree", story);
      if (NET_ON_HIM.includes(s)) return robotBox(solved, story);
      return droppedBox(solved, name, story);
    }
    if (DROPPED[name]) return droppedBox(solved, name, story);
    if (name === "truck") {
      const pts = [];
      for (const x of [TRUCK.x0, TRUCK.x1]) for (const y of [TRUCK.y0, TRUCK.y1]) for (const z of [TRUCK.z0, TRUCK.z1]) pts.push(World.inTruck(story, [x, y, z]));
      return boundsOfPoints(pts);
    }
    if (name === "front door") return FRONT_DOOR;
    if (name === "front window") return FRONT_WINDOW;
    throw new Error(`the stage knows no thing "${name}" (it knows ${things().join(", ")})`);
  }

  // The solid things outdoors that hide what's behind them: the houses (to
  // their roof ridge), the garage and the hedges.
  let occludersKept = null;
  function occluders() {
    if (occludersKept) return occludersKept;
    const out = (occludersKept = []);
    for (const h of World.houses) out.push({ name: h.name, x0: h.x0, x1: h.x1, y0: 0, y1: h.h + 2.6, z0: h.z0, z1: h.z1, his: h.name === "his house" });
    for (const b of World.boxes) if (b.y1 > 0.5) out.push({ name: b.name, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1 });
    return out;
  }
  // The front door counts as a way through once it is this far open (0 to 1).
  const DOOR_SEE_THROUGH = 0.3;

  // The share (0 to 1) of segment a-b's length at which it enters box b, and
  // where it leaves, or null if it misses: { t0, t1, axis, side }.
  function segmentThroughBox(a, p, b) {
    let t0 = 0, t1 = 1, axis = -1;
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (let k = 0; k < 3; k++) {
      const d = p[k] - a[k];
      if (Math.abs(d) < 1e-12) { if (a[k] <= lo[k] || a[k] >= hi[k]) return null; continue; }
      let ta = (lo[k] - a[k]) / d, tb = (hi[k] - a[k]) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      if (ta > t0) { t0 = ta; axis = k; }
      t1 = Math.min(t1, tb);
      if (t0 >= t1) return null;
    }
    return { t0, t1, axis };
  }

  // A window (world.js's INSIDE.windows) at a point of its wall: the glass
  // is see-through.
  const windowAt = (axis, line, along, y) => World.INSIDE.windows.find((w) => w[axis] === line && along > w.a && along < w.b && y > w.y0 && y < w.y1) || null;

  // Whether the segment a-p crosses a wall of his house's rooms: the walls
  // are solid to the ceiling, a window's glass is see-through, an opening is
  // open below its head (the front door only while it stands open), and
  // the ceiling is solid. Crossing at the segment's very ends doesn't count.
  function throughWall(a, p, story) {
    const ends = 1e-6;
    const C = World.CEIL;
    for (const k of [0, 2]) {
      const axis = k === 0 ? "x" : "z", other = 2 - k, d = p[k] - a[k];
      if (Math.abs(d) < 1e-12) continue;
      const lines = new Set(World.INSIDE.rooms.flatMap((r) => (k === 0 ? [r.x0, r.x1] : [r.z0, r.z1])));
      for (const L of lines) {
        const t = (L - a[k]) / d;
        if (t <= ends || t >= 1 - ends) continue;
        const along = a[other] + (p[other] - a[other]) * t, y = a[1] + (p[1] - a[1]) * t;
        if (y < 0 || y > C) continue;
        // A wall is there if a room has this side and the point is along it.
        const wall = World.INSIDE.rooms.some((r) => (k === 0 ? r.x0 === L || r.x1 === L : r.z0 === L || r.z1 === L) && along >= (k === 0 ? r.z0 : r.x0) && along <= (k === 0 ? r.z1 : r.x1));
        if (!wall) continue;
        const o = World.INSIDE.openings.find((x) => x[axis] === L && along > x.a && along < x.b);
        if (o) {
          if (y >= o.h) return true;
          if (o.name === "front door" && World.doorOpen(story) < DOOR_SEE_THROUGH) return true;
          continue;
        }
        if (windowAt(axis, L, along, y)) continue;
        return true;
      }
    }
    // The ceiling, inside the house's footprint.
    const dy = p[1] - a[1];
    if (Math.abs(dy) > 1e-12) {
      const t = (C - a[1]) / dy;
      if (t > ends && t < 1 - ends && World.roomAt(a[0] + (p[0] - a[0]) * t, a[2] + (p[2] - a[2]) * t)) return true;
    }
    return false;
  }

  // Whether something solid hides world point `p` from the camera at `from`
  // at story second `story`. Outdoors, the houses, the garage and the
  // hedges. His house from outdoors: a point inside is seen through the
  // front door while it stands open (only in the hall: the stage draws
  // nothing deeper through the doorway), or through a window's glass and
  // no wall beyond it. From a camera inside his house, its rooms' walls are
  // solid and the glass see-through (throughWall).
  function hidden(from, p, story) {
    const indoors = !!World.roomAt(from[0], from[2]) && from[1] < World.CEIL;
    if (indoors && throughWall(from, p, story)) return true;
    for (const o of occluders()) {
      // A camera inside his house is hidden from things by its walls (above), not its box.
      if (from[0] > o.x0 && from[0] < o.x1 && from[1] > o.y0 && from[1] < o.y1 && from[2] > o.z0 && from[2] < o.z1) continue;
      const hit = segmentThroughBox(from, p, o);
      if (!hit) continue;
      if (o.his && hit.axis === 2 && from[2] < o.z0 && World.roomAt(p[0], p[2])) {
        const t = hit.t0, x = from[0] + (p[0] - from[0]) * t, y = from[1] + (p[1] - from[1]) * t;
        const D = World.DOOR, room = World.roomAt(p[0], p[2]);
        if (x > D.x0 && x < D.x1 && y < D.h && World.doorOpen(story) >= DOOR_SEE_THROUGH && room.name === "hall") continue;
        const entry = [x, y, o.z0 + 1e-3];
        if (windowAt("z", o.z0, x, y) && !throughWall(entry, p, story)) continue;
      }
      return true;
    }
    return false;
  }

  // How much of thing `name` the camera `cam` shows at `story`: the share
  // of its screen box inside the frame (0 to 1), 0 if it isn't on the
  // stage, is behind the camera, or is hidden at its middle.
  function shown(cam, solved, name, story) {
    const b = bounds(solved, name, story);
    if (!b) return { share: 0, why: "isn't on the stage" };
    const s = Camera.boxOnScreen(cam, b);
    if (s.behind) return { share: 0, why: "is behind the camera", box: s };
    if (hidden(cam.C, centreOf(b), story)) return { share: 0, why: "is hidden behind a building", box: s };
    return { share: s.inside, box: s, why: s.inside < 1 ? `is ${Math.round(s.inside * 100)}% inside the frame` : "is in the frame" };
  }

  // The truck as the boxes that hide things: the cab and hood, and the bed
  // to its walls' tops (world.js's truckParts, parked), carried by the truck curve.
  const TRUCK_PARTS = [{ x0: 2.2, x1: 4.0, y0: 0, y1: 1.9, z0: 12.6, z1: 14.8 }, { x0: 2.2, x1: 4.0, y0: 0, y1: 0.95, z0: 10.4, z1: 12.6 }];
  // The tree as the solids that hide things: world.js's treeFigures draws
  // it as TREE_TIERS frusta from base to tip, each rim a circle square to
  // the trunk of radius treeRadius; the check uses the same frusta. Each
  // tier is { frustum: { a, b, ra, rb } } with its bounding box (x0..z1)
  // for the screen tests. (world.js also presses rims flat on the floor and
  // squeezes them at the doorway; a ray to a thing above the floor never
  // meets the pressed part, and the doorway squeeze is left out.)
  const TREE_TIERS = 14;
  function treeRadius(t, f) {
    const wrapped = f < t.net || f > 1 - t.netTip;
    return (Tree.halfWidth(Math.min(f, 0.999)) / 100) * 1.35 * (wrapped ? Tree.wrapped : t.open);
  }
  // The drawn radius at share f of the way up: between its tier's two rims.
  function tierRadius(t, f) {
    const i = Math.min(TREE_TIERS - 1, Math.max(0, Math.floor(f * TREE_TIERS))), u = f * TREE_TIERS - i;
    return treeRadius(t, i / TREE_TIERS) * (1 - u) + treeRadius(t, (i + 1) / TREE_TIERS) * u;
  }
  function treeBoxes(solved, story) {
    const t = treeAt(solved, story), out = [];
    const at = (f) => t.base.map((v, k) => v + (t.tip[k] - v) * f);
    for (let i = 0; i < TREE_TIERS; i++) {
      const a = at(i / TREE_TIERS), b = at((i + 1) / TREE_TIERS), ra = treeRadius(t, i / TREE_TIERS), rb = treeRadius(t, (i + 1) / TREE_TIERS), r = Math.max(ra, rb);
      out.push({ x0: Math.min(a[0], b[0]) - r, x1: Math.max(a[0], b[0]) + r, y0: Math.min(a[1], b[1]) - r, y1: Math.max(a[1], b[1]) + r, z0: Math.min(a[2], b[2]) - r, z1: Math.max(a[2], b[2]) + r, frustum: { a, b, ra, rb } });
    }
    return out;
  }
  // Where segment c-p first enters frustum q (axis a to b, radius ra at a
  // and rb at b), as a share of its length, or null if it misses: the
  // points at axial share s in 0..1 within r(s) of the axis. Squared
  // distance from the axis less r(s) squared is a quadratic in the
  // segment's share; its first stretch at or under 0 inside the slab is the entry.
  function segmentThroughFrustum(c, p, q) {
    const a0 = q.b[0] - q.a[0], a1 = q.b[1] - q.a[1], a2 = q.b[2] - q.a[2], L2 = a0 * a0 + a1 * a1 + a2 * a2;
    if (L2 < 1e-12) return null;
    const d0 = p[0] - c[0], d1 = p[1] - c[1], d2 = p[2] - c[2], w0 = c[0] - q.a[0], w1 = c[1] - q.a[1], w2 = c[2] - q.a[2];
    // s(t) = s0 + s1 t; the offset from the axis is (W + D t) - ax s(t) = E + F t.
    const s0 = (w0 * a0 + w1 * a1 + w2 * a2) / L2, s1 = (d0 * a0 + d1 * a1 + d2 * a2) / L2;
    const e0 = w0 - a0 * s0, e1 = w1 - a1 * s0, e2 = w2 - a2 * s0, f0 = d0 - a0 * s1, f1 = d1 - a1 * s1, f2 = d2 - a2 * s1;
    // r(s(t)) = g0 + g1 t.
    const dr = q.rb - q.ra, g0 = q.ra + dr * s0, g1 = dr * s1;
    const A = f0 * f0 + f1 * f1 + f2 * f2 - g1 * g1, B = 2 * (e0 * f0 + e1 * f1 + e2 * f2 - g0 * g1), C0 = e0 * e0 + e1 * e1 + e2 * e2 - g0 * g0;
    const h = (t) => (A * t + B) * t + C0;
    // The slab 0 <= s <= 1, and the segment 0..1.
    let lo = 0, hi = 1;
    if (Math.abs(s1) < 1e-12) { if (s0 < 0 || s0 > 1) return null; }
    else { const ta = -s0 / s1, tb = (1 - s0) / s1; lo = Math.max(lo, Math.min(ta, tb)); hi = Math.min(hi, Math.max(ta, tb)); }
    if (lo >= hi) return null;
    // The roots of h inside lo..hi split it; the first piece where h <= 0 (and r >= 0) is inside.
    const cuts = [lo];
    if (Math.abs(A) > 1e-12) {
      const disc = B * B - 4 * A * C0;
      if (disc >= 0) for (const t of [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)].sort((x, y) => x - y)) if (t > lo && t < hi) cuts.push(t);
    } else if (Math.abs(B) > 1e-12) { const t = -C0 / B; if (t > lo && t < hi) cuts.push(t); }
    cuts.push(hi);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const m = (cuts[i] + cuts[i + 1]) / 2;
      if (h(m) <= 0 && g0 + g1 * m >= 0) return { t0: cuts[i], t1: cuts[i + 1] };
    }
    return null;
  }
  // Whether world point x lies inside frustum q.
  function inFrustum(x, q) {
    const ax = [0, 1, 2].map((k) => q.b[k] - q.a[k]), L2 = ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2;
    const w = [0, 1, 2].map((k) => x[k] - q.a[k]), s = (w[0] * ax[0] + w[1] * ax[1] + w[2] * ax[2]) / L2;
    if (s < 0 || s > 1) return false;
    const off = Math.hypot(...[0, 1, 2].map((k) => w[k] - ax[k] * s));
    return off <= q.ra + (q.rb - q.ra) * s;
  }
  // Where segment c-p first enters a solid (a box or a tree tier), or null.
  const enters = (c, p, b) => (b.frustum ? segmentThroughBox(c, p, b) && segmentThroughFrustum(c, p, b.frustum) : segmentThroughBox(c, p, b));
  // A thing as the boxes that hide (and are hit by) a view's rays.
  function solidOf(solved, name, story) {
    // The netting on the tree is the tree's own shape (the tree draws it).
    if (name === "tree" || (name === "netting" && NET_ON_TREE.includes(Events.stateAt(solved, "netting", story)))) return treeBoxes(solved, story);
    if (name === "truck") return TRUCK_PARTS.map((b) => { const pts = []; for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) pts.push(World.inTruck(story, [x, y, z])); return boundsOfPoints(pts); });
    const b = bounds(solved, name, story);
    return b ? [b] : [];
  }
  // Every thing's boxes at one story second, kept for the next call at the same second.
  let solidsKept = { solved: null, story: NaN, map: null };
  function solidsAt(solved, story) {
    if (solidsKept.solved !== solved || solidsKept.story !== story) {
      const map = new Map();
      for (const name of [...things(), "truck"]) map.set(name, solidOf(solved, name, story));
      solidsKept = { solved, story, map };
    }
    return solidsKept.map;
  }
  const inside = (p, b) => (b.frustum ? inFrustum(p, b.frustum) : p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.y0 && p[1] <= b.y1 && p[2] >= b.z0 && p[2] <= b.z1);
  // Rays across a thing's screen box, COVER_GRID by COVER_GRID, and how far a ray reaches (metres).
  const COVER_GRID = 9, RAY = 80;

  // How a view shows thing `name` at `story`, by rays through a grid across
  // its screen box (the rays that meet the thing count): `out`, the share
  // outside the frame (its own part of it: cam.W by cam.H); `covered`, the
  // share in the frame with something nearer on the ray: another thing's
  // boxes (the tree's slices, the truck's parts), furniture, or a wall, a
  // ceiling or a building (`hidden`); and `by`, what covers it most. A box
  // round its middle, or with its middle inside its box, is part of it, or
  // it is part of that (the netting on the tree, an ornament in his hand, him
  // in the cab), and doesn't hide it. Null if it isn't on the stage or is
  // behind the camera.
  function coverage(cam, solved, name, story) {
    const solids = solidsAt(solved, story), own = solids.get(name) || [];
    if (!own.length) return null;
    const whole = boundsOfPoints(own.flatMap((b) => [[b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1]]));
    const s = Camera.boxOnScreen(cam, whole);
    if (s.behind) return null;
    const mid = centreOf(whole), others = [];
    // Only a box whose screen box meets its own can hide it.
    const meets = (b) => { const o = Camera.boxOnScreen(cam, b); return o.behind || (o.x1 > s.x0 && o.x0 < s.x1 && o.y1 > s.y0 && o.y0 < s.y1); };
    for (const [other, boxes] of solids) {
      // The front door's panel is drawn by world.js and hides by `hidden`;
      // the front window is glass, which frames what is behind it and hides nothing.
      if (other === name || other === "front door" || other === "front window") continue;
      for (const b of boxes) if (!inside(mid, b) && !inside(centreOf(b), whole) && meets(b)) others.push({ what: other, b });
    }
    for (const fu of World.INSIDE.furniture) for (const b of fu.parts) if (meets(b)) others.push({ what: fu.name, b });
    const { C, f, r, u, F } = cam;
    let hits = 0, out = 0, covered = 0;
    const by = {};
    for (let i = 0; i < COVER_GRID; i++) for (let j = 0; j < COVER_GRID; j++) {
      const sx = s.x0 + ((s.x1 - s.x0) * (i + 0.5)) / COVER_GRID, sy = s.y0 + ((s.y1 - s.y0) * (j + 0.5)) / COVER_GRID;
      const a = (sx - cam.W / 2) / F, c = (cam.H / 2 - sy) / F;
      const far = [0, 1, 2].map((k) => C[k] + (f[k] + r[k] * a + u[k] * c) * RAY);
      let t = Infinity;
      for (const b of own) { const h = enters(C, far, b); if (h && h.t0 < t) t = h.t0; }
      if (t === Infinity) continue;
      hits++;
      if (sx < 0 || sx > cam.W || sy < 0 || sy > cam.H) { out++; continue; }
      let hider = null, near = t;
      for (const o of others) { const h = enters(C, far, o.b); if (h && h.t0 < near) { hider = o.what; near = h.t0; } }
      if (!hider) {
        const p = [0, 1, 2].map((k) => C[k] + (far[k] - C[k]) * t * 0.999);
        if (hidden(C, p, story)) hider = "a wall";
      }
      if (hider) { covered++; by[hider] = (by[hider] || 0) + 1; }
    }
    if (!hits) return null;
    const most = Object.keys(by).sort((x, y) => by[y] - by[x])[0] || null;
    return { out: out / hits, covered: covered / hits, by: most, box: s };
  }

  // A figure inside his house seen from outdoors through a front window:
  // drawn just in front of the window's painted glass (world.js draws it
  // 1 m nearer than its wall), clipped to the pane, with the glass's tint
  // over it. Glass a little off the wall, like world.js's.
  const GLASS = { off: 0.02, tint: "rgba(170,203,232,0.35)" };
  function throughWindow(cam, prim, mid) {
    const room = World.roomAt(mid[0], mid[2]);
    const out = [];
    for (const w of World.INSIDE.windows) {
      // Only a front window of the figure's own room.
      if (w.z !== World.DOOR.z || room.z0 !== w.z || w.a < room.x0 || w.b > room.x1) continue;
      const z = w.z - GLASS.off, quad = [[w.a, w.y0, z], [w.b, w.y0, z], [w.b, w.y1, z], [w.a, w.y1, z]].map((q) => cam.project(q));
      if (quad.some((q) => !q)) continue;
      const centre = [(w.a + w.b) / 2, (w.y0 + w.y1) / 2, z];
      out.push({ d: cam.depth(centre) - 1.0 - 0.01, draw: (ctx) => {
        ctx.save();
        ctx.beginPath(); quad.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.clip();
        prim.draw(ctx);
        ctx.fillStyle = GLASS.tint; ctx.fill();
        ctx.restore();
      } });
    }
    return out;
  }

  // A figure in the hall seen from outdoors, through the front door: the
  // opening less the door's panel as it swings (copied from the old
  // card's Scene1.figure, the doorway clip). Null while the door is shut.
  function throughDoor(cam, prim, story) {
    const D = World.DOOR, open = World.doorOpen(story);
    if (open < 0.01) return null;
    const opening = [[D.x0, 0, D.z], [D.x1, 0, D.z], [D.x1, D.h, D.z], [D.x0, D.h, D.z]].map((q) => cam.project(q));
    if (opening.some((q) => !q)) return null;
    const panel = open < 0.99 ? World.doorPanel((95 * Math.PI / 180) * open).map((q) => cam.project(q)) : null;
    const poly = (ctx, pts) => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    return { d: prim.d, at: prim.at, draw: (ctx) => {
      ctx.save();
      ctx.beginPath(); poly(ctx, opening); ctx.closePath(); ctx.clip();
      if (panel && panel.every((q) => q)) { ctx.beginPath(); poly(ctx, opening); ctx.closePath(); poly(ctx, panel); ctx.closePath(); ctx.clip("evenodd"); }
      prim.draw(ctx);
      ctx.restore();
    } };
  }

  // The figures of every thing at `story` (movie second `movie` for
  // breathing, blinks and steam), for World.render: the old card's art
  // (v2/art/figures.js), placed by the boxes above.
  function figures(solved, story, cam, front, back, movie = story) {
    return ArtFigures.figures(solved, story, movie, cam, front, back);
  }

  return { get THINGS() { return things(); }, SIZES, bounds, lastHook, shown, hidden, throughWall, figures, throughDoor, throughWindow, treeAt, treeFootprint, treeBoxes, segmentThroughFrustum, coverage, centreOf, boxAround, segmentThroughBox };
})();
