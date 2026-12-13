// A seeded random: the i-th number of the sequence named by `seed`, in
// [0, 1). The same every run, so the scene and its set are the same however
// often they are made. It is a hash of sine, for scatter, not for
// statistics.
//
//   random(seed, i) -> a number in [0, 1)
export function random(seed, i) {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
