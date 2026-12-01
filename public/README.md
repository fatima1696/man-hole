Put your media here (Remotion serves this folder through staticFile()):

- voice.mp3      the finished narration (output of scripts/prepare-voice.sh)
- captions.json  word-level captions (output of `npm run captions`)
- bed.mp3        optional quiet music bed (set meta.bedFile, meta.bedVolume about 0.14)

Then set meta.voiceFile / meta.captionsFile in src/data/script.json. Without them the hand-timed
"chunks" in the JSON are used, so the demos render with no media at all.
