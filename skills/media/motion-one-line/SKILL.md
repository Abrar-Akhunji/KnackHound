---
name: motion-one-line
description: "Make a motion graphics film in the One line direction: a single stroke that draws the entire film and never lifts. Use for launch videos, product films, promos, brand films and social ads when the user asks for One line, or for anything like: line art, line drawing, single line, minimal, hand drawn, emotional, founder story, healthcare, charity. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# One line

One line starts and does not stop. It becomes a voice, a letter, a road, a home. The camera follows the pen, so we never know what is being drawn until it is finished. Quiet, warm and patient.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Position is distance along one path. The pen runs at 1.0 on straights, 0.6 on curves and 0.35 at corners. It pauses 0.2 s before a change of subject. Line weight is constant at about 9 px at the working distance.

**Camera:** The camera follows an average of the path from 70 points behind the pen to 24 ahead, so it leads slightly and never jitters. Scale 1.55 while following, and pull back to about 0.47 to reveal everything.

**Must keep:** one unbroken path; pen speed changes with shape; nothing appears that the line did not draw, except the sentence and the logo.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `one-line`. `src/film.js` then holds this style's toolkit (LINE path builder and line()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: A move without drawing is a cheat people notice. If a route is impossible, retrace an edge or change the object.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
