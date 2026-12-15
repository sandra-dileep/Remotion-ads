# templates/

One folder per template, each with an `image/` and a `video/` part.

```
templates/
  <templateId>/
    image/            image template material (stills, carousel / lookbook sheets)
    video/            video template: template.json (required), optional audio/ and text.json
        template.json       metadata, see ../_example/template.example.json
        audio/S1.mp3 ... S5.mp3   optional own voice-over per scene
        audio/music.mp3           optional own background track
        text.json                 optional script overrides
```

Build a reel from one: `npm run make -- <templateId>`.
