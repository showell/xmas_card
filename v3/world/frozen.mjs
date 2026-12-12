// Purity: what the world layer keeps and gives out can't be changed by a
// caller. A frozen copy of plain data, and a Map that refuses every change
// once built (Object.freeze leaves a Map's set and delete working).
//
//   frozenCopy(value) -> a deep copy, frozen through (plain objects and arrays)
//   frozenMap(map | entries) -> a Map whose set, delete and clear throw
//   frozenSet(values) -> a Set whose add, delete and clear throw

const sealed = new WeakSet();

class FrozenMap extends Map {
  set(key, value) {
    if (sealed.has(this)) throw new TypeError(`this Map is frozen: it can't set ${JSON.stringify(key)}`);
    return super.set(key, value);
  }
  delete(key) { throw new TypeError(`this Map is frozen: it can't delete ${JSON.stringify(key)}`); }
  clear() { throw new TypeError("this Map is frozen: it can't be cleared"); }
}

export function frozenMap(entries) {
  const map = new FrozenMap(entries);
  sealed.add(map);
  return Object.freeze(map);
}

class FrozenSet extends Set {
  add(value) {
    if (sealed.has(this)) throw new TypeError(`this Set is frozen: it can't add ${JSON.stringify(value)}`);
    return super.add(value);
  }
  delete(value) { throw new TypeError(`this Set is frozen: it can't delete ${JSON.stringify(value)}`); }
  clear() { throw new TypeError("this Set is frozen: it can't be cleared"); }
}

export function frozenSet(values) {
  const set = new FrozenSet(values);
  sealed.add(set);
  return Object.freeze(set);
}

export function frozenCopy(value) {
  if (value === null || typeof value !== "object") return value;
  const copy = Array.isArray(value) ? value.map(frozenCopy) : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, frozenCopy(v)]));
  return Object.freeze(copy);
}
