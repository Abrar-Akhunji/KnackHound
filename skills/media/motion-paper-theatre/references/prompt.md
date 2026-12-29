You are a senior motion designer, creative developer, animation director and sound designer.

Design, implement, animate, render and deliver a complete {DURATION}-second film for {BRAND} in the "Paper theatre" direction: a pop-up stage cut from card, animated by hand at 12 drawings a second.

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

A small theatre built from thick coloured card and lit from the upper left. Every object is a cut sheet with a visible edge and a soft shadow on the sheet behind it. It should feel made on a table by careful hands. Charm comes from restraint: few pieces, each one readable as a silhouette.

The story in one sentence: {WHO} has {PROBLEM}, {BRAND} does {ONE THING}, and now {RESULT}.

Do not introduce:

- gradients on objects
- outlines
- glossy light
- perfect smooth motion
- thin details that scissors could not cut
- blur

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

Five to seven flat card colours. Brand main and second colour take the big land and stage layers, the accent takes the sky, the brightest brand colour is saved for the one thing that matters in each scene. White card for characters and letters.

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

A heavy display face that looks cut from card (sample: Bowlby One). Letters live on card strips that hang from threads or stand on tabs. Six words at most on one strip. Size 90 to 140 px.

Text is real text, never part of a generated picture. Every line stays on screen long enough to be read twice at normal speed.

============================================================
05. MOTION PHYSICS
============================================================

This replaces general easing advice. It is what makes this direction look like itself.

Hold every drawing for 5 frames (12 a second). Quantise time first, then calculate everything from it. Add 1 to 2 px of position wobble per drawing. Hanging things swing as pendulums: 5 to 9 degrees, period 2.4 s, losing half the swing each period. Folds take 4 to 6 drawings. Nothing eases out softly for long and nothing overshoots.

CAMERA

One move only: a straight walk forward through the layers. Near layers grow about 8 times faster than far ones. The camera may stop. It never pans, tilts or rolls.

============================================================
06. FRAME-BY-FRAME STORYBOARD
============================================================

Write this section fresh for every film, before building, and get it approved.

Opening rule: Closed curtains fill frame 0. They part by 0.9 s.
Ending rule: Three card layers close around a rough window. A white sheet slides up inside it carrying the logo.

Build the middle from these scene types. Choose the ones the story needs, invent new ones that obey section 5, and never use the same one twice in a row:

1. Curtain layers part: six card folds per side slide out in eight steps while the stage is already alive behind them.
2. Threaded traveller: the key object hangs from a thread and swings across, slowing as it nears its target.
3. Pop-up fold: buildings or product shapes stand up from the ground line, back row first, 2 drawings apart.
4. Turned page: the whole scene folds down along its base and a new sheet stands up behind it.
5. Window lights: small cut-outs change colour one at a time to show many people being reached.
6. Shadow scene: a lamp moves behind one sheet and the story plays as shadows for a few seconds.
7. Layer iris: nested sheets with rough holes close in steps around one point.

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

Everything is drawn as vector shapes. Add one repeating paper-fibre texture over the whole frame at 8 to 12 percent. Photographs only if cut out with a white border and mounted on card.

The logo comes from the client's own file. Store everything inside the project. No remote links at render time.

============================================================
08. SOUND DESIGN AND MUSIC
============================================================

90 to 110 bpm. Small upright piano, plucked strings, wood blocks. Effects are card sliding, scissors, a thread creak and soft thuds. Each fold and landing has its own sound.

Write a sound timeline with one line per event, using the same times as section 6. Music lowers under speech. Master to -14 LUFS with true peak below -1 dB.

============================================================
09. COMPONENT ARCHITECTURE
============================================================

src/film.js holds the toolkit for this style (paper(), grain(), layer pattern inside paper()) and draw(c, t, logo). brand.json holds names and colours. film.config.json holds the length and planned cuts. audio/score.py holds the sound.

Write one function per scene. Keep elements that cross a scene border outside the scenes, so the film stays continuous.

============================================================
10. RENDERING AND TECHNICAL REQUIREMENTS
============================================================

Every frame must be drawable alone. No timers, no uncontrolled random numbers. Wait for fonts and the logo before drawing. Prevent font fallback, flashes, black frames, frozen stretches and sound drift. The master uses four samples a frame for real motion blur.

Known trap in this style: Shadows are measured in screen pixels, so scale them with the output size. If the grain moves, the picture shimmers.

============================================================
11. VISUAL QUALITY CONTROL
============================================================

Render stills at the start, middle and end of every scene and at every handover, and look at them. Check composition, spelling, spacing, contrast, logo accuracy and continuity. Then check the finished film for flashes, unplanned cuts, frozen stretches, length and loudness. Fix and repeat until nothing is wrong.

Last test: cover the logo. If the film could be mistaken for one of the client's earlier films, change it.

============================================================
12. NON-NEGOTIABLE REQUIREMENTS
============================================================

This style must keep:

- 12 drawings a second
- visible card thickness and one light direction
- one forward camera
- layers as the only transition

This film must keep:

- the exact words the client approved: {COPY, IN ORDER}
- the exact duration
- only confirmed facts. No invented numbers, customers, ratings or prices. Sample data is marked 'Sample' on screen

There is no list of scenes to preserve. That is deliberate: repeated scene lists are why films start to look alike.

Implement, render, inspect, refine and deliver the finished film.
