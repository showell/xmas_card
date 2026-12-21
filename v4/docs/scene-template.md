# Scene 1a as a template: everything that goes into a scene

*Start here to make a new scene. Written 12-21, after the refactor into tiny modules and the switch to the cover order. Scene 1a, the arrival, is 28.7 seconds of film: the truck pulls in, the dog darts out, the tree comes off the truck and goes down halfway across the lawn. It took more thought per second than anything else in the card will, because almost everything in it was being decided for the first time. This essay tries to pull out what we decided, why, and what the next scenes can simply inherit.*

## The one idea under everything

The card isn't animated; it's simulated. There are no keyframes and no timeline. A scene is a world (a lot, a house, a truck, a tree, four actors and a cameraman) plus a call sheet: what the director told each actor before the camera rolled. Then the world runs, one frame at a time, a thirtieth of a second each. Each actor perceives, chooses and moves, and the scene takes whatever length it naturally takes. The player only reads the stored frames.

That one idea is why the scene can be refactored, tested and reasoned about at all. Nothing in it says "at 14.4 seconds the tree is off the truck." The tree comes off when the husband's routine gets it off. The dog stands up when his own physics says a dog would. The camera stops easing in when it reaches its mark. Times are outcomes, never inputs. When you changed the husband to go 40% quicker, nobody re-timed anything: every later cue moved with him, because each was waiting on an event, not a clock.

Every frame has the same six steps (`world/sim.mjs`, and since today each step is its own small module):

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

Before any acting, the world has to be a place. In scene 1a that meant a lot of unglamorous decisions, each one forced by the story.

**Size things to the story first.** The tree is taller than the front door and shorter than the ceiling, because later it has to go through one and stand under the other. The husband is big, about 2.1 m. The walk from the parked truck to the doorstep is about 7 m, because that walk has to fit in one wide frame. Each of these is a test in `tests/story.test.mjs`. None of them is a matter of taste once the story is fixed.

**The outside matches the inside.** The front of the house is drawn from the same plan as the rooms, so a door seen from the street is the door the wife walks through. The lot (`world/plan.mjs`) places the house, the yard and the truck's parking, and names the spots the story uses: the dog's mark, the halfway spot where the tree goes down.

**The world is solid.** Every frame, the sim checks every object outdoors against every other by convex hulls (`world/solids.mjs`), and stops the scene, naming both pieces, if anything passes into anything. Only two exemptions are written down: the truck's own parts touching each other, and a body getting out of the cab, which is genuinely inside it for a second.

The rule that came out of this, and that the next scenes must keep, is **one geometry for everything**. The hull the sim uses to keep the world solid is the hull the painter uses to decide who covers whom, and both come from the very points the art is drawn from. Today's switch to the cover order showed why this matters. For days the scene had simulated the lifted truck you chose (bed floor at 0.8 m) while the old painter quietly drew the standard one (0.65 m), because the truck's figure never asked the truck what size it was. Nobody noticed: the tree and his hands were 15 cm above the drawn floor, and the frames looked fine at a glance. A second copy of a fact is exactly where drift hides. The cover order reads the truck's real size, so the drift is gone.

**Fail fast, never nudge.** This is the paradigm under the geometry (`docs/depth-order.md`): when the world breaks an algorithm's assumptions, the frame stops with an error that names what broke. It is never patched by moving a number. Today gave two clean examples. The drive-in's truck parts formed a cycle in the cover order. The fix wasn't to break the cycle by hand. It was to notice that `covers()` only weighed one plane between two touching boxes, when two such boxes, seen along the seam where they meet, cover each other in neither direction. The geometry was right; one function wasn't asking it enough. And when the husband steps out of the cab he is inside its box, where geometry has nothing to say. So that case gets a stated rule, exactly like a joint between two limbs: the side the camera sees the door from decides.

## Layer two: the premise and the call sheet

A scene's premise is small, and it's worth stating in a sentence before any code: *he brings the tree home; the household reacts; he gets it off the truck and partway to the house, and it's heavier than he thought.* Everything else in the call sheet (`scenes/arrival.mjs`) serves that sentence.

The call sheet is written the way a director talks. For each actor it lists directions in order, each one a task, perhaps waiting on a cue:

- **Husband:** drive in and park; get out; pull the tree off the bed, take it by the butt, drag it toward the front door; the moment all of it is on the lawn, drop it and take a break.
- **Wife:** when the engine cuts, flick the door open just far enough; when the dog darts, step out behind him, lean out for a look, step back in and shut the door against the cold.
- **Dog:** the instant there's room, dart out on the slant to a spot by the driveway, lie down and watch your owner; when the tree is off the truck, stand to attention.
- **Cat:** watch him from the sill; when the dog is out the door, notice the dog and jump down.

