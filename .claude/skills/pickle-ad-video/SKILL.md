---
name: pickle-ad-video
description: Create a vertical ad video for the Pickle app from reference reels in references/<template>/, using the template previews, real app screen recordings and (only when needed) on-screen text, voice-over, music and sound effects. Use when asked to make, remix or version an ad / reel / promo for Pickle for a template such as christmas, childrens-day or ai-lookbook.
---

# Pickle ad video

Make a 9:16 ad for the Pickle app. Read `CLAUDE.md` first: it says which folder holds what. `<t>` below is the template id (lowercase kebab-case, e.g. `christmas`).

## Inputs and where they live

| Need | Look in |
| --- | --- |
| Reference reels to study and imitate (pacing, hook, structure) | `references/<t>/*.mp4` (also reference images) |
| What the template produces (stills, previews) | `templates/<t>/image/`, `templates/<t>/video/` |
| The app in use (upload, pick template, generating, result) | `screen-recordings/<t>/`, else `app-assets/app-recording.mp4` |
| Logo, splash, store badges | `app-assets/`, `data/brand/` (`brand/source/` has the old ad the badges are cut from) |
| Music, sound effects | `data/music/` (+ `library.json`), `data/sfx/`; own audio in `templates/<t>/video/audio/` |
| Template metadata (name, accent colour, hashtags, BPM, voice) | `templates/<t>/video/template.json` |

Never edit or delete anything in `references/`, `templates/` or `screen-recordings/`. Copy what you need (e.g. `ffmpeg` a trimmed, audio-stripped clip into `public/<t>/ref/`).

## Steps

1. **Confirm the brief.** Template id, length (default 15-30 s), language (English / Hindi), goal (install, awareness), any must-include. Ask only if it changes the build; otherwise pick sensible defaults and state them.
2. **Study the references.** For each reel in `references/<t>/`: `ffprobe` for duration and size, then extract a contact sheet (`ffmpeg -vf fps=1,scale=270:-1,tile=8x`) and look at it. Note the hook (first 3 s), cut rhythm, text style, audio feel, and where the product shows. Find the usable segment of each (the part with no baked-in third-party logo, watermark, brand name, price or contact text; note where that segment ends).
3. **Check the assets.** Probe the screen recording for the usable moments (template pick, photo upload, generating, result) and note start times and playback speed. Look at the template previews you will show. Warn if something is missing (no recording for the template, no music).
4. **Write a short storyboard** with times, before building: hook (0-3 s) -> app demo from the recording -> template results -> logo + store badges / CTA. Keep important text inside the safe zone (see `src/shared/layout.ts`). Show it to the user if the brief was open-ended.
5. **Text and sound, only if the ad needs them.**
   - On-screen text: 2-4 words per line, sentence case, no emoji, no exclamation marks, readable on mobile.
   - Voice-over: use the pipeline TTS (`pipeline/stages/voiceover.ts`; ElevenLabs when `ELEVENLABS_API_KEY` is set, else Edge neural voice). Child/Indian-English voice defaults are in `template.json`.
   - Music: pick a track from `data/music/library.json` by mood; use only licensed tracks and record the track id. Sound effects from `data/sfx/` timed to cuts.
   - A silent or music-only ad is fine when the reference reels work that way.
   **Reference reels are the base of the ad.** Use their real footage as the theme: sharp for the hook, then blurred and dimmed behind the app demo, results and end card (freeze the last usable frame if the clip is short). Cover or avoid third-party branding; keep reference audio out (use our own music and voice-over). Where a reference shows a phone, put the Pickle screen recording over its screen. One ad per reference style, each in the requested languages. Working example: `src/christmas/ChristmasAd.tsx`, `src/christmas/script.ts`, `pipeline/christmas-vo.ts`, `pipeline/christmas-render.ts`, `pipeline/christmas-review.ts` (contact sheets to `references/<t>/misc/review/`).
6. **Build in Remotion.** Follow `src/childrens-day/` (`script.ts` for timing, `kit.tsx` for parts, one `<Name>.tsx` per ad) or the lookbook `Reel` in `src/Reel.tsx`. Put a new ad in `src/<t>/`, register it in `src/Root.tsx`, copy the needed static files into `public/<t>/` and use `staticFile`. 1080x1920, 30 fps, H.264. Use `npm run dev` to preview.
7. **Render and normalise.** Render, then loudnorm to -14 LUFS / -2 dBTP (see `pipeline/childrens-day-render.ts` and `pipeline/ff.ts`). Final file goes to `output/<t>/` named with `outputName(<t>, <slug>)` from `pipeline/outputs.ts` (e.g. `christmas-gift-ad_v01_2026-12-11_14-30.mp4`); never overwrite an earlier version. Intermediates (raw renders, contact sheets, storyboards, audio) go to `references/<t>/misc/`, not `output/`.
8. **Check before handing over.** Contact sheet of the final; confirm duration, resolution, loudness, no text cut off at the edges, audio not clipping, the logo and store badges legible at the end. Add a caption + hashtags `.txt` next to the mp4 (hashtags from `template.json`).
9. **Report:** output path, length, what each reference contributed, which recording and music were used, anything you assumed or could not do.

## Rules

- Product claims must match what the app really does in the recording; do not invent features.
- Only show people from consented or template-generated imagery. If a reference reel contains third-party branding that cannot be cut or covered, drop that segment and tell the user. Reference reels' rights are the user's call: say once in the report which reels were used as footage.
- Keep the AI disclosure in the caption (`config.disclosure`); on-video only if `SHOW_AI_DISCLOSURE_ON_VIDEO=true`.
- Do not publish or post anything; delivering the file is the end.
