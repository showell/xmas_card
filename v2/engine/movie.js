// The movie: the story solved, the adapter's CARD installed for world.js,
// the holds and skips on the two clocks, and the crew's plan, built once.
// The player, the frame tool and the camera checks all start here, so they
// play the same cut.
"use strict";

const Movie = (() => {
  // Movie seconds the last frame is held after the story's end.
  const TAIL = 1.5;

  function make(story, { cut = [] } = {}) {
    const solved = Events.solve(story, { cut });
    Adapter.install(solved);
    const holds = [];
    for (const n of Object.keys(story.scenes)) holds.push(...(story.scenes[n].holds || []));
    const clock = Clock.make(Clock.resolve(Clock.kept(holds, cut), solved));
    const length = clock.movieAt(solved.end) + TAIL;
    const crew = Crew.plan(story, solved, clock, length);
    // What is on screen at movie second m.
    const frameAt = (m) => {
      const c = clock.clockAt(m), live = crew.liveAt(m);
      return { movie: m, story: c.story, hold: c.hold || null, shot: live.shot, camera: live.camera, views: live.views };
    };
    return { solved, clock, crew, length, frameAt };
  }

  return { make, TAIL };
})();
