// The cheat for a looker the camera sees from behind: he never looks
// straight away from the camera, where neither eye could show. Within
// `cone` radians of straight away (`away`, a heading), his aim holds at the
// cone's edge, on the side the thing he looks at is on; and as it passes
// the middle he snaps across to the other edge, at once, rather than turn
// through the middle. Headings are radians, 0 north, +pi/2 east.
//
//   outsideCone(aim, away, cone) -> an aim { heading, pitch }
//   crossesAway(from, to, away) -> true when a turn must snap across
import { wrap } from "../world/ground.mjs";

// The aim he takes for an aim { heading, pitch }: itself, or the cone's edge.
export function outsideCone(aim, away, cone) {
  const off = wrap(aim.heading - away);
  return Math.abs(off) >= cone ? aim : { heading: wrap(away + (off < 0 ? -cone : cone)), pitch: aim.pitch };
}

// Does a turn from heading `from` to heading `to` cross straight away
// (both in the half turned from the camera, on opposite sides)? Then it snaps.
export function crossesAway(from, to, away) {
  const a = wrap(from - away), b = wrap(to - away);
  return Math.abs(a) < Math.PI / 2 && Math.abs(b) < Math.PI / 2 && a * b < 0;
}
