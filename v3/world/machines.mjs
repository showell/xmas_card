// State machines as data, built against the closed inventory (machines.md
// sections 2 and 9). A machine is written:
//
//   { name, owner, states: [...], initial, moves: [...], movers?: [...], final? }
//
// `owner` is the actor or prop the machine belongs to; a fixture has no
// machine. A move is written as text, "a -> b" (a chain "a -> b -> c" is
// one move per link) or "a <-> b" (both ways), or as an object
//
//   { move: "a -> b", movers?: [actors], means?: "hands 2", guards?: [guard, ...] }
//
// Movers (G2). A prop's every move names the characters who may make it,
// once: either `movers` on the machine (one mover list covers every move)
// or `movers` on each move, never both. An actor's machines name no
// movers: they move only by that actor's own events.
//
// Means. A prop's every move names its means, once on the machine or on
// each move, like its movers: "hands 1" or "hands 2", "paw", "foot" or
// "mouth" (each mover must have it: inventory.mjs), or a physics means, "static",
// "gravity" or "spring" (a consequence in the causing character's act). A
// move by hands needs that many free hands of its mover (events.mjs):
// hands are finite (G11, required). A move by mouth takes a prop into its
// mover's mouth or sets it down out of it, and nothing else: the dog fetches
// a small prop, he never pushes a door.
//
// Guards (G1, G4, G5, G12). A move's guards are a list, and all must hold.
// Each guard is an object with one form:
//
//   { when: "M: a | b" }     machine M is in one of the states
//   { all:  "G: a | b" }     every machine of group G is in one of the states
//   { none: "G: a | b" }     no machine of group G is
//   { any:  "G: a | b" }     at least one machine of group G is
//   { on:   "M: a -> b" }    one way: this move happens only in the same event
//                            as that move of M (he carries the tree in only
//                            on his own crossing; he may cross without it)
//   { forcedBy: "M: a -> b" } both ways, for physics: this move happens only
//                            at the same moment as that move, in its act, and
//                            that move can't happen while this machine stands
//                            where this move starts unless this move happens
//                            too, at that moment (the snip forces the sproing;
//                            the sproing forces his fall)
//   { heard: "S" }           the acting character heard sound S (G13)
//   { smelled: "S" }         the acting character smells S, wafted (G13)
//
// `when`, `all`, `none` and `any` read the world as it stands before the
// event, and only what the acting character could see (never a machine
// whose owner stands in a room out of sight); `on` and `forcedBy` read the
// event's own moves; `heard` and `smelled` read what events emitted, and
// are the only links between rooms out of sight (see events.mjs).
//
// Tempo. `setsTempo: true` marks an actor's mood machine: every state is a
// mood with a factor in laws.mjs, and the actor's walking and acting laws
// go at its tempo (events.mjs).
//
// Places. A place machine gives every state a place on the floor plan: an
// actor's is a mark, a prop's a mark, `{ heldBy: actor, hands }`,
// `{ heldBy: actor, mouth: true }`, `{ wornBy: actor, at: spot }`,
// `{ on: prop, at?: [x, z, height] }` (riding on or in another prop: the tree
// in the truck's bed, the bag on the tree he carries, the ornaments in their
// box), `{ inside: fixture }` or `{ resting: true }`. A prop in a mouth is no wider
// than that mouth holds. A worn prop (the pink ornament caught on his back,
// the star on his antenna, the needle on the cat's paw, the mitts on his
// hands) moves with its wearer at the spot's height (WORN_SPOT_HEIGHT_METRES)
// and takes no hands: worn mitts leave both hands free for the turkey. Anyone
// may put a prop on a wearer or take it off, within reach (audit.mjs); a
// physics move puts one there only on the actor whose act causes it (the
// zap, his charge). A door's place is its opening, or the enclosure it shuts
// (`openStates`). An object has at most one place machine.
//
// Sizes. `widths: { state: metres }` on one of a prop's machines gives its
// width in every state of that machine; a held prop is carried through an
// opening only if it fits (events.mjs). So the opened tree jams in the door.
// A furniture prop may give `heightMetres` beside its widths: it is solid up
// to there, and its top is a surface a prop rides on (the box on the side
// table); with none it is solid to the ceiling.
//
// Final states (G3). `final` names the state the machine must end the story
// in, or a set of them ("on the floor | at the tree's foot"): the story ends
// in one, and the end check (checkFinalStates in events.mjs) holds every
// machine to it. One final state is absorbing (no move out). A set is
// closed as a whole: every state reachable from the set can reach the set
// again, so leaving it is only ever on the way back into it (a knocked
// ornament on the floor may be fetched, but only to the tree's foot).
//
// Groups (G1). `groups: { name: [machine names] }` declares the groups a
// quantifier reads.
//
//   buildWorld({ inventory, machines, groups }) -> the built world

import { fail, refuseUnknownFields } from "./errors.mjs";
import { MOOD_TEMPO_FACTORS } from "./laws.mjs";
import { frozenMap, frozenSet } from "./frozen.mjs";
import { capacityFails } from "./physics.mjs";

