// The strike test story: the two-rooms story with the cat's strike. Two
// swats, each ornament's tumble a consequence of its swat, and the dog
// shying (characters.md, the cat 3 and the dog 4). A test of the mechanism,
// not the card's story. strikeStory() returns fresh data each call.

import { twoRoomsStory } from "./two_rooms_story.mjs";
import { machineSpec } from "./helpers.mjs";

export function strikeStory() {
  const s = twoRoomsStory();
  s.inventory.actors.push("cat");
  s.inventory.means.cat = { paw: true };
  s.machines.push({
    name: "cat place", owner: "cat", states: ["on the armchair", "in the tree"], initial: "on the armchair",
    moves: ["on the armchair <-> in the tree"], places: { "on the armchair": "armchair spot", "in the tree": "in the tree" },
  });
  for (const n of [1, 2]) {
    const o = machineSpec(s, `ornament ${n}`);
    delete o.movers; delete o.means; delete o.final;
    o.states.push("knocked off", "on the floor");
    o.moves = [
      { move: "in the box -> in his hand -> hung high", movers: ["robot"], means: "hands 1" },
      { move: "hung high -> knocked off", movers: ["cat"], means: "paw" },
      { move: "knocked off -> on the floor", movers: ["cat"], means: "gravity" },
    ];
    const hung = n === 1 ? "high on the tree" : "high on the tree 2";
    Object.assign(o.places, { "hung high": hung, "knocked off": hung, "on the floor": { resting: true } });
    Object.assign(o.widths, { "knocked off": 0.08, "on the floor": 0.08 });
  }
  // The tree stands in its stand, 0.4 m high; its branches hang above the
  // stand, and the cat perches on the lower ones: a surface, as data (nothing flies).
  s.plan.fixtures["tree stand"].heightMetres = 0.4;
  s.plan.surfaces = { "the lower branches": { room: "living room", x0: 4.3, x1: 5.7, z0: 4.0, z1: 5.7, heightMetres: 1.3 } };
  Object.assign(s.plan.marks, { "armchair spot": [1, 4.3], "in the tree": [4.8, 4.8, 1.3], "high on the tree": [4.9, 4.6, 1.6], "high on the tree 2": [4.6, 4.6, 1.6], "middle of the room": [2.5, 3.5], "by the east wall": [5.9, 4.4] });
  const beat = { law: "pause", args: { pause: "a beat" } };
  s.events.push(
    { name: "the cat runs up the tree", actor: "cat", after: "he hangs ornament 2", law: "run", args: { to: ["in the tree"] }, moves: ["cat place: on the armchair -> in the tree"] },
    { name: "he swats ornament 1", actor: "cat", after: "the cat runs up the tree", ...beat, moves: [{ move: "ornament 1: hung high -> knocked off", at: "start" }] },
    { name: "ornament 1 tumbles", actor: "cat", of: "he swats ornament 1", with: "he swats ornament 1", law: "tumble",
      args: { toward: "middle of the room" }, moves: [{ move: "ornament 1: knocked off -> on the floor", at: "#rest" }] },
    { name: "he swats ornament 2", actor: "cat", after: "he swats ornament 1", ...beat, moves: [{ move: "ornament 2: hung high -> knocked off", at: "start" }] },
    { name: "ornament 2 tumbles", actor: "cat", of: "he swats ornament 2", with: "he swats ornament 2", law: "tumble",
      args: { toward: "middle of the room" }, moves: [{ move: "ornament 2: knocked off -> on the floor", at: "#rest" }] },
    { name: "the dog shies", actor: "dog", with: "he swats ornament 1", law: "shy", args: { awayFrom: "high ones" } },
  );
  return s;
}
