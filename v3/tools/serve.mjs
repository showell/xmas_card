// serve.mjs serves the v3 folder on loopback so the player can be opened in
// a browser, and prints its address; it runs until stopped.
//
//   node v3/tools/serve.mjs [port]      (default 8130)
//
// then open http://127.0.0.1:<port>/v3/play.html
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serveFolders } from "./server.mjs";

const port = Number(process.argv[2] ?? 8130);
const s = await serveFolders({ "/v3/": resolve(dirname(fileURLToPath(import.meta.url)), "..") }, port);
console.log(`the v3 player: ${s.base}/v3/play.html`);
