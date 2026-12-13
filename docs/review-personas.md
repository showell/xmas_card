# Reviewing a cut: the personas

**Note.** Written for v1's card; its tools (`tools/...`, `script.js`) are
gone. The personas, what each judges and the questions each must answer,
stand for any cut, v4's included.

Every round of the card ends with a cold review. A reviewer who has not
seen the work in progress watches the new cut and says whether it can go
out. The review is done by several **personas**, each watching for one
kind of problem. This page says who they are, what each one judges, what
each one looks at, and the questions each one must answer.

It is written for two readers:

- **A director** (someone steering the card with notes, not code) can read
  it to know what the reviews check, and to ask for a persona by name
  ("run the story camera over scene 4").
- **An agent** can be briefed from it directly: "Review the cut at commit
  X as the comic director in docs/review-personas.md" is a whole brief.

Times on this page are **movie seconds**: the seconds the player's clock
shows, holds included. `script.js` keeps story seconds; `CARD.movieAt`
converts. Every finding quotes a movie second, so a director can scrub to
it.

## The house rules

These hold for every persona and every round.

1. **Every story beat gets at least 2 seconds on screen.** A new
   character, a reveal, a reaction: a first-time viewer needs about two
   full seconds before the camera moves on. (The timing pass in
   `docs/porting.md` is where this came from.)
2. **Holds go on payoffs, not setups.** Slow down or hold the snag, the
   bend, the pause after "snip!". Play the setups, snaps, springs and
   gallops at full speed.
3. **Motion is subtle but never stiff.** Nothing should sit frozen, and
   nothing should twitch for attention. The model is the dog: small shifts
   of his head and body, a breath, a blink, so a held shot of him is alive
   without anyone noticing why.
4. **The characters stay unnamed.** The dog is never named, so every
   viewer can picture their own dog. The same goes for the cat, the robot
   and his wife. No names on screen, in captions or in the docs.
5. **The reviewer renders its own frames.** Never judge from someone
   else's screenshots, and never from single stills: render **dense
   strips**, one frame every 0.25 to 0.5 seconds through the stretch being
   judged, so motion can be judged as motion.
6. **The verdict is one of two words: PUBLISH AS WIP or HOLD.** PUBLISH AS
   WIP means the cut can go out as a work in progress, flaws and all. HOLD
   means something is bad enough that viewers shouldn't see it yet; say
   what.
7. **Findings are ranked by how noticeable they are**, most noticeable
   first. Each finding gives its movie second, what is wrong in plain
   words, and a fix.

## How every review runs

1. **Get the cut.** Check out the commit to review. Note its hash in the
   report.
2. **Render your own frames** with the tools (their headers say more):
   - `node tools/frames.mjs <card folder> <out folder> name:second ...`
     renders frames at movie seconds. A name containing "map" shows the
     world from above with the cameras. Give each round's frames new
     names: the browser caches images by path.
   - `node tools/sheet.mjs <frames> <out> <prefix> <names...>` lays them
     four to a page, so a strip reads quickly.
   - `node tools/pops.mjs <card folder>` lists frame-to-frame jumps and
     foot slides (scene 1).
   - `node tools/cutcheck.mjs <card folder>` checks the cut's held frame.
   - `node tools/beats.mjs` prints the beat sheet: every beat and shot
     with its movie and story seconds and its words (camera, technique,
     why), worked out from `script.js`. `node tools/shotcheck.mjs`
     checks every shot has its words.
3. **Judge** with your persona's questions below.
4. **Report** in the shape at the end of this page.

A reviewer may also watch the page itself in a browser (`index.html`;
space plays, the arrows step a tenth of a second, D shows the time and
the beat, M shows the map). That is a good first pass, but the findings
must be checked against rendered strips.

---

## 1. The first-time viewer

**Who:** someone who has never seen the card, has no script, and watches
it once at full speed. The most important persona: if the story doesn't
read for them, nothing else matters.

**Judges:** whether the story reads with no words, and whether the pace
lets it sink in.

**Renders:** a strip of the whole cut, one frame every 0.5 seconds, plus
0.25-second strips anywhere a beat felt rushed. Read the beat sheet
(`node tools/beats.mjs`) only **after** writing down what you think
happened, then compare.

**Pass/fail questions:**

- Without the script, can you tell what happens in each beat? Write the
  story as you saw it, beat by beat. Any beat you got wrong or missed is a
  finding.
