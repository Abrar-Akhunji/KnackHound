---
name: motion-night-studio
description: "Make a motion graphics film in the Night studio direction: a real 3D object in the dark, revealed only by moving light. Use for launch videos, product films, promos, brand films and social ads when the user asks for Night studio, or for anything like: 3D, dark, premium, luxury, cinematic, hardware, product reveal, security, finance, dramatic light. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Night studio

A black studio, one object and one light at a time. The object hardly moves. Light finds an edge, crosses a surface, and lets us work out what it is. Expensive, slow and sure of itself.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** Lights move, objects barely do: under 0.13 radians a second. A light sweep takes 3 to 4 s with a smooth start and stop. A light switching on takes 0.2 s, and off 0.3 s. Between shots, hold 0.2 to 0.4 s of full black.

**Camera:** Long lens, 85 mm feel. One push of about 3 percent a second. Never orbit.

**Must keep:** black studio; one object at a time; light as the only performer; silence before the logo.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `night-studio`. `src/film.js` then holds this style's toolkit (night() shader, rb(), sm(), strip()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: Dark films show banding. Keep the master at a high bitrate and add faint grain if you see steps in the background.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
