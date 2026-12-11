# Directing without code: ideas

**Status: the owner's choices are made, and the first slice is built.**
The three words live on each shot in `CARD.shots`, beside its numbers,
and `tools/shotcheck.mjs` holds them to the technique list
(`CARD.techniques`). The beat sheet is generated from the script (`node
tools/beats.mjs`). Every visitor first gets a welcome
(`welcome.js`): "Just watch", or the director's password, which opens
director's mode (`director.js`), laid out side by side for a short
screen: pause, frame steps, the beats, the Comment panel, and Send, which
posts each note as JSON to the site's `/animation_feedback` with the
password. The guide is `docs/how-to-direct.md`. Not built yet:
pins on the slider, the curtain caption, quick tags, "My notes", and the
notes-to-work-list tool. The rest of this page is the ideas as first
proposed.

This card is made by directors who don't write code. They watch a cut,
give notes, and agents build the changes and review them. This page is
about making that a system: one a new director can pick up, and one that
carries over to the next animation.

The heart of it is the **daily**: the latest cut, watched by a director
who can stop on any frame and say what they think. When they stop, they
also get to see **behind the curtain**: which camera this is, what kind of
shot it is, and why it was chosen.

## Words used here

| word | meaning |
|---|---|
| daily | the latest published cut, watched to give notes |
| beat | one step of the story ("The doorway", "Magnetic"); `script.js` lists them |
| shot | one camera, from one cut to the next; `script.js` lists them too |
| hold | a moment slowed down or paused so it can sink in |
| movie second | the time the player's clock shows; what a director sees |
| story second | the time inside the story, holds left out; what the code uses |
| note | a director's comment, pinned to a frame |
| lane | one agent's job: a branch, a brief, a build |

## 1. Every shot says what it is

Today each shot in `CARD.shots` (in `script.js`) has a start, a name
("the netting, over his shoulder") and the camera's numbers. The numbers
are for the computer; the name mixes what we see with where the camera is.
A director needs three more things, in plain words:

| field | example |
|---|---|
| **camera**: where we're watching from | "from across the street, the neighbour's upstairs window" |
| **technique**: what kind of shot | establishing shot |
| **why**: one line of rationale | "shows the house, the drive and the truck before the struggle starts" |

