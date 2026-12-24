# Scene truck-arrival as a template: everything that goes into a scene

*Start here to make a new scene. Written 12-21, after the refactor into tiny modules and the switch to the cover order; revised 12-23, after scene entering-house (the tree comes in, the first indoor scene) and a pass back over truck-arrival: the camera raised for the establishing shot, the close-in timed by the head's own pace, the house widened, the room seen through its window. Scene truck-arrival, the arrival, is about 24 seconds of film: the truck pulls in, the dog darts out, the tree comes off the truck and goes down halfway across the lawn. It took more thought per second than anything else in the card will, because almost everything in it was being decided for the first time. This essay tries to pull out what we decided, why, and what the next scenes can simply inherit.*

## The one idea under everything

The card isn't animated; it's simulated. There are no keyframes and no timeline. A scene is a world (a lot, a house, a truck, a tree, four actors and a cameraman) plus a call sheet: what the director told each actor before the camera rolled. Then the world runs, one frame at a time, a thirtieth of a second each. Each actor perceives, chooses and moves, and the scene takes whatever length it naturally takes. The card shoots each frame as it plays it, and keeps them all.

That one idea is why the scene can be refactored, tested and reasoned about at all. Nothing in it says "at 14.4 seconds the tree is off the truck." The tree comes off when the husband's routine gets it off. The dog stands up when his own physics says a dog would. The camera stops easing in when it reaches its mark. Times are outcomes, never inputs. When you changed the husband to go 40% quicker, nobody re-timed anything: every later cue moved with him, because each was waiting on an event, not a clock.

Every frame has the same six steps (`world/sim.mjs`, and since 12-21 each step is its own small module):

```dot
digraph frame {
  rankdir=TB; node [shape=box, fontsize=11, width=3.6, height=0.3];
  a [label="1. free objects move (the door swings)"];
  b [label="2. carried things wait"];
  c [label="3. actors perceive (perceive.mjs)"];
  d [label="4. actors choose (directions.mjs)"];
  e [label="5. actors move (apply.mjs); camera works"];
  f [label="6. carried things follow (carry.mjs)"];
  a -> b -> c -> d -> e -> f;
}
```

The order matters more than it looks. What an actor does in one frame, the others see in the next: a sound made at frame *n* is heard at *n + 1*. That one-frame lag is what makes reactions honest. The wife can't open the door in the same frame the engine cuts; she hears it, and then she flicks the door. The dog always chooses last, so he reacts to everyone. These rules are small, and they're the reason the scene feels caused rather than choreographed.

## Layer one: a world with real geometry

Before any acting, the world has to be a place. In scene truck-arrival that meant a lot of unglamorous decisions, each one forced by the story.

**Size things to the story first.** The tree is taller than the front door and shorter than the ceiling, because later it has to go through one and stand under the other. The husband is big, about 2.1 m to his antenna's tip (his head about 1.8 m; Steve kept him as drawn). The walk from the parked truck to the doorstep is about 7 m, because that walk has to fit in one wide frame. Each of these is a test in `tests/story.test.mjs`. None of them is a matter of taste once the story is fixed.

**The outside matches the inside.** The front of the house is drawn from the same plan as the rooms, so a door seen from the street is the door the wife walks through. The lot (`world/plan.mjs`) places the house, the yard and the truck's parking, and names the spots the story uses: the dog's mark, the halfway spot where the tree goes down. Since 12-23 the living room seen through truck-arrival's window is the room scene entering-house is shot in, its rug and furniture drawn by the same modules: you can see the rug past the cat, and the whole thing reads as more real for it. Because one plan feeds both views, widening the living room for scene entering-house rippled into truck-arrival's house and lot by itself.

**Sizes come from facts, and a wrong size breeds more.** The living room started 4.1 m wide, fitted to truck-arrival's view through the window, with no decision of yours behind it. It made scene entering-house a corridor: the cat's chair and the husband's work fought over a metre of floor, the dog's bed went far from the stand, a bookcase stood where a window belonged. Each was patched, and each patch made the next harder. *"Every mistake leads to an even bigger mistake."* Earlier versions had 6 to 7 m; at 6 m everything fit. When a set keeps needing patches, find where its first number came from. The same goes for set dressing: the living room's shade comes down to clear the cat by a smidge (*"The shade basically needs to clear the max height of the cat by just a smidge"*), so it's derived from the cat's height (`actors/cat/size.mjs`), with a test holding that height to his hull.

**The world is solid.** Every frame, the sim checks every object outdoors against every other by convex hulls (`world/solids.mjs`), and stops the scene, naming both pieces, if anything passes into anything. Only two exemptions are written down: the truck's own parts touching each other, and a body getting out of the cab, which is genuinely inside it for a second.

The rule that came out of this, and that the next scenes must keep, is **one geometry for everything**. The hull the sim uses to keep the world solid is the hull the painter uses to decide who covers whom, and both come from the very points the art is drawn from. The switch to the cover order (12-21) showed why this matters. For days the scene had simulated the lifted truck you chose (bed floor at 0.8 m) while the old painter quietly drew the standard one (0.65 m), because the truck's figure never asked the truck what size it was. Nobody noticed: the tree and his hands were 15 cm above the drawn floor, and the frames looked fine at a glance. A second copy of a fact is exactly where drift hides. The cover order reads the truck's real size, so the drift is gone.

