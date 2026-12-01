// node scripts/tts-elevenlabs.mjs script.txt public/voice-raw.mp3
// One narration file for the whole script (one call keeps the intonation continuous across sentences).
// Any TTS provider works: swap this file for another and keep the output path. You can also record yourself.
//   ELEVENLABS_API_KEY=...  VOICE_ID=...  [MODEL_ID=eleven_multilingual_v2]  [SPEED=1.1]
// Starting settings are in references/voice-spec.md. Tune them against scripts/analyze_voice.py, not by ear alone.
import fs from "node:fs";

const [, , scriptPath = "script.txt", out = "public/voice-raw.mp3"] = process.argv;
const key = process.env.ELEVENLABS_API_KEY;
const voiceId = process.env.VOICE_ID;
if (!key || !voiceId) {
  console.error("Set ELEVENLABS_API_KEY and VOICE_ID first.");
  process.exit(1);
}
const text = fs.readFileSync(scriptPath, "utf8").replace(/\s+/g, " ").trim();

const settings = {
  stability: Number(process.env.STABILITY ?? 0.45),
  similarity_boost: Number(process.env.SIMILARITY ?? 0.75),
  style: Number(process.env.STYLE ?? 0.25),
  speed: Number(process.env.SPEED ?? 1.1),
};
const call = async (voice_settings) =>
  fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: process.env.MODEL_ID ?? "eleven_multilingual_v2", voice_settings }),
  });

let res = await call(settings);
if (res.status === 422) {
  // some models/accounts reject `speed`; retry without it and speed up in scripts/prepare-voice.sh instead
  const { speed, ...rest } = settings;
  console.warn("API rejected `speed`, retrying without it. Use the tempo argument of prepare-voice.sh.");
  res = await call(rest);
}
if (!res.ok) {
  console.error(res.status, await res.text());
  process.exit(1);
}
fs.mkdirSync(out.split("/").slice(0, -1).join("/") || ".", { recursive: true });
fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
console.log(`Wrote ${out}. Next: bash scripts/prepare-voice.sh ${out} public/voice.mp3 [tempo]`);
