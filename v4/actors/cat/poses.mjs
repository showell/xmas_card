// The cat's pose numbers, which the art (v3's Pets.cat, through
// draw/cat.mjs) draws:
//
//   eye     1 wide open .. 0 shut (a blink)
//   flick   his ears, 0 .. 1
//   twitch  his tail tip, 0 still, 1 twitching
//   nod     his head, radians, chin down positive
//   look    his eyes across, -1 .. 1
//   rise    0 lying, 1 up on his feet, his back a little arched
//   leap    the art's keyed leap: 0 gathering .. PUSH the push .. AIR
//           stretched out in the air .. LANDED
//
// Each eases toward its target at its rate a second (world/body.mjs
// easeNumbers): his head turns quickly, the leap is quick.

export const poseRates = { eye: 5, flick: 2.5, twitch: 6, nod: 4, look: 4, rise: 5, leap: 3 };
export const PUSH = 0.4, AIR = 0.85, LANDED = 1;

// Lying on the sill, eyes open, at rest.
export const LYING = { eye: 1, flick: 0.5, twitch: 0, nod: 0, look: 0, rise: 0, leap: 0 };

// In the air, stretched out for the landing; or landed and still.
export const flying = (inAir) => ({ eye: 1, flick: 0.5, twitch: 0, nod: 0, look: 0, leap: inAir ? AIR : LANDED });
