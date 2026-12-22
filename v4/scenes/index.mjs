// The card's scenes, by the name the player takes (play.html?scene=...):
// each a call sheet the sim runs (world/sim.mjs). Its `draw`, if it has
// one, draws its frames (indoors: draw/indoors.mjs); else draw/draw.mjs's.
//
//   SCENES   name -> scene module

import * as arrival from "./arrival.mjs";
import * as bringIn from "./bring_in.mjs";

export const SCENES = { "1a": arrival, "2": bringIn };
