// The stage: where every character and prop is at a story second, as a
// box in the world, and those boxes drawn as placeholder figures (a
// labelled box the size of each character, the tree by world.js's own
// `treeFigures`). The checks ask the same boxes whether a camera shows a
// thing, so what is drawn and what is checked are one geometry.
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
  // The tree's radius (metres) about its axis, bagged and open, and the
  // height of its axis lying and carried.
  const TREE_R = { bagged: 0.3, open: 0.75 }, TREE_Y = { lying: 0.3, carried: 0.85 };
  // The tree states in which its branches are out.
  const TREE_OPEN = ["lying open", "jammed"];
  // A prop that lies on the ground in one state, where the robot was when
  // it got there, with its placeholder's size (metres) and colour.
  const DROPPED = {
    netting: { state: "heap", w: 0.6, h: 0.25, color: "#efe6cf" },
    scissors: { state: "on the lawn", w: 0.25, h: 0.06, color: "#c0c0c0" },
    shears: { state: "on the lawn", w: 0.45, h: 0.08, color: "#9a6b3a" },
  };
  // Netting states in which it is on the tree, or on him.
  const NET_ON_TREE = ["tight on the tree", "half on, from the base", "on the tree, tied"];
  const NET_ON_HIM = ["in his hands", "flying", "on him"];
  // Every thing the stage knows: what a shot may show, what an event's
  // actor is on screen.
  const THINGS = ["robot", "wife", "dog", "cat", "tree", "netting", "scissors", "shears", "truck", "front door"];

  const boxAround = ([x, y, z], w, h, d = w) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
  const centreOf = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
  const boundsOfPoints = (pts) => ({
    x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])),
    y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])),
    z0: Math.min(...pts.map((p) => p[2])), z1: Math.max(...pts.map((p) => p[2])),
  });

  // The tree's base and tip (world points), and how it's dressed, at `story`.
  function treeAt(solved, story) {
    const state = Events.stateAt(solved, "tree", story), net = Events.stateAt(solved, "netting", story);
    let base, tip;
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

  // The robot's box: in the cab, riding the truck; else standing (or
  // crouched, sitting, lying) where the solve puts him.
  function robotBox(solved, story) {
    const S = SIZES.robot, body = Events.stateAt(solved, "robot body", story);
    if (Events.stateAt(solved, "robot place", story) === "in the cab") return boxAround(World.inTruck(story, DRIVER_SEAT), S.w, S.h.sitting);
    const p = Events.positionAt(solved, "robot", story), w = body === "lying" ? S.lyingW : S.w;
    return boxAround([p[0], 0, p[1]], w, S.h[body]);
  }

  // Where a dropped prop lies: where the robot stood when it got there.
  function droppedBox(solved, name, story) {
    const D = DROPPED[name], changes = solved.changes.get(name).filter((c) => c.time <= story);
    const last = changes[changes.length - 1];
    if (!last || last.to !== D.state) return null;
    const p = Events.positionAt(solved, "robot", last.time);
    return boxAround([p[0], 0, p[1]], D.w, D.h);
  }

  // The box of thing `name` at `story`, or null when it isn't on the stage
  // as a thing of its own (a prop in a hatch, or carried as part of him).
  function bounds(solved, name, story) {
    if (name === "robot") return robotBox(solved, story);
    if (SIZES[name]) {
      const p = Events.positionAt(solved, name, story), S = SIZES[name];
      const place = name === "cat" ? Events.stateAt(solved, "cat place", story) : null;
      // The armchair's seat, or the front window's sill (seen through the window).
      const seat = place === "armchair" ? 0.45 : place === "on the sill" ? 1.0 : 0;
      return boxAround([p[0], seat, p[1]], S.w, S.h);
    }
    if (name === "tree") {
      const t = treeAt(solved, story), r = t.r, b = boundsOfPoints([t.base, t.tip]);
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
    throw new Error(`the stage knows no thing "${name}" (it knows ${THINGS.join(", ")})`);
  }

  // The solid things outdoors that hide what's behind them: the houses (to
  // their roof ridge), the garage and the hedges.
  function occluders() {
    const out = [];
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

  // Whether something solid hides world point `p` from the camera at `from`
  // at story second `story`. A point inside his house is seen from outdoors
  // only through the front door while it stands open, and only in the hall
  // (the walls inside aren't modelled, so nothing deeper counts as seen).
  function hidden(from, p, story) {
    for (const o of occluders()) {
      const hit = segmentThroughBox(from, p, o);
      if (!hit) continue;
      if (o.his && hit.axis === 2 && from[2] < o.z0) {
        const t = hit.t0, x = from[0] + (p[0] - from[0]) * t, y = from[1] + (p[1] - from[1]) * t;
        const D = World.DOOR;
        const room = World.roomAt(p[0], p[2]);
        if (x > D.x0 && x < D.x1 && y < D.h && World.doorOpen(story) >= DOOR_SEE_THROUGH && room && room.name === "hall") continue;
      }
      // A camera inside a box (an indoor camera in his house) is not hidden by it.
      if (from[0] > o.x0 && from[0] < o.x1 && from[1] > o.y0 && from[1] < o.y1 && from[2] > o.z0 && from[2] < o.z1) continue;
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

  // The figures of every thing at `story`, for World.render: outdoors in
  // `front` (or `back` for one inside the house, seen through the doorway),
  // indoors placed by `at` in its room.
  function figures(solved, story, cam, front, back, labels = true) {
    const indoor = World.interiorShot({ pos: cam.C });
    for (const name of THINGS) {
      if (name === "truck" || name === "front door") continue;        // world.js draws them
      if (name === "tree") {
        const t = treeAt(solved, story), inHouse = World.roomAt(t.base[0], t.base[2]) && World.roomAt(t.tip[0], t.tip[2]);
        World.treeFigures(front, cam, t.base, t.tip, { net: t.net, netTip: t.netTip, open: t.open, behind: back, door: !inHouse });
        continue;
      }
      // Netting on the tree is drawn by the tree; on him or in his hands, it is part of his box.
      const net = name === "netting" ? Events.stateAt(solved, "netting", story) : null;
      if (net && (NET_ON_TREE.includes(net) || NET_ON_HIM.includes(net))) continue;
      const b = bounds(solved, name, story);
      if (!b) continue;
      const color = (SIZES[name] || DROPPED[name] || { color: "#888" }).color;
      const prim = World.thing(cam, [World.box(name, b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, color, { top: color })]);
      const mid = centreOf(b), top = [mid[0], b.y1 + 0.05, mid[2]];
      const draw = prim.draw;
      prim.draw = (ctx) => {
        draw(ctx);
        if (!labels) return;
        const p = cam.project(top);
        if (!p) return;
        ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(p.x - ctx.measureText(name).width / 2 - 3, p.y - 15, ctx.measureText(name).width + 6, 16);
        ctx.fillStyle = "#111"; ctx.fillText(name, p.x, p.y - 3); ctx.textAlign = "left";
      };
      prim.at = mid;
      const inHouse = !!World.roomAt(mid[0], mid[2]);
      (indoor || !inHouse ? front : back).push(prim);
    }
  }

  return { THINGS, SIZES, bounds, shown, hidden, figures, treeAt, centreOf, boxAround, segmentThroughBox };
})();
