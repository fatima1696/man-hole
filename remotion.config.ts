import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Three.js scenes: "angle" uses the GPU through ANGLE on most desktops. If a render shows black frames or
// crashes on your machine, try "swangle" (software) or "egl" (Linux servers with a GPU).
Config.setChromiumOpenGlRenderer("angle");