const MACHINE_FIELDS = ["name", "owner", "states", "initial", "moves", "movers", "means", "final", "places", "openStates", "setsTempo", "widths", "heightMetres"];
const MOVE_FIELDS = ["move", "movers", "means", "guards"];
// The spots a prop may be worn at, and each one's height above where its
// wearer stands. "hands" and "chest" need a wearer with hands (the robot's
// chest hatch, his tool stash; the zapped ornaments clinging to his front),
// "paw" one with a paw.
export const WORN_SPOT_HEIGHT_METRES = Object.freeze({ hands: 0.9, chest: 1.2, back: 1.1, head: 1.6, antenna: 1.9, paw: 0.05 });
// A prop move's means: a body's (its mover uses it) or physics' (a
// consequence of the causing character's act, needing no free hand).
export const PHYSICS_MEANS = ["static", "gravity", "spring"];
const MEANS_TEXTS = ["hands 1", "hands 2", "paw", "foot", "mouth", ...PHYSICS_MEANS];

// "hands 2" -> { kind: "hands", hands: 2 }; "paw" -> { kind: "paw", hands: 0 }.
function parseMeans(role, where, text) {
  if (!MEANS_TEXTS.includes(text)) fail(role, `${where}: means is one of ${MEANS_TEXTS.join(", ")}, got ${JSON.stringify(text)}`);
  return text.startsWith("hands") ? { kind: "hands", hands: Number(text.slice(6)), text } : { kind: text, hands: 0, text };
}
const GUARD_FORMS = ["when", "all", "none", "any", "on", "forcedBy", "heard", "smelled"];
const TIE_FORMS = ["on", "forcedBy"];
export const PERCEPTION_FORMS = ["heard", "smelled"];

// The role that owns a machine's declaration: an actor's machines are the
// actors', a prop's are set and props'.
function roleOfOwnerKind(kind) {
  return kind === "actors" ? "actors" : "set and props";
}

// "M: a | b" -> { name: "M", states: ["a", "b"] }.
export function parseStateSet(role, where, text) {
  const i = typeof text === "string" ? text.indexOf(":") : -1;
  const name = i < 0 ? "" : text.slice(0, i).trim();
  const states = i < 0 ? [] : text.slice(i + 1).split("|").map((s) => s.trim());
  if (!name || states.length === 0 || states.some((s) => !s)) fail(role, `${where}: a state set is written "name: a | b", got ${JSON.stringify(text)}`);
  if (new Set(states).size !== states.length) fail(role, `${where}: ${JSON.stringify(text)} names a state twice`);
  return { name, states };
}

// "M: a -> b" -> { machine: "M", from: "a", to: "b" }.
export function parseMoveRef(role, where, text) {
  const i = typeof text === "string" ? text.indexOf(":") : -1;
  const machine = i < 0 ? "" : text.slice(0, i).trim();
  const ends = i < 0 ? [] : text.slice(i + 1).split("->").map((s) => s.trim());
  if (!machine || ends.length !== 2 || ends.some((s) => !s) || ends[0].endsWith("<")) fail(role, `${where}: a move is written "machine: a -> b", got ${JSON.stringify(text)}`);
  return { machine, from: ends[0], to: ends[1] };
}

// The key a move is known by: "M: a -> b".
export function moveKey(machine, from, to) {
  return `${machine}: ${from} -> ${to}`;
}

// A move's text -> its links [from, to]: "a -> b -> c" or "a <-> b".
function parseMoveText(role, where, text) {
  if (typeof text !== "string") fail(role, `${where}: a move is text, got ${JSON.stringify(text)}`);
  const bothWays = text.split("<->").map((s) => s.trim());
  if (bothWays.length === 2) {
    if (bothWays.some((s) => !s || s.includes("->"))) fail(role, `${where}: "a <-> b" joins two states, got "${text}"`);
    return [[bothWays[0], bothWays[1]], [bothWays[1], bothWays[0]]];
  }
  if (bothWays.length > 2) fail(role, `${where}: "a <-> b" joins two states, got "${text}"`);
  const chain = text.split("->").map((s) => s.trim());
  if (chain.length < 2 || chain.some((s) => !s)) fail(role, `${where}: a move is "a -> b", "a -> b -> c" or "a <-> b", got "${text}"`);
  const links = [];
  for (let i = 1; i < chain.length; i++) links.push([chain[i - 1], chain[i]]);
  return links;
}

function parseGuard(role, where, guard) {
  if (guard === null || typeof guard !== "object" || Array.isArray(guard)) fail(role, `${where}: a guard is an object with one form (${GUARD_FORMS.join(", ")}), got ${JSON.stringify(guard)}`);
  const forms = Object.keys(guard);
  if (forms.length !== 1) fail(role, `${where}: a guard has exactly one form, got ${forms.length === 0 ? "none" : forms.join(" and ")}; several guards are several entries of the list`);
  const form = forms[0];
  if (!GUARD_FORMS.includes(form)) fail(role, `${where}: unknown guard form "${form}"; allowed: ${GUARD_FORMS.join(", ")}`);
  if (TIE_FORMS.includes(form)) return { form, ...parseMoveRef(role, `${where}, its "${form}" guard`, guard[form]) };
  if (PERCEPTION_FORMS.includes(form)) {
    const name = guard[form];
    if (typeof name !== "string" || !name.trim() || name !== name.trim()) fail(role, `${where}: its "${form}" guard names a ${form === "heard" ? "sound" : "smell"}, trimmed non-empty text, got ${JSON.stringify(name)}`);
    return { form, name };
  }
  const { name, states } = parseStateSet(role, `${where}, its "${form}" guard`, guard[form]);
  return form === "when" ? { form, machine: name, states } : { form, group: name, states };
}

