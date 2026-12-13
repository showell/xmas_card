// Predicting where someone is headed: where a body will be `seconds` from
// now, going on at its pace and heading, [x, z]. A watcher who knows where
// you're going turns for that, not for where you are. The body is a walker
// { x, z, heading, speed } (world/body.mjs); metres and seconds.
//
//   whereHeaded(body, seconds) -> [x, z]
import { dirOf } from "../world/ground.mjs";

export function whereHeaded(body, seconds) {
  const [dx, dz] = dirOf(body.heading), ahead = body.speed * seconds;
  return [body.x + dx * ahead, body.z + dz * ahead];
}