**Fail fast, never nudge.** This is the paradigm under the geometry (`docs/depth-order.md`): when the world breaks an algorithm's assumptions, the frame stops with an error that names what broke. It is never patched by moving a number. The 12-21 refactor gave two clean examples. The drive-in's truck parts formed a cycle in the cover order. The fix wasn't to break the cycle by hand. It was to notice that `covers()` only weighed one plane between two touching boxes, when two such boxes, seen along the seam where they meet, cover each other in neither direction. The geometry was right; one function wasn't asking it enough. And when the husband steps out of the cab he is inside its box, where geometry has nothing to say. So that case gets a stated rule, exactly like a joint between two limbs: the side the camera sees the door from decides.

## Layer two: the premise and the call sheet

A scene's premise is small, and it's worth stating in a sentence before any code: *he brings the tree home; the household reacts; he gets it off the truck and partway to the house, and it's heavier than he thought.* Everything else in the call sheet (`scenes/truck_arrival.mjs`) serves that sentence.

The call sheet is written the way a director talks. For each actor it lists directions in order, each one a task, perhaps waiting on a cue:

- **Husband:** drive in and park; get out; pull the tree off the bed, take it by the butt, drag it toward the front door; the moment all of it is on the lawn, drop it and take a break.
- **Wife:** when the engine cuts, flick the door open just far enough; when the dog darts, step out behind him, lean out for a look, step back in and shut the door against the cold.
- **Dog:** the instant there's room, dart out on the slant to a spot by the driveway, lie down and watch your owner; when the tree is off the truck, stand to attention.
- **Cat:** watch him from the sill; when the dog is out the door, notice the dog and jump down.

**Cues are sounds, events, or the world's real geometry, never times.** "The truck stops" is a sound, loud enough to be heard indoors. "The dog darts" is an event everyone can see. "There's room to go" is the door's real angle against the dog's real width. Cue builders are their own module (`world/cues.mjs`), because every scene will need `heard(...)` and `saw(...)`.

**Retakes say what must already be true when an event happens.** When the tree is off the truck, the dog must already be lying on his mark, and she must already have shut the door. If not, the director calls "Cut! Re-take!", and the sim stops with the event, the time and the expectation. This is the right home for story constraints that are *causal* but not *cues*. A retake states what the story needs, never a coincidence. The early mistake worth remembering: a call-sheet rule said the dog must be on all fours when the tree goes down. Your correction: *"the only rule that I ever made was that the dog was supposed to follow the owner with eyes in a natural way. This should have always been independent physics."* A retake that pins down an actor's nature, rather than the story's need, is a bug in the call sheet.

**Continuity closes the scene.** `truck_arrival_continuity.mjs` says where everything is at "action" and where it is at "cut". The next scene starts from the cut, exactly, as a set does between takes.

## Layer three: actors with decision models

