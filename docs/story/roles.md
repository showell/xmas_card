# The roles on the set

The card is built the way a film is made. Each role has its own module
in the code, its own principles and its own checks. Each role reads
what the role before it decided and never changes it. When a role can't
do its job with what it was given, it reports back to the owning role;
it never quietly patches around the problem.

```
showrunner's notes ─► director ─► actors, set and props ─► camera crew ─► editor ─► renderer
                                   (the world over time)   (per-frame camera)  (edit list)
                         ▲
script supervisor ───────┘  (checks everything; routes each error to its owner)
```

The characters are in characters.md. This doc is how they get on screen.

## The director

**Job:** tells the story. The director places the characters in the
action and chooses the camera angle and the type of shot that frames it.
The director also thinks ahead for the editor, who will often need two
shots of the same beat, or simultaneous shots of the kitchen and the
living room.

**Principles:**

*Story first*

1. Every shot answers one question: what should the viewer understand
   right now? If a shot neither advances the story nor lets a beat sink
   in, it goes.
2. At every moment one action owns the frame. The director names it,
   and the camera, the characters' eyes and the framing all serve it.
3. Payoffs are held; setups are not. A payoff gets its full two seconds
   on screen. A setup is brisk, and it doesn't telegraph what's coming.

*Blocking (where the characters stand and move)*

4. Every move has a motive. A character goes somewhere because the next
   event needs them there, never just to make a shot work. Nobody
   stands in the line of sight to the action.
5. Everyone faces the action unless the story gives a reason not to.
   Looking away lasts a moment, and it has a cause. The pets lead the
   viewer's eye.
6. The world is one continuous place. Positions, props and what each
   character holds carry over across cuts.

*Choosing the shot*

7. Wide shots are the default. The story is four characters
   interacting, so keep them in frame together. Cut closer only when a
   detail is the story: the first ornament drifting toward him, the pine needle.
8. The camera follows slowly, and only for a reason. Slow pans and
   dollies keep the action centred. Cutaways are rare, and each one
   needs a reason.
9. Keep the 180-degree line. Left stays left across cuts, so the door,
   the tree and the kitchen never jump sides.
10. The type of shot fits what it says:
    - an establishing shot for where we are;
    - a two-shot for a relationship;
    - a close-up for a revelation;
    - a tracking shot for a journey;
    - a split screen for two places at once. The viewer is always
      omniscient and can watch both rooms.

*Thinking ahead for the editor*

11. Where the edit will need it, cover a beat from more than one angle.
    Cameras are invisible, and a scene can be shot in separate takes.
12. Shoot simultaneous action on one shared clock, so the editor can
    split, inset or cut between rooms freely.
13. Timing belongs to the director, pacing to the editor. The director
    gives each beat its real-world length, from the characters' moods.
    The editor decides how much of it the viewer sees.
14. **Pairs.** The story is built of rhyming pairs, and the director
    stages each half so the viewer feels the rhyme, sometimes with the
    same camera angle, never necessarily:
    - the futile pushes through the door, and the drag-in that
      finally works, from the same angle;
    - she opens the oven door carefully, he opens it hastily;
    - he re-bags the tree carelessly, then carefully, with a bow;
    - he hangs ornaments with frantic trips across the room, two at a
      time, then calmly, one at a time, straight from the side table to
      the tree;
    - the dog reacts to events and tries to behave, the cat plans ahead
      and schemes.

**In the code:** the director is the controller.

- **Input:** the story's events (who does what, and why) and the map.
- **Output:** a shot plan. For each beat it gives the action, the
  characters' marks and facings, the camera's subject, the type of
  shot, which side of the line, the style of movement, the reason, and
  the coverage the editor will need.
- **What it leaves out:** no drawing and no physics.
- **Checks:** its principles are checks on the shot plan.

## The editor

**Job:** turns the footage into the movie. The editor chooses which take
we see, for how long, and when to cut. The editor never changes what
happened. The director: "This is being shot in the 2020s, not the 1970s.
There should be nothing that looks like CGI."

