import type * as Ort from "onnxruntime-web";
import config from "@/config/scanner-ia.json";
import { interpret, type ScanResult } from "./interpret";

/**
 * Reconnaissance dans le navigateur : la photo ne quitte pas l'appareil.
 * Le modèle vient de scripts/scanner-ia/entrainer.py.
 */
const SIZE = 224;
const FOLDER = "/scanner-ia";
const ENGINE = `${FOLDER}/moteur`;
const ENGINE_VERSION = "1.31.1"; // version d'onnxruntime-web dans package.json, vérifiée par un test

let loading: Promise<{ ort: typeof Ort; session: Ort.InferenceSession }> | null = null;

async function load() {
  // Hors du paquet webpack : le moteur n'est téléchargé que si le Scanner sert.
  const ort = (await import(/* webpackIgnore: true */ `${ENGINE}/ort.wasm.min.mjs?v=${ENGINE_VERSION}`)) as typeof Ort;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = {
    mjs: `${ENGINE}/ort-wasm-simd-threaded.mjs?v=${ENGINE_VERSION}`,
    wasm: `${ENGINE}/ort-wasm-simd-threaded.wasm?v=${ENGINE_VERSION}`,
  };
  const session = await ort.InferenceSession.create(`${FOLDER}/modele.onnx?v=${config.version}`, {
    executionProviders: ["wasm"],
  });
  return { ort, session };
}

/** À appeler d'avance pour raccourcir l'attente ; un échec sera retenté au scan. */
export function prepareScanner() {
  loading ??= load().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** Carré central ramené à 224 px, par moitiés successives pour garder une image nette. */
async function centerSquare(photo: Blob): Promise<Uint8ClampedArray> {
  const bitmap = await createImageBitmap(photo);
  let side = Math.min(bitmap.width, bitmap.height);
  let source: CanvasImageSource = bitmap;
  let x = Math.floor((bitmap.width - side) / 2);
  let y = Math.floor((bitmap.height - side) / 2);
  for (;;) {
    const target = Math.max(SIZE, Math.ceil(side / 2));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = target;
    const context = canvas.getContext("2d", { willReadFrequently: target === SIZE })!;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, x, y, side, side, 0, 0, target, target);
    if (target === SIZE) {
      bitmap.close();
      return context.getImageData(0, 0, SIZE, SIZE).data;
    }
    source = canvas;
    side = target;
    x = y = 0;
  }
}

export async function recognizePlant(photo: Blob): Promise<ScanResult> {
  const [{ ort, session }, pixels] = await Promise.all([prepareScanner(), centerSquare(photo)]);
  // Deux vues, la photo et son miroir, canaux séparés, valeurs de 0 à 1.
  const plane = SIZE * SIZE;
  const input = new Float32Array(2 * 3 * plane);
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      for (let channel = 0; channel < 3; channel++) {
        const value = pixels[(row * SIZE + column) * 4 + channel]! / 255;
        input[channel * plane + row * SIZE + column] = value;
        input[(3 + channel) * plane + row * SIZE + (SIZE - 1 - column)] = value;
      }
    }
  }
  const output = await session.run({ photo: new ort.Tensor("float32", input, [2, 3, SIZE, SIZE]) });
  return interpret(output.probabilites!.data as Float32Array);
}
