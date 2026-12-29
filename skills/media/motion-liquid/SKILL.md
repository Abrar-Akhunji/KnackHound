---
name: motion-liquid
description: "Make a motion graphics film in the Liquid direction: one body of colour that splits, joins and floods the frame. Use for launch videos, product films, promos, brand films and social ads when the user asks for Liquid, or for anything like: fluid, blob, metaball, morph, organic, smooth, soft, wellness, beauty, voice AI, calm. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Liquid

The film is one mass of thick, glowing liquid. It divides to show many things and joins to show one. Scene changes happen because the liquid covers the frame and becomes the next ground.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Overdamped and heavy. Every move takes 1 to 1.3 s with cubic ease in and out. Drops stay joined by a neck until they are about 2.2 radii apart, then part. A constant slow breathing of 3 percent, period 3 s. Never bounce.

**Camera:** Still. At most a 3 percent slow push. The liquid moves, not the frame.

**Must keep:** one body only; volume looks conserved; flooding is the only scene change.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `liquid`. `src/film.js` then holds this style's toolkit (liquid() field) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: A soft wide edge looks cheap at full size. Raise the edge multiplier when you raise the resolution.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
