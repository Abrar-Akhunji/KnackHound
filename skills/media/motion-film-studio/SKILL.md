---
name: motion-film-studio
description: "Run any motion graphics or launch video project from brief to finished MP4, and choose between eight very different art directions. Use whenever the user asks for a launch video, product film, promo, showreel, explainer or animated ad and has not named a style, asks which motion style fits, says their videos all look the same, or asks to render, check or log a film. The eight motion-* style skills depend on this one."
license: MIT
---

# Motion film studio

Every film uses the same careful production steps and a different art direction. The steps are here. The directions are in eight sibling skills.

## Choose a direction

Each style is a separate skill in a folder beside this one. Install the one you choose as well, for example `npx knackhound add media/motion-liquid`. Paths below are relative to this skill's folder.

| Skill | Look | Suits |
|---|---|---|
| `motion-paper-theatre` | a pop-up stage cut from card, animated by hand at 12 drawings a second | pop-up book, handmade, craft, storybook |
| `motion-single-take` | one product screen in real space, filmed as one unbroken camera move | app film, screen close-up, one shot, no cuts |
| `motion-type-machine` | only letters, stretched to fill the frame and cut hard on the beat | manifesto, announcement, poster, typographic film |
| `motion-isometric-machine` | the product as a working factory line seen from one fixed parallel angle | factory, how it works, pipeline, ERP |
| `motion-one-line` | a single stroke that draws the entire film and never lifts | emotional, founder story, healthcare, charity |
| `motion-liquid` | one body of colour that splits, joins and floods the frame | wellness, beauty, voice AI, calm |
| `motion-print-riot` | two inks, coarse dots, torn paper and cut-out letters at 8 frames a second | fashion, music, event, youth |
| `motion-night-studio` | a real 3D object in the dark, revealed only by moving light | product reveal, security, finance, dramatic light |

Run `python3 scripts/film_log.py list` first and leave out directions used recently for this client. Offer two or three that fit the story, say why in one line each, and recommend one. If the user already named one, use it.

## Order of work

1. **Facts.** Read the client's site, brief and files. Write `FACTS.md` with a source for every claim. Ask about anything unclear in one round: length, format, voice or no voice, what must not be shown, the call to action. Never fill a gap with a guess, because a wrong claim in a launch film is public.
2. **Storyboard.** Fill the style's 12-section prompt as `production-prompt.md`. Then describe the film in `storyboard.json` (fields are explained in the script) and run `python3 scripts/film_log.py check storyboard.json`. If it reports a repeat, change the idea, not the wording.
3. **Approval.** Show the user the storyboard with exact words and times, and wait for a yes. Changes are cheap here and slow later.
4. **Project.** `scripts/new_film.sh <new folder> <style>`. Then put the logo at `public/logo.svg`, fill `brand.json` (including the logo's width divided by height), and set the length and planned cuts in `film.config.json`.
5. **Build.** Write scenes in `src/film.js`. Look at stills often: `SCALE=.25 node stills.mjs sheet.png 4 0 1.5 3 5`. Open the image and judge it.
6. **Voice, if wanted.** Record phrases as separate files, measure where each word starts, and time the picture to the words. Check that the voice plan allows commercial use, and tell the user if it does not.
7. **Sound.** Write `audio/score.py` with `soundkit.py`, then `python3 audio/score.py && audio/master.sh`. Everything is synthesised, so there is nothing to license.
8. **Render.** `./render.sh draft work out/draft.mp4`, fix, then `./render.sh master work out/film.mp4`.
9. **Check.** `python3 scripts/check_film.py out/film.mp4 <seconds> --cuts 1.0,2.5 --sheet out/sheet.jpg`. Look at the sheet as well. The script cannot judge beauty and you cannot hear the mix, so ask the user to listen.
10. **Log.** After approval run `python3 scripts/film_log.py add storyboard.json`. This is what keeps the next film different. The log is one file at `~/.claude/motion-films/log.json`.

## Rules that hold in every direction

- Ten moves are banned because they are what makes product films look alike: a headline on the left with a card on the right; rows of floating pills; a wall of rounded tiles; an object travelling along a curve; a centred logo stacked over a phone number; words rising one by one from behind an edge; spring or overshoot settling; one small object that leads from scene to scene; an arrow cursor that clicks; flat rounded cards seen front-on.
- Never reuse a sample's story, timing or layout.
- Brand colours, logo and words come from the client. The style decides how they move.
- Mark sample data on screen. No invented numbers, testimonials or badges.

## Needs

macOS or Linux with zsh, Node 20 or newer, npm, ffmpeg, Python 3 with numpy, scipy and soundfile. If the project path contains a space, the render browser can stall. `remotion.config.ts` then uses a copy at `~/Library/Caches/remotion-film/chrome-headless-shell/` if it exists. Remotion is free for companies of up to 3 people, larger ones need its paid licence.