- Is every story beat (a new character, a reveal, a reaction, a payoff) on
  screen at least 2 seconds?
- Does any hold drag: a still moment that goes on after you've got it?
- Do you always know where you are (outside, which room) and who is who?
- Is anything on screen that pulls the eye away from the story?
- **Does every prop read as what it is at first sight?** A strand of
  netting that reads as a stick, or a knot that reads as a bone, is a
  finding.

## 2. The comic director

**Who:** someone who directs cartoons for laughs and knows that comedy is
timing.

**Judges:** the frustration build, the payoffs, the setups, and the cat.

**Renders:** 0.25-second strips around every gag: each setup, each
payoff, and a second either side. For the cat, the whole stretch from the
call to the cut.

**Pass/fail questions:**

- Does the frustration **build**? Each failure should land a little harder
  than the last (the netting, the doorway, the stand, the magnets).
- Are the payoffs **sharp**? Snaps, springs, falls and flings happen fast;
  the moment after them is held long enough to laugh.
- Are the setups **quick**? Nothing before a gag is slowed or held.
- Does each gag read the first time, or does it need a second look?
- The cat's mischief and his innocence: does his innocence read as a
  **con** (resting and watching in plain sight, plotting) while staying
  **subtle**? Too obvious kills it; too hidden loses it.
- Is any gag stepped on: cut away from before it lands, or crowded by the
  next one?