**The standing camera rule (the director's note): prefer the wide.**
When several characters can share one wide frame, they do. Close-ups
only for a story detail (the ornament snap, the lever, the scissors).
Split screens only for omniscience (two rooms at once). A scene opens on
its wide and holds it; the cameras are a crew standing at real spots in
the one world (the neighbour's upstairs window, the living room's corner
by the arch), so a new wide reuses one of those spots before inventing
another. `docs/review-personas.md` holds the camera and story camera
personas to it.

A second example, from inside: camera "low, from the corner behind the
rug"; technique "two-shot"; why "the dog in front and the cat behind in
one frame, so we see the frame-up and who did it".

**The techniques come from a short fixed list**, so they mean the same
thing every time and a check can test them:

| technique | plain meaning |
|---|---|
| establishing shot | wide, opens a place: where are we? |
| wide shot | the whole action and its surroundings |
| medium shot | a character from about the waist up, or a group |
| close-up | a face, a hand, one thing, big |
| extreme close-up | a detail: an eye, a knot, an ornament |
| insert | a short close-up of a thing, cut into the action |
| reaction shot | someone responding to what just happened |
| two-shot | two characters in one frame |
| over the shoulder | past one character, at what they see |
| tracking shot | the camera moves with a character |
| pan | the camera turns to follow |
| push-in | the camera moves slowly closer, for emphasis |
| cutaway (doll's house) | the roof off, the house from above |
| split screen | two places side by side |
| box in a box | one place full frame, another in a small box |

A shot may have two (a close-up with a push-in). Some can be **worked out
from the numbers** rather than written: a shot with `camTo` is a push-in
or a pan; one with `panes` is a split screen or box in a box; `cutaway`
and `follow` say themselves. The rest (close-up or wide, the rationale)
need a person or an agent to write.

**Where it lives.** Two options:

- **In the shot itself** (lean): three more fields on each entry of
  `CARD.shots`, next to the numbers they describe. A change to the camera
  is a change to the same line, so whoever moves it sees the words.
  Split-screen panes get their own `camera`; the shot gets the technique
  and the why.
- **In a side file** keyed by shot name. Avoids touching lines other lanes
  are editing, but drifts: rename a shot and its words are orphaned.

**How it stays true.** A check (say `tools/shotcheck.mjs`, beside
`cutcheck.mjs`) fails when a shot lacks any of the three, uses a technique
not on the list, or has a why longer than one line. It can't tell whether
the words are *right*; that's the camera persona's job in every review
(`docs/review-personas.md`): compare the words with the map and the
frames. A later idea: the check also measures each camera (its height,
how wide its lens is) and flags plain contradictions, like "close-up" on a
lens that takes in the whole room.

## 2. The dailies player: director's mode

The published page, opened with `?director` at the end of its address,
plays as usual, with additions:

- **Comment** (a button, or the C key) pauses and opens a panel over the
  bottom of the picture.
- **Curtain** (the K key) toggles a caption line while it plays: the
  camera and technique of the shot on screen, so a director can watch the
  "making of" live.
- **Pins** on the slider: a mark at every cut, and a dot at every note
  already made. Click a dot to jump to it and read it.
- The arrow keys already step a tenth of a second; add a finer step (a
  thirtieth) for "this exact frame".

The comment panel, sketched:

```
+--------------------------------------------------------------------+
|  0:45.2   The penny drops (beat 6)                    [ close  x ]  |
|  "He looks at the netting on the lawn, at the stuck tree; ..."     |
|--------------------------------------------------------------------|
|  SHOT 19  the netting, over his shoulder      on screen 2.1 s      |
|  Camera     over his shoulder, from the east side of the lawn      |
|  Technique  over the shoulder, push-in                             |
|  Why        we see what he sees: the netting he threw away         |
|  Timing     slowed to 0.4 speed here, so the push-in is gentle     |
|--------------------------------------------------------------------|
|  Your note:                                                        |
|  [                                                              ]  |
|  [                                                              ]  |
|  ( Story ) ( Funny ) ( Camera ) ( Looks wrong ) ( Timing ) ( Love )|
|                                       [ Save note ]  [ My notes ]  |
+--------------------------------------------------------------------+
```

"Timing" is part of the curtain too: if the frame is inside a hold, the
panel says so ("held still for 1.2 s", "slowed to 0.4 speed"), and it says
how long the shot stays on screen, with a warning under 2 seconds. The
quick tags are optional; they help sort a pile of notes.

**My notes** lists the director's notes on this daily, newest first, each
with its time; click to jump. It also shows notes from earlier dailies
with what became of them ("done in the daily of Dec 14").

**Every note records where it was made**, enough to find the same moment
after the card is retimed: the movie second, the story second, the shot's
name, the beat, the daily (the commit it was built from; the publish
script already writes it in `PROVENANCE`), the director's name and the
text. As JSON, one line per note:

```
{"daily":"d6b9a5f","movie":45.2,"story":36.95,"shot":"the netting, over his shoulder",
 "beat":"The penny drops","tags":["Camera"],"by":"co-director",
 "text":"I lose track of him here; can we see his face?","when":"2026-12-12T20:14Z"}
```

Story seconds and shot names survive most retiming, so a note from an old
daily can still be placed on the new one.

## 3. Where the notes go

The notes must end up somewhere an agent can read them as a work list,
sorted by time and grouped by shot. And they must stay **private**: the
repository is public, and notes are personal. Notes are never committed to
this repository.

| option | how it works | good | bad |
|---|---|---|---|
| **A. In the browser, then sent** | notes are saved in the browser (localStorage); "Send my notes" copies them as text, or downloads a file, for the director to email or paste | nothing to build on a server; works on the public page today | per browser and per device; a step to send; a cleared browser loses unsent notes |
| **B. The owner's comment server** | the essay surface (github.com/showell/essay-surface) already stores comments as one JSON line each and has log-ins; it gains a "dailies" endpoint, like its book replies | notes land straight in a file the agents read; log-ins exist | the published page is on another site, so posting across sites needs care; a release of the server; the co-director needs an account |
| **B2. The daily served by that server** | the daily is a private copy of the card's files served by the essay surface, with director's mode always on | same site, so the log-in just works; the daily is private, the public page untouched | another place to publish to; still a server change |
| **C. claude.ai artifacts** | the daily published as an artifact, shared with the co-director; notes kept in the artifact's own data store or comments | hosting and sharing come free; agents have tools to read them | needs a claude.ai account; unclear whether notes can be pinned to a frame; needs a short trial first |
| **D. GitHub issues** | one issue per note | familiar to agents | the repository is public: rejected for privacy |

**Lean:** A first, writing notes in exactly the JSON-line shape above, so
moving to B2 later changes only where the lines are sent. B2 once a second
director is using it regularly. C is worth a 30-minute trial before B2 is
built, since it may make the server change unnecessary.

**From notes to a work list.** A small tool reads the notes (a file, or
the server's folder), places each on the current cut by its story second
and shot name, and prints a list grouped by shot, in movie order, with
the camera and technique beside each. That list is the body of the next
lane's brief.

## 4. The loop

```
   director watches the daily, leaves notes
                    |
                    v
   orchestrator gathers notes -> a work list -> one or more lane briefs
                    |
                    v
   build lane changes the card, renders its own frames, commits
                    |
                    v
   cold review by the personas: PUBLISH AS WIP or HOLD
                    |
           HOLD: back to the lane       PUBLISH: the next daily goes out
                    |
                    v
   director watches the next daily: are my notes done?
```

Who does what:

| who | does | doesn't |
|---|---|---|
| **director** | watches dailies, leaves notes, answers questions, says when a note is done | write code, read diffs |
| **orchestrating agent** | turns notes into briefs, asks the director when a note is unclear or two notes clash, runs the checks, publishes, says what changed in each daily | decide taste questions alone |
| **build lane** | makes the changes in one brief, keeps the shot words true, renders frames to check its work | review itself, publish |
| **reviewer personas** | watch the new cut cold, give verdicts and ranked findings | see the lane's reasoning first |

**Questions go back as notes too.** When the orchestrator needs a
decision ("bigger, or slower?"), it can leave a note pinned to that frame
for the director, so the conversation stays on the picture.

**Each daily comes with a short "what changed" list**: which notes were
done, which were not and why, and the review's verdict. The director
marks each note done or still open; an open one goes into the next round.

### How to direct (draft of a one-page guide for a new director)

1. Open the daily's link. It plays from the start; watch it through once
   without stopping, the way a first-time viewer would.
2. Watch again. Wherever something catches you, press **space** to pause.
   Use the **arrow keys** to step to the exact moment.
3. Press **C** (or Comment). The panel shows what you're looking at: the
   moment in the story, the camera, the kind of shot, and why it was
   chosen.
4. Write what you think, in your own words. Say what you feel, not how to
   fix it: "I don't get why he's angry here" is a perfect note. Tags are
   optional.
5. Good notes are about the story (does it read?), the funny (does it
   land?), the camera (can I see what matters?), and anything that looks
   wrong. "Love this" notes help too: they say what to keep.
6. When you're done, press **Send my notes** (or nothing, once notes go
   straight to the server).
7. The next daily comes with a list of what changed. Check your notes on
   it, and mark them done or not yet.

There are no wrong notes. You don't need to know the words in the
technique list; they're there to help you say what you mean, if you want
them.

## 5. A kit for the next animation

What this card has built that any cartoon of this kind could reuse, and
what belongs only to this card:

| piece | reuse as a kit | stays with this card |
|---|---|---|
| the world | the camera, the projection, the painter, rooms as data (`world.js`'s engine) | the street, the houses, the truck, these rooms |
| shots | the shot format (`pos`, `at`, `fov`, `camTo`, `panes`, `cutaway`, `follow`) and the three words | these shots |
| the beats | the beat table's format, the two clocks, holds and skips (`CARD.clockAt`, `movieAt`) | these beats and holds |
| the player | play, scrub, the beat strip, the cut and its card, director's mode | the title, the "to be continued" text |
| characters | motion helpers (`motion.js`), skeletons that pose and blend | the robot, the tree, the dog, the cat, their gags |
| the tools | `frames`, `sheet`, `cutcheck`, `shotcheck`, the notes work list; `pops` once it asks each scene for its figures instead of knowing scene 1's | per-scene probes |
| the process | `docs/review-personas.md`, this page, the "how to direct" guide | the card's own round notes in `docs/porting.md` |

**Lean:** don't extract yet. Mark the kit's pieces in this repository now
(separate files with no card names in them), and lift them into their own
repository when the next animation starts; by the third one the kit's
shape will be clear. The Thanksgiving card (in the roc-apps repository)
was written in Roc, so it shares ideas with this kit, not code.

## 6. A first slice (one lane, about 90 minutes)

**Build:**

1. **The three words on every shot** in `CARD.shots`, the technique list,
   and `tools/shotcheck.mjs` failing on a missing or unknown one. An
   agent drafts the words from the frames and the map; the director
   corrects them in the first daily.
2. **Director's mode, local only:** `?director`, the Comment button and C
   key, the panel as sketched (time, beat, shot, camera, technique, why,
   timing), a note box, notes saved in the browser, **My notes**, and
   **Send my notes** (copy as JSON lines, or download).
3. **The how-to-direct guide** above, as its own page linked from the
   player in director's mode.

**Leave for later:** the comment server (B or B2) and the artifacts
trial; pins on the slider; the curtain caption while playing; the finer
frame step; the work-list tool; carrying old notes across a retiming;
measuring cameras against their words; the kit.

**When:** the three words touch every shot line in `script.js`, which the
lanes on the interior shots and scene 1 are editing now. The slice goes
best right after those lanes merge, or the words go in a side file for
one round and move into the shots after.

## Choices for the owner

1. **Where the shot words live:** in each shot (lean) or a side file.
2. **Written or worked out:** all written by hand with a check (lean),
   or as much as possible worked out from the numbers.
3. **Where notes go first:** the browser with a send button (lean), the
   comment server, or artifacts.
4. **Where dailies are watched:** the public page with `?director` (lean,
   for now) or a private copy behind a log-in.
5. **The kit:** keep it in this repository until the next animation
   (lean), or extract now.
