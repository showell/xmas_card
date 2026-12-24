// The living room's furniture, placed: where each piece stands and which
// way it faces, one line each, from the room's corners. Each piece owns
// its own sizes and look (furniture/); this owns only where it goes. To
// move a piece, change its line here. Metres; headings 0 north.
//
// Arranged for the living room's own scenes (Steve 12-22): the tree in the
// north-east corner, where people put a tree, before the north window; the
// bookshelf on the east wall south of it, for the books under the stand
// ("you would never put a bookcase in front of a window"); the armchair in
// the north-west corner, level with the stand and angled toward it, so the
// cat on it watches the decorating, the side table beside it (south); the
// rug long, from half a metre short of the stand toward the room's middle,
// where he will stand to decorate (his feet on it make the static for the
// ornaments), the ornament box on it toward its south end; the dog's bed on
// the east wall south of the bookshelf, beside the tree's narrow tip end,
// out of its path, room enough from the walls for him to turn round on it.
//
//   KINDS                       kind -> its module (blocks, paint; or floor, for what lies flat): the
//                               living room's and the kitchen's
//   furnish(box) -> { pieces: [{ name, kind, at [x, z], heading }], hangings, spots }
//     box: the room { x0, x1, z0, z1 }; spots: each piece's named spots (the stand, the dog's bed, ...);
//     hangings: what hangs on its walls, off the floor, as pieces with their middle's height `y` (the photo)
//   paintSeenFrom(ctx, cam, pieces)   the pieces as seen from outside, through a window (house.mjs):
//     what lies flat first, then the rest far to near (cam projected; nothing indoors covers them
//     but each other)

import * as stand from "../furniture/stand.mjs";
import * as bookshelf from "../furniture/bookshelf.mjs";
import * as armchair from "../furniture/armchair.mjs";
import * as sideTable from "../furniture/side_table.mjs";
import * as rug from "../furniture/rug.mjs";
import * as ornamentBox from "../furniture/ornament_box.mjs";
import * as dogBed from "../furniture/dog_bed.mjs";
import * as fridge from "../furniture/fridge.mjs";
import * as counter from "../furniture/counter.mjs";
import * as oven from "../furniture/oven.mjs";
import * as bin from "../furniture/bin.mjs";
import * as photo from "../furniture/photo.mjs";

// Half a wall's thickness (house/slabs.mjs THICK), and a hair: what stands against a wall stands clear of it.
const WALL_HALF = 0.07;
// Where the photo's middle hangs, metres (Steve 12-24: "The center of the photo should be roughly 1.9m
// above the ground").
const PHOTO_HEIGHT = 1.9;

// (Every kind of piece indoors, the kitchen's fixtures and what hangs on a wall too: house/kitchen.mjs places
// the fixtures.)
export const KINDS = { stand, bookshelf, armchair, "side table": sideTable, rug, "ornament box": ornamentBox, "dog's bed": dogBed, fridge, counter, oven, bin, photo };

// archEnd: where the arch in its west wall ends, its north jamb's z.
export function furnish({ x0, x1, z0, z1 }, archEnd) {
  const pieces = [
    { kind: "stand", at: [x1 - 1.1, z1 - 1.1], heading: 0 },
    // On the east wall, facing into the room, south of the stand (never in front of a window).
    { kind: "bookshelf", at: [x1 - WALL_HALF - bookshelf.SIZE.depth / 2, z1 - 3.1], heading: -Math.PI / 2 },
    // Angled out of the corner toward the tree (and so toward the room's south-east corner):
    // the cat on its seat in plain view, not behind an arm.
    { kind: "armchair", at: [x0 + 0.78, z1 - 1.08], heading: (143 * Math.PI) / 180 },
    { kind: "side table", at: [x0 + 0.33, z1 - 2.05], heading: 0 },
    // From half a metre short of the stand toward the room's middle, under where he will stand to decorate.
    { kind: "rug", at: [x1 - 2.0, z1 - 3.6], heading: 0 },
    // On the rug toward its south end, near its middle, past the tree's tip.
    { kind: "ornament box", at: [x1 - 2.2, z1 - 5.1], heading: 0 },
    { kind: "dog's bed", at: [x1 - 0.95, z1 - 5.4], heading: 0 },
  ].map((p) => ({ name: p.kind, ...p }));
  // What hangs on the walls, off the floor (so in no one's way on foot): the holiday photo on the
  // west wall (Steve 12-24: "The photo will be on the west wall of the living room"), halfway between
  // the arch and the back wall ("about halfway between the door and the back wall": the arch).
  const hangings = [{ kind: "photo", at: [x0 + WALL_HALF + photo.SIZE.depth / 2, (archEnd + z1) / 2], heading: Math.PI / 2, y: PHOTO_HEIGHT }].map((p) => ({ name: p.kind, ...p }));
  const spots = Object.assign({}, ...pieces.map((p) => KINDS[p.kind].spots?.(p) ?? {}));
  return { pieces, hangings, spots };
}

export function paintSeenFrom(ctx, cam, pieces) {
  for (const p of pieces) if (KINDS[p.kind].floor) KINDS[p.kind].floor(ctx, cam, p);
  const standing = pieces.filter((p) => KINDS[p.kind].paint).map((p) => ({ p, d: cam.depth([p.at[0], 0.5, p.at[1]]) })).sort((a, b) => b.d - a.d);
  for (const { p } of standing) KINDS[p.kind].paint(ctx, cam, p);
}
