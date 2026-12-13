// A robot's walk (v1's): where his feet are as he goes `x` along, a stride
// of `stride` (his units), the swinging foot lifted `lift`. Each foot stands
// planted while the body passes a stride over it (so it never slides,
// whatever the speed, forward or back), then swings a stride ahead. His
// hips sit lowest with his feet apart (`bob`).
//
//   walkFeet(x, stride, lift, facing) -> { feet: [{ dx, lift }, { dx, lift }], bob }

const smooth = (u) => u * u * (3 - 2 * u);

export function walkFeet(x, stride = 26, lift = 7, facing = 1) {
  const along = (x * facing) / (2 * stride);
  const feet = [0, 0.5].map((offset) => {
    const c = (((along + offset) % 1) + 1) % 1;
    if (c < 0.5) return { dx: stride / 2 - (c / 0.5) * stride, lift: 0 };
    const u = (c - 0.5) / 0.5;
    return { dx: -stride / 2 + smooth(u) * stride, lift: Math.sin(u * Math.PI) * lift };
  });
  const c0 = ((along % 1) + 1) % 1;
  return { feet, bob: -2.5 * Math.abs(Math.cos(c0 * 2 * Math.PI)) };
}
