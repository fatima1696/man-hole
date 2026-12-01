import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadJost } from "@remotion/google-fonts/Jost";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

// Fonts: Anton = condensed caps captions + big numbers (explainer family),
// Jost = geometric sentence-case captions (diorama family), Inter = small pill labels.
export const anton = loadAnton("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const jost = loadJost("normal", { weights: ["500", "600"], subsets: ["latin"] }).fontFamily;
export const inter = loadInter("normal", { weights: ["600", "700"], subsets: ["latin"] }).fontFamily;

// Colours sampled from the reference frames (approximate, by eye and pixel sampling).
export const C = {
  navy: "#04040a",
  navyGlow: "#10142a",
  deepBlue: "#0a1a3a",
  ice: "#bfe6ff",
  blue: "#53affa",
  orange: "#fc9131",
  gold: "#fdbe42",
  coral: "#fd7352",
  red: "#fd695e",
  green: "#4fd089",
  lavender: "#b9a9ff",
  white: "#ffffff",
  // diorama
  dioramaTop: "#3d586e",
  dioramaMid: "#717575",
  dioramaBottom: "#606e79",
  brass: "#b8903a",
  woodDark: "#4a1f0d",
};

export const toneColor = (tone?: string) =>
  tone === "gold" ? C.gold : tone === "coral" ? C.coral : tone === "blue" ? C.blue : tone === "orange" ? C.orange : "rgba(255,255,255,0.85)";
