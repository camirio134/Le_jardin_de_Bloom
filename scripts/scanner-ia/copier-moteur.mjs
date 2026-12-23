/** Copie le moteur qui fait tourner l'IA du Scanner dans le navigateur (onnxruntime-web, licence MIT). */
import { copyFileSync, mkdirSync } from "node:fs";

const from = new URL("../../node_modules/onnxruntime-web/dist/", import.meta.url);
const to = new URL("../../public/scanner-ia/moteur/", import.meta.url);

mkdirSync(to, { recursive: true });
for (const file of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  copyFileSync(new URL(file, from), new URL(file, to));
}
