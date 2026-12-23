import { MockBloomProvider } from "./bloom/mock-bloom-provider";
import type { BloomReasoningProvider } from "./bloom/types";

let bloomProvider: BloomReasoningProvider | null = null;

/** Messages et conseils de Bloom : phrases écrites d'avance. La reconnaissance photo est dans src/lib/scanner. */
export function getBloomProvider(): BloomReasoningProvider {
  bloomProvider ??= new MockBloomProvider();
  return bloomProvider;
}