**Principles:**

1. Story time and screen time are different clocks. A slow re-hang can
   take minutes of story and seconds of screen.
2. Every story beat gets about two seconds on screen to sink in.
   Payoffs are held; setups move briskly.
3. Cut on motion or on a look. A pet's gaze is a natural cut point.
4. The rhythm follows the mood. Haste gets quicker cuts, frustration
   gets longer holds, and the cat's strike is the fastest stretch in the
   card.
5. The viewer never loses the geography, and the editor never breaks
   the 180-degree line.
6. Don't telegraph. Cut to the result, not to a warning.
7. Prefer the take that keeps everyone in frame. A cutaway is the
   exception, and it needs a reason.
8. The viewer is always omniscient, so a split screen can show two
   places at once whenever both matter. It first opens during his
   patient second re-hang: we see the real passage of time there, while
   the kitchen action entertains the viewer. That stretch is subtle,
   calm and unhurried; it lulls the viewer right before the climax. The
   editor opens it, closes it, chooses which side holds
   the eye, and resolves it, for example with a fade back to one room.
9. Every second has to earn its place. There's no length cap.
10. **Modern, simple editing.** The card is shot in the 2020s: cuts,
    fades, slides, split screens and box-in-box (picture-in-picture) are
    all allowed, because viewers know they are simple video editing. At
    most two pictures share the screen. Nothing may look like CGI.

**In the code:**

- **Input:** the shot plan, the coverage and the story clock.
- **Output:** the edit list, which is the movie's timeline. For every
  movie second it names the take or the panes, plus any transitions.
  The times are computed, never guessed.
- **Missing coverage** is reported to the director as an error. The edit
  never patches around it.
- **Director's mode** reads the edit list.

## The camera crew

**Job:** carry out the director's shots in the 3D world. The director
says what to frame and why. The crew works out how: position, height,
lens, aim and movement, frame by frame. The director: the house was
"scouted for its camera-friendly layout"; "We can only disorient the
viewer after clearly establish[ing] geometry"; and "We don't want any
first-person shots, but the male robot is the star and we need the
camera to reflect where his attention lies."

**Principles:**

1. Cameras are invisible and free. They never appear in a shot or block
   each other, because scenes can be shot in separate takes. A camera
   can be on a tripod, panning, on a dolly or track of any length, or on
   a crane. The only limits come from the story's world, such as walls.
2. Frame the subject the director names.
   - Centre the action and keep the group whole.
   - Size the characters so the acting character reads clearly.
   - Never cut a character off at the edge of the frame.
3. Use height and depth.
   - **Inside,** the camera sits a little below the wife's eye level,
     because the dog is the viewer's proxy. It is never at the dog's
     height and never a first-person (or first-dog) view. It goes lower
     for the intimate follow behind him.
   - **Outside,** the first shot, the wide from the neighbour's house,
     is much higher. After it, the exterior cameramen are as tall as
     the robot and shoot handheld.
   - Put the room's depth behind the action.
4. Movement is smooth, and it has a reason. Start and stop gently, with
   no jerks or jumps. A still frame is fine when nothing moves. The
   exterior cameramen are very skilled: handheld, they drift only a
   little, a slow breath, never a shake. Inside, the tripods are still
   between their deliberate yaws.
5. Leave room ahead of a moving or looking character.
6. Anticipate a little, but never lead the story.
7. Keep coverage on the director's side of the line.
8. **The screen is 16:9 landscape.** A split is two panes side by side,
   each a near-square half, and each camera composes for the pane it is
   given.
