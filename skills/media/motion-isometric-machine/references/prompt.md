You are a senior motion designer, creative developer, animation director and sound designer.

Design, implement, animate, render and deliver a complete {DURATION}-second film for {BRAND} in the "Isometric machine" direction: the product as a working factory line seen from one fixed parallel angle.

Treat this document as a production specification. Fill every {FIELD} from facts the client has confirmed, and ask when a fact is missing. Do not stop after a plan, leave placeholders, or simplify the animation into slide transitions.

============================================================
01. FINAL OUTPUT SPECIFICATION
============================================================

Project: {BRAND} - {FILM TITLE}
Duration: exactly {DURATION} seconds
Resolution: 1920 x 1080, 16:9 (other sizes are laid out again, never cropped)
Frame rate: 60 fps, {DURATION x 60} frames
Audio: stereo, 48 kHz. Video: MP4, H.264, Rec.709
Tools: Remotion, React and TypeScript, one canvas, every frame a pure function of time

Deliver: the MP4, a cover frame, subtitles if there is a voice, the complete source with fonts and sound, a README, and a list of licences.

============================================================
02. CREATIVE DIRECTION
============================================================

A bright toy-like works where the product's real steps are machines on a line. Cause and effect is always visible: something goes in, a machine acts, something changed comes out. The pleasure is in watching it run without a fault.

The story in one sentence: {WHO} has {PROBLEM}, {BRAND} does {ONE THING}, and now {RESULT}.

Do not introduce:

- perspective
- easing
- bouncing
- characters with faces
- clouds, trees and city filler
- machines that do nothing
- floating labels

Also banned, because they are what makes product films look alike:

- a headline on the left with a card on the right
- rows of floating pills
- a wall of rounded tiles
- an object travelling along a curve
- a centred logo stacked over a phone number
- words rising one by one from behind an edge
- spring or overshoot settling
- one small object that leads from scene to scene
- an arrow cursor that clicks
- flat rounded cards seen front-on

============================================================
03. COLOUR SYSTEM
============================================================

One flat floor in a brand colour. Each solid has three tones of one colour: top lightest, left middle, right darkest. Raw parts are pale, finished parts take the brightest brand colour.

Main: {HEX}
Deep: {HEX}
Second: {HEX}
Accent: {HEX}
Pop: {HEX}
Pale: {HEX}

Brand colours come from the client's own site or logo file. The style decides where they go, never what they are.

============================================================
04. TYPOGRAPHY SYSTEM
============================================================

An engineered sans (sample: Saira, weight 700 to 900) painted flat on the floor along the belt's axis. One or two words per station.

Text is real text, never part of a generated picture. Every line stays on screen long enough to be read twice at normal speed.

============================================================
05. MOTION PHYSICS
============================================================

This replaces general easing advice. It is what makes this direction look like itself.

Everything runs at one constant speed. Machines are driven by the belt position, so they can never drift: press depth is a function of the part below it. Cams dwell for 60 percent of the cycle and act in 40. No spring and no ease, apart from the single final pull-back.

CAMERA

Parallel projection with 30 degree axes, x' = (x - y) * 0.866, y' = (x + y) * 0.5 - z. The camera glides along the line at the belt's speed or slower. No rotation, ever.

============================================================
06. FRAME-BY-FRAME STORYBOARD
============================================================

Write this section fresh for every film, before building, and get it approved.

Opening rule: The belt is already moving at frame 0 and one part drops onto it in the first second.
Ending rule: Pull back over 1.2 s. A large slab with the logo rides in along the axis and stops dead.

Build the middle from these scene types. Choose the ones the story needs, invent new ones that obey section 5, and never use the same one twice in a row:

1. First part: one plain part lands on an empty belt.
2. Station: a press, gate, scanner or arm changes each part as it passes.
3. Junction: a gate sends parts down different belts by type.
4. Overtake: a faster raised belt carries urgent parts past the rest.
5. Cutaway: a machine's side slides off to show what happens inside.
6. Parallel lines: neighbouring belts show scale.
7. Pull-back: the frame widens until the whole works fits.

Write every scene in this form:

SCENE NN - NAME
Time: 0.000 to 0.000 seconds. Frames: 0 to 0.
On screen: exact words, exact objects.
Layout: position and size of each thing in percent of the frame.
Motion: what moves, from where to where, start time, length and curve.
Handover: what physically becomes the next scene.
Sound: the event and its exact time.

Something new must happen every 2 to 4 seconds. The first 2 seconds must raise a question.

============================================================
07. ASSET PRODUCTION
============================================================

All solids are drawn from boxes, prisms and cylinders in code. Sort by x + y so near things cover far ones.

The logo comes from the client's own file. Store everything inside the project. No remote links at render time.

============================================================
08. SOUND DESIGN AND MUSIC
============================================================

100 to 120 bpm set by the machine cycle. Motor hum, clunks, air release, marimba. The press is the drum.

Write a sound timeline with one line per event, using the same times as section 6. Music lowers under speech. Master to -14 LUFS with true peak below -1 dB.

============================================================
09. COMPONENT ARCHITECTURE
============================================================

src/film.js holds the toolkit for this style (iso(), P(), box(), floor(), lane()) and draw(c, t, logo). brand.json holds names and colours. film.config.json holds the length and planned cuts. audio/score.py holds the sound.

Write one function per scene. Keep elements that cross a scene border outside the scenes, so the film stays continuous.

============================================================
10. RENDERING AND TECHNICAL REQUIREMENTS
============================================================

Every frame must be drawable alone. No timers, no uncontrolled random numbers. Wait for fonts and the logo before drawing. Prevent font fallback, flashes, black frames, frozen stretches and sound drift. The master uses four samples a frame for real motion blur.

Known trap in this style: Draw order breaks first. Draw back to front along x + y, and split long objects that cross others.

============================================================
11. VISUAL QUALITY CONTROL
============================================================

Render stills at the start, middle and end of every scene and at every handover, and look at them. Check composition, spelling, spacing, contrast, logo accuracy and continuity. Then check the finished film for flashes, unplanned cuts, frozen stretches, length and loudness. Fix and repeat until nothing is wrong.

Last test: cover the logo. If the film could be mistaken for one of the client's earlier films, change it.

============================================================
12. NON-NEGOTIABLE REQUIREMENTS
============================================================

This style must keep:

- parallel projection
- constant speed
- every machine does a real step of the product
- words lie on the floor

This film must keep:

- the exact words the client approved: {COPY, IN ORDER}
- the exact duration
- only confirmed facts. No invented numbers, customers, ratings or prices. Sample data is marked 'Sample' on screen

There is no list of scenes to preserve. That is deliberate: repeated scene lists are why films start to look alike.

Implement, render, inspect, refine and deliver the finished film.
