---
name: motion-type-machine
description: "Make a motion graphics film in the Type machine direction: only letters, stretched to fill the frame and cut hard on the beat. Use for launch videos, product films, promos, brand films and social ads when the user asks for Type machine, or for anything like: kinetic typography, text only, bold type, manifesto, announcement, poster, typographic film. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Type machine

The frame is a poster that keeps being reprinted. Words are the actors, the set and the camera. They fill every edge, squeeze each other and change colour on the beat. It should feel loud and exact.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Values change by hard step or in a straight line. Boundaries between words slide with a sine over 1 s. Nothing settles, nothing bounces. A hold is a whole number of beats: 1, 2 or 4.

**Camera:** None. Never move, scale or rotate the frame. Only the letters change size.

**Must keep:** letters only until the end card; every cut on a beat; every word touches the edges of its box.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `type-machine`. `src/film.js` then holds this style's toolkit (type() and fill()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: Quick colour cuts must not flash. Keep each full-frame colour for at least 0.25 s and avoid saturated red to black alternation.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