function nameListOf(role, where, list) {
  if (!Array.isArray(list) || list.length === 0) fail(role, `${where}: movers is a non-empty list of actors, got ${JSON.stringify(list)}`);
  if (new Set(list).size !== list.length) fail(role, `${where}: movers names an actor twice`);
  return list;
}

// One machine as written -> its record, with its move table:
// from -> to -> { movers: [actors] | null (an actor's own), guards: [parsed] }.
function buildMachine(inventory, spec) {
  if (spec === null || typeof spec !== "object") fail("set and props", `a machine is an object, got ${JSON.stringify(spec)}`);
  const name = spec.name;
  if (typeof name !== "string" || !name.trim() || name !== name.trim() || /[:|]|->/.test(name)) fail("set and props", `a machine's name is trimmed, non-empty text with no ":", "|" or "->", got ${JSON.stringify(name)}`);
  const ownerKind = inventory.kindOf(spec.owner);
  if (ownerKind === undefined) fail("set and props", `machine ${name}: its owner ${JSON.stringify(spec.owner)} isn't in the inventory; nothing outside it may appear`);
  if (ownerKind === "fixtures") fail("set and props", `machine ${name}: its owner "${spec.owner}" is a fixture, and a fixture never moves, so it has no machine`);
  const role = roleOfOwnerKind(ownerKind);
  const what = `machine ${name}`;
  refuseUnknownFields(role, what, spec, MACHINE_FIELDS);

  if (!Array.isArray(spec.states) || spec.states.length < 2) fail(role, `${what}: states is a list of at least two states`);
  for (const s of spec.states) {
    if (typeof s !== "string" || !s.trim() || s !== s.trim() || /[|]|->/.test(s)) fail(role, `${what}: a state is trimmed, non-empty text with no "|" or "->", got ${JSON.stringify(s)}`);
  }
  const states = new Set(spec.states);
  if (states.size !== spec.states.length) fail(role, `${what}: a state is listed twice`);
  if (!states.has(spec.initial)) fail(role, `${what}: initial ${JSON.stringify(spec.initial)} isn't one of its states`);

  const isActorMachine = ownerKind === "actors";
  if (isActorMachine && spec.movers !== undefined) fail("actors", `${what}: an actor's machine names no movers; it moves only by ${spec.owner}'s own events`);
  const machineMovers = spec.movers === undefined ? null : nameListOf(role, what, spec.movers);
  if (isActorMachine && spec.means !== undefined) fail("actors", `${what}: an actor's machine names no means; means belong to prop moves`);
  const machineMeans = spec.means === undefined ? null : parseMeans(role, what, spec.means);

  const table = new Map(spec.states.map((s) => [s, new Map()]));
  if (!Array.isArray(spec.moves) || spec.moves.length === 0) fail(role, `${what}: moves is a non-empty list`);
  for (const entry of spec.moves) {
    const written = typeof entry === "string" ? { move: entry } : entry;
    if (written === null || typeof written !== "object") fail(role, `${what}: a move is text or { move, movers?, guards? }, got ${JSON.stringify(entry)}`);
    const where = `${what}, move "${written.move}"`;
    refuseUnknownFields(role, where, written, MOVE_FIELDS);
    if (written.movers !== undefined && isActorMachine) fail("actors", `${where}: an actor's machine names no movers; it moves only by ${spec.owner}'s own events`);
    if (written.movers !== undefined && machineMovers) fail(role, `${where}: movers are named on the machine and on the move; name them in one place`);
    const movers = isActorMachine ? null : written.movers !== undefined ? nameListOf(role, where, written.movers) : machineMovers;
    if (!isActorMachine && !movers) fail(role, `${where}: a prop's move names its movers (on the move, or once on the machine); only a character moves a prop`);
    if (written.means !== undefined && isActorMachine) fail("actors", `${where}: an actor's machine names no means; means belong to prop moves`);
    if (written.means !== undefined && machineMeans) fail(role, `${where}: means is named on the machine and on the move; name it in one place`);
    const means = isActorMachine ? null : written.means !== undefined ? parseMeans(role, where, written.means) : machineMeans;
    if (!isActorMachine && !means) fail(role, `${where}: a prop's move names its means (hands 1 or 2, paw, foot, mouth, or a physics means: ${PHYSICS_MEANS.join(", ")})`);
    if (written.guards !== undefined && !Array.isArray(written.guards)) fail(role, `${where}: guards is a list, all of which must hold`);
    const guards = (written.guards ?? []).map((g) => parseGuard(role, where, g));
    for (const [from, to] of parseMoveText(role, where, written.move)) {
      for (const s of [from, to]) if (!states.has(s)) fail(role, `${where}: "${s}" isn't one of its states`);
      if (from === to) fail(role, `${where}: a move leads to another state`);
      if (table.get(from).has(to)) fail(role, `${where}: ${from} -> ${to} is written twice`);
      table.get(from).set(to, { movers, means, guards });
    }
  }

  // Movers are actors who may move props, and furniture only by the strong.
  if (!isActorMachine) {
    const isFurniture = inventory.furniture.has(spec.owner);
    for (const [from, outs] of table) for (const [to, { movers, means }] of outs) {
      const where = `${what}, move ${from} -> ${to}`;
      for (const mover of movers) {
        const kind = inventory.kindOf(mover);
        if (kind !== "actors") fail("set and props", `${where}: mover "${mover}" is ${kind ? `one of the ${kind}` : "not in the inventory"}; only a character moves a prop`);
        const body = inventory.meansOf(mover);
        if (means.kind === "hands" && body.hands < means.hands) fail("set and props", `${where}: is by ${means.text}, but ${mover} has ${body.hands === 0 ? "no hands" : `${body.hands} hand${body.hands === 1 ? "" : "s"}`}`);
        if ((means.kind === "paw" || means.kind === "foot" || means.kind === "mouth") && !body[means.kind]) fail("set and props", `${where}: is by ${means.kind}, but ${mover} has no ${means.kind}`);
        if (isFurniture && !inventory.actorsStrongEnoughForFurniture.has(mover)) fail("set and props", `${where}: "${spec.owner}" is furniture, and "${mover}" isn't strong enough to move furniture`);
      }
    }
  }

  let final = null;
  if (spec.final !== undefined) {
    // One state, or a set "a | b": the story ends in one of them.
    const finals = typeof spec.final === "string" ? spec.final.split("|").map((s) => s.trim()) : [spec.final];
    if (new Set(finals).size !== finals.length) fail(role, `${what}: final ${JSON.stringify(spec.final)} names a state twice`);
    for (const s of finals) if (!states.has(s)) fail(role, `${what}: final ${JSON.stringify(s)} isn't one of its states`);
    const reachableFrom = (starts) => { const seen = new Set(starts), todo = [...starts]; while (todo.length) for (const to of table.get(todo.pop()).keys()) if (!seen.has(to)) { seen.add(to); todo.push(to); } return seen; };
    if (finals.length === 1) {
      const outs = [...table.get(finals[0]).keys()];
      if (outs.length > 0) fail(role, `${what}: final state "${finals[0]}" has a move out (to ${outs.join(", ")}); a final state is absorbing`);
    } else {
      for (const s of reachableFrom(finals)) {
        if (![...reachableFrom([s])].some((r) => finals.includes(r))) {
          fail(role, `${what}: final set "${finals.join(" | ")}" isn't closed: from "${s}" the story can leave it and never come back; a final set is left only on the way back into it`);
        }
      }
    }
    final = Object.freeze(finals);
  }

  // A place machine: every state names its place on the floor plan
  // (floorplan.mjs checks the marks). An actor's place is a mark; a prop's
  // is a mark, or `{ heldBy: actor, hands: 1 | 2 }`, so that it goes where its
// holder goes, held in that many of the holder's hands, `{ inside: fixture }`,
// inside an enclosure whose door gates reach (the turkey in the oven), or
// `{ resting: true }`, wherever its last tumble stopped (a knocked ornament:
// physics decides).
  let places = null;
  if (spec.places !== undefined) {
    if (spec.places === null || typeof spec.places !== "object" || Array.isArray(spec.places)) fail(role, `${what}: places is an object from state to mark`);
    for (const s of Object.keys(spec.places)) if (!states.has(s)) fail(role, `${what}: places names "${s}", which isn't one of its states`);
    for (const s of states) {
      const place = spec.places[s];
      if (typeof place === "string") continue;
      if (isActorMachine) fail(role, `${what}: place "${s}" has no mark; every place of an actor is a mark`);
      if (place === null || typeof place !== "object" || Array.isArray(place)) fail(role, `${what}: place "${s}" is a mark, { heldBy: actor, hands }, { heldBy: actor, mouth: true }, { wornBy: actor, at: spot }, { on: prop, at? }, { inside: fixture } or { resting: true }, got ${JSON.stringify(place)}`);
      if (place.resting === true && Object.keys(place).length === 1) continue;   // where its tumble stopped
      if ("wornBy" in place) {
        // Worn or attached: it moves with its wearer and takes no hands.
        refuseUnknownFields(role, `${what}, place "${s}"`, place, ["wornBy", "at"]);
        if (inventory.kindOf(place.wornBy) !== "actors") fail(role, `${what}: place "${s}" is worn by ${JSON.stringify(place.wornBy)}, which isn't an actor`);
        if (!(place.at in WORN_SPOT_HEIGHT_METRES)) fail(role, `${what}: place "${s}" is worn at ${JSON.stringify(place.at)}; the spots: ${Object.keys(WORN_SPOT_HEIGHT_METRES).join(", ")}`);
        const body = inventory.meansOf(place.wornBy);
        if ((place.at === "hands" || place.at === "chest") && body.hands === 0) fail(role, `${what}: place "${s}" is worn on ${place.wornBy}'s ${place.at}, but ${place.wornBy} has no hands, and only a body with hands has a ${place.at} to wear it on`);
        if (place.at === "paw" && !body.paw) fail(role, `${what}: place "${s}" is worn on ${place.wornBy}'s paw, but ${place.wornBy} has no paw`);
        continue;
      }
      if ("on" in place) {
        // Riding on or in another prop (the tree in the truck's bed, the
        // ornaments in their box): it moves with its carrier, `at` [x, z,
        // height] from the carrier's place in the carrier's own frame (x to
        // its right, z ahead), resting on the carrier's top if it has one.
        refuseUnknownFields(role, `${what}, place "${s}"`, place, ["on", "at"]);
        if (inventory.kindOf(place.on) !== "props") fail(role, `${what}: place "${s}" rides on ${JSON.stringify(place.on)}, which isn't a prop; a prop rides only on another prop (a fixture never moves: give a mark)`);
        if (place.on === spec.owner) fail(role, `${what}: place "${s}" rides on ${spec.owner} itself`);
        if (place.at !== undefined && !(Array.isArray(place.at) && place.at.length === 3 && place.at.every(Number.isFinite))) fail(role, `${what}: place "${s}" rides at [x, z, height] metres from its carrier, got ${JSON.stringify(place.at)}`);
        continue;
      }
      if ("inside" in place) {
        // Inside an enclosure (the oven): a fixture whose door gates reach (floorplan.mjs).
        refuseUnknownFields(role, `${what}, place "${s}"`, place, ["inside"]);
        if (inventory.kindOf(place.inside) !== "fixtures") fail(role, `${what}: place "${s}" is inside ${JSON.stringify(place.inside)}, which isn't a fixture; a prop is inside an enclosure, a fixture with a door`);
        continue;
      }
      if ("mouth" in place) {
        // In a mouth (the dog's): one small prop.
        refuseUnknownFields(role, `${what}, place "${s}"`, place, ["heldBy", "mouth"]);
        if (place.mouth !== true) fail(role, `${what}: place "${s}" is { heldBy, mouth: true }, got ${JSON.stringify(place)}`);
        if (inventory.kindOf(place.heldBy) !== "actors") fail(role, `${what}: place "${s}" is held by ${JSON.stringify(place.heldBy)}, which isn't an actor; only a character holds a prop`);
        if (!inventory.meansOf(place.heldBy).mouth) fail(role, `${what}: place "${s}" is in ${place.heldBy}'s mouth, but ${place.heldBy} has no mouth among its means`);
        continue;
      }
      refuseUnknownFields(role, `${what}, place "${s}"`, place, ["heldBy", "hands"]);
      if (inventory.kindOf(place.heldBy) !== "actors") fail(role, `${what}: place "${s}" is held by ${JSON.stringify(place.heldBy)}, which isn't an actor; only a character holds a prop`);
      if (place.hands !== 1 && place.hands !== 2) fail(role, `${what}: place "${s}" says how many hands hold it, 1 or 2, got ${JSON.stringify(place.hands)}`);
      const holderHands = inventory.meansOf(place.heldBy).hands;
      if (holderHands < place.hands) fail(role, `${what}: place "${s}" is held in ${place.heldBy}'s ${place.hands} hand${place.hands === 1 ? "" : "s"}, but ${place.heldBy} has ${holderHands === 0 ? "no hands" : holderHands}; only hands hold a prop`);
    }
    // Copies, frozen: nothing the caller changes later reaches the world.
    places = new Map(Object.entries(spec.places).map(([s, p]) => [s, typeof p === "string" ? p : Object.freeze({ ...p, ...(p.on !== undefined ? { at: Object.freeze([...(p.at ?? [0, 0, 0])]) } : {}) })]));
    // The start counts (continuity, audit.mjs): nothing carried a prop to rest before the story.
    if (places.get(spec.initial)?.resting === true) fail(role, `machine ${name}: starts "${spec.initial}", resting where a tumble stopped, but no tumble carried it there; a prop starts at a mark, held, or inside an enclosure`);
    // A move into a held place is made by its holder alone, by as many hands
    // as hold it (events.mjs then checks those hands are free at its
    // moment). Handing over is two moves: she lets go, he takes. A move out
    // of a held place is the holder's too, or physics' (a consequence of
    // someone's act, such as a static zap): nobody else takes a prop out of
    // a hand or a mouth, and the cat's paw can't knock one out of his hand.
    for (const [from, outs] of table) for (const [to, { movers, means }] of outs) {
      const held = places.get(from);
      if (held === null || typeof held !== "object" || held.heldBy === undefined || PHYSICS_MEANS.includes(means.kind)) continue;
      const others = movers.filter((m) => m !== held.heldBy);
      if (others.length > 0) fail(role, `${what}, move ${from} -> ${to}: is out of ${held.heldBy}'s ${held.mouth ? "mouth" : "hands"}, so ${held.heldBy} alone makes it (or physics), not ${others.join(" or ")}; handing over is two moves (one lets go, the other takes)`);
    }
    // A physics move puts a prop on a wearer only on the actor whose act
    // causes it (the zap puts the pink one on his back by his own charge).
    for (const [from, outs] of table) for (const [to, { movers, means }] of outs) {
      const place = places.get(to);
      if (place === null || typeof place !== "object" || place.wornBy === undefined || !PHYSICS_MEANS.includes(means.kind)) continue;
      const others = movers.filter((m) => m !== place.wornBy);
      if (others.length > 0) fail(role, `${what}, move ${from} -> ${to}: puts ${spec.owner} on ${place.wornBy} by ${means.text}, physics, so its mover is ${place.wornBy}, whose act causes it, not ${others.join(" or ")}`);
    }
    for (const [from, outs] of table) for (const [to, { movers, means }] of outs) {
      const place = places.get(to);
      if (place === null || typeof place !== "object" || place.heldBy === undefined) continue;
      const where = `${what}, move ${from} -> ${to}`;
      const holds = place.mouth ? "mouth" : "hands";
      const others = movers.filter((m) => m !== place.heldBy);
      if (others.length > 0) fail(role, `${where}: is into ${place.heldBy}'s ${holds}, so ${place.heldBy} alone makes it, not ${others.join(" or ")}; handing over is two moves (one lets go, the other takes)`);
      if (place.mouth) {
        if (means.kind !== "mouth") fail(role, `${where}: is into ${place.heldBy}'s mouth, so its means is mouth, not ${means.text}`);
      } else if (means.kind !== "hands" || means.hands !== place.hands) fail(role, `${where}: is into ${place.heldBy}'s ${place.hands} hand${place.hands === 1 ? "" : "s"}, so its means is hands ${place.hands}, not ${means.text}`);
    }
  }
  // A move by mouth takes a prop into its mover's mouth or sets it down out
  // of it, and nothing else: no door, nothing pushed (characters.md, the dog 5).
  for (const [from, outs] of table) for (const [to, { movers, means }] of outs) {
    if (means?.kind !== "mouth") continue;
    const inMouthOf = (state) => { const p = places?.get(state); return p !== null && typeof p === "object" && p.mouth === true ? p.heldBy : null; };
    const holder = inMouthOf(to) ?? inMouthOf(from);
    if (holder === null) fail("set and props", `${what}, move ${from} -> ${to}: is by mouth, but it takes ${spec.owner} neither into a mouth nor out of one; a mouth only picks up a small prop and sets it down`);
    const others = movers.filter((m) => m !== holder);
    if (others.length > 0) fail("set and props", `${what}, move ${from} -> ${to}: is by ${holder}'s mouth, so ${holder} alone makes it, not ${others.join(" or ")}`);
  }
  // A door (G7): the states in which its opening lets a path through.
  let openStates = null;
  if (spec.openStates !== undefined) {
    if (isActorMachine) fail(role, `${what}: openStates belong to a door, a prop's machine`);
    if (!Array.isArray(spec.openStates) || spec.openStates.length === 0) fail(role, `${what}: openStates is a non-empty list of its states`);
    for (const s of spec.openStates) if (!states.has(s)) fail(role, `${what}: openStates names "${s}", which isn't one of its states`);
    if (spec.openStates.length === states.size) fail(role, `${what}: every state is open; an opening that never shuts has no door`);
    openStates = new Set(spec.openStates);
    if (places !== null) fail(role, `${what}: a door's place is its opening, so it names no places`);
  }

  // A mood machine sets its actor's tempo: every state has a factor.
  if (spec.setsTempo !== undefined) {
    if (spec.setsTempo !== true) fail(role, `${what}: setsTempo is true or left out, got ${JSON.stringify(spec.setsTempo)}`);
    if (!isActorMachine) fail(role, `${what}: setsTempo belongs to an actor's mood machine`);
    for (const s of states) if (!(s in MOOD_TEMPO_FACTORS)) fail(role, `${what}: sets the tempo, but "${s}" has no tempo factor; the moods with one: ${Object.keys(MOOD_TEMPO_FACTORS).join(", ")}`);
  }

  // A prop's size: its width in metres in every state of this machine (the
  // tree bagged is narrow, the tree open is wide). A carried prop passes an
  // opening only if its width fits (events.mjs).
  let widths = null;
  if (spec.widths !== undefined) {
    if (isActorMachine) fail(role, `${what}: widths belong to a prop's machine`);
    if (spec.widths === null || typeof spec.widths !== "object" || Array.isArray(spec.widths)) fail(role, `${what}: widths is an object from state to metres`);
    for (const s of Object.keys(spec.widths)) if (!states.has(s)) fail(role, `${what}: widths names "${s}", which isn't one of its states`);
    for (const s of states) {
      const w = spec.widths[s];
      if (typeof w !== "number" || !Number.isFinite(w) || !(w > 0)) fail(role, `${what}: state "${s}" has a width in metres, more than 0, got ${JSON.stringify(w)}`);
    }
    widths = new Map(Object.entries(spec.widths));
  }
  // A furniture prop's height: it is solid from the floor up to its top, and
  // its top is a surface a prop rides on (physics.mjs). Given beside its
  // widths; with none, it is solid to the ceiling.
  let heightMetres = null;
  if (spec.heightMetres !== undefined) {
    if (!inventory.furniture.has(spec.owner) || inventory.kindOf(spec.owner) !== "props") fail(role, `${what}: heightMetres is a furniture prop's top, but ${spec.owner} isn't furniture`);
    if (widths === null) fail(role, `${what}: heightMetres goes beside the furniture's widths, on the same machine`);
    if (typeof spec.heightMetres !== "number" || !(spec.heightMetres > 0) || !Number.isFinite(spec.heightMetres)) fail(role, `${what}: heightMetres is its top above the floor, more than 0, got ${JSON.stringify(spec.heightMetres)}`);
    heightMetres = spec.heightMetres;
  }

  for (const outs of table.values()) for (const entry of outs.values()) { Object.freeze(entry.guards); Object.freeze(entry); }
  const frozenTable = frozenMap([...table].map(([from, outs]) => [from, frozenMap(outs)]));
  return Object.freeze({ name, owner: spec.owner, ownerKind, role, states: frozenSet(states), initial: spec.initial, final, table: frozenTable, places: places && frozenMap(places), openStates: openStates && frozenSet(openStates), setsTempo: spec.setsTempo === true, widths: widths && frozenMap(widths), heightMetres });
}