9. **The compass, and one orientation.** The house is north of the
   street, which runs east to west. The front door is in the house's
   south face; the hall runs north from it to the kitchen door; the
   kitchen is west of the living room, which opens off the hall through
   an arch near the front. The camera always points generally north,
   inside and out, so west (the kitchen, the truck) is always on the
   left. Exterior angles are chosen with special care.
   - **Off-axis, but never north of the action.** After the establishing
     shot, which points more or less due north, every camera points
     generally north. The handheld exterior cameraman may stand east-south-east
     or west-south-west of the action at times, especially while he is
     forgetting that the tree still has to go through the door. A camera
     behind him, with his face unseen, is fine when we are clearly in his
     head, wondering with him whether the tree could go through the door.
     But his reactions must be seen: the actor playing the robot knows
     this, and turns toward the camera for them.
   - **Two exceptions, on purpose:** the camera points west only when he
     looks back toward the truck and sees the rope, and south only for
     the tracking shot of his walk back down the hall. Both are good
     moments to disorient the viewer slightly.
   - **Establish before disorienting.** The viewer may be disoriented
     only after the geometry is clearly established: the first exterior
     shot is a wide from the neighbour's house on the south side of the
     street, and his first walk down the hall is the aerial view with
     the roof off.
10. **No first-person shots, but the camera follows his attention.** The
    robot is the star, and the camera reflects where his attention lies:
    over his shoulder, with room on the side he is looking toward, or a
    cut to what he is looking at from a third-person angle. Never
    through his eyes.
11. **A real house, not a studio set, scouted for its camera-friendly
    layout.** No wall is ever removed for a camera: each room's south
    wall is its fourth wall, and the cameras live on or just inside it,
    looking north, never wandering into the middle of a room. The
    exceptions are the ones named: the first sproing's close-up, the
    aerial view with the roof off (it breaks physics, not movie
    convention), and the tracking shot down the hall. The living room
    runs longer north to south than east to west, so a camera at its
    south wall has depth behind the action.
12. **The living-room camera stands almost with its back to the south
    wall,** looking north, the whole time it films the living room. It
    keeps the central actors and the observers in frame with subtle yaws
    and a slightly tightened lens rather than cuts. In the strike, the
    split holds the whole way through: as the cat springs to the tree,
    the camera yaws and tightens toward the tree, then reverses to bring
    the cat back to the armchair, the armchair and the tree mostly in
    frame throughout.

**The one exception to smooth movement:** the first sproing. The camera
is up close on the bagged tree. When it springs open, the robot falls
backward into the cameraman and knocks him over, and the frame goes with
him. The director and the editor watch the playback and agree not to
reshoot it. Because the knocked-over cameraman can't hold any continuity,
the editor makes a real cut straight after it, to a different camera at a
different angle.

**In the code:**

- **Input:** the shot plan, plus the characters' positions over time.
- **Output:** the camera's position, aim and field of view for every
  frame of every take. That is all the renderer reads.
- **When a shot can't be framed as asked,** the crew reports it to the
  director. That is a staging question, not a camera fix.

## The actors

**Job:** perform the director's blocking in character. The director says
where a character goes and what it does. The actor decides how: gait,
timing, expression and gesture, from the character's model and mood.

**Principles:**

1. Every choice fits the character's model (characters.md). Mood sets
   the tempo.
2. Silent-movie acting: the body tells it.
   - Faces are mostly neutral.
   - An expression is an event with a cause.
3. Reactions come in order: see, react, act. A startle comes before any
   flight, and a look comes before a realisation.
4. Physical truth.
   - Feet plant; nobody slides.
   - A character turns before walking off.
   - Weight shows in a lift or a carry.
   - Physics breaks only for a deliberate joke.
5. Acting natural is a performance too. Totally still is not natural:
   the cat's con is to act natural, with small real-cat movements, and
   his scheming shows only in his eyes, the tip of his tail and his
   ears.
6. Supporting characters watch the action and never pull focus, except
   during the cat's four-second strike.
7. Hit the marks. If a mark can't be reached naturally, report it to
   the director; don't fake it with a slide.

**The cast's range:**

- **The robot** is the only one who hams it up a little, and even he is
  restrained.
- **The wife** is the straight man.
- **The pets** act like real cats and dogs.

The director: "the only actor who really gets to 'ham it up' a bit is the
husband, and even he should be constrained... Pets are notoriously bad
actors on the set haha."

