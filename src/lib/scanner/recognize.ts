import type * as Ort from "onnxruntime-web";
import config from "@/config/scanner-ia.json";
import { average, interpret, type ScanResult } from "./interpret";

/**
 * Reconnaissance dans le navigateur : la photo ne quitte pas l'appareil.
 * Le modèle vient de scripts/scanner-ia.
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

/**
 * Deux regards sur la photo : en entier, puis de plus près, un peu vers le haut où se trouve le
 * feuillage. Leur moyenne évite que le pot ou le mur décide à la place de la plante.
 */
const VIEWS = [
  { zoom: 1, top: 0.5 },
  { zoom: 0.7, top: 0.3 },
];

/** À appeler d'avance pour raccourcir l'attente ; un échec sera retenté au scan. */
export function prepareScanner() {
  loading ??= load().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** Carré ramené à 224 px, par moitiés successives pour garder une image nette. */
function readSquare(bitmap: ImageBitmap, { zoom, top }: (typeof VIEWS)[number]): Uint8ClampedArray {
  const full = Math.min(bitmap.width, bitmap.height);
  let side = Math.floor(full * zoom);
  let source: CanvasImageSource = bitmap;
  let x = Math.floor((bitmap.width - side) / 2);
  let y = Math.floor((bitmap.height - full) / 2) + Math.floor((full - side) * top);
  for (;;) {
    const target = Math.max(SIZE, Math.ceil(side / 2));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = target;
    const context = canvas.getContext("2d", { willReadFrequently: target === SIZE })!;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, x, y, side, side, 0, 0, target, target);
    if (target === SIZE) {
      return context.getImageData(0, 0, SIZE, SIZE).data;
    }
    source = canvas;
    side = target;
    x = y = 0;
  }
}

/** Canaux séparés, valeurs de 0 à 1. */
function toInput(pixels: Uint8ClampedArray): Float32Array {
  const plane = SIZE * SIZE;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    for (let channel = 0; channel < 3; channel++) input[channel * plane + i] = pixels[i * 4 + channel]! / 255;
  }
  return input;
}

export async function recognizePlant(photo: Blob): Promise<ScanResult> {
  const [{ ort, session }, bitmap] = await Promise.all([prepareScanner(), createImageBitmap(photo)]);
  try {
    const answers: Float32Array[] = [];
    for (const view of VIEWS) {
      const input = new ort.Tensor("float32", toInput(readSquare(bitmap, view)), [1, 3, SIZE, SIZE]);
      const output = await session.run({ photo: input });
      answers.push(output.probabilites!.data as Float32Array);
    }
    return interpret(average(answers));
  } finally {
    bitmap.close();
  }
}
