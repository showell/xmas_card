// The truck's sizes, metres, for its body (truck.mjs) and its look
// (truck_art.mjs) alike.
//
// Its wheel is 1.2 m behind its front bumper; the bed runs from its front
// wall 1.12 m behind the wheel back to its open end, 3.2 m behind; the
// bed's floor is 0.65 m up (a lifted truck: he reaches in without much
// leaning), between side walls 0.78 m either side of its middle line,
// 1.05 m high; the driver sits 0.45 m left of the middle line, 0.2 m back.
//
// LIFTED is a study's truck (scenes/studies/tree_pull.mjs), lifted further
// for a tall owner (Steve: "he may have bought himself a truck with the
// truckbed higher than most"): its floor 0.8 m up, a 10 cm slab open
// underneath behind the rear axle (`openRear`), walls 1.2 m high. A truck
// carrying `size` is that truck; one carrying none is SIZE.
export const SIZE = { wheelToBumper: 1.2, wheelToTailgate: 3.2, wheelToBedFront: 1.12, bedFloor: 0.65, bedHalfWidth: 0.78, bedWallTop: 1.05, seatLeft: 0.45, seatBack: 0.2 };
export const LIFTED = { ...SIZE, bedFloor: 0.8, bedWallTop: 1.2, openRear: true };
// A truck's sizes: its own, or SIZE.
export const sizeOf = (truck) => truck?.size ?? SIZE;
