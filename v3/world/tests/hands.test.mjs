// Every prop move has a means, and hands are finite (G11, required). Each
// rule is proven by a planted error beside a near miss that passes.

import { test } from "node:test";
import { buildInventory } from "../inventory.mjs";
import { solveStory } from "../events.mjs";
import { buildFloorPlan } from "../floorplan.mjs";
import { walkingStory } from "./walking_story.mjs";
import { twoRoomsStory } from "./two_rooms_story.mjs";
import { assertWorldError, buildStory, machineSpec, moveSpec } from "./helpers.mjs";

const solve = (story) => { const world = buildStory(story); return solveStory(world, story.events, buildFloorPlan(world, story.plan)); };
const named = (story, name) => story.events.find((e) => e.name === name);

// The walking story with a tree he carries in both arms, then heels the door shut behind him (R2).
function treeInHisArms(heelMeans) {
  const s = walkingStory();
  s.inventory.props.push("tree");
  s.machines.push({
    name: "tree", owner: "tree", movers: ["robot"], means: "hands 2",
    states: ["on the lawn", "in his arms"], initial: "on the lawn", moves: ["on the lawn -> in his arms"],
    places: { "on the lawn": "by the doorstep", "in his arms": { heldBy: "robot", hands: 2 } },
    widths: { "on the lawn": 0.5, "in his arms": 0.5 },
  });
  // The tree lies by the doorstep, in his reach, and he heels the door from just inside it.
  Object.assign(s.plan.marks, { "by the doorstep": [5.6, 8.6], "just inside": [5, 10.6] });
  const door = machineSpec(s, "front door");
  door.states.push("shut behind him");
  door.moves.push({ move: "open for the tree -> shut behind him", movers: ["robot"], means: heelMeans });
  const walkIn = named(s, "he walks in");
  walkIn.after = "he lifts the tree"; walkIn.args.to = ["just inside"]; walkIn.moves = ["robot place: outdoors -> in the hall"];
  s.events.push(
    { name: "he lifts the tree", actor: "robot", after: "he opens the door", law: "pause", args: { pause: "a beat" }, moves: ["tree: on the lawn -> in his arms"] },
    { name: "he heels the door shut", actor: "robot", after: "he walks in", law: "swing", moves: ["front door: open for the tree -> shut behind him"] },
  );
  return s;
}

test("with the tree in both hands, a door moves by his foot, never by hand", () => {
  assertWorldError(() => solve(treeInHisArms("hands 1")), "director", "front door: open for the tree -> shut behind him: robot moves front door by 1 while holding tree in 2: 3 hands of 2");
  solve(treeInHisArms("foot"));
});

// The two-rooms story with the turkey, lifted out in his two mitted hands (R6).
function withTheTurkey(change) {
  const s = twoRoomsStory();
  s.inventory.props.push("turkey");
  s.machines.push({
    name: "turkey", owner: "turkey", movers: ["robot"], means: "hands 2",
    states: ["in the oven", "in his mitts"], initial: "in the oven", moves: ["in the oven -> in his mitts"],
    places: { "in the oven": { inside: "oven" }, "in his mitts": { heldBy: "robot", hands: 2 } },
  });
  s.events.push({ name: "he lifts the turkey out", actor: "robot", after: "he bangs the oven open", law: "pause", args: { pause: "a beat" }, moves: ["turkey: in the oven -> in his mitts"] });
  change(s);
  return s;
}

test("the turkey needs both hands free", () => {
  // He never hangs the second ornament, so it is still in one hand.
  const ornamentInHand = (s) => { s.events = s.events.filter((e) => e.name !== "he hangs ornament 2"); named(s, "she calls him").after = "he picks up ornament 2"; };
  assertWorldError(() => solve(withTheTurkey(ornamentInHand)), "director", "turkey: in the oven -> in his mitts: robot moves turkey by 2 while holding ornament 2 in 1: 3 hands of 2");
  solve(withTheTurkey(() => {}));
});

test("two moves by hand at one moment share the mover's hands", () => {
  const both = (s) => { const p = named(s, "he picks up ornament 2"); p.moves.push("ornament 1: in his hand -> hung high"); p.after = "he picks up ornament 1"; named(s, "he hangs ornament 2").moves = ["ornament 2: in his hand -> hung high"]; s.events = s.events.filter((e) => e.name !== "he hangs ornament 1"); };
  // The near miss: one hand each, two hands in all.
  solve(withTheTurkey(both));
  const three = (s) => { both(s); machineSpec(s, "ornament 1").means = "hands 2"; machineSpec(s, "ornament 1").places["in his hand"].hands = 2; };
  assertWorldError(() => solve(withTheTurkey(three)), "director", "robot moves ornament 2 by 1 and ornament 1 by 2 while holding nothing: 3 hands of 2");
});

// The cat dislodges ornaments with his paw; he never carries one (C3).
function withTheCat(change) {
  const s = twoRoomsStory();
  s.inventory.actors.push("cat");
  s.inventory.means.cat = { paw: true };
  s.machines.push({ name: "cat doing", owner: "cat", states: ["watching", "striking"], initial: "watching", moves: ["watching -> striking"] });
  const o = machineSpec(s, "ornament 1");
  delete o.movers; delete o.means; delete o.final;
  o.states.push("knocked off");
  o.moves = [{ move: "in the box -> in his hand -> hung high", movers: ["robot"], means: "hands 1" }, { move: "hung high -> knocked off", movers: ["cat"], means: "paw" }];
  o.places["knocked off"] = "dog's spot";
  o.widths["knocked off"] = 0.08;
  change(s);
  return () => buildStory(s);
}

