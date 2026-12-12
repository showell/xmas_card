// The card's inventory, machines and floor plan build in v3/world, and every
// machine with a final state can reach it (scene by scene, the stories that
// drive them are solved in their own tests).

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../../world/inventory.mjs";
import { buildWorld } from "../../world/machines.mjs";
import { buildFloorPlan } from "../../world/floorplan.mjs";
import { inventory } from "../inventory.mjs";
import { machines, GROUPS } from "../machines.mjs";
import { floorPlan } from "../floorplan.mjs";

test("the card's world and floor plan build", () => {
  const world = buildWorld({ inventory: buildInventory(inventory()), machines: machines(), groups: GROUPS });
  const plan = buildFloorPlan(world, floorPlan());
  assert.equal(world.inventory.actors.size, 4);
  assert.equal(world.groups.get("ornaments").length, 12);
  // The front door is narrower than the opened tree, wider than the bagged one.
  const door = plan.openings.find((o) => o.name === "the front doorway"), widths = world.machines.get("tree").widths;
  assert.ok(widths.get("open on the lawn") > door.b - door.a && widths.get("bagged with a bow") < door.b - door.a);
});