// The guards' names must name what exists: machines, groups, states, moves.
function checkGuardReferences(machine, machines, groups) {
  for (const [from, outs] of machine.table) for (const [to, { guards }] of outs) {
    const where = `machine ${machine.name}, move ${from} -> ${to}`;
    for (const guard of guards) {
      if (PERCEPTION_FORMS.includes(guard.form)) continue;     // a sound or smell, emitted by events
      if (guard.form === "when" || TIE_FORMS.includes(guard.form)) {
        const read = machines.get(guard.machine);
        if (!read) fail(machine.role, `${where}: its "${guard.form}" guard names "${guard.machine}", which isn't a machine`);
        if (read === machine) fail(machine.role, `${where}: its "${guard.form}" guard reads its own machine`);
        if (guard.form === "when") {
          for (const s of guard.states) if (!read.states.has(s)) fail(machine.role, `${where}: its "when" guard names "${s}", which isn't a state of ${read.name}`);
        } else if (!read.table.get(guard.from)?.has(guard.to)) {
          fail(machine.role, `${where}: its "${guard.form}" guard names ${moveKey(guard.machine, guard.from, guard.to)}, which isn't a move of ${read.name}`);
        }
      } else {
        const members = groups.get(guard.group);
        if (!members) fail(machine.role, `${where}: its "${guard.form}" guard names "${guard.group}", which isn't a group`);
        for (const s of guard.states) {
          if (!members.some((m) => machines.get(m).states.has(s))) fail(machine.role, `${where}: its "${guard.form}" guard names "${s}", which is a state of no machine in group "${guard.group}"`);
        }
      }
    }
  }
}