**In the code:**

- Each character is a state machine. Its states are performances, and
  an event changes its state.
- **Output:** pose, facing, expression and gait phase for every frame.

## Set and props

**Job:** build the world and keep everything in it true. That covers
the house, the yard, the street and the furniture, and every prop that
moves:

- the tree, its bag and rope, the stand, and the scissors;
- the ornaments, their box and the star;
- the little side table;
- the turkey, its pan and the oven mitts;
- the cat's food, the dog's bone and its jar;
- the books;
- the pine needle.

Nothing moves without a cause; physics is faked only for a deliberate
joke. The director: "Doors aren't inherently funny, so they don't open
themselves."

**Principles:**

1. There is one 2D floor plan for everything. Every camera sees the
   same world.
2. The geography serves the story.
   - The door is narrower than the opened tree.
   - The high branches are out of a dog's reach.
   - The armchair stands a real distance from the tree.
   - The window sill looks out on the lawn.
3. **The movie's objects are a finite, closed list, of three kinds.**
   - **Actors:** the four characters (the robot, his wife, the dog and the
     cat) are the only objects that move of their own volition.
   - **Fixtures:** the rooms, the armchair, the fridge, the sill and the
     like never move at all.
   - **Props:** everything else that moves (the truck, the tree, the rope,
     the scissors, the hinged doors, the ornaments, the cat's food, the
     dog's bone, the turkey and the rest) is moved by a character. Where
     physics carries a move on, such as the tree springing open after his
     snip, it still traces to that character's act.
   - **Strength decides who can move what, and it has limits.** Only the
     robot is strong enough to move furniture, and he does it once: the
     little side table. He is strong and the tree is heavy: he drags it, and
     by halfway to the door he drops it to take a break, and he can't push
     the opened tree through the door. She can't lift the turkey,
     which is why she calls him. The cat is strong enough to dislodge
     ornaments with his paws.
   - **Every prop move has a means.** Nearly always it is a hand or a
     paw: the robot and his wife each have two hands, the cat has paws
     (he dislodges, never carries), and the dog has his mouth, which
     he uses once: to fetch the ornament that rolled furthest. The rest is
     physics: static electricity, gravity and the tree's spring. Hands
     are a limited resource: the tree and the turkey take both of his
     hands, and an ornament, a book, the bone or the cat's food takes
     one. So he heels the door shut, because both hands are on the tree.
   - **Agency is bounded by physics.** Every actor is still subject to
     the physics of the world. A cat can only knock ornaments, never place
     them. He can drag the tree, but not through a wall, and the opened
     tree is wider than the door, so it jams. She can't reach through a
     shut oven door, but she can gently open it. A carried prop has a
     size, and it passes an opening only if it fits.
4. Every prop is always somewhere, and it moves only through an event.
   Nothing vanishes or teleports between cuts.
5. Props remember what happened to them:
   - the opened tree stays open;
   - the knocked ornaments stay at the dog's paws;
   - the star stays on his antenna;
   - the pink ornament stays on his back until she takes it.
6. Props obey the same physics as the actors. The exceptions are the
   jokes: the tree springing open, and the ornaments zapping to him
   (the first one drifting) while his static charge lasts.
7. Props are chosen carefully, because they mostly distract from the
   action. The snow and the tree already say it's Christmas. The front
   of the house gets a simple string of lights. He hung them himself, and
   he isn't skilled enough for anything elaborate.
8. **The ornaments are the most important prop after the tree,** so
   their physics gets extra realism. They are durable and never break.
   The cat's short path through the tree and his swats send them toward
   the middle of the room, mostly downward; then physics carries them
   forward: the fall, a little bounce, and a roll that slows to wherever
   it stops. The dog reacts, moving away from the nearest ornament frame
   by frame, so the ornaments ending at his paws is an outcome, not a
   target.
9. **The books are a key prop.** Two books from the shelf go under the
   stand: a medium one under the west side when the tree leans west,
   then, when that tips it east, a smaller one under the east side.
   They get more detail than other props: not intricate, but more than
   a box. Show spines, covers and page edges.
10. Clues are planted, not pointed at. The pine needle on the cat's paw
   is small and true.

**In the code:**

- A world module holds the floor plan: rooms, walls, doors, the sill,
  the furniture, and every prop with its place.
- Props are state machines. For example, an ornament goes from the box,
  to hanging on the tree, to stuck on the robot, to the floor.

## Sound (and the lettering that stands in for it)

**Job:** the silent movie's punctuation.

**Principles:**

1. No chatter.
   - The robot grunts and sighs, and steam vents from him.
   - The dog woofs.
   - The cat is nearly silent.
   - The wife's call to the kitchen is the only spoken line.
2. A sound marks an event, not a mood, and it lands on that event's
   frame.
3. One sound at a time, except where chaos is the point: the cat's
   strike.
4. Pets sound like pets.
5. Silence is a sound. A beat of quiet sharpens a realisation.
6. For now, lettering stands in for sound.
   - It mirrors the sound track: one short comic word per sound event,
     and a speech bubble for her line.
   - It is small and sits by its source.
   - It is brief: gone in under a second, except her line.
   - It never covers the action.
   - Only words on the allow-list (story/lettering.js) may appear.

**In the code:** sound is a track of events. Each sound comes from a
story event and is never placed by hand. The lettering renders that
track.

## The script supervisor

**Job:** keep the film consistent with itself and with the story. In
the code, the script supervisor is the checks.

**Principles:**

1. **Continuity.** Positions, facings, what each character holds, props,
   the star, the pink ornament and mood all carry across cuts.
2. **State changes only through events.**
3. **Each character knows only what they could know.**
   - The dog saw the cat do it, but can't tell anyone.
   - The robot didn't see the strike.
   - The wife hears the ornaments fall from the kitchen and already
     suspects the cat; the clue confirms it.
4. **Every action fits its character's model and mood.** Each action has
   a stated reason, and an action without one fails the build.
5. **Solved problems stay solved.** There are no static gags after the
   zap, and no bare hands on the turkey after the mitts.
6. **The code is the script.** The beat sheet is generated from the
   code, and its times are computed.
7. **Every rule has an honest check.**
   - Each rule traces back to the showrunner's notes. A rule nobody gave
     is dropped, not worked around.
   - Each check is proven once by a planted error that it catches.
   - A check is never loosened to make an error go away.
8. **Report everything, ranked:** the moment, the shot and the rule.
9. **The supervisor fixes nothing.** Each error names the role that owns
   it:
   - blocking goes to the director;
   - framing to the crew;
   - a sliding foot to the actors;
   - a vanished prop to set and props;
   - a missing cut to the editor.

## The showrunner

**Job:** own the vision. The showrunner decides what the story is, who
the characters are and what's funny. The showrunner gives notes on cuts
and settles the story questions nobody else can. A co-director may join
later, with no code needed.

**What the other roles owe the showrunner:**

1. **One question at a time, each with a lean,** and only questions
   that are truly the showrunner's. Craft questions are settled from
   these principles.
2. **Every cut the showrunner sees is live**, after a cold review.
   Stubs with captions beat storyboards.
3. **A note is a class, not an instance.** It becomes a rule with a
   check, routed to the role that owns it, so it never has to be given
   twice.
4. **Settled stays settled.** The decisions live in these docs, and a
   fresh agent starts from them.
5. **Director's mode is the showrunner's tool.**
   - It opens on a landing page with a big "Just watch" button for every
     visitor; a saved key goes straight to director's mode.
   - It shows the full scene and uses horizontal space.
   - Any frame can be paused and commented on. The comment says which
     camera, what kind of shot, and why, correct by construction.
   - The timeline shows past comments in place, along with the
     director-only screenplay directions for each beat.

**In the code:** director's mode and the generated beat sheet read the
same shot plan, edit list and reasons the crew used. What the
showrunner sees is what was built.
