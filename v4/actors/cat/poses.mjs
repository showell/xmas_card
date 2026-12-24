// The cat's pose numbers, which his drawing (draw/cat/, a quadruped's)
// draws:
//
//   eye     1 wide open .. 0 shut (a blink)
//   flick   his ears, 0 .. 1
//   twitch  his tail tip, 0 still, 1 twitching
//   nod     his head, radians, chin down positive
//   turn    his head across, radians from his body's heading
//   rise    0 lying, 1 up on his feet, his back a little arched
//   prowl   0 .. 1 hunting, long and low (shapes.mjs prowl)
//   leap    his leap: 0 not leaping .. PUSH gathered, the push .. AIR
//           stretched out in the air .. LANDED crouched on the floor
//
// Each eases toward its target at its rate a second (world/ease.mjs): his
// head turns quickly, the leap is quick.
//
//   poseRates                   each number's rate, a second
//   PUSH, AIR, LANDED           the leap's phases
//   ON_THE_SILL                 his pose at "action"
//   idlePose(inAir) -> pose     in the air, or landed

export const poseRates = { eye: 5, flick: 2.5, twitch: 6, nod: 4, turn: 4, rise: 5, leap: 3, prowl: 1.2 };
export const PUSH = 0.4, AIR = 0.85, LANDED = 1;

// Lying on the sill, eyes open, at rest.
export const ON_THE_SILL = { eye: 1, flick: 0.5, twitch: 0, nod: 0, turn: 0, rise: 0, leap: 0 };

// In the air, stretched out for the landing; or landed and still.
export const idlePose = (inAir) => ({ eye: 1, flick: 0.5, twitch: 0, nod: 0, turn: 0, leap: inAir ? AIR : LANDED });
