import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs"; import { homedir } from "node:os"; import path from "node:path";
// The render browser stalls when its own path contains a space, so a copy in the user cache is used when present.
const exe = path.join(homedir(), "Library/Caches/remotion-film/chrome-headless-shell/chrome-headless-shell");
Config.setBrowserExecutable(existsSync(exe) ? exe : null);
Config.setChromiumOpenGlRenderer("angle"); Config.setVideoImageFormat("jpeg"); Config.setJpegQuality(95); Config.setCodec("h264"); Config.setPixelFormat("yuv420p"); Config.setColorSpace("bt709"); Config.setOverwriteOutput(true); Config.setStudioPort(3457);
