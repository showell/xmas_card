// lengths.mjs: each scene's length in frames, written for the player, which
// shoots as it plays and so can't know how long the reel is till the end
// (play.html's slider is in frames). It shoots every scene whole and writes
// crew/lengths.mjs; tests/lengths.test.mjs fails when a scene's length has
// changed since, naming this tool.
//
//   node v4/tools/lengths.mjs
import { writeFileSync } from "node:fs";
import { SCENES } from "../scenes/index.mjs";
import { movie } from "../crew/editor.mjs";

const counts = Object.fromEntries(Object.keys(SCENES).map((n) => [n, movie(SCENES[n], { playback: true }, SCENES).frames.length]));
const lines = Object.entries(counts).map(([n, k]) => `  "${n}": ${k},`).join("\n");
writeFileSync(new URL("../crew/lengths.mjs", import.meta.url), `// Each scene's length in frames, from the first its camera rolls to its cut
// (the editor's movie, cut where its partner cuts it): written by tools/lengths.mjs, never by hand; checked by
// tests/lengths.test.mjs.
export const FRAMES = {
${lines}
};
`);
console.log(JSON.stringify(counts));