This is the layer the rest of the film lives in, and scene truck-arrival established its shape. An actor module exports the same few things (the README's actor table):

```dot
digraph actor {
  rankdir=TB; node [shape=box, fontsize=11, width=2.2, height=0.3];
  v [label="view: what he perceives"];
  q [label="a direction, cued?"];
  t [label="its task chooses"];
  s [label="standing orders"];
  d [label="a decision: plain data"];
  m [label="the sim applies it"];
  v -> q; q -> t [label="yes"]; q -> s [label="no"]; t -> d; s -> d; d -> m;
}
```

The split between **directions** and **nature** is the most important design choice in the whole card. A direction is what the director asked for: a spot, a cue, an end condition. Nature is everything else: how the dog trots, lies down, turns on his feet, rises onto his front paws and shuffles when his owner gets far round, and stands up when he senses he'll have to follow. You put it as "every actor gets marks and cues, the pets too; the rest is his nature." The dog's direction says *lie on this spot*. How he gets there and what his body does while he watches is just the dog being a dog, and it lives in `actors/dog/`, one behaviour per module.

Each of the four actors ended up with a different kind of decision model, and that variety is itself a template:

- **The dog is reactive physics with one invariant.** *"It can't look away from the owner!!!!! That is the number one invariant."* His gaze is his own; his body turns to keep it within his neck's reach; and the sim throws if it ever couldn't. Everything else about him (when he props up, steps round, stands) falls out of lazy thresholds and a prediction of where his owner is headed. Since 12-21 it works in any scene: a test runs him with nothing but a walking owner on the lawn, no truck, no tree, no door.
- **The wife is practised habit.** She has let the dog out a thousand times, so she flicks the door ten degrees and lets it coast exactly far enough. The angle comes from the geometry: room for the dog, her way out clear, her hand able to reach the outer knob. Habits are cheap to write and read beautifully, because efficiency is what makes a practised move look practised.
- **The husband is a planned athlete.** His routine for the tree (`husband/tree_routine.mjs`) is planned whole: footprints first, rounded to whole steps; a few key poses solved by trig; everything between them lerped; the drag simulated from his hand. *"Humans do basic spatial planning."* He plays the plan as his directions, at the director's pace (`quick`), with only his head his own: the glances at the dog and the sidewalk that let us see his face.
- **The cat is a simple state machine.** Watch, notice, leap. He twists in the air but never spins on the sill.

Then there's the operator, who is an actor too (`crew/operator.mjs`): he perceives the set, follows cues, and says where he wants his frame, while the tripod's head eases toward it. His one hard rule is yours: he never takes her out of frame before she has shut the door. Treating the camera as a character with motives (keep him and the dog in, keep the cat till he's down off the sill, leave the door out once it's shut) is what made the scene feel filmed rather than rendered.

**Establish from high, then close in on the action.** An establishing shot reads better with the camera up: truck-arrival's tripod went from 5.6 m to 6.72 m, a fifth higher, more of the lot seen from above and less of the room to draw behind the cat. Once the setting is established, the camera closes in on the action fairly quickly, but not too quickly. *"We don't want the cameraman to change focus too quickly, because that's jarring. We don't want the cameraman to change too sluggishly either."* That pace is the tripod head's: every move eases in and out within its limits (`tripod.mjs` LIMITS: the zoom at most 11 degrees a second, 9 a second each second), so a move's length is exact arithmetic, not a guess. From the wide (48 degrees) to the cat's frame (about 25) the zoom is a trapezoid: 1.22 s speeding up, 0.55 s at full rate, 1.22 s slowing, 2.99 s in all. So the close-in is cued by the story at least that long before it has to be settled: it starts as the truck turns in (its middle over the kerb, 2.17 s) and has settled before the cat notices the dog (5.63 s). Two things made that arithmetic true:

- **One easing, not two.** The operator had also eased his own target edge on a one-second curve, so the head chased a creeping target and the close-in was both late and sluggish. For a move the story times, he takes his mark at once (`ease: 0`) and the head's trapezoid is the whole move.
- **Judged through the lens.** He used to place the frame's edge as a heading but judge it through the lens; a camera tilted down makes those two part away from the frame's middle row. Raising the camera tipped a 2 px error into a take that never ended. Now he fits his whole frame through the lens (`crew/operator/fit.mjs`: the projection's own picture plane), so changing the camera's height is a number again.

Indoors (scene entering-house) the same operator does the same thing with a different call sheet: one tripod, no cut, keeping him whole in frame, panning and zooming as he goes, and keeping each pet from the moment the pet is in his frame (*"always keep our guy in frame as well as the pets (once in scene)"*). His cues are events too: wide, with the wife in it, until she pushes the door, then tightening, *"eager to then get back to the real action."*

**One operator, one behaviour (Steve 12-23: *"Each camera starts with a particular angle and focus, and then it should have general behavior (e.g. keep dog and owner in frame) along with some cues (e.g. after cat jumps off sill, take cat out of frame)"*).** A new scene's camera is three things, all in its own files:

- **The start:** its set-up in its marks, `CAMERA()` (`crew/tripod.mjs setUp`: where the tripod stands, what it aims at, its lens, how quick its head is), handed to the operator by the continuity (`operator.start(camera)`).
- **The behaviour:** every direction is `frames` (`crew/operator/frames.mjs`), saying what, not how: `keep` (held whole in frame), `also` (held from the moment each is in his frame on his side of the walls, and then while there: the pets), `leave` (held out of frame), `upTo` (held out, the frame reaching to just short of it: *"leave the door out, and only just"*), `fov` (the tightest lens he'll take), `follows` (with something framed up to, how much of the kept things' way the far edge follows: at a half, a man walks into the middle of the frame), `ease` (how unhurried; 0, the head's own pace). Subjects are names (actors, "tree", a spot) or marks the scene defines (`{ name, pts }`, `pts` a list or a function of the world for one that moves: truck-arrival's door, trim and all). Between directions he holds the frame he last wanted. A direction that can't be shot (what he keeps won't fit in his widest lens, or can't be kept without showing what he leaves out) stops the take with an error naming it: fail fast, never nudge. His style, the margins and where the feet go, is the scene's: `crew.operator.style` (`STYLE` across the street: the feet a fifth of the way up).
- **The cues:** each direction's `cue` and `until`, events as for any actor ("the dog is out the door", "the cat lands", "she pushes the door"). A scene's cut can wait on `framed`: everything kept in the picture, everything left out of it.

So writing the next scene's camera is writing a few lines of call sheet, as the actors' are.

**Conflicts and puzzles come from decision models meeting.** Scene truck-arrival already had several, and solving them was most of the work:

- The dog's mark had to leave his owner room to work, but stay close enough to watch.
- The drag's line had to pass close behind the truck, so it wouldn't run over the lying dog.
- The door had to open far enough for the dog, but not so far that she couldn't reach it again.
- The camera wanted both the husband and the dog in frame as they drifted apart.

None of these was scripted as a conflict. Each surfaced as a test failure, a retake or an ugly frame, and the fix was always to give one actor a better reason, not to move a number until the failure went away.

## Layer four: physics that is good enough, and honest

*"Don't overthink the physics; give him coordination."* Scene truck-arrival settled how much physics a cartoon card needs: approximate, but never impossible. Bodies have limits (acceleration, turn rate, neck reach). A position moves only by the last frame's velocity, so nothing teleports. A planted paw never slides. A door coasts against friction to a definite rest. The tree tips over the tailgate as a rod on a pivot, and drops on its tip as a rod falling under gravity. Hands are where the thing held is, by construction: the tree is placed from his hand, and his hand from the tree, so the two can't disagree.

Where the physics fights the comedy, change the move, not the physics: *"Let's have him drag the tree instead."* The cradle was beautiful in theory and awful in frames; the drag is funny and true. *"Robots may bend human physics, a little"*: a forearm that extends is better than a contortion.

**Pace is the director's.** *"We want the story to move."* The `quick` liberty scales his speeds and the squares of his accelerations, so a move keeps its shape and just takes less time. But the tree tipping on its own goes at its physics' pace, because nobody can hurry gravity.

## Layer five: the picture

Drawing reads plain numbers from a stored frame and nothing else, so the picture can never cheat the world. Outdoors, what's seen is painted in groups (the husband with his truck and his tree, the dog, the wife), and within the husband's group every limb, every truck panel and the tree is ordered by the planes between their hulls. *"Certain things are really the same problem"*: a bed side standing on the bed floor is the same problem as a hedge standing on the ground.

Two smaller rules from the picture layer matter for every scene. **The art refuses what it can't show truly**: a pose the robot can't draw throws, rather than being approximated. And **look at consecutive frames wherever something moves**: a contact sheet at one frame a second hides a snap between two frames, and several of scene truck-arrival's bugs were exactly such snaps.

## Layer six: tests and the oracle

Tests are invariants, never fingerprints. Every bound in them traces to a director's word or a stated reason: the dog's gaze stays on his owner, she isn't taken out of frame before the door shuts, every frame paints in the cover order. (Outdoors, no gaze comes within 20 degrees of the camera. Indoors, with the camera in the room, a look that meets the lens in normal behaviour is fine, *"a happy coincidence"*; the rule is never to play to it.)

A test that checks where an actor is can pass while nothing draws him: in scene entering-house the wife's hand was "in frame" in every test, and invisible, because the indoor painter had never been taught her. Now the paint order is checked for every actor every frame, and the painter and the solids take their actors from one list (`world/bodies_indoors.mjs`). Looking at the frames is part of done. When behaviour changes on purpose, the test is rewritten to state the new rule.

There's one exception, and you named it: a pure refactor is checked byte for byte. `tools/record.mjs` hashes every frame's world and drawing, for any scene by its name, and it can also take the picture at every director cue. That's what made the 12-21 refactor, and scene entering-house's on 12-23, safe. Each split had to be invisible, and the record proved it was. The same session also showed the limit of invariant tests: two tests had quietly become vacuous ("the dog keeps clear of the tree *while it is held*", when nothing held the tree any more). A test that can't fail is debt. Cleaning up dead code is partly how you find them.

## How we worked, and what to keep

A few working habits did more than any single algorithm:

- **Isolate a hard motion in a study, then retire the study.** The tree pull was worked out on its own page with its own truck, then folded into the scene as tasks, and its page deleted. *"We can always resurrect key pieces from git."*
- **Start from an ideal stance and work outward.** The pull before the walk-in; the reach before the footwork.
- **Get it wrong quickly.** A rough version in frames beats a careful version in theory.
- **Stop and ask when problem-solving turns into tuning.** An hour on millimetre margins is the sign.
- **Simplify when told.** *"You're making this too complicated."* No moving the drop spot; just turn his head almost 90 degrees, as people do.
- **Napkin first.** *"You can do back-of-the-napkin calculations offline... You should be planning things before committing to expensive code."* Clearances, speeds, who arrives when, what the camera can see: work them out from the plan and the modules' constants, say the numbers, and run the sim only to confirm. Scene entering-house's worst hours went to guessing geometry and tuning by trial runs.
- **Notes are answered in words before code.** Your review notes get my reading of each, the consequences and one question with a lean; building waits for your reply.
- **Character before mechanism.** The cat's fixes were character notes: *"The cat, when moving, is very agile, and will avoid getting stepped on, but will cut very close to your feet. The cat is in control."* Ask what the character would do, then make the physics carry it.
- **Tiny modules.** Each module solves one problem, so it can be read alone and deleted alone. The 12-21 refactor turned the scene's big files into about forty small ones. Some old code turned out to be dead (a whole grip-and-carry mechanism from before the drag), and its tests had gone hollow with it.

## The template for the next scene

Most of the remaining film is what you described: set up a premise, decide the cameraman's behaviour, give the actors a few cues, motives and habits, and get basic physics working. Here is scene truck-arrival turned into a checklist.

```dot
digraph template {
  rankdir=TB; node [shape=box, fontsize=11, width=3.6, height=0.3];
  p [label="1. the premise, in one sentence"];
  w [label="2. the world it needs (sizes, solids)"];
  c [label="3. continuity in (last scene's cut)"];
  a [label="4. motives, habits, nature per actor"];
  s [label="5. the call sheet: cues, ends"];
  r [label="6. retakes: what must be true"];
  m [label="7. the camera's motives and marks"];
  t [label="8. invariants as tests; watch frames"];
  p -> w -> c -> a -> s -> r -> m -> t;
}
```

1. **The premise, in one sentence.** What changes between "action" and "cut", and why we care.
2. **The world it needs.** New rooms, props and spots, each sized to the story, each a small module with its own sizes and a hull. If a prop moves, it gets physics, and the sim checks it's solid. One geometry, used by the sim and the painter alike. Work the layout out on the napkin first (clearances, paths, what the camera sees), and derive set dressing from what it serves rather than picking a number.
3. **Continuity in.** Start exactly where the last scene cut. Scene truck-arrival's end state is the next scene's start. Cut straight in (no fade), it is the last scene's last frame itself, which its continuity runs to get (scene to-the-kitchen's).
4. **Motives, habits and nature for each actor.** Decide what each actor knows how to do and what they do unprompted. Reuse nature that already exists (the dog's attention and gaze, the wife's door habits, the husband's footwork and planning) before writing new. New nature goes in the actor's folder, one behaviour per module, and must work outside this scene. The dog test is the pattern.
5. **The call sheet.** Directions in the director's words, each a task, a cue, and an end that is true in the world. No times.
6. **Retakes.** What the story needs to have happened at each event. Never a coincidence, never an actor's nature.
7. **The camera's motives.** Its set-up (`CAMERA`), then a few `frames` directions: what he keeps, what he leaves out, how tight and how unhurried, each on its cue; and the one or two timing assertions that matter to the story (the wife's door was scene truck-arrival's). An establishing shot from high; then a close-in cued by the story early enough for the head's own pace to finish it before the moment it serves, worked out exactly (the head's limits make every move a trapezoid).
8. **Invariants as tests, and look at the frames.** Every cue becomes a test that its reaction follows it, and every actor is checked as painted, not only placed. Then look at consecutive frames round every cue before calling it done.

And the conflicts will come by themselves. When two decision models collide (the dog wants to be near his owner, the owner needs room to swing a tree), resist scripting the resolution. Give one of them a better reason, a better prediction, or a habit. That is where the comedy lives, too.

## The unwrapping, and the funny physics ahead

Scene entering-house built the unwrapping as suggested here: he pulls his bow, and each tier springs to its open spread as a damped spring, the base's first, the bag sliding off over the tip (`props/tree_springs.mjs`). The tree is solid on its new tiers, so the dog's flinch had to be placed with it in mind. Standing the tree up in its stand was skipped by a fade (Steve 12-23, for time: scene decorating opens with it up). The next funny physics is the ornaments' static, which starts from his feet on the rug (why the rug runs up to the stand). The same path applies: isolate it, start from the ideal moment, solve a few key states by simple rules, then get it wrong quickly in frames. Comedy over feats: if the physics fights the joke, change the move.

## Decorating: a routine with no clock (12-23)

Scene decorating (he hangs three ornaments, to and fro between the box and the tree; twelve since, below) added a few things every later routine can take:

- **The pace falls out of the body.** *"His decorating pace should totally just be a function of his walking and leaning pace... The decorating pace should just fall out naturally."* His routine (`actors/husband/decorate/routine.mjs`) has no times in it: he has a ball's place in the box and a point on the tree, and his body's limits (`husband/limits.mjs` HURRYING: a step's length and time, how fast he bends and his hand goes) make every step and bend; the time an ornament takes is what they make of the way. The limits are napkin numbers, set before the run and constant through it. A bend starts as his last step lands, and he straightens as he walks off: the overlaps are where an athlete's speed comes from.
- **The director's deadline fails fast.** *"If any gap between ornaments is more than 4s, fail fast."* The call sheet's marks carry `most`, and the plan stops the take naming the gap, the way a retake does. Tuning the geometry (where each ornament goes, so each walk is five strides) is what got it under; the limits never moved to suit it.
- **Reaching for anything** (`husband/reach.mjs`): where he may stand nearest a thing, his legs clear of its solids with room for his knees (they stand forward of his hips, more as he bends: the box's and the tree's lowest tiers were both at his knees); the least bend, back first, then knees, that brings his hand to it.
- **Footfalls straddle a hurried body.** At a long stride each foot lands half a stride ahead of his hips, or the stride leaves no leg room but crouched. Turning into a task, the last step lands turned and the trailing foot closes beside it.
- **Out of a reach, he unwinds into the turn.** Turning back from the box, an about-turn, he first went round the wrong way: "the short way" has no answer at 180 degrees, and a hundredth of a radian chose. A reach twists the body (a right-handed one brings the right shoulder forward), and a coordinated body rising out of it carries on round the same way: *"We plan our movements efficiently and use our momentum when leaning to carry us through a fairly graceful rotation."* So a near about-turn goes the way the last reach twisted him (`walk_along.mjs` NEAR_REVERSAL, `reach.mjs` unwinds).
- **Hands hold by construction.** The ball hangs from his hand as his arm has it, not from where the plan wanted the hand.
- **The pets' eyes frame the scene.** The dog follows what his owner holds, like a ball (`dog/watches.mjs`, "what his owner holds"): the ball from hand to tree, a beat on it hung, then his owner's face. He sees where it was a frame ago, as everyone perceives. The cat keeps an eye on him, coy: ears now and then, his tail at a rustle.
- **The camera's set-up is its own few lines** (`decorating_marks.mjs` CAMERA and the operator's one direction), so it can move after a first viewing without touching the actors, who never see it.

## The kitchen: her hands, and a scene sized to its actor (12-23)

Scene kitchen (she feeds the cat, clears up and wipes the counter, sees to the oven when its timer buzzes, calls him in, and gets the mitts ready: the split screen's left half, a wrap 12-23) gave the wife hands and found a few rules on the way:

- **Any robot's hands go anywhere.** Her pose takes the husband's hand numbers (`world/robot_pose.mjs`), and her own small modules plan with them: where her hands are and the least bend, back then knees, that reaches them (`actors/wife/hands.mjs`); her handwork planned whole and paced by her hands' own speed, never a clock (`hand_plan.mjs`). Numbers a plan moves itself are set, not eased (`PLANNED`): an eased elbow crawled at one unit a second and never moved.
- **Size the set to the actor who uses it.** When she was small (shoulders 0.9 m up), a 0.9 m worktop was at her shoulders: every reach dipped a forearm into it. Her kitchen is built for her (`furniture/counter.mjs`: about her elbows, the oven's heights with it), and goes with her size.
- **An actor's size is one number** (Steve 12-24: "Let's make her 1.85m tall. This will be a good test of our code's flexibility."). Each robot's `SCALE` lives in its size module and `world/robot_scale.mjs` looks it up by name for whoever draws or places a robot. Raising her from 1.7 m to 1.85 m found every number that had been worked out for her old body and written down in metres (her reach, where her hand meets the knob, her eyes, where her hands carry things, how far back she stands at the counter and the oven, how high she drops things into the bin): each is now her scale times the old figure's. The solids found the rest: at the bin and at the oven, her stances were searched again over a grid, a run of the scene each (found for her size, not worked out from it: another change searches again), and the bin moved a little further from the fridge. Things she reaches for sit near the counter's front; she stands far enough back that, turning away, her hanging arms clear its edge; a hand done on a worktop draws back off it before it drops; she lets go of what she sets down a few centimetres up, her forearm clear.
- **The solids are the director's eye.** Nearly every first take stopped on a collision (a forearm in the worktop, an upper arm in the fridge, a forearm in the oven's door, its handle the wrong side) or a retake (the timer buzzing while the tin was still in her hand); each was a real staging fault. A napkin search over her place at the oven (every stance from which the button and the handle, shut and open, are in her reach, her head clear of the steam) replaced trial runs.
- **Soft things in the cover order.** Steam may be where her arm is: an object that is `soft` takes no part in the solids' order and is painted among them by distance (`draw/cover_order.mjs`). Her face, though, never goes into it: a test, not a coincidence.
- **Two scenes, one house.** A split screen is a scene's note to the editor (`split`: decorating's, on his first step back for the third ball), and the camera takes the same cue to reframe for its half (a direction's `aspect`). The two rooms are one house at one time: decorating runs the kitchen in step beside it from the split (`world/next_room.mjs`), so her call is heard in the living room and cues him, cutting short what he is doing (a direction that `interrupts`). The one coupling by number is her oven's timer, set so the call comes after his twelfth ball; a test holds the order, so a change to either scene that breaks it fails loudly.
- **No half of a split screen is ever frozen** (Steve 12-23: "You can't just show half a screen with a character completely frozen in time. That's unacceptable."). A test holds it for every split (`tests/split.test.mjs`): the partner lasts as long as it shows, and no actor in either picture is still for more than 1.5 s, speaking or a wagging tail aside. Work it out on the napkin after each take: how long each half shows, how long each actor's work takes, and give whoever has time more to do. Her chores were sized so (clearing up, wiping till the timer, the mitts to hand after her call), the open-ended one last, so a change in timing never leaves a gap; and the camera keeps her and what she works at, not the whole room. The dog, on her call, looks the way it came and then at his owner as he turns to go.
- **A finished direction's last decision counts only if it says `keep`.** Her calls' last frame (the bubble off) was dropped till it did.
- **The camera is framed for its half.** A tripod can carry its own aspect (`crew/tripod.mjs` `aspect`, 9/8 for a split screen's half), and the operator fits through it; the scene draws into its half (`draw/split.mjs`). Both halves are shot facing about north-north-east, so the house reads the same way in each, east to the right (Steve 12-23: "The kitchen camera should be facing more or less the same direction as the living camera"): she calls toward his half, and her doorway into the hall, at the back of the kitchen's east wall, shows on the right. We mostly see her from behind as she works, which is right: "She's not the main character ... the viewer focuses a little more on him putting on all the ornaments while kinda wondering what she's doing."
- **A straight cut picks up the very frame** (scene to-the-kitchen, Steve 12-24: "the first scene where we don't have a fade"). Its continuity runs the scene before to its cut, and the split's partner beside it to the same frame, and starts there: the living room's camera, the split over, shows its whole frame again, as tall and twice as wide, so what the half had left out (the cat, the armchair) is back. One clock across the cut: the kitchen is shot on decorating's clock for it (the sim's `t0`), so whatever is timed in the living room (the snow, the cat's blink and tail, the dog's wag) doesn't jump. She, the dog and the cat go on with their directions where they were: the sim keeps an actor's step and memory when a continuity gives them. Tests hold the clock and the pets across the cut, and her frame for frame to scene kitchen.
- **The camera can leave its tripod** ("as he walks past the cameraman, he gets ahead of the cameraman, and the cameraman kind of follows him"). `follows on foot` steps him first out of his subject's way if told where (`aside`: "the camera man stays east of him as he leaves the room, even if that requires a brief step back"), then walks him along the very way his subject went, a little behind, so he goes only where a body went (through the openings, never into a wall: a test), and the camera shakes in his hands, a step's sway and bob and his hands' tremble, more as he hurries: "a little more shaky and urgent". A shake is an offset on the lens, not a move of the head, so the head's easing never smooths it away.
- **Size the doorways to who goes through them.** He is 2.1 m to his antenna's tip and his elbows swing a metre apart: the kitchen doorway, first sized for her and the camera, is as tall as the front door and 1.2 m wide (`tests/story.test.mjs`). A walker slows into a corner, the more the sharper (`pace/corners.mjs`), or he swings wide of it into the jamb. And a set change moves whatever is measured from it: the hall's spots are measured from the doorway's middle, so widening it moved nothing in the scenes before, to the last bit.

## The oven: his haste (12-24)

Scene the-oven (he yanks the oven open, bare-handed; the steam gets him; she backs out of his way) found a few more:

- **A fade skips forward, never back** (Steve 12-24: *"It looks like we went back in time, which is a no-no. You can skip forward in time, but you don't want to go back in time."*). The first take started him in the hall, coming in, though the scene before had cut on him in the kitchen, at the oven. He now starts squared up to the oven, no further from it than to-the-kitchen left him (a test, against that scene's own last frame).
- **A fade frees the start; use it for the camera.** *"We will do a fade cut, so that we don't need to save the exact posture of the husband and wife, but they should be in roughly the same place."* Where scene kitchen left her is right on the camera's line from the south-west corner to the oven: she hid him as he came in and opened it. The continuity starts her a little west of there (`the_oven_marks.mjs` SHIFT, under a metre: a test), the mitts in her hands with her.
- **A plan can wait on the world.** His opening is planned whole, but he peers in till the steam is at his face, which no plan knows: the routine is two plans (`husband/opens_oven.mjs`), the recoil planned from however he stands when it comes, a startled beat (STARTLE) after the steam reaches his face: *"we need just enough time for the steam to actually hit his face and startle him"*. Cause, not clock. The recoil is a lunge forward, never a lean back (*"he should be generally leaning forward, and he should lunge and twist enough that his right foot comes almost directly south of his left foot ... we will see his full face"*): his head jerks away first (*"his head actually kind of turns before his body"*), his body a tenth of a second after (`JERK`, while his head may turn quicker than at leisure: a task may raise its own pose rates), yawing round to his left toward the camera, the left foot planted and the right landing due south of it (`lungeOf`, which her marks take too), his knees giving with the spread by themselves (`legRoom`), his free arm out for balance, and on down onto his hands on the floor (*"We will exaggerate things a bit and then tone it down as needed"*); then he catches himself, *"because he is physically coordinated"*. His eyes leave the steam with his head and go to the ground; never back to her till his breath is caught. Startled and a little put out: the drawing has no brows yet, so his mouth pops open, then shuts, and his antenna drops a little. Before all that he steps back to give himself room: *"He is tall and knows his own height ... But he doesn't know the steam is coming."*
- **The painter is stricter than the solids about hands.** A hand is no collision on what it holds, but the painter orders his whole forearm, and his is thicker than hers: on the handle her pose's way, it overlapped the door. His hand closes round the bar's outside, his elbow stands off the door's face as it turns down, and bent over the open door, his free hand rests on his knee, not hanging into it. Run the frames tool early: the solids pass frames the painter can't order.
- **How a thing is done changes what it does.** A door yanked open quicker than a careful hand draws it pulls a gush of steam out with it (`props/steam.mjs` CAREFUL), jetting the faster the narrower the gap (*"With a narrower opening angle, the steam should come out even more aggressively"*): his opening, only a little wider than hers (he is tall for the oven), gushes up into his face as he leans over it; hers, at 0.4 rad a second, still doesn't, so scene kitchen is unchanged to the bit.
- **Backing away is a walk at a negative speed.** She backs straight away from where she faces (`wife/handles.mjs` "backs to"), so her mark is straight behind her, and nearly facing away from it already, she sets off at once, without squaring up first.
- **A witness reacts on the cause, and may cut short what she's doing.** *"She is witnessing the whole thing and should react appropriately. She kinda knows what is happening, but doesn't have time to stop it."* She backs off as he goes for the oven; the door opening (the steam) interrupts that (`interrupts`), and she takes a gentle step away from the oven the way he will stumble, to catch him, stopping short of where it carries him ("carries to" with no facing: the next direction turns her); then her eyes stay on him ("watches", till a little into his breath), which turns her to profile, and she holds the mitts out the way she faces him.

### The mitts (12-24)

*"Right after he catches his balance, he leans down a bit and puts both of his hands on his knees to catch his breath ... She lets him catch his breath but starts extending her arms out to him with the mitts ... He will grab both mitts simultaneously. Then he will tuck one under his shoulder, so that he can put the other one on ... It's ok if this is somewhat clumsy."*

- **Plans share one way of making frames** (`husband/plan_frames.mjs`): his walk, his bends with both hands, his elbows where a move needs them, and what each frame carries (the oven door, his face, the mitts). The opening, the recoil and the mitts (`husband/mitts_on.mjs`) are each a few moves on it.
- **Catching his breath has a shape** (*"His head should be looking to the ground, not her ... hold the crouch and then slowly straighten his legs and raise his arms and turn his gaze forward"*, *"more like 2800ms"*). His hands go to his knees where the rig draws them (`world/robot_rig.mjs` kneeOf: one knee for the drawing and the plan), his hips back to keep his weight over his feet (a plan pose's `back`), his eyes on the ground; he holds the crouch, heaving, then slowly straightens, his eyes coming up; only then to her (*"then and only then does he start looking west again"*).
- **A routine planned from the world as it is.** He plans taking the mitts the moment she holds them out, from where her hands have them, as the recoil is planned from wherever he peers.
- **What two hold has two owners.** The painter's order lets an object's `owner` be a list (`draw/cover_order.mjs`): the mitts she holds out are hers and his till her hands are clear of them. Objects with an owner in common take no order only where their pieces meet; their other pieces still order them, so a mitt in her hand is behind her, seen from her back. And a mitt's hull is in its own plane, round what is drawn, not a box round its longest side.
- **Her handwork can start as she turns** (`wife/job.mjs` `turns`: at once, or once within so many radians of her facing): turning to him and her arms coming up are one move, not two.
- **A box in the picture is a split too** (scene mischief, Steve 12-24: *"box-in-a-box ... the same overall shape as an eventual split screen"*). A scene's `split` may name its partner `inset`: from the cue (his hands on the floor), the partner shows small in the picture's top right, framed for a half, over dead space (a test: the box covers no one). The no-frozen rule holds in both pictures: *"Even when we have box-in-box or split screens, every actor should be somewhat engaged. When characters aren't the main actors in the scene, they should generally follow the action with their eyes and do other subtle things."* She watches his hands at the mitts, then his face, her head never quite still.
- **Doors open the way doors do** (the turkey, Steve 12-24). His mitts on, he turns back to the oven the shorter way and opens it wide: by its handle till the handle turns under the door, then over its top edge and pressing it on down, his mitt flat on its inner face, his elbow up over his hand (`opens_oven.mjs` opensWide); no quicker than a careful hand, and by then the oven's heat is gone with the steam (*"The steam will mostly have dissipated by then"*). A mitt on the door makes the door his for the painter while they touch. The turkey sits in its pan in the oven's mouth (`props/turkey.mjs`).
- **The cat's moment is slow** (*"When the box first appears, remember that the viewer takes a second to get oriented ... Slow everything down in the cat box"*). He lies on the arm; for over a second only his ears, eyes and neck move (ears up, his eyes between the tree, the arch and the dog: *"that's where he would get 'caught' in the act"*); he gets up very gently; hops down quietly, seat then floor; and on the floor hunts, long and low (*"They are like a lion in the savannah"*; the cat's `prowl` shape), his eyes on the top ball but for one check of the arch and the dog halfway: `cat/scans.mjs`, `cat/stalks.mjs` HUNT.
- **The camera closes in for small business.** Once he has the mitts, the operator frames the two of them from the waist up (`the_oven_marks.mjs` MITTS_KEEP): the fumbling is hands' work.

## What's still open in the foundation

- **One loop for every scene.** The loop names no object: a scene gives its free objects (`free`), what decisions do to them (`effects`, from `world/effects.mjs`), what a body gets out of (`vehicle`), its collision check (`collision`) and the events its world makes of its own (`events`). The actors' order (`RANK`) is the card's four, filtered to the scene's cast.
- **A toolkit by kind (Steve 12-23).** The folders are by kind, not by scene (*"That's how it should be. Now we have a toolkit for future animations."*): a scene's own code is its call sheet, marks and continuity in `scenes/`. The indoor and outdoor painters stay separate (*"These can remain separate"*), and so do the husband's routines (*"Pulling a tree off of a truck is a pretty particular type of physics"*), but limbs should converge on one concept, and the cameras on one algorithmic operator: *"Each camera starts with a particular angle and focus, and then it should have general behavior (e.g. keep dog and owner in frame) along with some cues"* (done 12-23: one operator, one behaviour, above; the limbs: `world/limb.mjs`, `world/footing.mjs`).
- **The house outdoors.** Indoors, the house is slabs ordered by geometry like everything else (`house/slabs.mjs`, `draw/indoors.mjs`). Seen from the street, the background still sorts by one depth per primitive, with patches for whoever stands in the doorway and the cat at his window (`docs/depth-order.md`, section 6).
- **Where the dog may wait.** `beside_owner.mjs` still names the lawn and the driveway; indoors he'll need the rooms he's allowed in.
The foundation is in good shape. The world has one geometry; the actors have decision models that compose; the camera has motives; and the tests state what's true rather than what happened. The rest of the film can be about the jokes.
