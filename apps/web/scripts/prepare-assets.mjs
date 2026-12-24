// Copies the MediaPipe WASM runtime out of node_modules and downloads the
// official hand-landmark model once, so the app runs fully self-hosted.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public", "mediapipe");
mkdirSync(pub, { recursive: true });

const wasmSrc = join(root, "..", "..", "node_modules", "@mediapipe", "tasks-vision", "wasm");
const wasmLocal = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const wasmDir = existsSync(wasmLocal) ? wasmLocal : wasmSrc;
mkdirSync(join(pub, "wasm"), { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm", "vision_wasm_nosimd_internal.js", "vision_wasm_nosimd_internal.wasm"]) {
  if (existsSync(join(wasmDir, f))) cpSync(join(wasmDir, f), join(pub, "wasm", f));
}

const task = join(pub, "hand_landmarker.task");
if (!existsSync(task)) {
  const url = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  console.log("Downloading", url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Model download failed: ${res.status}`);
  writeFileSync(task, Buffer.from(await res.arrayBuffer()));
}
console.log("MediaPipe assets ready in public/mediapipe");
