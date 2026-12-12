// Test helpers: build a story's world, find a machine or move to change,
// and assert a planted error's role and wording.

import assert from "node:assert/strict";
import { WorldError } from "../errors.mjs";
import { buildInventory } from "../inventory.mjs";
import { buildWorld } from "../machines.mjs";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";

// Each built world's floor plan spec, so replayInOrder can solve on it.
const planSpecs = new WeakMap();
export function buildStory(story) {
  const world = buildWorld({ inventory: buildInventory(story.inventory), machines: story.machines, groups: story.groups });
  if (story.plan) planSpecs.set(world, story.plan);
  return world;
}
// The floor plan of a world built by buildStory.
export function planOf(world) {
  return buildFloorPlan(world, planSpecs.get(world));
}

// The machine spec named `name` in the story.
export function machineSpec(story, name) {
  const spec = story.machines.find((m) => m.name === name);
  if (!spec) throw new Error(`test: no machine "${name}"`);
  return spec;
}

// The move entry of machine `name` whose text is `text`, as an object (a
// text entry is replaced by its object form, so the test can change it).
export function moveSpec(story, name, text) {
  const spec = machineSpec(story, name);
  const i = spec.moves.findIndex((m) => (typeof m === "string" ? m : m.move) === text);
  if (i < 0) throw new Error(`test: machine "${name}" has no move "${text}"`);
  if (typeof spec.moves[i] === "string") spec.moves[i] = { move: spec.moves[i] };
  return spec.moves[i];
}

// The story's events up to and including the one named `name`.
export function eventsThrough(story, name) {
  const i = story.events.findIndex((e) => e.name === name);
  if (i < 0) throw new Error(`test: no event "${name}"`);
  return story.events.slice(0, i + 1);
}

// The story's events with the one named `name` left out.
export function eventsWithout(story, name) {
  const left = story.events.filter((e) => e.name !== name);
  if (left.length === story.events.length) throw new Error(`test: no event "${name}"`);
  return left;
}

// The events one after another: names any unnamed one, gives one with no
// law a beat's pause (so each takes time and its moves land at its end), or,
// with a world, a walk to the new place's mark when it moves its actor's own
// place (its other moves at its start: he takes the tree up, then walks),
// or a swing when it moves a door,
// puts the first at 0 and each other after the one before it (leaving an
// anchored one alone).
export function inOrder(events, world = null) {
  const walkOf = (e) => {
    const own = world?.placeMachineOf.get(e.actor);
    const texts = (e.moves ?? []).map((m) => (typeof m === "string" ? m : m.move));
    const placeMove = own && texts.find((t) => t.startsWith(`${own.name}:`));
    if (!placeMove) return texts.some((t) => world?.machines.get(t.split(":")[0])?.openStates) ? { law: "swing", moves: e.moves } : null;
    const to = placeMove.split("->")[1].trim();
    return { law: "walk", args: { to: [own.places.get(to)] }, moves: (e.moves ?? []).map((m) => (m === placeMove ? m : typeof m === "string" ? { move: m, at: "start" } : m)) };
  };
  const named = events.map((e, i) => ({ name: `event ${i + 1}`, ...("law" in e ? {} : walkOf(e) ?? { law: "pause", args: { pause: "a beat" } }), ...e, ...("law" in e ? {} : walkOf(e) ? { moves: walkOf(e).moves } : {}) }));
  return named.map((e, i) => {
    if ("at" in e || "after" in e || "with" in e) return e;
    return i === 0 ? { ...e, at: 0 } : { ...e, after: named[i - 1].name };
  });
}

// The solved story of the events, one after another.
export function replayInOrder(world, events) {
  return solveStory(world, inOrder(events, world), planOf(world));
}

export function assertWorldError(fn, role, fragment) {
  assert.throws(fn, (e) => {
    assert.ok(e instanceof WorldError, `expected a WorldError, got ${e && e.stack}`);
    assert.equal(e.role, role, e.message);
    assert.ok(e.message.includes(fragment), `the message ${JSON.stringify(e.message)} lacks ${JSON.stringify(fragment)}`);
    return true;
  });
}
