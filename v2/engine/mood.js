// The robot's mood: its tempo (story-plan.md section 2) and its manner, what
// the mood adds to his pose on the movie clock. His mood at a story second
// is the `robot mood` machine's state, read from the solved events
// (`Events.stateAt`); `Mood.at` is that read.
"use strict";

const Mood = (() => {
  const TEMPO = { hasty: 1.3, frustrated: 0.75, resourceful: 0.6, sheepish: 0.8, content: 1.0 };
  // A frustrated sigh comes every this many movie seconds and lasts the
  // first SIGH_SHARE of each.
  const SIGH_EVERY = 2.5, SIGH_SHARE = 0.3;

  function tempo(mood) {
    if (!(mood in TEMPO)) throw new Error(`no tempo for mood "${mood}"`);
    return TEMPO[mood];
  }

  // His mood at a story second, from the solved events.
  const at = (solved, story) => Events.stateAt(solved, "robot mood", story);

  // What `mood` adds to his pose at movie second `movie`, with `u` the
  // progress of his current body event (0 to 1) or null between events.
  // Only `content` allows a smile (the check `smiles`, lane 6).
  function manner(mood, movie, u) {
    const out = { hipDrop: 0, steam: false, sigh: 0, headTilt: 0, headDown: 0, jerk: 0, smileAllowed: false };
    if (mood === "hasty") {
      // A jerk at each move's ends: a dip as it starts, an overshoot as it
      // stops, each over a tenth of the move.
      if (u != null && u < 0.1) out.jerk = -0.06 * Math.sin((Math.PI * u) / 0.1);
      else if (u != null && u > 0.9) out.jerk = 0.06 * Math.sin((Math.PI * (u - 0.9)) / 0.1);
    } else if (mood === "frustrated") {
      const phase = (((movie % SIGH_EVERY) + SIGH_EVERY) % SIGH_EVERY) / SIGH_EVERY;
      out.hipDrop = 0.06;
      out.steam = true;
      out.sigh = phase < SIGH_SHARE ? Math.sin((Math.PI * phase) / SIGH_SHARE) : 0;
    } else if (mood === "resourceful") {
      out.headTilt = 0.15 * Math.sin((2 * Math.PI * movie) / 4);
    } else if (mood === "sheepish") {
      out.headDown = 0.3;
    } else if (mood === "content") {
      out.smileAllowed = true;
    } else {
      throw new Error(`no manner for mood "${mood}"`);
    }
    return out;
  }

  return { TEMPO, tempo, at, manner };
})();
