// The dog's trot: diagonal pairs swing together, each paw lifting as it
// comes forward; a 0.6 m stride. Offsets [forward, lift] for a leg at
// `phase` (0 and 0.5 the two pairs), from how far he has gone.
export function swing(o, phase) {
  if (Math.abs(o.speed) < 0.05 || o.posture !== "move") return [0, 0];
  const a = 2 * Math.PI * (o.odometer / 0.6 + phase);
  return [0.1 * Math.sin(a), 0.05 * Math.max(0, Math.cos(a))];
}
