import type { Env } from "./env";

export interface AiRecipient {
  name: string;
  country: string;
}

/** Service qui reçoit réellement les photos analysées, ou null si l'analyse est simulée. */
export function getAiRecipient(provider: Env["AI_PROVIDER"]): AiRecipient | null {
  switch (provider) {
    case "gemini":
      return { name: "Google (Gemini)", country: "États-Unis" };
    case "bloom":
      return { name: "Anthropic (Claude)", country: "États-Unis" };
    case "real":
      return { name: "Kindwise (Plant.id)", country: "République tchèque" };
    case "mock":
      return null;
  }
}
