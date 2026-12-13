// Hearing a sound start. An actor hears the sounds of the last frame
// (`view.heard`, sim.mjs); a sound that goes on (an engine) is heard frame
// after frame. `heardStart` remembers what he heard (`me.lastHeard`) and is
// true when something he hears now he did not hear the frame before. Call
// it once a frame, or `lastHeard` is not the frame before.
//
//   heardStart(me, view) -> true when a sound has started
export function heardStart(me, view) {
  const started = view.heard.some((n) => !(me.lastHeard ?? []).includes(n));
  me.lastHeard = view.heard;
  return started;
}
