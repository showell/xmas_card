// The screen (architecture.md, layer 5). At movie second m, for each pane in
// the layout: take the world at the pane's story second, aim the pane's
// camera at it, and draw into the pane's rectangle. Every frame comes from
// the movie second alone, so playing, scrubbing and the frames tool all jump
// straight to a second.
//
// A story module exports `story = { title, solve, edit }`: solve() gives the
// solved story (v3/world), edit is the editor's edit list (v3/layout) with
// the crew's shots. The page chooses one by import (v3/demo/demo.mjs now).
//
//   movieOf(story) -> { title, solved, set, edit, seconds }   once, at load: solves the
//                     story and settles every tripod's hold over its span
//   frameAt(movie, m) -> { m, panes: [{ shotName, rect, opacity, storyTime, world, camera }] }
//   drawFrame(movie, m, ctx, W, H) -> { caption, stubs }      paints the whole screen
//   settleEdit(edit, solved) -> the edit, each tripod without a hold given one
//   storySpans(edit) -> Map(shot name -> [story seconds it is on screen])

import { layout, movieLength } from "../layout/layout.mjs";
import { camera, tripodHold } from "../crew/camera.mjs";
import { draw, setOf } from "../draw/draw.mjs";
import { worldAt } from "../world/snapshot.mjs";

// How finely the span of a shot is sampled: movie seconds between looks at
// the layout, and the story-second grid its snapshots are taken on.
const SPAN_STEP_MOVIE = 1 / 30, SPAN_GRID_STORY = 0.1;

export function storySpans(edit) {
  const spans = new Map(), end = movieLength(edit);
  for (let k = 0; k * SPAN_STEP_MOVIE <= end + 1e-9; k++) {
    for (const p of layout(edit, Math.min(end, k * SPAN_STEP_MOVIE)).panes) {
      if (!spans.has(p.shotName)) spans.set(p.shotName, new Set());
      spans.get(p.shotName).add(Math.round(p.storyTime / SPAN_GRID_STORY) * SPAN_GRID_STORY);
    }
  }
  return new Map([...spans].map(([n, s]) => [n, [...s].sort((a, b) => a - b)]));
}

const storyClamp = (solved, t) => Math.max(0, Math.min(t, solved.endSeconds));

export function settleEdit(edit, solved) {
  const spans = storySpans(edit), shots = {};
  for (const [name, shot] of Object.entries(edit.shots)) {
    if (shot.camera !== "tripod" || shot.hold) { shots[name] = shot; continue; }
    const worlds = (spans.get(name) ?? []).map((t) => worldAt(solved, storyClamp(solved, t)));
    shots[name] = { ...shot, name, hold: tripodHold({ ...shot, name }, worlds, solved.plan) };
  }
  return { ...edit, shots };
}

export function movieOf(story) {
  const solved = story.solve();
  const edit = settleEdit(story.edit, solved);
  return { title: story.title, solved, set: setOf(solved), edit, seconds: movieLength(edit) };
}

export function frameAt(movie, m) {
  const l = layout(movie.edit, Math.max(0, Math.min(m, movie.seconds)));
  return {
    m: l.movieSeconds,
    panes: l.panes.map((p) => {
      const world = worldAt(movie.solved, storyClamp(movie.solved, p.storyTime));
      return { shotName: p.shotName, rect: p.rect, opacity: p.opacity, storyTime: world.seconds, world, camera: camera(p.shot, world, { rect: p.rect }, movie.solved.plan) };
    }),
  };
}

export function drawFrame(movie, m, ctx, W, H) {
  const f = frameAt(movie, m), names = [], stubs = [];
  ctx.save();
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  for (const p of f.panes) {
    // Whole pixels, so two halves meet without a seam.
    const x = Math.round(p.rect.x * W), y = Math.round(p.rect.y * H);
    const w = Math.round((p.rect.x + p.rect.w) * W) - x, h = Math.round((p.rect.y + p.rect.h) * H) - y;
    if (w < 2 || h < 2 || p.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = p.opacity; ctx.translate(x, y);
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
    stubs.push(...draw(p.world, p.camera, { width: w, height: h }, ctx, movie.set).stubs);
    ctx.restore();
    // A pane smaller than the screen gets a thin white edge (a box, or a split's line).
    if (p.rect.w < 1 || p.rect.h < 1) { ctx.save(); ctx.globalAlpha = p.opacity; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.restore(); }
    names.push(`${p.shotName} @${p.storyTime.toFixed(1)}`);
  }
  ctx.restore();
  return { caption: names.join(" | "), stubs: [...new Set(stubs)] };
}
