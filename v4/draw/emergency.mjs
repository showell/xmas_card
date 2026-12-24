// The emergency broadcast's picture (scene emergency): the old TV test card, ugly on purpose. Colour
// bars, seven tall ones (grey, yellow, cyan, green, magenta, red, blue), a strip of them reversed, and
// dark blocks along the bottom; over them, while the bulletin is up (its first MESSAGE seconds), a
// black panel with the bulletin in big blocky capitals, its header flashing; after, the bars alone
// and a ticker crawling along the bottom, round and round. The capitals are drawn small and blown up
// unsmoothed, so they come out in big square pixels, as a character generator's did.
//
//   paintEmergency(ctx, W, H, t, { bulletin, ticker, message })   t: seconds since it cut in (the player
//     runs it on past the reel's end); bulletin its paragraphs, ticker its items, message the seconds
//     the bulletin is up (scene emergency's)

const BARS = ["#c0c0c0", "#c0c000", "#00c0c0", "#00c000", "#c000c0", "#c00000", "#0000c0"];
const UNDER = ["#0000c0", "#131313", "#c000c0", "#131313", "#00c0c0", "#131313", "#c0c0c0"];
const BLOCKS = ["#00214c", "#ffffff", "#32006a", "#131313", "#090909", "#131313", "#1d1d1d"];
// The character generator's pixels: its text is drawn this many times smaller (for a picture 900
// high), then blown up; the bulletin's letters, in those pixels, as big as fill the screen (no more
// than FILL of its height), from BIGGEST down.
const PIXEL = 5, BIGGEST = 14, FILL = 0.86;
// The ticker: its height, a share of the picture's; how fast it crawls, the picture's heights a second.
const TICKER_H = 0.1, CRAWL = 0.2;
// The header flashes this often a second.
const FLASH = 2;

export function paintEmergency(ctx, W, H, t, { bulletin: words, ticker: items, message }) {
  bars(ctx, W, H);
  if (t < message) bulletin(ctx, W, H, t, words);
  else ticker(ctx, W, H, t - message, items);
}

function bars(ctx, W, H) {
  const tall = H * 0.67, mid = H * 0.08, bw = W / BARS.length;
  BARS.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * bw), 0, Math.ceil(bw), tall); });
  UNDER.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * bw), tall, Math.ceil(bw), mid); });
  const blocks = W / BLOCKS.length;
  BLOCKS.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * blocks), tall + mid, Math.ceil(blocks), H - tall - mid); });
}

// Text in big square pixels: drawn on a small canvas, then blown up unsmoothed. Lines (each a string)
// at a size in the small canvas's pixels; returns the small canvas.
function blocky(lines, size, colour, width) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(width)); c.height = Math.ceil(lines.length * size * 1.25);
  const g = c.getContext("2d");
  g.font = `bold ${size}px monospace`; g.textBaseline = "top"; g.fillStyle = colour;
  lines.forEach((l, i) => g.fillText(l, 0, i * size * 1.25));
  return c;
}

// A pen for measuring, at a size in the small pixels.
function pen(size) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas"), g = c.getContext("2d");
  g.font = `bold ${size}px monospace`;
  return g;
}

// The bulletin, wrapped to the panel, in its small pixels.
function wrap(text, size, most) {
  const g = pen(size);
  const out = [];
  for (const w of text.split(" ")) { const l = out.length ? `${out[out.length - 1]} ${w}` : w; if (out.length && g.measureText(l).width > most) out.push(w); else out[out.length ? out.length - 1 : 0] = l; }
  return out;
}

function bulletin(ctx, W, H, t, BULLETIN) {
  const px = Math.max(2, Math.round((PIXEL * H) / 900)), sw = W / px;
  const margin = sw * 0.05, most = sw - 2 * margin;
  const header = ["*** EMERGENCY BROADCAST SYSTEM ***"], linesAt = (s) => BULLETIN.flatMap((p) => [...wrap(p, s, most), ""]), tall = (s) => (linesAt(s).length + 3) * s * 1.25 * px;
  let size = BIGGEST;
  while (size > 6 && tall(size) > FILL * H) size--;
  // The panel: black, over the bars, room for the header and the bulletin.
  const lines = linesAt(size), panelH = tall(size);
  ctx.fillStyle = "#000"; ctx.fillRect(0, (H - panelH) / 2, W, panelH);
  ctx.imageSmoothingEnabled = false;
  const on = Math.floor(t * FLASH) % 2 === 0;
  const head = blocky(header, size * 1.4, on ? "#ff2020" : "#ffff00", most);
  ctx.drawImage(head, margin * px, (H - panelH) / 2 + size * 0.6 * px, head.width * px, head.height * px);
  const body = blocky(lines, size, "#ffffff", most);
  ctx.drawImage(body, margin * px, (H - panelH) / 2 + size * 2.6 * px, body.width * px, body.height * px);
  ctx.imageSmoothingEnabled = true;
}

function ticker(ctx, W, H, t, TICKER) {
  const px = Math.max(2, Math.round((PIXEL * H) / 900)), band = H * TICKER_H, size = Math.floor(band / px / 1.6);
  ctx.fillStyle = "#000"; ctx.fillRect(0, H - band, W, band);
  const text = TICKER.join("   ***   ") + "   ***   ";
  const strip = blocky([text], size, "#ffff00", pen(size).measureText(text).width);
  // (It comes in from the right edge, the bulletins end to end, again and again.)
  const long = strip.width * px, gone = t * CRAWL * H, y = H - band + (band - strip.height * px) / 2;
  ctx.imageSmoothingEnabled = false;
  for (let x = W - gone + Math.max(0, Math.floor((gone - W) / long)) * long; x < W; x += long) ctx.drawImage(strip, x, y, long, strip.height * px);
  ctx.imageSmoothingEnabled = true;
}
