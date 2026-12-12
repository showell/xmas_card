// The layout: the director and the editor's screen (architecture.md, layer
// 2). Before any camera is placed, layout(edit, m) decides the screen at
// movie second m: one pane or two, each pane's rectangle on the 16:9
// screen, which shot fills it and at which story second, and how much of it
// shows (a fade). It reads only the edit list, never the world or a camera.
//
// The edit list is data: segments back to back from movie second 0.
//
//   { segments: [
//       { seconds: 4,                                   how long it lasts on screen
//         clock: { story: 0, rate: 1 },                 story second at its start, and story
//                                                       seconds per movie second (0 holds the frame,
//                                                       0.5 slows it); default: the story runs on
//                                                       from where the segment before left it, rate 1
//         panes: { full: "lawn wide" }                  one pane, the whole screen
//              | { left: "kitchen", right: "living room" }   a split: two near-square halves
//              | { main: "living room", box: "kitchen", corner: "lower left", size: 0.32 },
//                                                       box-in-box: a small picture over the main one
//         enter: { kind: "cut" }                        how it replaces the segment before
//              | { kind: "fade", seconds }              a cross-fade
//              | { kind: "reshape", seconds }           a pane kept by name moves to its new place
//                                                       (the box grows into a half, the main slides
//                                                       into the other); a new pane fades in, a gone
//                                                       one fades out
//              | { kind: "slide", seconds, from: "left" | "right" }   the new screen pushes the old off
//       }, ... ],
//     shots: { "lawn wide": { ...shot }, ... } }        the camera crew's shots, by name (crew/)
//
//   layout(edit, m) -> { movieSeconds, segment, panes: [{ shot, shotName, rect, storyTime, opacity }] }
//
// A rect is { x, y, w, h } in fractions of the screen (x right, y down).
// Panes come in drawing order (the back first). Outside a transition there
// are at most two (roles.md, the editor 10); during a fade or a reshape the
// outgoing pictures are listed too, fading.
//
// The editor's checks (checkEdit) refuse a bad edit list, each error owned
// by the editor (pacing, the timeline) or the director (a split's sides:
// the kitchen is always the left pane, roles.md 9 and the compass).

export const SCREEN_ASPECT = 16 / 9;
export const CORNERS = ["lower left", "upper left", "lower right", "upper right"];
const BOX_MARGIN = 0.025;

export class LayoutError extends Error {
  constructor(role, message) {
    super(`[${role}] ${message}`);
    this.name = "LayoutError";
    this.role = role;
  }
}
const fail = (role, message) => { throw new LayoutError(role, message); };

// The rects of a segment's panes, by role in it.
export function paneRects(panes) {
  if (panes.full !== undefined) return [{ name: panes.full, rect: { x: 0, y: 0, w: 1, h: 1 } }];
  if (panes.left !== undefined) return [
    { name: panes.left, rect: { x: 0, y: 0, w: 0.5, h: 1 } },
    { name: panes.right, rect: { x: 0.5, y: 0, w: 0.5, h: 1 } },
  ];
  // Box-in-box: the box is `size` of the screen's height, the main's shape
  // (16:9), in its corner.
  const size = panes.size ?? 0.32, w = size, h = size;
  const left = panes.corner.endsWith("left"), lower = panes.corner.startsWith("lower");
  return [
    { name: panes.main, rect: { x: 0, y: 0, w: 1, h: 1 } },
    { name: panes.box, rect: { x: left ? BOX_MARGIN : 1 - BOX_MARGIN - w, y: lower ? 1 - BOX_MARGIN * SCREEN_ASPECT - h : BOX_MARGIN * SCREEN_ASPECT, w, h } },
  ];
}

const PANE_KINDS = [["full"], ["left", "right"], ["main", "box", "corner", "size"]];
const ENTER_KINDS = { cut: [], fade: ["seconds"], reshape: ["seconds"], slide: ["seconds", "from"] };

