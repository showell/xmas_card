// The card's scenes, by the name each gives itself (its `name`, a short
// slug): the name the player takes (play.html?scene=...), the tools take,
// and the editor's cut lists (crew/editor.mjs). Each is a call sheet the
// sim runs (world/sim.mjs). Its `draw`, if it has one, draws its frames
// (indoors: draw/indoors.mjs); else draw/draw.mjs's.
//
//   SCENES   name -> scene module

import * as truckArrival from "./truck_arrival.mjs";
import * as enteringHouse from "./entering_house.mjs";
import * as decorating from "./decorating.mjs";
import * as kitchen from "./kitchen.mjs";
import * as toTheKitchen from "./to_the_kitchen.mjs";
import * as theOven from "./the_oven.mjs";
import * as mischief from "./mischief.mjs";
import * as emergency from "./emergency.mjs";

export const SCENES = Object.fromEntries([truckArrival, enteringHouse, decorating, kitchen, toTheKitchen, theOven, mischief, emergency].map((s) => [s.name, s]));
