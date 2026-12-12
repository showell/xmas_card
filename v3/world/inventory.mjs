// The closed inventory (machines.md section 1; roles.md, set and props 3;
// gaps G9 and G10). Every object is exactly one of three kinds:
//
//   actors     move of their own will; the only actors of events
//   fixtures   never move, and never have a machine
//   props      move only by a character's act
//
// Furniture is a list that spans fixtures and props; a furniture prop may
// be moved only by the actors strong enough for furniture. Nothing outside
// the inventory may appear anywhere in the world.
//
// Means: what each actor moves props with. `hands` (how many, 1 or 2),
// `paw`, `foot` and `mouth`; an actor not listed has no means at all. A mouth
// holds one small prop: `{ holdsUpToMetres }` is the widest it takes (the
// dog's only means: characters.md, the dog 5). Hands are finite: a held prop
// occupies them (machines.mjs, events.mjs).
//
// Limits: `propMovesAtMost: { dog: 2 }` caps how many prop moves an actor
// makes in the whole story ("the one time in the movie that he moves an
// object": machines.md 1, exactly two ornament moves, the fetch and the
// set-down). It counts moves, not props, so the same ornament picked up
// twice counts twice. It is checked over the solved story (events.mjs). An
// actor with a mouth among its means (the dog: a mouth and nothing else)
// must give its cap: limited means come with their limit, never optional.
// Each actor may otherwise make exactly the moves the machines name it as
// mover for.
//
//   buildInventory({ actors, fixtures, props, furniture,
//                    actorsStrongEnoughForFurniture, propMovesAtMost: { dog: 2 },
//                    means: { robot: { hands: 2, foot: true }, cat: { paw: true },
//                             dog: { mouth: { holdsUpToMetres: 0.12 } } } })

import { fail, refuseUnknownFields } from "./errors.mjs";
import { frozenSet } from "./frozen.mjs";

const ROLE = "set and props";
const KINDS = ["actors", "fixtures", "props"];
const FIELDS = [...KINDS, "furniture", "actorsStrongEnoughForFurniture", "propMovesAtMost", "means"];
export const BODY_MEANS = ["hands", "paw", "foot", "mouth"];

function nameList(spec, field) {
  const list = spec[field] ?? [];
  if (!Array.isArray(list)) fail(ROLE, `inventory: "${field}" is a list of names`);
  const seen = new Set();
  for (const name of list) {
    if (typeof name !== "string" || name.trim() === "" || name !== name.trim()) fail(ROLE, `inventory: "${field}" holds a name that isn't a trimmed, non-empty string: ${JSON.stringify(name)}`);
    if (name.includes(":")) fail(ROLE, `inventory: the name "${name}" holds a ":", which the guard text uses`);
    if (seen.has(name)) fail(ROLE, `inventory: "${name}" is listed twice in "${field}"`);
    seen.add(name);
  }
  return seen;
}