**Cues are sounds, events, or the world's real geometry, never times.** "The truck stops" is a sound, loud enough to be heard indoors. "The dog darts" is an event everyone can see. "There's room to go" is the door's real angle against the dog's real width. Since today, cue builders are their own module (`world/cues.mjs`), because every scene will need `heard(...)` and `saw(...)`.

**Retakes say what must already be true when an event happens.** When the tree is off the truck, the dog must already be lying on his mark, and she must already have shut the door. If not, the director calls "Cut! Re-take!", and the sim stops with the event, the time and the expectation. This is the right home for story constraints that are *causal* but not *cues*. A retake states what the story needs, never a coincidence. The early mistake worth remembering: a call-sheet rule said the dog must be on all fours when the tree goes down. Your correction: *"the only rule that I ever made was that the dog was supposed to follow the owner with eyes in a natural way. This should have always been independent physics."* A retake that pins down an actor's nature, rather than the story's need, is a bug in the call sheet.

**Continuity closes the scene.** `arrival_continuity.mjs` says where everything is at "action" and where it is at "cut". The next scene starts from the cut, exactly, as a set does between takes.

## Layer three: actors with decision models

This is the layer the rest of the film lives in, and scene 1a established its shape. An actor module exports the same few things (the README's actor table):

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

- **The dog is reactive physics with one invariant.** *"It can't look away from the owner!!!!! That is the number one invariant."* His gaze is his own; his body turns to keep it within his neck's reach; and the sim throws if it ever couldn't. Everything else about him (when he props up, steps round, stands) falls out of lazy thresholds and a prediction of where his owner is headed. As of today it works in any scene: a test runs him with nothing but a walking owner on the lawn, no truck, no tree, no door.
- **The wife is practised habit.** She has let the dog out a thousand times, so she flicks the door ten degrees and lets it coast exactly far enough. The angle comes from the geometry: room for the dog, her way out clear, her hand able to reach the outer knob. Habits are cheap to write and read beautifully, because efficiency is what makes a practised move look practised.
- **The husband is a planned athlete.** His routine for the tree (`husband/tree_routine.mjs`) is planned whole: footprints first, rounded to whole steps; a few key poses solved by trig; everything between them lerped; the drag simulated from his hand. *"Humans do basic spatial planning."* He plays the plan as his directions, at the director's pace (`quick`), with only his head his own: the glances at the dog and the sidewalk that let us see his face.
- **The cat is a simple state machine.** Watch, notice, leap. He twists in the air but never spins on the sill.

Then there's the operator, who is an actor too (`crew/operator.mjs`): he perceives the set, follows cues, and chooses where the frame's edges go, while the tripod's head eases toward them. His one hard rule is yours: he never takes her out of frame before she has shut the door. Treating the camera as a character with motives (keep him and the dog in, bring the right edge in toward the cat, leave the door out once it's shut) is what made the scene feel filmed rather than rendered.

**Conflicts and puzzles come from decision models meeting.** Scene 1a already had several, and solving them was most of the work:

- The dog's mark had to leave his owner room to work, but stay close enough to watch.
- The drag's line had to pass close behind the truck, so it wouldn't run over the lying dog.
- The door had to open far enough for the dog, but not so far that she couldn't reach it again.
- The camera wanted both the husband and the dog in frame as they drifted apart.

None of these was scripted as a conflict. Each surfaced as a test failure, a retake or an ugly frame, and the fix was always to give one actor a better reason, not to move a number until the failure went away.

## Layer four: physics that is good enough, and honest

*"Don't overthink the physics; give him coordination."* Scene 1a settled how much physics a cartoon card needs: approximate, but never impossible. Bodies have limits (acceleration, turn rate, neck reach). A position moves only by the last frame's velocity, so nothing teleports. A planted paw never slides. A door coasts against friction to a definite rest. The tree tips over the tailgate as a rod on a pivot, and drops on its tip as a rod falling under gravity. Hands are where the thing held is, by construction: the tree is placed from his hand, and his hand from the tree, so the two can't disagree.

Where the physics fights the comedy, change the move, not the physics: *"Let's have him drag the tree instead."* The cradle was beautiful in theory and awful in frames; the drag is funny and true. *"Robots may bend human physics, a little"*: a forearm that extends is better than a contortion.

**Pace is the director's.** *"We want the story to move."* The `quick` liberty scales his speeds and the squares of his accelerations, so a move keeps its shape and just takes less time. But the tree tipping on its own goes at its physics' pace, because nobody can hurry gravity.

## Layer five: the picture

Drawing reads plain numbers from a stored frame and nothing else, so the picture can never cheat the world. Since today, what's outdoors is painted in groups (the husband with his truck and his tree, the dog, the wife), and within the husband's group every limb, every truck panel and the tree is ordered by the planes between their hulls. *"Certain things are really the same problem"*: a bed side standing on the bed floor is the same problem as a hedge standing on the ground.