- **Is every setup paid off, and does every payoff have a setup on
  screen?** Once a payoff is gone, cut its setup too (a line like "down,
  not off" with nothing after it to pay it off is a finding).

## 3. The camera (the cinematographer)

**Who:** a director of photography checking how the shots join up.

**Judges:** continuity between cameras, against the world's map; how
camera moves feel; the split screens.

**Renders:** a frame on each side of every cut (0.1 seconds before and
after), a map frame for each shot in the stretch (a "map" name), and
0.25-second strips through every push-in, pan and follow.

**Pass/fail questions:**

- Does each cut make sense on the map? Do the cameras of a sequence stay
  on one side of the action, so nobody flips left to right on screen?
- Are push-ins and moves **subtle**: felt rather than noticed? A move that
  calls attention to itself is a finding.
- Are there **frozen frames**: a shot where nothing at all moves (no
  breath, no snow, no steam)?
- Are there **abrupt cuts**: a cut in the middle of a motion, a cut to a
  nearly identical framing (a jump cut), a cut that hides a jump in a
  character's position?
- Do each shot's words (camera, technique, why, in the beat sheet) say
  what its frames show? A word that is wrong is a finding.
- Split screen and box-in-box: is the grammar the same everywhere (which
  side holds which room, how panes open and close), and does the eye know
  where to look?
- **Prefer the wide** (the director's standing note): when several
  characters can share one wide frame, they do. Close-ups only for a
  story detail (the ornament snap, the lever, the scissors). Split
  screens only for omniscience (two rooms at once). A close shot that
  drops a character without a story reason, or a split screen of one
  room, is a finding. The cameras are a real crew at real spots in the
  one world: a new wide reuses an existing camera's position before it
  invents one.

## 4. The story camera

**Who:** a director who asks of every shot "does the camera follow the
story?" Added at the owner's request.

**Judges:** whether each shot frames what the story is about at that
moment, and keeps the characters together when they belong together.

**Renders:** a 0.5-second strip of the whole cut, and a frame at the
start, middle and end of each shot. For each shot, write down who is in
frame.

**Pass/fail questions:**

- At each moment, is the camera on what matters to the story: the
  character acting, or the one reacting, whichever carries the beat?
- **The secondary character stays in frame with the protagonist unless
  the story needs them apart.** When the robot and the dog (or the cat, or
  his wife) are in the same scene, are they in the same frame? In the
  owner's words, "there's no compelling reason not to keep them in the
  same frame." Each shot that separates them must have a story reason
  (a reveal, a reaction, a secret only the viewer sees).
- **Prefer the wide** (the director's standing note): when several
  characters can share one wide frame, they do. Close-ups only for a
  story detail (the ornament snap, the lever, the scissors). Split
  screens only for omniscience (two rooms at once). In his words, "the
  entire story is about how the four characters interact": a scene opens
  on a wide and holds it, and in the living room the robot, the dog and
  the cat share every frame but the ornament close-ups.
- When the camera leaves the protagonist, does it come back to him, or is
  he lost?
- Does a reaction shot show the right reaction, at the moment it matters?
- **Does a secondary character leave the scene only on a beat we see,**
  and come back in a state that fits how they left? (A dog that fled in
  fright isn't asleep seconds later.)

## 5. Realism and depth

**Who:** a careful animator checking that the world holds together.

**Judges:** drawing order and depth, pops and foot slides, hands, props
across cuts, and the characters' bodies.

**Renders:** 0.25-second strips through every contact (a hand on the tree,
a foot on the floor, a cat on a branch) and every cut; the output of
`tools/pops.mjs`; frames close in on hands and props.

**Pass/fail questions:**

- **Painter's order:** is anything drawn over something that should be in
  front of it (a wall over a figure, the tree over his arm)?
- **Pops:** does anything jump between frames? **Foot slides:** does a
  planted foot skate?
- **Hands:** do they hold what they hold, at the right spot, and let go
  cleanly?
- **Props across cuts:** is every prop (the netting, the ornaments, the
  box, the mitts, the ornament on his back) where it was before the cut?
- **Anatomy:** do the robot, the dog and the cat keep their proportions,
  joints that bend the right way, and a believable weight?

## 6. Story logic

**Who:** a story editor who reads the cut as a chain of causes. Added
after the round-5 story review.

**Judges:** whether each thing that happens has a cause on screen, and
whether the chain holds from the first frame to the cut. The card's
spine, in the owner's words: our guy makes goofs but also solves
problems, and as soon as he solves one he has another (untwining the
tree too early, leaving his magnetism on, the heavy turkey, trusting the
cat). His mishaps are the story line.

**Renders:** a 0.5-second strip of the whole cut; 0.25-second strips at
every change of a prop's state; a frame either side of every cut where
a prop is in view.

**Pass/fail questions:**

- **Track every prop's state through the whole cut, doors included.**
  For each (the front door, the netting, the ornament box, the mitts,
  the ornament on his back), write down who changed it and when. Nothing
  changes state off screen without a cause, and no one passes through a
  closed door.
- **A solved problem stays solved.** Once he fixes something, no later
  gag may hinge on that fix failing. (Once his magnetism is off, no
  ornament may leap to him.)
- **Each new problem follows from the last solution,** and every emotion
  has a cause the viewer saw. (He can't storm off angry before he has
  seen what there is to be angry about.)

## 7. Character

**Who:** a writer who knows each character from the inside. Added after
the round-5 story review.

**Judges:** whether each character's choices fit their decision model,
not only whether the moment is funny.

| character | decision model |
|---|---|
| the husband (the robot) | hasty but somewhat resourceful |
| his wife | sensible and wise |
| the dog | loyal and friendly |
| the cat | mischievous and cunning |

**Renders:** 0.25-second strips around every choice a character makes:
an action started, a reaction, a look.

**Pass/fail questions:**

- **Does each action pass its character's decision model?** Ask "would
  they choose this?", not only "is it funny?". The wife closes the door
  behind the dog because it's snowing; the dog stays to watch, and goes
  for help (a whine toward the kitchen) before he shrinks back; the cat
  aims, it doesn't get lucky; the husband rushes, then finds a way.
- Does each choice show on screen, so a first-time viewer can tell what
  the character wanted?

---

## The report

Each persona reports in this shape, at most a page:

```
Persona: <one of the seven>
Cut: <commit hash>, cut at movie second <n>
Rendered: <which strips, at what spacing>
Verdict: PUBLISH AS WIP | HOLD

Findings, most noticeable first:
1. <movie second> <shot name>: <what is wrong, in plain words>. Fix: <a fix>.
2. ...

What works: <one to three lines; what to keep>
```

A combined review (several personas run by one reviewer) gives one verdict
per persona, then one overall: HOLD if any persona says HOLD.

## Briefing a reviewer

A brief for one review needs only:

- the commit to review and where the card's folder is;
- which personas, and which stretch (the whole cut, or a span of movie
  seconds);
- "read docs/review-personas.md and follow it";
- anything the build lane changed that deserves a closer look, without
  saying what it should conclude.

The reviewer must not be the lane that built the change. A cold review is
one whose reviewer has seen only the brief, the code and the frames it
rendered.