function buildGroups(spec, machines) {
  const role = "script supervisor";
  const groups = new Map();
  if (spec === undefined) return groups;
  if (spec === null || typeof spec !== "object" || Array.isArray(spec)) fail(role, "groups: an object from group name to a list of machine names");
  for (const name of Object.keys(spec)) {
    if (!name.trim() || name !== name.trim() || name.includes(":")) fail(role, `groups: a group's name is trimmed, non-empty text with no ":", got ${JSON.stringify(name)}`);
    if (machines.has(name)) fail(role, `groups: "${name}" is the name of a machine too; one name, one meaning`);
    const members = spec[name];
    if (!Array.isArray(members) || members.length === 0) fail(role, `group "${name}": a non-empty list of machine names`);
    if (new Set(members).size !== members.length) fail(role, `group "${name}": a machine is listed twice`);
    for (const m of members) if (!machines.has(m)) fail(role, `group "${name}": "${m}" isn't a machine`);
    groups.set(name, Object.freeze([...members]));
  }
  return groups;
}

export function buildWorld({ inventory, machines: machineSpecs, groups: groupSpec, ...rest }) {
  refuseUnknownFields("set and props", "world", rest, []);
  if (!Array.isArray(machineSpecs)) fail("set and props", "world: machines is a list");
  const machines = new Map();
  for (const spec of machineSpecs) {
    const machine = buildMachine(inventory, spec);
    if (machines.has(machine.name)) fail(machine.role, `machine ${machine.name} is declared twice`);
    machines.set(machine.name, machine);
  }
  const owned = new Set([...machines.values()].map((m) => m.owner));
  for (const prop of inventory.props) if (!owned.has(prop)) fail("set and props", `prop "${prop}" has no machine; an object that never moves is a fixture`);
  for (const actor of inventory.actors) if (!owned.has(actor)) fail("actors", `actor "${actor}" has no machine`);
  // One place machine per object, so nothing is ever in two places.
  const placeMachineOf = new Map(), propPlaceMachineOf = new Map();
  for (const m of machines.values()) if (m.places !== null || m.openStates !== null) {
    const map = m.ownerKind === "actors" ? placeMachineOf : propPlaceMachineOf;
    if (map.has(m.owner)) fail(m.role, `${m.ownerKind === "actors" ? "actor" : "prop"} "${m.owner}" has two place machines, ${map.get(m.owner).name} and ${m.name}; nothing is in two places`);
    map.set(m.owner, m);
  }

  // Hands are finite from the start: what each actor holds at the start
  // fits its hands, and its mouth holds at most one prop (physics.mjs; the
  // audit keeps it so at every sample after).
  for (const actor of inventory.actors) {
    const over = capacityFails({ inventory, propPlaceMachineOf }, (name) => machines.get(name).initial, actor);
    if (over) fail("set and props", `at the start, ${over}`);
  }

  const tempoMachineOf = new Map();
  for (const m of machines.values()) if (m.setsTempo) {
    if (tempoMachineOf.has(m.owner)) fail("actors", `actor "${m.owner}" has two machines that set the tempo, ${tempoMachineOf.get(m.owner).name} and ${m.name}`);
    tempoMachineOf.set(m.owner, m);
  }

  // One width machine per prop, so a prop has one width at a time.
  const widthMachineOf = new Map();
  for (const m of machines.values()) if (m.widths !== null) {
    if (widthMachineOf.has(m.owner)) fail(m.role, `prop "${m.owner}" has two machines with widths, ${widthMachineOf.get(m.owner).name} and ${m.name}; a prop has one width at a time`);
    widthMachineOf.set(m.owner, m);
  }
  // What a prop rides on has a place of its own (not a door, which hangs in
  // its opening), and nothing rides in a circle: a rider's carriers, followed
  // through every state, never lead back to it.
  const carriersOf = (prop) => [...(propPlaceMachineOf.get(prop)?.places?.values() ?? [])].filter((p) => p !== null && typeof p === "object" && p.on !== undefined).map((p) => p.on);
  for (const m of propPlaceMachineOf.values()) for (const [state, place] of m.places ?? []) {
    if (place === null || typeof place !== "object" || place.on === undefined) continue;
    const carrier = propPlaceMachineOf.get(place.on);
    if (!carrier || carrier.openStates !== null) fail("set and props", `machine ${m.name}: place "${state}" rides on ${place.on}, which ${carrier ? "is a door, hung in its opening" : "has no place machine"}; a carrier has a place of its own`);
    const seen = new Set(), todo = [place.on];
    while (todo.length) {
      const c = todo.pop();
      if (c === m.owner) fail("set and props", `machine ${m.name}: place "${state}" rides on ${place.on}, and its carriers lead back to ${m.owner}; nothing rides in a circle`);
      if (seen.has(c)) continue;
      seen.add(c); todo.push(...carriersOf(c));
    }
  }
  // A mouth holds one small prop: a prop in a mouth has a width there, and
  // it is no wider than that mouth holds.
  for (const m of propPlaceMachineOf.values()) for (const [state, place] of m.places ?? []) {
    if (place === null || typeof place !== "object" || place.mouth !== true) continue;
    const wm = widthMachineOf.get(m.owner);
    if (!wm) fail("set and props", `machine ${m.name}: place "${state}" is in ${place.heldBy}'s mouth, but ${m.owner} has no width; give one of its machines widths`);
    const metres = wm === m ? wm.widths.get(state) : Math.max(...wm.widths.values());
    const holds = inventory.meansOf(place.heldBy).mouth.holdsUpToMetres;
    if (metres > holds) fail("set and props", `machine ${m.name}: place "${state}" is in ${place.heldBy}'s mouth, but ${m.owner} is ${metres} m wide and the mouth holds up to ${holds} m; a mouth holds one small prop`);
  }

  const groups = buildGroups(groupSpec, machines);
  for (const machine of machines.values()) checkGuardReferences(machine, machines, groups);

  // The physics ties, indexed by the forcing move: "M: a -> b" -> the moves
  // whose guards say `forcedBy` it. The event check reads it for the other
  // way of the tie: the forcing move can't leave a forced one out.
  const movesForcedBy = new Map();
  for (const machine of machines.values()) for (const [from, outs] of machine.table) for (const [to, { guards }] of outs) {
    for (const guard of guards) if (guard.form === "forcedBy") {
      const key = moveKey(guard.machine, guard.from, guard.to);
      if (!movesForcedBy.has(key)) movesForcedBy.set(key, []);
      movesForcedBy.get(key).push({ machine: machine.name, from, to });
    }
  }

  for (const list of movesForcedBy.values()) Object.freeze(list);
  return Object.freeze({ inventory, machines: frozenMap(machines), groups: frozenMap(groups), movesForcedBy: frozenMap(movesForcedBy), placeMachineOf: frozenMap(placeMachineOf), propPlaceMachineOf: frozenMap(propPlaceMachineOf), tempoMachineOf: frozenMap(tempoMachineOf), widthMachineOf: frozenMap(widthMachineOf) });
}

// Every machine's initial state: machine name -> state.
export function initialStates(world) {
  return new Map([...world.machines.values()].map((m) => [m.name, m.initial]));
}