export function buildInventory(spec) {
  refuseUnknownFields(ROLE, "inventory", spec, FIELDS);
  const kindOf = new Map();
  for (const kind of KINDS) {
    for (const name of nameList(spec, kind)) {
      if (kindOf.has(name)) fail(ROLE, `inventory: "${name}" is both one of the ${kindOf.get(name)} and one of the ${kind}; every object is exactly one kind`);
      kindOf.set(name, kind);
    }
  }
  if (![...kindOf.values()].includes("actors")) fail(ROLE, "inventory: a story has at least one actor");

  const furniture = nameList(spec, "furniture");
  for (const name of furniture) {
    const kind = kindOf.get(name);
    if (kind !== "fixtures" && kind !== "props") fail(ROLE, `inventory: furniture "${name}" is ${kind ? `one of the ${kind}` : "not in the inventory"}; furniture is a fixture or a prop`);
  }
  const strong = nameList(spec, "actorsStrongEnoughForFurniture");
  for (const name of strong) if (kindOf.get(name) !== "actors") fail(ROLE, `inventory: "actorsStrongEnoughForFurniture" names "${name}", which isn't an actor`);

  const limits = new Map();
  const limitSpec = spec.propMovesAtMost ?? {};
  if (limitSpec === null || typeof limitSpec !== "object" || Array.isArray(limitSpec)) fail(ROLE, "inventory: propMovesAtMost is an object from actor to a count");
  for (const [actor, n] of Object.entries(limitSpec)) {
    if (kindOf.get(actor) !== "actors") fail(ROLE, `inventory: "propMovesAtMost" names "${actor}", which isn't an actor`);
    if (!Number.isInteger(n) || n < 0) fail(ROLE, `inventory: ${actor} makes at most a whole number of prop moves, 0 or more, got ${JSON.stringify(n)}`);
    limits.set(actor, n);
  }

  const means = new Map();
  const meansSpec = spec.means ?? {};
  if (meansSpec === null || typeof meansSpec !== "object" || Array.isArray(meansSpec)) fail(ROLE, "inventory: means is an object from actor to { hands?, paw?, foot?, mouth? }");
  for (const [actor, body] of Object.entries(meansSpec)) {
    if (kindOf.get(actor) !== "actors") fail(ROLE, `inventory: means names "${actor}", which isn't an actor`);
    if (body === null || typeof body !== "object" || Array.isArray(body)) fail(ROLE, `inventory: ${actor}'s means is { hands?, paw?, foot?, mouth? }`);
    refuseUnknownFields(ROLE, `inventory: ${actor}'s means`, body, BODY_MEANS);
    if ("hands" in body && body.hands !== 1 && body.hands !== 2) fail(ROLE, `inventory: ${actor} has 1 or 2 hands, got ${JSON.stringify(body.hands)}`);
    for (const k of ["paw", "foot"]) if (k in body && body[k] !== true) fail(ROLE, `inventory: ${actor}'s ${k} is true or left out`);
    let mouth = null;
    if ("mouth" in body) {
      const m = body.mouth;
      if (m === null || typeof m !== "object" || Array.isArray(m)) fail(ROLE, `inventory: ${actor}'s mouth is { holdsUpToMetres }, the widest prop it holds`);
      refuseUnknownFields(ROLE, `inventory: ${actor}'s mouth`, m, ["holdsUpToMetres"]);
      if (typeof m.holdsUpToMetres !== "number" || !Number.isFinite(m.holdsUpToMetres) || !(m.holdsUpToMetres > 0)) fail(ROLE, `inventory: ${actor}'s mouth holds a prop up to some metres wide, more than 0, got ${JSON.stringify(m.holdsUpToMetres)}`);
      mouth = Object.freeze({ holdsUpToMetres: m.holdsUpToMetres });
    }
    means.set(actor, Object.freeze({ hands: body.hands ?? 0, paw: body.paw === true, foot: body.foot === true, mouth }));
  }

  for (const [actor, body] of means) if (body.mouth && !limits.has(actor)) fail(ROLE, `inventory: ${actor} has a mouth among its means, so its cap on the prop moves it makes is part of the inventory: give propMovesAtMost: { ${actor}: N }`);

  const ofKind = (kind) => frozenSet([...kindOf].filter(([, k]) => k === kind).map(([n]) => n));
  return Object.freeze({
    actors: ofKind("actors"),
    fixtures: ofKind("fixtures"),
    props: ofKind("props"),
    furniture: frozenSet(furniture),
    actorsStrongEnoughForFurniture: frozenSet(strong),
    // An actor's cap on the prop moves it makes in the story, or undefined.
    propMovesAtMost: (actor) => limits.get(actor),
    actorsWithPropLimits: Object.freeze([...limits.keys()]),
    // An actor's means { hands, paw, foot, mouth }; none at all if not listed.
    meansOf: (actor) => means.get(actor) ?? Object.freeze({ hands: 0, paw: false, foot: false, mouth: null }),
    // "actors", "fixtures" or "props"; undefined for a name outside the inventory.
    kindOf: (name) => kindOf.get(name),
  });
}