Two smaller rules from the picture layer matter for every scene. **The art refuses what it can't show truly**: a pose the robot can't draw throws, rather than being approximated. And **look at consecutive frames wherever something moves**: a contact sheet at one frame a second hides a snap between two frames, and several of scene 1a's bugs were exactly such snaps.

## Layer six: tests and the oracle

Tests are invariants, never fingerprints. Every bound in them traces to a director's word or a stated reason: the dog's gaze stays on his owner, no gaze comes within 20 degrees of the camera, she isn't taken out of frame before the door shuts, every frame paints in the cover order. When behaviour changes on purpose, the test is rewritten to state the new rule.

There's one exception, and you named it: a pure refactor is checked byte for byte. `tools/record.mjs` hashes every frame's world and drawing, and since today it also takes the picture at every director cue. That's what made today's refactor safe. Each split had to be invisible, and the record proved it was. The same session also showed the limit of invariant tests: two tests had quietly become vacuous ("the dog keeps clear of the tree *while it is held*", when nothing held the tree any more). A test that can't fail is debt. Cleaning up dead code is partly how you find them.

## How we worked, and what to keep

A few working habits did more than any single algorithm:

- **Isolate a hard motion in a study, then retire the study.** The tree pull was worked out on its own page with its own truck, then folded into the scene as tasks, and its page deleted. *"We can always resurrect key pieces from git."*
- **Start from an ideal stance and work outward.** The pull before the walk-in; the reach before the footwork.
- **Get it wrong quickly.** A rough version in frames beats a careful version in theory.
- **Stop and ask when problem-solving turns into tuning.** An hour on millimetre margins is the sign.
- **Simplify when told.** *"You're making this too complicated."* No moving the drop spot; just turn his head almost 90 degrees, as people do.
- **Tiny modules.** Each module solves one problem, so it can be read alone and deleted alone. Today's refactor turned the scene's big files into about forty small ones. Some old code turned out to be dead (a whole grip-and-carry mechanism from before the drag), and its tests had gone hollow with it.

## The template for the next scene

Most of the remaining film is what you described: set up a premise, decide the cameraman's behaviour, give the actors a few cues, motives and habits, and get basic physics working. Here is scene 1a turned into a checklist.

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
2. **The world it needs.** New rooms, props and spots, each sized to the story, each a small module with its own sizes and a hull. If a prop moves, it gets physics, and the sim checks it's solid. One geometry, used by the sim and the painter alike.
3. **Continuity in.** Start exactly where the last scene cut. Scene 1a's end state is the next scene's start.
4. **Motives, habits and nature for each actor.** Decide what each actor knows how to do and what they do unprompted. Reuse nature that already exists (the dog's attention and gaze, the wife's door habits, the husband's footwork and planning) before writing new. New nature goes in the actor's folder, one behaviour per module, and must work outside this scene. The dog test is the pattern.
5. **The call sheet.** Directions in the director's words, each a task, a cue, and an end that is true in the world. No times.
6. **Retakes.** What the story needs to have happened at each event. Never a coincidence, never an actor's nature.
7. **The camera's motives.** What the operator keeps in frame, his marks, how unhurried he is, and the one or two timing assertions that matter to the story (the wife's door was scene 1a's).
8. **Invariants as tests, and look at the frames.** Every cue becomes a test that its reaction follows it. Then look at consecutive frames round every cue before calling it done.

And the conflicts will come by themselves. When two decision models collide (the dog wants to be near his owner, the owner needs room to swing a tree), resist scripting the resolution. Give one of them a better reason, a better prediction, or a habit. That is where the comedy lives, too.

## The unwrapping, and other funny physics

The unwrapping will be the next scene that needs a study: a netted bundle springing open is new physics. Scene 1a already has the art for it (`props/tree_art.mjs` knows `net`, `open`, `loose` and `squeeze` from v1) but none of the physics. I'd suggest the same path as the pull: isolate it, start from the ideal moment (the net coming off and the tiers springing), solve a few key states by simple rules (each tier springs to its rest radius with a little overshoot), lerp and ease between them, then get it wrong quickly in frames. Comedy over feats: if the physics fights the joke, change the move.

## What's still open in the foundation

- **One loop for every scene (q8).** The loop's parts are now separate modules, and the sim runs a world without a truck, tree or door. But `sim.mjs` and `apply.mjs` still name the door, the truck and the tree, and the actors' order (`RANK`) names scene 1a's cast. The next scene is the right time to let the scene supply its free objects and their effects.
- **The house as slabs.** The background still sorts by one depth per primitive, with patches for whoever stands in the doorway and the cat at his window. Indoor scenes will want the house's walls ordered by geometry like everything else (`docs/depth-order.md`, section 6).
- **Where the dog may wait.** `beside_owner.mjs` still names the lawn and the driveway; indoors he'll need the rooms he's allowed in.

The foundation is in good shape. The world has one geometry; the actors have decision models that compose; the camera has motives; and the tests state what's true rather than what happened. The rest of the film can be about the jokes.
