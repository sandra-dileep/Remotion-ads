# Repo layout: what goes where

`<template>` = a template id such as `ai-lookbook`, `childrens-day`, `christmas`. Reel ids are `<template>-<base36 time>-<hex>`.

| Folder | Holds |
| --- | --- |
| `templates/<template>/image/` | image template material (stills, carousel or lookbook sheets, downloaded template previews) |
| `templates/<template>/video/` | video template: `template.json` (required, drives the pipeline), optional `audio/`, `text.json` |
| `templates/_example/` | `template.example.json` |
| `references/<template>/` | sample / reference videos and images for that template (also pose images, voice samples) |
| `references/<template>/misc/<reelId>/` | everything created while generating a reel: state.json, audio, showcase crops, render, QA frames, record.json |
| `screen-recordings/<template>/` | app screen recordings for that template |
| `app-assets/` | common app files: logo, icon, splash, app recording. Pipeline reads these first, then `data/brand/source/` (logo, splash, old ad); the recording comes from `screen-recordings/<template>/` first, then `app-assets/` |
| `data/` | common pipeline data: `brand/` (+ `brand/source/` logo, icon, splash, old ad), `music/`, `sfx/`, `pool/`, `learnings.json` |
| `output/<template>/` | finished reels only, named `<template>_vNN_<YYYY-MM-DD_HH-mm>.mp4` (+ `.txt` caption; `-QA-FAILED` suffix if QA failed) |
| `public/` | Remotion static files; must stay here |

Rules:
- Never put intermediates in `output/`; they go to `references/<template>/misc/`.
- Never put per-template files at the repo root or in `data/`; common ones go in `data/` or `app-assets/`.
- New output names come from `outputName()` in `pipeline/outputs.ts` (zero-padded version + local timestamp). All folder paths come from `pipeline/config.ts` and the helpers in `pipeline/outputs.ts`; do not hardcode paths.
- The file server serves `data/`, `output/` and `references/` (`/files/...`).
