// A body that bends in the middle: its hips face `heading`, its shoulders
// `heading + bend`, turned about a point on its back `spineAt` metres
// forward of its origin. Its hind end goes with its hips, its front end
// with its shoulders. A dog lying and twisting round is one; any animal
// with a back can be.
//
// Metres and radians (headings 0 north, +pi/2 east).
//
//   body: { x, z, heading, bend }   bend 0 (or absent) is straight
//   shouldersOf(o) -> the shoulders' heading
//   bodyPoint(o, f, u, s, end, spineAt) -> [x, y, z]

// Its shoulders' heading.
export const shouldersOf = (o) => o.heading + (o.bend ?? 0);

// A point of the body, [forward, up, side] in its own frame (side positive
// to its right), in the world [x, y, z]: with its hips (`end` "hind"), its
// shoulders ("front"), or the middle of its back, halfway between ("mid").
// `u` is passed through as the world's y: the caller adds any height the
// body stands at.
export function bodyPoint(o, f, u, s, end, spineAt) {
  const b = o.bend ?? 0;
  if (end === "hind" || b === 0) {
    const h = o.heading, fw = [Math.sin(h), Math.cos(h)];
    return [o.x + fw[0] * f + fw[1] * s, u, o.z + fw[1] * f - fw[0] * s];
  }
  const h = o.heading, j = [o.x + Math.sin(h) * spineAt, o.z + Math.cos(h) * spineAt];
  const t = h + (end === "mid" ? b / 2 : b), fw = [Math.sin(t), Math.cos(t)], g = f - spineAt;
  return [j[0] + fw[0] * g + fw[1] * s, u, j[1] + fw[1] * g - fw[0] * s];
}
