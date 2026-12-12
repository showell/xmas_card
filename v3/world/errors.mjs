// Every error the world layer raises is a WorldError that names the role
// owning the fix (roles.md: "The supervisor fixes nothing. Each error names
// the role that owns it"). Errors are loud: they are thrown, never fixed.
//
//   set and props      the inventory and the props' machines
//   actors             the actors' machines
//   script supervisor  the checks' own declarations (groups)
//   director           the story's events, and where the story ends

export const ROLES = ["set and props", "actors", "script supervisor", "director"];

export class WorldError extends Error {
  constructor(role, message) {
    if (!ROLES.includes(role)) throw new Error(`a WorldError names one of the roles (${ROLES.join(", ")}), not "${role}"`);
    super(`[${role}] ${message}`);
    this.name = "WorldError";
    this.role = role;
  }
}

// Throws a WorldError owned by `role`.
export function fail(role, message) {
  throw new WorldError(role, message);
}

// Refuses any field of `object` outside `allowed`; `what` names the object in the error.
export function refuseUnknownFields(role, what, object, allowed) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) fail(role, `${what}: unknown field "${key}"; allowed: ${allowed.join(", ")}`);
  }
}
