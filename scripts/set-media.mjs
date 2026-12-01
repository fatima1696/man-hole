// node scripts/set-media.mjs src/data/comet.json voice.mp3 captions.json
// Points a script JSON at the voice and captions files that live in public/.
import fs from "node:fs";

const [, , jsonPath, voice, captions] = process.argv;
if (!jsonPath || !voice) {
  console.error("usage: node scripts/set-media.mjs script.json voice.mp3 [captions.json]");
  process.exit(1);
}
const j = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
j.meta.voiceFile = voice;
if (captions) j.meta.captionsFile = captions;
fs.writeFileSync(jsonPath, JSON.stringify(j, null, 2));
console.log(`${jsonPath}: voiceFile=${voice}${captions ? `, captionsFile=${captions}` : ""}`);