export function checkEdit(edit) {
  if (!edit || !Array.isArray(edit.segments) || edit.segments.length === 0) fail("editor", "an edit list has segments, a non-empty list");
  if (!edit.shots || typeof edit.shots !== "object") fail("editor", "an edit list names its shots: { shots: { name: shot } }");
  edit.segments.forEach((s, i) => {
    const where = `segment ${i + 1}`;
    for (const k of Object.keys(s)) if (!["seconds", "clock", "panes", "enter", "why"].includes(k)) fail("editor", `${where}: unknown field "${k}"`);
    if (!(s.seconds > 0)) fail("editor", `${where}: lasts a positive number of movie seconds, got ${JSON.stringify(s.seconds)}`);
    if (s.clock !== undefined) {
      if (i === 0 && s.clock.story === undefined) fail("editor", `${where}: the first segment's clock gives its story second`);
      if (s.clock.story !== undefined && !(s.clock.story >= 0)) fail("editor", `${where}: a story second is 0 or more`);
      if (s.clock.rate !== undefined && !(s.clock.rate >= 0)) fail("editor", `${where}: a clock's rate is 0 (a hold) or more`);
    }
    const p = s.panes ?? fail("editor", `${where}: has panes`);
    const kind = PANE_KINDS.find((ks) => ks.every((k, j) => j >= 2 || p[k] !== undefined));
    if (!kind || Object.keys(p).some((k) => !kind.includes(k))) fail("editor", `${where}: panes are { full } or { left, right } or { main, box, corner, size? }, got ${JSON.stringify(p)}`);
    if (p.corner !== undefined && !CORNERS.includes(p.corner)) fail("editor", `${where}: a box's corner is one of ${CORNERS.join(", ")}`);
    if (p.size !== undefined && !(p.size > 0.1 && p.size <= 0.5)) fail("editor", `${where}: a box is between 0.1 and 0.5 of the screen high`);
    const names = paneRects(p).map((q) => q.name);
    if (new Set(names).size !== names.length) fail("editor", `${where}: one shot fills one pane at a time, got ${names.join(" and ")}`);
    for (const n of names) if (!edit.shots[n]) fail("editor", `${where}: no shot named "${n}" (missing coverage is the director's to shoot)`);
    // The compass: west on the left, so in a split the kitchen is the left pane.
    if (p.right !== undefined && edit.shots[p.right].room === "kitchen") fail("director", `${where}: a split's kitchen pane is the left one (west on the left), but "${p.right}" is on the right`);
    if (p.box !== undefined && edit.shots[p.box].room === "kitchen" && !p.corner.endsWith("left")) fail("director", `${where}: the kitchen's box sits on the left, where the kitchen is`);
    const e = s.enter ?? { kind: "cut" };
    if (!(e.kind in ENTER_KINDS)) fail("editor", `${where}: a transition is one of ${Object.keys(ENTER_KINDS).join(", ")}, got ${JSON.stringify(e.kind)}`);
    for (const k of Object.keys(e)) if (k !== "kind" && !ENTER_KINDS[e.kind].includes(k)) fail("editor", `${where}: a ${e.kind} has no field "${k}"`);
    if (e.kind !== "cut") {
      if (i === 0) fail("editor", `${where}: the first segment opens on a cut`);
      if (!(e.seconds > 0 && e.seconds <= s.seconds)) fail("editor", `${where}: its ${e.kind} lasts between 0 and the segment's ${s.seconds} s, got ${JSON.stringify(e.seconds)}`);
      if (e.kind === "slide" && !["left", "right"].includes(e.from)) fail("editor", `${where}: a slide comes from the left or the right`);
    }
  });
  return edit;
}

// The segments' starts on the movie clock and their story clocks, resolved.
function timeline(edit) {
  let movie = 0, story = 0;
  return edit.segments.map((s) => {
    const rate = s.clock?.rate ?? 1, start = s.clock?.story ?? story;
    const out = { ...s, from: movie, to: movie + s.seconds, story: start, rate };
    movie = out.to; story = start + rate * s.seconds;
    return out;
  });
}

export function movieLength(edit) {
  return edit.segments.reduce((n, s) => n + s.seconds, 0);
}

// A segment's story second at movie second m (run on past its end, for a
// transition's outgoing pictures).
const storyAt = (seg, m) => seg.story + seg.rate * (m - seg.from);
const smooth = (u) => u * u * (3 - 2 * u);
const lerpRect = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: a.w + (b.w - a.w) * u, h: a.h + (b.h - a.h) * u });
const shifted = (r, dx) => ({ ...r, x: r.x + dx });

export function layout(edit, m) {
  checkEdit(edit);
  if (typeof m !== "number" || !Number.isFinite(m) || m < 0) fail("editor", `a movie time is seconds from 0, got ${JSON.stringify(m)}`);
  const segs = timeline(edit), end = segs[segs.length - 1].to;
  const k = m >= end ? segs.length - 1 : segs.findIndex((s) => m >= s.from && m < s.to);
  const seg = segs[k], prev = segs[k - 1], enter = seg.enter ?? { kind: "cut" };
  const pane = (s, q, rect, opacity) => ({ shotName: q.name, shot: edit.shots[q.name], rect, storyTime: storyAt(s, m), opacity });
  const now = paneRects(seg.panes);
  const u = enter.kind === "cut" ? 1 : Math.min(1, (m - seg.from) / enter.seconds);
  let panes;
  if (u >= 1) panes = now.map((q) => pane(seg, q, q.rect, 1));
  else {
    const was = paneRects(prev.panes), e = smooth(u);
    if (enter.kind === "fade") panes = [...was.map((q) => pane(prev, q, q.rect, 1)), ...now.map((q) => pane(seg, q, q.rect, e))];
    else if (enter.kind === "slide") {
      const dir = enter.from === "right" ? 1 : -1;
      panes = [...was.map((q) => pane(prev, q, shifted(q.rect, -dir * e), 1)), ...now.map((q) => pane(seg, q, shifted(q.rect, dir * (1 - e)), 1))];
    } else {
      // Reshape: a pane kept by name moves; the gone ones fade out under the
      // new; the kept ones are drawn last, in their old order, so a growing
      // box stays on top of the main picture it grows out of. The screen is
      // never left uncovered (no black corner): the growing panes take the
      // reshape's first half to reach their new rects, and only then do the
      // shrinking ones give way, in its second half.
      const kept = was.map((w) => now.find((q) => q.name === w.name)).filter(Boolean);
      const gone = was.filter((w) => !now.some((q) => q.name === w.name));
      const fresh = now.filter((q) => !kept.includes(q));
      const area = (r) => r.w * r.h;
      const moved = (q) => {
        const from = was.find((w) => w.name === q.name).rect;
        const k = area(q.rect) >= area(from) ? smooth(Math.min(1, 2 * u)) : smooth(Math.max(0, 2 * u - 1));
        return lerpRect(from, q.rect, k);
      };
      panes = [
        ...gone.map((q) => pane(prev, q, q.rect, 1 - e)),
        ...fresh.map((q) => pane(seg, q, q.rect, e)),
        ...kept.map((q) => pane(seg, q, moved(q), 1)),
      ];
    }
  }
  return { movieSeconds: m, segment: k, panes };
}
