// The cat's walk: diagonal pairs swing together, each paw lifting as it
// comes forward, a short stride (STRIDE); from how far he has gone (his
// odometer). He walks only on his feet (`pose.rise` up) and moving faster
// than 0.05 m/s; else his legs are still. Offsets [forward, lift] in metres
// for a leg at `phase` (0 and 0.5 the two pairs).
//
//   swing(o, phase) -> [forward, lift]

const STRIDE = 0.34;

export function swing(o, phase) {
  if (Math.abs(o.speed) < 0.05 || o.flight || (o.pose.rise ?? 0) < 0.5) return [0, 0];
  const a = 2 * Math.PI * (o.odometer / STRIDE + phase);
  return [0.055 * Math.sin(a), 0.03 * Math.max(0, Math.cos(a))];
}
