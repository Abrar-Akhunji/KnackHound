You are a senior motion designer, creative developer, animation director and sound designer.

Design, implement, animate, render and deliver a complete {DURATION}-second film for {BRAND} in the "Print riot" direction: two inks, coarse dots, torn paper and cut-out letters at 8 frames a second.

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

A film that looks printed, torn up and pasted back together. Two inks overlap to make a third. Registration is wrong on purpose. Loud, funny and confident, with every frame good enough to be a poster.

The story in one sentence: {WHO} has {PROBLEM}, {BRAND} does {ONE THING}, and now {RESULT}.

Do not introduce:

- smooth motion
- more than two inks plus black
- gradients that are not dots
- clean drop shadows
- rounded corners
- digital glitch effects
- tidy grids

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

Two brand inks printed with multiply so the overlap makes a third colour. Warm uncoated paper. Near-black only for cut-out letters and labels.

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

Heavy grotesk mixed with a fat serif (sample: Archivo Black and Abril Fatface), one letter per scrap for key words. Labels are reversed out of a black strip, tilted 3 to 6 degrees.

Text is real text, never part of a generated picture. Every line stays on screen long enough to be read twice at normal speed.

============================================================
05. MOTION PHYSICS
============================================================

This replaces general easing advice. It is what makes this direction look like itself.

Quantise time to 8 drawings a second. Each drawing shifts position by up to 5 px and rotation by up to 9 degrees. Nothing eases. Things are there or they are not. One registration jump per scene.

CAMERA

Locked off. The paper may jump by a few pixels, and one hard punch-in to 1.25 times is allowed.

============================================================
06. FRAME-BY-FRAME STORYBOARD
============================================================

Write this section fresh for every film, before building, and get it approved.

Opening rule: Frame 0 is the halftone picture, already printed in one ink. The second ink hits within half a second.
Ending rule: A clean sheet: the logo prints in ink one, then ink two, both out of place, then snaps into register between print marks.

Build the middle from these scene types. Choose the ones the story needs, invent new ones that obey section 5, and never use the same one twice in a row:

1. Halftone portrait: one large picture in dots, second ink offset by 7 px.
2. Label slap: a black strip hits the picture on the beat.
3. Torn window: a ripped band opens across the sheet and things run through it.
4. Ransom word: a word built from mismatched cut-out letters that reshuffle.
5. Contact strip: one action as a row of repeated prints with small differences.
6. Overprint: the second ink slams down and completes the image.
7. Stamp: a final word is stamped at an angle.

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

Real photographs work very well here because the dots hide low quality. Use only pictures you have the right to use. Dot spacing 33 to 40 px at 1920 wide, screens at 17 and 63 degrees.

The logo comes from the client's own file. Store everything inside the project. No remote links at render time.

============================================================
08. SOUND DESIGN AND MUSIC
============================================================

110 to 150 bpm breakbeat. Stapler, photocopier, tape, paper rip, slaps. Every appearance has a physical sound.

Write a sound timeline with one line per event, using the same times as section 6. Music lowers under speech. Master to -14 LUFS with true peak below -1 dB.

============================================================
09. COMPONENT ARCHITECTURE
============================================================

src/film.js holds the toolkit for this style (riot(), dots(), torn(), word(), tint()) and draw(c, t, logo). brand.json holds names and colours. film.config.json holds the length and planned cuts. audio/score.py holds the sound.

Write one function per scene. Keep elements that cross a scene border outside the scenes, so the film stays continuous.

============================================================
10. RENDERING AND TECHNICAL REQUIREMENTS
============================================================

Every frame must be drawable alone. No timers, no uncontrolled random numbers. Wait for fonts and the logo before drawing. Prevent font fallback, flashes, black frames, frozen stretches and sound drift. The master uses four samples a frame for real motion blur.

Known trap in this style: Eight drawings a second with full-frame colour changes can strobe. Hold any full-frame colour for at least 0.5 s.

============================================================
11. VISUAL QUALITY CONTROL
============================================================

Render stills at the start, middle and end of every scene and at every handover, and look at them. Check composition, spelling, spacing, contrast, logo accuracy and continuity. Then check the finished film for flashes, unplanned cuts, frozen stretches, length and loudness. Fix and repeat until nothing is wrong.

Last test: cover the logo. If the film could be mistaken for one of the client's earlier films, change it.

============================================================
12. NON-NEGOTIABLE REQUIREMENTS
============================================================

This style must keep:

- two inks and paper only
- 8 drawings a second
- visible dots and wrong registration
- hard cuts

This film must keep:

- the exact words the client approved: {COPY, IN ORDER}
- the exact duration
- only confirmed facts. No invented numbers, customers, ratings or prices. Sample data is marked 'Sample' on screen

There is no list of scenes to preserve. That is deliberate: repeated scene lists are why films start to look alike.

Implement, render, inspect, refine and deliver the finished film.
