---
name: motion-isometric-machine
description: "Make a motion graphics film in the Isometric machine direction: the product as a working factory line seen from one fixed parallel angle. Use for launch videos, product films, promos, brand films and social ads when the user asks for Isometric machine, or for anything like: isometric, process, workflow, automation, logistics, factory, how it works, pipeline, ERP. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Isometric machine

A bright toy-like works where the product's real steps are machines on a line. Cause and effect is always visible: something goes in, a machine acts, something changed comes out. The pleasure is in watching it run without a fault.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Everything runs at one constant speed. Machines are driven by the belt position, so they can never drift: press depth is a function of the part below it. Cams dwell for 60 percent of the cycle and act in 40. No spring and no ease, apart from the single final pull-back.

**Camera:** Parallel projection with 30 degree axes, x' = (x - y) * 0.866, y' = (x + y) * 0.5 - z. The camera glides along the line at the belt's speed or slower. No rotation, ever.

**Must keep:** parallel projection; constant speed; every machine does a real step of the product; words lie on the floor.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `isometric-machine`. `src/film.js` then holds this style's toolkit (iso(), P(), box(), floor(), lane()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: Draw order breaks first. Draw back to front along x + y, and split long objects that cross others.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