test("the cat strikes with his paw and carries nothing", () => {
  withTheCat(() => {})();
  assertWorldError(withTheCat((s) => { moveSpec(s, "ornament 1", "hung high -> knocked off").means = "hands 1"; }), "set and props", "is by hands 1, but cat has no hands");
  assertWorldError(withTheCat((s) => { machineSpec(s, "ornament 1").places["knocked off"] = { heldBy: "cat", hands: 1 }; }), "set and props", "is held in cat's 1 hand, but cat has no hands; only hands hold a prop");
  assertWorldError(withTheCat((s) => { moveSpec(s, "ornament 1", "hung high -> knocked off").means = "foot"; }), "set and props", "is by foot, but cat has no foot");
});

test("every prop move names one means, from the list, in one place", () => {
  const build = (change) => () => { const s = twoRoomsStory(); change(s); return buildStory(s); };
  assertWorldError(build((s) => { delete machineSpec(s, "ornament 1").means; }), "set and props", "a prop's move names its means");
  assertWorldError(build((s) => { machineSpec(s, "ornament 1").means = "teeth"; }), "set and props", 'means is one of hands 1, hands 2, paw, foot, mouth, static, gravity, spring, got "teeth"');
  assertWorldError(build((s) => { moveSpec(s, "ornament 1", "in the box -> in his hand -> hung high").means = "hands 1"; }), "set and props", "means is named on the machine and on the move");
  assertWorldError(build((s) => { machineSpec(s, "robot mood").means = "hands 1"; }), "actors", "an actor's machine names no means");
  // The near miss: a physics means needs no body.
  build((s) => { machineSpec(s, "ornament 1").means = "gravity"; machineSpec(s, "ornament 1").places["in his hand"] = "the box"; })();
});

test("an actor's means are hands (1 or 2), a paw, a foot or a mouth", () => {
  const inv = (change) => () => { const s = twoRoomsStory().inventory; change(s); return buildInventory(s); };
  assertWorldError(inv((i) => { i.means.robot.hands = 3; }), "set and props", "robot has 1 or 2 hands, got 3");
  assertWorldError(inv((i) => { i.means.robot.tail = true; }), "set and props", 'unknown field "tail"');
  assertWorldError(inv((i) => { i.means["oven door"] = { hands: 1 }; }), "set and props", 'means names "oven door", which isn\'t an actor');
  assertWorldError(inv((i) => { i.means.dog = { mouth: true }; }), "set and props", "dog's mouth is { holdsUpToMetres }");
  assertWorldError(inv((i) => { i.means.dog = { mouth: { holdsUpToMetres: 0 } }; }), "set and props", "dog's mouth holds a prop up to some metres wide, more than 0");
  // A mouth comes with its cap on the prop moves (the dog's limited means).
  assertWorldError(inv((i) => { i.means.dog = { mouth: { holdsUpToMetres: 0.12 } }; }), "set and props", "dog has a mouth among its means, so its cap");
  inv((i) => { i.means.dog = { mouth: { holdsUpToMetres: 0.12 } }; i.propMovesAtMost = { dog: 2 }; })();
  inv((i) => { i.means.wife = { hands: 1 }; })();
});
test("hands are finite from the start, and never go negative", () => {
  const holding = (hands) => () => {
    const s = twoRoomsStory();
    s.inventory.props.push("tree", "turkey");
    for (const p of ["tree", "turkey"]) s.machines.push({ name: p, owner: p, movers: ["robot"], means: `hands ${hands}`, states: ["in his arms", "down"], initial: "in his arms", moves: ["in his arms -> down"], places: { "in his arms": { heldBy: "robot", hands }, "down": "by the tree" } });
    return buildStory(s);
  };
  assertWorldError(holding(2), "set and props", "at the start, robot holds tree in 2, turkey in 2: 4 hands of 2");
  // The near miss: one in each hand.
  holding(1)();
});
test("a held prop's other machines are its holder's to move, with no extra hand", () => {
  // He holds the turkey in both hands and carves it: the turkey's other
  // machine, moved by the hands that hold it (physics.mjs capacityFails).
  const carve = (mover) => () => {
    const s = twoRoomsStory();
    s.inventory.props.push("turkey");
    s.machines.push({ name: "turkey", owner: "turkey", movers: ["robot"], means: "hands 2", states: ["on the side", "in his arms"], initial: "in his arms", moves: ["in his arms -> on the side"], places: { "in his arms": { heldBy: "robot", hands: 2 }, "on the side": "the box" }, widths: { "in his arms": 0.4, "on the side": 0.4 } },
      { name: "turkey carved", owner: "turkey", movers: [mover], means: "hands 2", states: ["whole", "carved"], initial: "whole", moves: ["whole -> carved"] });
    s.events = s.events.filter((e) => !/ornament/.test(e.name)); named(s, "she calls him").after = "she shuts it again";
    for (const n of [1, 2]) delete machineSpec(s, `ornament ${n}`).final;
    machineSpec(s, "oven door").moves[1].means = "foot";   // his hands are full, so he kicks the oven open
    s.events.push({ name: "carve", actor: mover, after: "she shuts it again", law: "pause", args: { pause: "a beat" }, moves: ["turkey carved: whole -> carved"] });
    return solve(s);
  };
  carve("robot")();
  // Planted: she carves it from the kitchen while he holds it in the living room: out of her reach.
  assertWorldError(carve("wife"), "director", "turkey carved: whole -> carved is by hands 2, but wife stands at");
});
