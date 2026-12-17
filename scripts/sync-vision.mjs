// Copies the hand tracking engine out of node_modules, so it is served from our own
// site and no camera game ever loads code from elsewhere. Runs after npm install.
import { cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("../node_modules/@mediapipe/tasks-vision/wasm", import.meta.url));
const to = fileURLToPath(new URL("../public/vision/wasm", import.meta.url));

if (existsSync(from)) cpSync(from, to, { recursive: true });
else console.warn("[vision] @mediapipe/tasks-vision is missing, so hand control will not work.");
