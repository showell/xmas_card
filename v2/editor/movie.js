// The movie: the story solved, the adapter's CARD installed for world.js,
// the holds and skips on the two clocks, and the crew's plan, built once.
// After the story's end the last frame holds for TAIL, then the title card
// ("Merry Christmas") fades in over it and stays up for TITLE.for, as the
// old card held its last frame and then put up its card.
// The player, the frame tool and the camera checks all start here, so they
// play the same cut.
"use strict";

const Movie = (() => {
  // Movie seconds the last frame is held after the story's end, and the
  // title card's fade and its whole time on screen.
  const TAIL = 1.0, TITLE = { fade: 0.8, for: 4.0 };

  function make(story, { cut = [] } = {}) {
    const solved = Events.solve(story, { cut });
    Adapter.install(solved);
    // The staged scenes (the rebuild) play the director's shot plan through
    // the editor's edit list; the old path plays the scenes' own shots.
    const staged = !!story.staging;
    const holds = staged ? EditList.holds(story) : [];
    if (!staged) for (const n of Object.keys(story.scenes)) holds.push(...(story.scenes[n].holds || []));
    const clock = Clock.make(Clock.resolve(Clock.kept(holds, cut), solved));
    const titleFrom = clock.movieAt(solved.end) + TAIL, length = titleFrom + TITLE.for;
    const shotPlan = staged ? Controller.plan(story, solved) : null;
    const crew = staged ? EditList.make(story, shotPlan, solved, clock, length, Cameras.make(shotPlan, solved, clock)) : Crew.plan(story, solved, clock, length);
    // What is on screen at movie second m.
    const frameAt = (m) => {
      const c = clock.clockAt(m), live = crew.liveAt(m);
      const title = m > titleFrom ? Math.min(1, (m - titleFrom) / TITLE.fade) : 0;
      return { movie: m, story: c.story, hold: c.hold || null, shot: live.shot, camera: live.camera, views: live.views, title };
    };
    return { solved, clock, crew, shotPlan, length, titleFrom, frameAt };
  }

  return { make, TAIL, TITLE };
})();
