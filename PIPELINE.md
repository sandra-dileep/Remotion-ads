# Trend-to-Reel pipeline

Implements the "Trend-to-Reel Ad Pipeline" doc. Template published -> reel awaiting approval, no human work until the review gate.

```
webhook -> [showcase assets || script (LLM)] -> [voiceover (TTS) || music] -> Remotion assembly
        -> loudness normalise -> automated QA (10 checks) -> human approval -> Instagram publish
        -> 48h insights -> learnings.json -> next script prompt
```

## Folder layout

```
templates/<templateId>/{image,video}/   template definitions (video/template.json drives the pipeline)
references/<templateId>/                sample + reference videos / images per template
references/assets/                      (empty) reference assets
app-assets/                             (empty) app assets: logo and other common app files
screen-recordings/<templateId>/         app screen recordings for that template
data/                                   common app data: brand/ (logo etc. in brand/source), music/, sfx/, pool/, learnings.json
output/<templateId>/                    finished reels: <templateId>_vNN_<YYYY-MM-DD_HH-mm>.mp4 + .txt caption
references/<templateId>/misc/           everything made along the way, per reel (state, audio, showcase, render, QA frames)
public/                                 Remotion static files (must stay here)
```

## Run it

```bash
npm run setup            # mock model pool, music library, logo, Studio preview assets
npm run pipeline:demo    # full run, every service mocked, auto-approves, dry-run publish
npm run dev              # Remotion Studio: the "Reel" composition with sample props
npm run pipeline:serve   # webhook server + review page on :4300
npm run pipeline:learn   # pull insights, update data/learnings.json (add -- --mock-insights to demo)
npm run typecheck
```

Trigger a reel:

```bash
curl -XPOST localhost:4300/webhook/template-published -H "x-webhook-secret: $WEBHOOK_SECRET" \
  -d '{"templateId":"glow-up","templateName":"Glow Up Template","trendName":"Glow Up","styleKeywords":["golden hour"],"category":"portrait","hashtags":["glowup"],"accentColor":"#ff3d81","usageCountToday":1240}'
```

Review page: `/review/<reelId>?token=$REVIEW_TOKEN` (watch, pick hook variant, edit caption, approve / reject with reason).
Choosing a different hook re-voices scene 1, re-renders and re-runs QA before posting.

## Where each doc section lives

| Doc section | Code |
| --- | --- |
| Ad concept, 5-scene storyboard, slots | `src/Reel.tsx`, `src/scenes/*`, timing + safe zone in `src/shared/layout.ts` |
| Script prompt, schema, validation, one retry | `pipeline/stages/script.ts` |
| Voiceover + word timestamps | `pipeline/stages/voiceover.ts` |
| Music by mood, BPM-synced cuts | `pipeline/stages/music.ts`, `beatCuts` in `layout.ts` |
| Showcase from consented pool only | `pipeline/stages/showcase.ts` |
| Render, -14 LUFS, 1080x1920 30fps H.264 | `pipeline/stages/assemble.ts` |
| QA checklist | `pipeline/stages/qa.ts` |
| Approval, Slack, review page | `pipeline/stages/approval.ts`, `pipeline/server.ts` |
| Publish (Graph API Reels flow) | `pipeline/stages/publish.ts` |
| Insights + learning loop | `pipeline/stages/insights.ts` |
| Compliance records | `references/<templateId>/misc/<id>/record.json` (script, consent IDs, licence ID, approver) |

## Going live: what each mock stands in for

Each stage logs `live` or `mock` at startup (`/health` too). Fill `.env` (see `.env.example`):

- `ANTHROPIC_API_KEY`: real scripts and the vision face check. Without it the face check is **skipped** and flagged to the reviewer, not silently passed.
- `ELEVENLABS_API_KEY`: real TTS. Swap `synth()` for Azure/Google if you need Hindi/Malayalam/Tamil timestamps.
- `TEMPLATE_ENGINE_URL` + real photos in `data/pool/` (list them in `data/pool/models.json` with a signed-release ID each). The mock pool is placeholder art; `npm run setup` overwrites it, so replace after setup.
- Real licensed tracks in `data/music/` and `library.json` (same caveat).
- Replace the placeholder `data/brand/logo.svg`.
- `SLACK_WEBHOOK_URL`: posts the review link. Approve/reject happens on the review page (Slack link button), not inside Slack.
- `PUBLISH_LIVE=true` + `IG_USER_ID` + `IG_ACCESS_TOKEN`, and `PUBLIC_BASE_URL` reachable by Instagram (or move renders to S3/GCS).

## Known gaps

- Instagram's Graph API has no AI-label field: the end card and caption disclose AI, but apply Meta's label per their current options.
- Spelling check is a banned-word list plus an optional dictionary (`SPELLCHECK_WORDLIST`); no built-in dictionary.
- Link clicks and installs come from your tracker (`LINK_TRACKER_URL`); Instagram insights do not provide them.
- Video files are served publicly (Instagram must fetch them); reel ids carry a random suffix but there are no signed URLs.
- Not tested against live ElevenLabs, Claude, Slack or Instagram: only the mock paths ran.
- Remotion licence: free for teams up to 3; larger companies need a company licence.
