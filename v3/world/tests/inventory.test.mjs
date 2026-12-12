// The closed inventory: each rule is proven by a planted error beside a near
// miss that passes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../inventory.mjs";
import { doorwayStory } from "./doorway_story.mjs";
import { assertWorldError } from "./helpers.mjs";

const inventoryWith = (change) => {
  const spec = doorwayStory().inventory;
  change(spec);
  return () => buildInventory(spec);
};

test("the test story's inventory builds, and sorts each object into its kind", () => {
  const inventory = buildInventory(doorwayStory().inventory);
  assert.equal(inventory.kindOf("dog"), "actors");
  assert.equal(inventory.kindOf("armchair"), "fixtures");
  assert.equal(inventory.kindOf("side table"), "props");
  assert.equal(inventory.kindOf("the cameraman"), undefined);
});

test("an unknown inventory field is refused", () => {
  assertWorldError(inventoryWith((s) => { s.effects = ["steam"]; }), "set and props", 'unknown field "effects"');
  inventoryWith((s) => { s.fixtures.push("steam"); })();
});

test("an object is exactly one kind", () => {
  assertWorldError(inventoryWith((s) => { s.fixtures.push("side table"); }), "set and props", '"side table" is both one of the fixtures and one of the props');
  inventoryWith((s) => { s.fixtures.push("side table, its shadow"); })();
});

test("a name is listed once", () => {
  assertWorldError(inventoryWith((s) => { s.props.push("rope"); }), "set and props", '"rope" is listed twice');
});

test("a name holds no colon, which the guard text uses", () => {
  assertWorldError(inventoryWith((s) => { s.props.push("book: 3"); }), "set and props", 'holds a ":"');
  assert.equal(inventoryWith((s) => { s.props.push("book 3"); })().kindOf("book 3"), "props");
});

test("furniture is a fixture or a prop", () => {
  assertWorldError(inventoryWith((s) => { s.furniture.push("dog"); }), "set and props", 'furniture "dog" is one of the actors');
  assertWorldError(inventoryWith((s) => { s.furniture.push("sofa"); }), "set and props", 'furniture "sofa" is not in the inventory');
  inventoryWith((s) => { s.furniture.push("hall"); })();
});

test("the strong are actors", () => {
  assertWorldError(inventoryWith((s) => { s.actorsStrongEnoughForFurniture.push("tree"); }), "set and props", '"actorsStrongEnoughForFurniture" names "tree", which isn\'t an actor');
  inventoryWith((s) => { s.actorsStrongEnoughForFurniture.push("wife"); })();
});

test("a cap on the props an actor moves names an actor and a whole count", () => {
  assertWorldError(inventoryWith((s) => { s.propsMovedAtMost = { tree: 1 }; }), "set and props", '"propsMovedAtMost" names "tree", which isn\'t an actor');
  assertWorldError(inventoryWith((s) => { s.propsMovedAtMost = { dog: 0.5 }; }), "set and props", "dog moves at most a whole number of props");
  const inventory = inventoryWith((s) => { s.propsMovedAtMost = { dog: 1 }; })();
  assert.equal(inventory.propsMovedAtMost("dog"), 1);
  assert.equal(inventory.propsMovedAtMost("robot"), undefined);
});
