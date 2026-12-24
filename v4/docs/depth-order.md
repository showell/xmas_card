# Depth order by construction

**In short:** each frame is a short list of objects, each with a convex outline in the world (a "hull"). For every pair that overlaps on screen, geometry says which is in front: two convex shapes that don't overlap in space always have a flat plane between them, and the camera's side of that plane is the front. Those answers form a "who covers whom" graph, and sorting the graph gives the paint order. If two objects overlap in space, or the graph has a cycle, the world is wrong, and the frame stops with an error naming them. The same hulls make the world solid for the sim, so "nothing walks through anything" and "the picture is in the right order" come from one geometry.

The paradigm, for this and everything after it: algorithms correct by construction, and failing fast when the world breaks their assumptions, never patched by nudging a number.

## What it replaces

- **One list, one number each.** `draw/draw.mjs` collects everything into a list of `{ d, draw }`, where `d` is a distance from the camera, and paints it far to near. Every polygon (`draw/polygons.mjs` `face`) goes in at its centre's distance.
- **Workarounds for the number:**
  - walls are cut into tiles (`draw/wall_tiles.mjs`) so their centres sort near the things beside them;
  - `face` takes a hand-set `bias` to nudge a face nearer;
  - the truck goes in as one figure, and an actor is pushed 0.5 m behind it or 0.01 m in front of it (`hides`, `overlaps` in `props/truck.mjs`).
