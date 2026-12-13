// Colours for the painter.
//
//   shade(hex, k = 0.85) -> "rgb(...)"   a "#rrggbb" colour darkened by k
//                                        (a face turned from the light)

export function shade(hex, k = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
}
