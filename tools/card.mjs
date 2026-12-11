// card.mjs loads script.js in Node, the way the page loads it, and gives
// its CARD: the beats, the shots, the holds and the clocks. The tools that
// read the script without a browser (beats.mjs, shotcheck.mjs) start here,
// so they read the same data the player plays.
//
//   import { loadCard } from "./card.mjs";
//   const CARD = loadCard();
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const CARD_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadCard() {
  const source = readFileSync(join(CARD_DIR, "script.js"), "utf8");
  return vm.runInNewContext(`${source}\nCARD`, {}, { filename: "script.js" });
}

// Each shot of the cut with its spans: story seconds from its start to the
// next shot's (the last one to the cut's end), and the movie seconds those
// first show at (CARD.shownAt). Shots that start past the cut are left out.
export function shotSpans(CARD) {
  const end = CARD.cut ? CARD.cut.end : CARD.length;
  const shots = CARD.shots.filter((sh) => sh.start < end);
  return shots.map((shot, i) => {
    const last = i + 1 === shots.length;
    const storyEnd = last ? end : shots[i + 1].start;
    // The cut lands where the player puts it (player.js, CUT_AT).
    const movieEnd = last && CARD.cut ? CARD.movieAt(end) : CARD.shownAt(storyEnd);
    return { shot, story: [shot.start, storyEnd], movie: [CARD.shownAt(shot.start), movieEnd] };
  });
}