- **Special cases for the house:** it draws whoever stands just inside the doorway itself (`insideDoorway`), and the cat through his window (`throughWindow`).
- **Correct, and kept:** the ground is painted first; each figure orders its own parts (the robot's limbs, the dog's legs, the truck's panels); a held tree is painted among its carrier's parts.

The failures share one cause: an extended thing has no single distance. A 4.4 m truck is both nearer and further than a man beside it.

## The design

### 1. Objects, composed

Each frame, the world is a finite list of objects. Each object is parts placed in its own frame of reference, and the frame says who owns what:

```dot
digraph compose {
  rankdir=TB; node [shape=box, fontsize=11]; edge [fontsize=10];
  frame [label="the frame"];
  truck [label="truck"]; him [label="husband"];
  house [label="house"]; dog [label="dog"];
  tree [label="tree"];
  frame -> truck; frame -> him; frame -> house; frame -> dog;
  truck -> tree [label="in the bed"];
  him -> tree [label="held"];
}
```

The tree has one owner at a time:

- the truck's, while it lies in the bed;
- his, while he holds it;
- its own object once it lies on the ground.

The owner comes from the sim's state (`tree.inBed`, `tree.held`), never from where the tree happens to be.

### 2. Every object has a hull

A hull is one or a few convex shapes in world coordinates. The shapes are kept simple so the in-front test stays short:

| Object | Hull |
|---|---|
| a robot | an upright box round his body, and his reach while he works |
| the dog, the cat | a box round the body, lying or standing |
| the tree | a box along its axis, its widest tier wide |
| the truck | two boxes: its cab and its bed |
| the house | slabs: each wall piece between its openings, the roof, the door's panel |
| hedges, firs, neighbours' houses | a box each |

The scenery's hulls are fixed, so they're worked out once. The actors' and props' hulls come from their state each frame.

### 3. Who covers whom

For each pair of objects:

1. **Do they overlap on screen?** Compare their hulls' boxes on the pane. If not, their order doesn't matter, and there's no edge.
2. **Which is in front?** Find a plane between the two hulls (for boxes, a standard check over a handful of candidate directions). The one on the camera's side covers the other: an edge in the graph.
3. **No such plane:** they overlap in space. That's a bug in the world, and the frame stops with an error naming both.

```dot
digraph pipeline {
  rankdir=TB; node [shape=box, fontsize=11]; edge [fontsize=10];
  objs [label="objects and hulls"];
  pairs [label="pairs on screen"];
  plane [label="plane between them"];
  covers [label="covers graph"];
  order [label="paint order"];
  stop [label="stop: names them", shape=octagon];
  objs -> pairs -> plane;
  plane -> covers [label="camera's side"];
  plane -> stop [label="none: they overlap"];
  covers -> order [label="sort"];
  covers -> stop [label="a cycle"];
}
```

### 4. The paint order

Sort the graph so every object comes after everything it covers. With about ten objects outdoors that's under 50 pairs a frame, trivial. Where the graph doesn't decide, the order can't show, since those objects don't overlap on screen. Ties are broken by distance only so the order is the same every run.

The answer for two boxes depends only on the boxes and where the eye is, so it is remembered for boxes kept from frame to frame (the house's slabs, the furniture, a tree that stands still): a set that doesn't move is worked out once for its camera's eye, and each frame only what moves is worked out afresh. And a box's twelve edges run only three ways, so each solid keeps its distinct ways (`world/boxes.mjs`), and the planes between two boxes are tried once each, not sixteen times. Both are exact: the records of the scenes before them are byte for byte the same (12-23), and an indoor frame is ordered in about 13 to 21 ms where it took 60 to 240.

Two objects a plane parts whole are decided whole, before their pieces (12-23, after missed frames in scene decorating: each wall behind him was tested piece by piece against each of his parts, about 240 piece pairs a frame). If a plane square to the line between their middles has a gap of more than a touch between them, with the eye on one's side, the far one can't cover the near one anywhere; so the first two of their pieces whose outlines meet on the pane are the near one's covering the far one's, and that decides the pair. A piece behind the lens has no outline, and goes to the piece test. The piece test still decides everything a plane can't part whole: the arm reaching into the tree, his own joints.

A cycle (A covers B covers C covers A) means some hull is too coarse. The fix is to split that object into more convex pieces, never to nudge a number, so a cycle stops the frame with an error naming the objects.

Him carrying the tree past the truck's tail comes out as a two-edge graph:

```dot
digraph example {
  rankdir=LR; node [shape=box, fontsize=11]; edge [fontsize=10];
  house [label="house"]; truck [label="truck"]; him [label="husband + tree"];
  house -> truck [label="covered by"];
  truck -> him [label="covered by"];
}
```

### 5. Inside an object

Each object still paints its own parts in its own order, as the robot and the dog do today. The tree is one of his parts while he holds it, because his arm goes over it and his hand under it.

An ornament is painted with what it is in (scene decorating, `draw/indoors.mjs`): in the box, as he takes it out, with the box; in the tree's tips, hung or as he hangs it, among the tree's tiers by depth; else, held by its hook from his hand, it is his: where it meets his hand it takes no order against it, as two of his limbs meeting at a joint take none, and his other parts order against it as any two objects (so the mitts in her hands are behind her, seen from her back: `draw/cover_order.mjs`). A tree stood up has a round hull: four slabs round its axis for each length of it, where a lying tree's square pieces stand level and plumb (`world/hulls.mjs` treeHull).

### 6. The house, through its openings

The front wall is split into slabs around the door and the windows. Whoever stands inside is an ordinary object behind the wall's slabs. They show through the opening simply because no slab covers that part of the screen. So `insideDoorway` and `throughWindow` go away, and the cat at his window is an object like any other.

### 7. One home for the geometry

The sim's solidity rule (today the truck's footprint and `truck.CLEAR`, `world/sim.mjs`) uses the same hulls, cut at the ground. That gives one home for "where things are solid", used by the world and the drawing alike. A path that would walk through something stops in the sim before anything is drawn.

## What goes away

- the single `d` for whole objects, and the 0.5 m and 0.01 m pushes;
- `hides` and `overlaps` on the truck;
- the doorway and window special cases;
- probably the wall tiles and the face `bias`. Faces within one object still sort among themselves, but the house's slabs are ordered as objects.

## The tests

Every frame of every scene:

- **no two hulls overlap in space**, except where a part is expressly owned by another (the tree in his arms, the tree in the bed);
- **the covers graph has no cycle**;
- **the paint order respects every edge**.

Plus a few frames built for hard cases: a man beside the truck's near side (tests/painting.test.mjs today), and the cat just inside his window as the door opens.

## Composition: groups, then every part (Steve, after the first run)

The first run over scene truck-arrival (hulls from the drawn points) found moments no
order of whole objects can paint: hunching over the tree, his arm is in
front of it and it is in front of his torso; stepping out of the cab, the
chassis covers his thigh and his forearm covers the chassis. Steve: "If you
do composition wisely, you should be able to compose scenes as something
like background, husband_truck_tree, dog, and wife. Then all the
husband_truck_tree ordering can be drawn like a single shape to a certain
degree. I lean to every part drawn as well. Certain things are really the
same problem. For example, the two sides of the truck bed rising from the
bed are analogous to the hedge rows rising from the ground."

So, two levels:

1. **Groups.** A scene is composed of a few groups, each the things that
   work close together: the background, the husband with the truck and the
   tree, the dog, the wife. Groups are ordered against each other whole,
   by the plane between their hulls. Two groups that would interleave is a
   fault in the composition (they belong in one group), and stops the frame.
2. **Every part, within a group.** Each part the painter draws separately
   (his legs, arms, torso and head; each part of the truck; the tree's
   segments) is a node in the group's graph, ordered by the plane between
   parts. Two parts of one body that meet at a joint have no plane between
   them; one stated rule at the joint orders them.

**One problem, one shape.** A slab standing on a support is the same
problem wherever it stands: the bed's sides on the bed floor, the hedges
on the ground, the house's walls, a lying dog on the lawn. Each is a part
kind with one rule against its support, written once.

## Decisions

- **A held tree against a third object.** If, say, the dog's head is in front of the held tree's tip but behind his legs, no order of whole objects is right. That stops the frame with an error naming them. Steve: "Realistically the tree is always going to be 'above' the dog in our initial scene, so they should not overlap. Definitely fail fast rather than have me have to identify it." A separate piece for the held tree is built only when a scene needs it.
- **Pixels.** Steve: "It doesn't have to be the exact same pixels. We need to focus our attention on making algorithms correct by construction and failing fast. This is why we will work really hard on refactoring the first scene. We need good paradigms going forward." The changed frames are still listed and looked at, as evidence the new order is right.
- **The truck's parts are solids that only touch,** each its own object in the order (its wheels stand a tyre's width outside its body; the bed's front wall between its sides). Its footprint in the sim is as wide as it is drawn.
- **Every drawn part of a body is its own object** (a robot: each thigh and shin, each upper arm and forearm, torso, head), ordered by geometry like everything else; two parts that meet at a joint (same `owner`) take no order between them, since either is right. Worked out in the pull study: a single robot object, or a single arm or leg, could not be ordered against the tree and the truck (his forearm over the bundle and his upper arm under it; the bed's floor over his thigh and his shin over the wheel), and the bed's floor slab is two boxes (beside the rear wheels, and behind them) for the same reason.

## The plan

1. **Hulls:** a module that gives each object's hull from the frame, with tests that hulls sit where the drawn things are.
2. **The order:** a module (pairs, planes, sort, errors) with small unit tests, including a planted cycle and a planted overlap.
3. **Switch `draw/draw.mjs` over:** done 12-21. Scene truck-arrival draws its groups outdoors in the cover order (`draw/groups.mjs`: the husband, his truck and the tree as `draw/group.mjs`; the dog; the wife). Rendered with the old order and the new, every frame compared pixel by pixel and the changes looked at: the truck is now drawn at the size the sim gives it (the lifted truck; the old figure drew the standard one), and two faults surfaced and were fixed at their root: `covers` now weighs every plane between two boxes (two that touch, seen along where they meet, cover neither way: the drive-in's truck parts had made a circle), and getting out of the cab, inside its box, takes a stated rule (seen from the door's side he is over the truck, else under it; scene truck-arrival's camera is on the far side).
4. **Remove the patches** listed above: the truck as one figure, `hides` and `overlaps`, and the held tree painted among his parts are gone (12-21); the doorway and window special cases, the wall tiles and the face `bias` wait for the house as slabs (section 6).
5. **The sim's solidity from the same hulls,** for the truck, then the house walls and the hedges.
