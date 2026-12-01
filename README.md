# Why are manhole covers round? Remotion + Three.js short, rendered on GitHub with narration

Composition **Manhole**, 720x1280, about 50 s, explainer look (glowing lids on navy, caps captions, colour-coded words).
Narration is `script.txt`. The research and fact check are in `manhole-covers-research-brief.md` (separate file).

## Why the last render had no narration

A Remotion render only contains sound if the script JSON names a voice file (`meta.voiceFile`) and that file exists in
`public/`. Nothing in the old setup created it. This project fixes that in two ways:
1. The workflow makes the narration itself (or uses one you upload) and writes `voiceFile` into the JSON.
2. After rendering, the workflow **checks the MP4 has an audio track that is not silent** and fails the run if it does not,
   so you can never download a silent video by accident.

## Render on GitHub (no installs on your computer)

1. **Create a repository** (private is fine) and upload everything in this folder: `package.json`, `tsconfig.json`,
   `remotion.config.ts`, `script.txt`, and the folders `src`, `scripts`, `public`. (Drag the folders into
   "Add file -> Upload files". If GitHub limits the number of files, upload `src` first, then the rest.)
2. **Add the workflow file.** GitHub skips hidden folders when you upload, so create it by hand:
   Add file -> **Create new file**, type this as the file name (typing the slashes makes the folders):
   `.github/workflows/render-with-narration.yml`
   then paste the contents of the separate file `render-with-narration.yml` and click Commit.
3. **Allow Actions** if GitHub asks (Actions tab -> enable workflows).
4. **Narration choice** (pick one):
   - *Nothing to do*: the workflow uses a free voice (edge-tts, British male, brisk). Unofficial, it can occasionally fail;
     if it does, use one of the options below.
   - *ElevenLabs*: Settings -> Secrets and variables -> Actions -> New repository secret: `ELEVENLABS_API_KEY` and
     `ELEVENLABS_VOICE_ID`.
   - *Your own file*: upload your narration as `public/voice-raw.mp3` (read `script.txt` aloud, about 50 s). The workflow uses
     it instead of generating one.
5. **Test run first**: Actions -> *Make narrated video* -> Run workflow, set **frames** to `0-150` (5 seconds). This takes a few
   minutes and proves the audio and 3D work. Download the MP4 from the run page, under Artifacts.
6. **Full run**: run again with frames empty. Software 3D rendering on GitHub is slow (the test run tells you the speed:
   full length is about 1,500 frames). Set scale to `1.5` for 1080x1920.

The run also uploads `narration-files` (voice, captions, re-timed JSON). To keep a voice you like, download `voice.mp3`, rename it
`voice-raw.mp3`, and upload it to `public/` so later runs reuse it.

## What the workflow does

install -> narration -> check length (fails if under 20 s) -> trim silence and set loudness -> Whisper word timings ->
`retime.mjs` moves every scene, label and camera move to when each sentence is really spoken -> `set-media.mjs` writes
`voiceFile` and `captionsFile` -> render with AAC audio -> check the MP4 has audible sound -> upload.

## If something breaks

| Symptom | Try |
|---|---|
| "Narration file was not created" with edge-tts | use an ElevenLabs secret or upload `public/voice-raw.mp3` |
| Run fails at Whisper | re-run once (model download); or change `WHISPER_MODEL` to `base.en` in the workflow |
| "Rendered video has NO audio track" | `meta.voiceFile` not set: check the "Re-time ... attach the audio" step output |
| Black or empty 3D frames | in the workflow change `--gl=swangle` to `--gl=angle`; if still black, tell me the log lines |
| Renders but takes very long | normal for software 3D; lower scale, or reduce `shadow-mapSize` in `ThreeStage.tsx` |
| `npm install` version error | all `remotion` and `@remotion/*` versions in `package.json` must be identical; set them to the version npm suggests |

## Local use (optional)

`npm install`, `npm run dev` (Studio: composition **Manhole**), `npm run render:manhole`, `npm run selftest`.
Without a voice file the video renders silent from hand-timed captions, which is only for previewing.

## Files

```
script.txt                    the narration, spelled for a voice
src/data/manhole.plan.json    meta, accent colours, scenes and overlays anchored to sentence numbers
src/data/manhole.json         generated from script.txt + plan (also copied to script.json)
src/scenes/ManholeScenes.tsx  six Three.js scenes
src/three/Manhole.tsx         lid, frame, gauge bars, outlines;  src/lib/geometry.ts: tested geometry
scripts/                      retime.mjs, set-media.mjs, make-captions.mjs, prepare-voice.sh, tts-elevenlabs.mjs, selftest.ts
github-workflows/             copy of the workflow (the real one goes in .github/workflows/)
```

Status: pure logic is unit-tested and the project type-checks against stand-in type definitions; it was not rendered where it
was written, so use the test run first.
