---
name: motion-paper-theatre
description: "Make a motion graphics film in the Paper theatre direction: a pop-up stage cut from card, animated by hand at 12 drawings a second. Use for launch videos, product films, promos, brand films and social ads when the user asks for Paper theatre, or for anything like: paper cut, papercraft, stop motion, pop-up book, handmade, craft, storybook. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Paper theatre

A small theatre built from thick coloured card and lit from the upper left. Every object is a cut sheet with a visible edge and a soft shadow on the sheet behind it. It should feel made on a table by careful hands. Charm comes from restraint: few pieces, each one readable as a silhouette.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Hold every drawing for 5 frames (12 a second). Quantise time first, then calculate everything from it. Add 1 to 2 px of position wobble per drawing. Hanging things swing as pendulums: 5 to 9 degrees, period 2.4 s, losing half the swing each period. Folds take 4 to 6 drawings. Nothing eases out softly for long and nothing overshoots.

**Camera:** One move only: a straight walk forward through the layers. Near layers grow about 8 times faster than far ones. The camera may stop. It never pans, tilts or rolls.

**Must keep:** 12 drawings a second; visible card thickness and one light direction; one forward camera; layers as the only transition.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `paper-theatre`. `src/film.js` then holds this style's toolkit (paper(), grain(), layer pattern inside paper()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: Shadows are measured in screen pixels, so scale them with the output size. If the grain moves, the picture shimmers.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
