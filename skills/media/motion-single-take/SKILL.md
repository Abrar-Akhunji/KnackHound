---
name: motion-single-take
description: "Make a motion graphics film in the Single take direction: one product screen in real space, filmed as one unbroken camera move. Use for launch videos, product films, promos, brand films and social ads when the user asks for Single take, or for anything like: product demo, UI walkthrough, SaaS, dashboard, app film, screen close-up, one shot, no cuts. Also use when the user wants a film that looks different from their earlier ones and this look suits the brand. Works with the motion-film-studio skill, which must be installed too."
license: MIT
---

# Single take

The interface is a physical object in a quiet room. A heavy camera on a crane studies it, then dives until one row fills the frame and one state changes. The film is about attention: a big calm move, then one tiny event that matters.

Good results come from obeying the physics below. They matter more than the drawing style, because movement is what makes two films feel the same.

**Motion:** All motion belongs to the camera. Each move takes 1.1 to 2.6 s and eases in and out equally (cubic). Moves overlap by 0.2 to 0.4 s so the camera never fully stops until the event. Hold still 0.8 to 1.4 s on the event. Interface changes take 0.15 s.

**Camera:** Focal length equal to about 50 mm. Yaw between -36 and +30 degrees, pitch under 8, no roll. Path: 2.2 times close on an unknown surface, rise to 0.8 times, dive to 3.4 times on one element, leave.

**Must keep:** no cut from the first frame to the logo; one event the whole film points at; the camera as the only performer.

## Steps

1. Read `../motion-film-studio/SKILL.md` (if it is missing, install it: `npx knackhound add media/motion-film-studio`) and follow its order of work: facts, storyboard, approval, build, sound, checks.
2. Copy `references/prompt.md` into the project as `production-prompt.md` and fill every field. Write section 6 fresh for this film. This is the document the user approves.
3. Start the project with style name `single-take`. `src/film.js` then holds this style's toolkit (take() camera keys and ui()) and an 8-second sample.
4. Keep the toolkit and replace the sample's scenes, words and timings. Render the sample once with `./render.sh draft work out/sample.mp4` to see the style move. It shows technique only. Copying its story would make every film alike again.
5. Known trap: A bitmap goes soft in the dive. The toolkit switches to live vector drawing when the camera is square-on. Keep that.

## Files

- `references/prompt.md`: the full 12-section production prompt. It also works on its own if pasted into another tool.
- `assets/film.js`, `assets/score.py`, `assets/fonts/`: toolkit, sample sound and open-licence fonts.
