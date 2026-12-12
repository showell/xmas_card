// The camera crew: one tripod, the establishing wide, in the upstairs window
// of the neighbour's house across the street, wide enough to hold the whole
// house, the driveway and all the action on the lawn. The operator is told to start rolling
// only once the truck reaches the middle of the frame, so the movie never
// opens on an empty street.

import { PLAN } from "../world/plan.mjs";

const lotMid = PLAN.exterior.lotMid;
export const camera = { position: [lotMid - 1.5, 5.6, -15.8], aim: [lotMid, 1.9, PLAN.F - 2], fovDegrees: 48 };

// Is the operator rolling on this frame? `lens` is the camera projected.
export function rolling(frame, lens) {
  const t = frame.truck, mid = [t.x - Math.sin(t.heading), 1.0, t.z - Math.cos(t.heading)];
  const p = lens.project(mid);
  return p !== null && p.x <= lens.W / 2;
}
