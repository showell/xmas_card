// A static file server on loopback for the v3 page, which needs http (ES
// modules don't load from file://). It serves fixed folders under fixed
// prefixes and nothing else: a path that leaves its folder is a 404.
//
//   const s = await serveFolders({ "/v3/": v3Folder, "/out/": outFolder }, port = 0)
//   s.base -> "http://127.0.0.1:<port>";  s.close()
//
// serve.mjs (the player) and frames.mjs (the frames tool) share it.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";

const TYPES = { ".mjs": "text/javascript", ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".md": "text/plain" };

export async function serveFolders(folders, port = 0) {
  const fileFor = (url) => {
    const p = decodeURIComponent(url.split("?")[0]);
    for (const [prefix, root] of Object.entries(folders)) {
      if (!p.startsWith(prefix)) continue;
      const f = resolve(root, p.slice(prefix.length));
      return f.startsWith(resolve(root) + sep) ? f : null;
    }
    return null;
  };
  const server = createServer((req, res) => {
    const f = fileFor(req.url);
    let body = null;
    try { body = f && readFileSync(f); } catch { body = null; }
    if (!body) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
    res.end(body);
  });
  await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
