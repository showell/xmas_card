// The card's closed inventory (machines.md section 1; roles.md, set and
// props 3; characters.md). Every object on screen is one of these, and
// nothing else appears. Built by v3/world's buildInventory.
//
// Rooms are fixtures too (the street, the driveway, the lawn, the hall, the
// living room, the kitchen). machines.md lists "the street and the lawn" as
// one fixture; the world gives each actor's place state one room, and the
// robot's cab, the lawn and the street are three places of his, so they are
// three rooms here (floorplan.mjs says why).
//
// Set dressing that never touches the story (the snow, the house front and
// its string of lights, the rugs, the garage, the neighbours' houses) is the
// drawing's, as steam and lettering are: no object stands there, so it is
// no fixture. The rug he shuffles on is the living room's floor.

export const ACTORS = ["robot", "wife", "dog", "cat"];

// The twelve ornaments in roster order (machines.md 6.4): the first eight
// are the first pass, the pink one fourth, the drifter eighth; the last four
// go low.
export const ORNAMENTS = ["gold", "silver", "white", "pink", "green", "red", "purple", "blue", "orange", "teal", "bronze", "cream"].map((c) => `${c} ornament`);

export const ROOMS = ["street", "driveway", "lawn", "hall", "living room", "kitchen"];

export function inventory() {
  return {
    actors: [...ACTORS],
    fixtures: [
      ...ROOMS,
      "front window sill",     // the cat's first place (C1)
      "armchair",              // a real distance from the tree (C-who)
      "bookshelf",             // where the books start (R3)
      "tree stand",            // she set it up before the card starts (R3); 0.4 m high
      "counter",               // with its end, where the pets' food waits (W2)
      "oven",                  // an enclosure: its door is a prop (4.11)
      "fridge",                // an enclosure: its door is a prop (4.12)
      "bone jar",              // on the counter; it never moves (4.14)
    ],
    props: [
      "truck", "tree", "bag", "rope", "scissors",
      "front door", "oven door", "fridge door",
      "ornament box", "side table", "medium book", "smaller book", "star",
      ...ORNAMENTS,
      "mitts", "turkey", "cat's food", "bone", "pine needle",
    ],
    furniture: ["armchair", "bookshelf", "tree stand", "side table"],
    actorsStrongEnoughForFurniture: ["robot"],
    // Hands are finite; the dog's only means is his mouth, which holds one
    // small prop, and his cap is the fetch and the set-down (D5).
    means: {
      robot: { hands: 2, foot: true },
      wife: { hands: 2, foot: true },
      cat: { paw: true },
      dog: { mouth: { holdsUpToMetres: 0.12 } },
    },
    propMovesAtMost: { dog: 2 },
  };
}
