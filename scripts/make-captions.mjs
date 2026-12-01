// node scripts/make-captions.mjs public/voice.mp3 public/captions.json
// Word-level captions from your voice file with Whisper.cpp (downloaded on first run, runs offline after that).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from "@remotion/install-whisper-cpp";

const [, , input = "public/voice.mp3", output = "public/captions.json"] = process.argv;
if (!fs.existsSync(input)) {
  console.error(`Voice file not found: ${input}`);
  process.exit(1);
}

const to = path.join(process.cwd(), "whisper.cpp");
await installWhisperCpp({ to, version: "1.5.5" });
const model = process.env.WHISPER_MODEL ?? "medium.en";
await downloadWhisperModel({ model, folder: to });

// Whisper wants 16 kHz mono WAV. Remotion ships its own ffmpeg, so nothing extra to install.
const wav = path.join(process.cwd(), "tmp-voice-16k.wav");
const r = spawnSync("npx", ["remotion", "ffmpeg", "-y", "-i", input, "-ar", "16000", "-ac", "1", wav], { stdio: "inherit", shell: true });
if (r.status !== 0) process.exit(r.status ?? 1);

const whisperCppOutput = await transcribe({
  model,
  whisperPath: to,
  whisperCppVersion: "1.5.5",
  inputPath: wav,
  tokenLevelTimestamps: true,
});
const { captions } = toCaptions({ whisperCppOutput });
fs.writeFileSync(output, JSON.stringify(captions, null, 2));
fs.rmSync(wav, { force: true });
console.log(`Wrote ${captions.length} tokens to ${output}`);
console.log("Check the first and last words against your script: whisper sometimes splits numbers or drops a trailing word.");
