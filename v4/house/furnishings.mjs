// The living room's furniture, placed: where each piece stands and which
// way it faces, one line each, from the room's corners. Each piece owns
// its own sizes and look (furniture/); this owns only where it goes. To
// move a piece, change its line here. Metres; headings 0 north.
//
// Arranged for the living room's own scenes (Steve 12-22): the tree in the
// north-east corner, where people put a tree; the bookshelf on the north
// wall for the books under the stand; the armchair against the west wall
// level with the stand and across from it, facing it, so the cat on it
// watches the decorating ("the armchair needs to be in a position where
// the cat will be able to watch him put the ornaments on"), the side table
// beside it (south); the rug long, from the room's middle up to the stand,
// where he will stand to decorate (his feet on it make the static for the
// ornaments: Steve 12-22, "a lot closer to the tree stand"); the ornament
// box just past its south end, toward the south wall (at least three paces
// from the stand); the dog's
// bed against the east wall near the stand, out of the tree's path ("near
// the tree stand as well and out of the path of the tree"), room enough
// from the walls for him to turn round on it.
//
//   KINDS                       kind -> its module (blocks, paint; or floor, for what lies flat)
//   furnish(box) -> { pieces: [{ name, kind, at [x, z], heading }], spots }
//     box: the room { x0, x1, z0, z1 }; spots: each piece's named spots (the stand, the dog's bed, ...)

import * as stand from "../furniture/stand.mjs";
import * as bookshelf from "../furniture/bookshelf.mjs";
import * as armchair from "../furniture/armchair.mjs";
import * as sideTable from "../furniture/side_table.mjs";
import * as rug from "../furniture/rug.mjs";
import * as ornamentBox from "../furniture/ornament_box.mjs";
import * as dogBed from "../furniture/dog_bed.mjs";

// Half a wall's thickness (house/slabs.mjs THICK), and a hair: what stands against a wall stands clear of it.
const WALL_HALF = 0.07;

export const KINDS = { stand, bookshelf, armchair, "side table": sideTable, rug, "ornament box": ornamentBox, "dog's bed": dogBed };

export function furnish({ x0, x1, z0, z1 }) {
  const pieces = [
    { kind: "stand", at: [x1 - 1.1, z1 - 1.1], heading: 0 },
    { kind: "bookshelf", at: [x0 + 1.1, z1 - WALL_HALF - bookshelf.SIZE.depth / 2], heading: Math.PI },
    // Angled out of the corner toward the tree (and so toward the room's south-east corner):
    // the cat on its seat in plain view, not behind an arm.
    { kind: "armchair", at: [x0 + 0.78, z1 - 1.08], heading: (143 * Math.PI) / 180 },
    { kind: "side table", at: [x0 + 0.33, z1 - 2.05], heading: 0 },
    { kind: "rug", at: [x0 + 2.0, z0 + 6.4], heading: 0 },
    { kind: "ornament box", at: [x0 + 2.7, z0 + 3.5], heading: 0.3 },
    { kind: "dog's bed", at: [x1 - 0.95, z1 - 4.4], heading: 0 },
  ].map((p) => ({ name: p.kind, ...p }));
  const spots = Object.assign({}, ...pieces.map((p) => KINDS[p.kind].spots?.(p) ?? {}));
  return { pieces, spots };
}
