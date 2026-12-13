// The dog's trot: diagonal pairs swing together, each paw lifting as it
// comes forward; a 0.6 m stride. Offsets [forward, lift] in metres for a
// leg at `phase` (0 and 0.5 the two pairs), from how far his paws have
// gone: his odometer, and his treads (`o.treads`: how far they went turning
// him on the spot). He trots only in his "move" posture (`o.posture`), while
// moving faster than 0.05 m/s or turning faster than 0.2 rad/s; else [0, 0].
//
//   swing(o, phase) -> [forward, lift]
export function swing(o, phase) {
  const going = Math.abs(o.speed) >= 0.05 || Math.abs(o.yaw ?? 0) >= 0.2;
  if (!going || o.posture !== "move") return [0, 0];
  const a = 2 * Math.PI * ((o.odometer + (o.treads ?? 0)) / 0.6 + phase);
  return [0.1 * Math.sin(a), 0.05 * Math.max(0, Math.cos(a))];
}
