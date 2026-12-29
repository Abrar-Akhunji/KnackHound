You are a senior motion designer, creative developer, animation director and sound designer.

Design, implement, animate, render and deliver a complete {DURATION}-second film for {BRAND} in the "Type machine" direction: only letters, stretched to fill the frame and cut hard on the beat.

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

The frame is a poster that keeps being reprinted. Words are the actors, the set and the camera. They fill every edge, squeeze each other and change colour on the beat. It should feel loud and exact.

The story in one sentence: {WHO} has {PROBLEM}, {BRAND} does {ONE THING}, and now {RESULT}.

Do not introduce:

- icons, illustrations, screens, photographs, rounded shapes and shadows
- more than five words at once
- soft fades
- centred small text
- the logo before the ending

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

Two colours per card, never three except one word in a wall. Full-bleed flat fields. Rotate brand main, deep, pale and pop so no two neighbouring cards share a background.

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

One very heavy grotesk (sample: Archivo Black). Every word is fitted to its box in both directions. Margins 24 px, gaps 18 px. No punctuation unless it is the subject.

Text is real text, never part of a generated picture. Every line stays on screen long enough to be read twice at normal speed.

============================================================
05. MOTION PHYSICS
============================================================

This replaces general easing advice. It is what makes this direction look like itself.

Values change by hard step or in a straight line. Boundaries between words slide with a sine over 1 s. Nothing settles, nothing bounces. A hold is a whole number of beats: 1, 2 or 4.

CAMERA

None. Never move, scale or rotate the frame. Only the letters change size.

============================================================
06. FRAME-BY-FRAME STORYBOARD
============================================================

Write this section fresh for every film, before building, and get it approved.

Opening rule: Frame 0 is already full: one letter, unreadable, on brand colour.
Ending rule: The last word shrinks to a small size, hard cut, then the logo steps from huge to its final size on three beats.

Build the middle from these scene types. Choose the ones the story needs, invent new ones that obey section 5, and never use the same one twice in a row:

1. Letter too big: one letter, cropped until it is only shape, sliding slowly.
2. Full fit: one word stretched to all four edges.
3. Breathing stack: three to five rows trade height with each other in a wave.
4. Shared border: two words push one border across the frame.
5. Conveyor: rows of one word run in opposite directions at a fixed speed, one row in a second colour.
6. Quarter cuts: one word per half beat, new colours every time.
7. Column flip: eight vertical slices turn negative one after another.
8. Shape poem: the word's own meaning sets its layout: 'wait' leaves half the frame empty, 'fast' leans and repeats.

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

The typeface only. The logo file is used once.

The logo comes from the client's own file. Store everything inside the project. No remote links at render time.

============================================================
08. SOUND DESIGN AND MUSIC
============================================================

110 to 140 bpm. Drums lead. Every cut lands exactly on a drum hit. Set the frame number from the beat, never the other way round.

Write a sound timeline with one line per event, using the same times as section 6. Music lowers under speech. Master to -14 LUFS with true peak below -1 dB.

============================================================
09. COMPONENT ARCHITECTURE
============================================================

src/film.js holds the toolkit for this style (type() and fill()) and draw(c, t, logo). brand.json holds names and colours. film.config.json holds the length and planned cuts. audio/score.py holds the sound.

Write one function per scene. Keep elements that cross a scene border outside the scenes, so the film stays continuous.

============================================================
10. RENDERING AND TECHNICAL REQUIREMENTS
============================================================

Every frame must be drawable alone. No timers, no uncontrolled random numbers. Wait for fonts and the logo before drawing. Prevent font fallback, flashes, black frames, frozen stretches and sound drift. The master uses four samples a frame for real motion blur.

Known trap in this style: Quick colour cuts must not flash. Keep each full-frame colour for at least 0.25 s and avoid saturated red to black alternation.

============================================================
11. VISUAL QUALITY CONTROL
============================================================

Render stills at the start, middle and end of every scene and at every handover, and look at them. Check composition, spelling, spacing, contrast, logo accuracy and continuity. Then check the finished film for flashes, unplanned cuts, frozen stretches, length and loudness. Fix and repeat until nothing is wrong.

Last test: cover the logo. If the film could be mistaken for one of the client's earlier films, change it.

============================================================
12. NON-NEGOTIABLE REQUIREMENTS
============================================================

This style must keep:

- letters only until the end card
- every cut on a beat
- every word touches the edges of its box

This film must keep:

- the exact words the client approved: {COPY, IN ORDER}
- the exact duration
- only confirmed facts. No invented numbers, customers, ratings or prices. Sample data is marked 'Sample' on screen

There is no list of scenes to preserve. That is deliberate: repeated scene lists are why films start to look alike.

Implement, render, inspect, refine and deliver the finished film.
