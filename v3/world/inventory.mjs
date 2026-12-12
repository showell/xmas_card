// The closed inventory (machines.md section 1; roles.md, set and props 3;
// gaps G9 and G10). Every object is exactly one of three kinds:
//
//   actors     move of their own will; the only actors of events
//   fixtures   never move, and never have a machine
//   props      move only by a character's act
//
// Furniture is a list that spans fixtures and props; a furniture prop may
// be moved only by the actors strong enough for furniture. Some actors move
// no prop at all (the dog: "he never moves a prop"). Nothing outside the
// inventory may appear anywhere in the world.
//
// Means: what each actor moves props with. `hands` (how many, 1 or 2),
// `paw` and `foot`; an actor not listed has no means at all (the dog).
// Hands are finite: a held prop occupies them (machines.mjs, events.mjs).
//
//   buildInventory({ actors, fixtures, props, furniture,
//                    actorsStrongEnoughForFurniture, actorsWhoMoveNoProp,
//                    means: { robot: { hands: 2, foot: true }, cat: { paw: true } } })

import { fail, refuseUnknownFields } from "./errors.mjs";

const ROLE = "set and props";
const KINDS = ["actors", "fixtures", "props"];
const FIELDS = [...KINDS, "furniture", "actorsStrongEnoughForFurniture", "actorsWhoMoveNoProp", "means"];
export const BODY_MEANS = ["hands", "paw", "foot"];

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
  const moveNoProp = nameList(spec, "actorsWhoMoveNoProp");
  for (const [field, names] of [["actorsStrongEnoughForFurniture", strong], ["actorsWhoMoveNoProp", moveNoProp]]) {
    for (const name of names) if (kindOf.get(name) !== "actors") fail(ROLE, `inventory: "${field}" names "${name}", which isn't an actor`);
  }
  for (const name of strong) if (moveNoProp.has(name)) fail(ROLE, `inventory: "${name}" is strong enough for furniture but moves no prop`);

  const means = new Map();
  const meansSpec = spec.means ?? {};
  if (meansSpec === null || typeof meansSpec !== "object" || Array.isArray(meansSpec)) fail(ROLE, "inventory: means is an object from actor to { hands?, paw?, foot? }");
  for (const [actor, body] of Object.entries(meansSpec)) {
    if (kindOf.get(actor) !== "actors") fail(ROLE, `inventory: means names "${actor}", which isn't an actor`);
    if (body === null || typeof body !== "object" || Array.isArray(body)) fail(ROLE, `inventory: ${actor}'s means is { hands?, paw?, foot? }`);
    refuseUnknownFields(ROLE, `inventory: ${actor}'s means`, body, BODY_MEANS);
    if ("hands" in body && body.hands !== 1 && body.hands !== 2) fail(ROLE, `inventory: ${actor} has 1 or 2 hands, got ${JSON.stringify(body.hands)}`);
    for (const k of ["paw", "foot"]) if (k in body && body[k] !== true) fail(ROLE, `inventory: ${actor}'s ${k} is true or left out`);
    if (moveNoProp.has(actor)) fail(ROLE, `inventory: "${actor}" moves no prop, so has no means`);
    means.set(actor, Object.freeze({ hands: body.hands ?? 0, paw: body.paw === true, foot: body.foot === true }));
  }

  const ofKind = (kind) => new Set([...kindOf].filter(([, k]) => k === kind).map(([n]) => n));
  return Object.freeze({
    actors: ofKind("actors"),
    fixtures: ofKind("fixtures"),
    props: ofKind("props"),
    furniture,
    actorsStrongEnoughForFurniture: strong,
    actorsWhoMoveNoProp: moveNoProp,
    // An actor's means { hands, paw, foot }; none at all if not listed.
    meansOf: (actor) => means.get(actor) ?? Object.freeze({ hands: 0, paw: false, foot: false }),
    // "actors", "fixtures" or "props"; undefined for a name outside the inventory.
    kindOf: (name) => kindOf.get(name),
  });
}
