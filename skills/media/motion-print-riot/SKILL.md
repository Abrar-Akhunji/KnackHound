---
name: motion-print-riot
description: "Make a motion graphics film in the Print riot direction: two inks, coarse dots, torn paper and cut-out letters at 8 frames a second. Use for launch videos, product films, promos, brand films and social ads when the user asks for Print riot, or for anything like: halftone, risograph, collage, punk, zine, grunge, retro print, fashion, music, event, youth. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Print riot

A film that looks printed, torn up and pasted back together. Two inks overlap to make a third. Registration is wrong on purpose. Loud, funny and confident, with every frame good enough to be a poster.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Quantise time to 8 drawings a second. Each drawing shifts position by up to 5 px and rotation by up to 9 degrees. Nothing eases. Things are there or they are not. One registration jump per scene.

**Camera:** Locked off. The paper may jump by a few pixels, and one hard punch-in to 1.25 times is allowed.

**Must keep:** two inks and paper only; 8 drawings a second; visible dots and wrong registration; hard cuts.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `print-riot`. `src/film.js` then holds this style's toolkit (riot(), dots(), torn(), word(), tint()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: Eight drawings a second with full-frame colour changes can strobe. Hold any full-frame colour for at least 0.5 s.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
