// Scene emergency, the gag (Steve 12-24): with the cat set to pounce, the movie is interrupted, as
// the old TV shows were by "This is a test of the Emergency Broadcast System": cut straight in, the
// whole screen at once, ugly on purpose; first the test card and its bulletin, in big blocky capitals
// (MESSAGE seconds, its length); then the card's loop, the bars and a ticker crawling along the
// bottom, cycling for as long as anyone watches (its `perpetual`: the player keeps it going past the
// reel's end). The weather is real enough (NWS Baltimore/Washington's Special Weather Statement for
// Christmas Eve 2026: a burst of snow, an inch at most on grass, icy spots) and of no consequence:
// that's the joke. No cast and no camera work: draw/emergency.mjs paints it from the clock.
//
//   name, fade false (a straight cut), rolling, perpetual, draw, BULLETIN, TICKER, MESSAGE
//   and what the sim needs of a scene (world/sim.mjs): no one in it, settled once MESSAGE is up

import { setUp } from "../crew/tripod.mjs";
import { paintEmergency } from "../draw/emergency.mjs";

export const name = "emergency";
export const fade = false;
export const perpetual = true;
export const rolling = () => true;

// The bulletin, as Steve approved it, line by line.
export const BULLETIN = [
  "THIS IS A TEST OF THE EMERGENCY BROADCAST SYSTEM. THIS IS ONLY A TEST.",
  "SPECIAL WEATHER STATEMENT FOR LOUDOUN AND FAIRFAX COUNTIES, VIRGINIA.",
  "A BRIEF BURST OF SNOW MAY LEAVE UP TO ONE INCH ON GRASSY SURFACES. ICY SPOTS POSSIBLE UNTIL FURTHER NOTICE. HIGH NEAR 40. WIND GUSTS TO 25 MPH. STORMS MAY PASS AS FAR NORTH AS FRANKLIN COUNTY, PENNSYLVANIA.",
  "TAKE COVER IMMEDIATELY AND REMEMBER TO RECYCLE YOUR WRAPPING PAPER.",
];
// The ticker's bulletins, round and round (Steve 12-24: "various counties in Northern Virginia,
// central Maryland, and south central Pennsylvania").
export const TICKER = [
  "ARLINGTON COUNTY VA: SIDEWALKS MAY BE DAMP. PROCEED WITH MILD CAUTION.",
  "PRINCE WILLIAM COUNTY VA: A LIGHT DUSTING POSSIBLE ON PICNIC TABLES.",
  "FAUQUIER COUNTY VA: COWS ADVISED TO FACE AWAY FROM THE WIND.",
  "LOUDOUN COUNTY VA: RESIDENTS SHOULD LOCATE THEIR SECOND-BEST SCARF.",
  "MONTGOMERY COUNTY MD: GUSTS MAY RELOCATE LAWN ORNAMENTS UP TO SIX FEET.",
  "FREDERICK COUNTY MD: HIGH NEAR 40. MITTENS RECOMMENDED. GLOVES ACCEPTABLE.",
  "HOWARD COUNTY MD: NO SIGNIFICANT WEATHER EXPECTED. REMAIN ALERT ANYWAY.",
  "CARROLL COUNTY MD: ICY SPOTS POSSIBLE ON THE SHADY SIDE OF MAILBOXES.",
  "FRANKLIN COUNTY PA: STORMS MAY ARRIVE. OR NOT. MONITOR THIS CHANNEL.",
  "ADAMS COUNTY PA: UP TO ONE INCH ON GRASS. ZERO INCHES ON PAVEMENT.",
  "YORK COUNTY PA: DO NOT LEAVE LEFTOVERS IN THE CAR OVERNIGHT.",
  "CUMBERLAND COUNTY PA: CLEAR SKIES TONIGHT. LOOK UP. THEN GO BACK INSIDE.",
];
// How long the bulletin is up, seconds: long enough to read, and annoying.
export const MESSAGE = 8;

// (Drawn from its clock alone: a frame's `t`, or the player's past the reel's end.)
export const draw = (frame, lens, ctx, W, H) => paintEmergency(ctx, W, H, frame.t, { bulletin: BULLETIN, ticker: TICKER, message: MESSAGE });

// (No one in it: the clock runs, nothing else.)
export const cast = {};
export const crew = {};
export const primary = () => null;
export const continuity = {
  start: () => ({ t: 0, actors: {}, crew: {}, camera: setUp([0, 1, 0], [0, 1, 1], 50) }),
  end: () => ({}),
};
export const settled = (world) => world.t >= MESSAGE;
export const hold = 0;
