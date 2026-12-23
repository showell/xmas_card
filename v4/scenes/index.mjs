// The card's scenes, by the name each gives itself (its `name`, a short
// slug): the name the player takes (play.html?scene=...), the tools take,
// and the editor's cut lists (crew/editor.mjs). Each is a call sheet the
// sim runs (world/sim.mjs). Its `draw`, if it has one, draws its frames
// (indoors: draw/indoors.mjs); else draw/draw.mjs's.
//
//   SCENES   name -> scene module

import * as arrival from "./arrival.mjs";
import * as bringIn from "./bring_in.mjs";

export const SCENES = Object.fromEntries([arrival, bringIn].map((s) => [s.name, s]));
