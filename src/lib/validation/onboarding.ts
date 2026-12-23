import { z } from "zod";

export const onboardingSchema = z.object({
  // Facultative (minimisation, RGPD art. 5) : sans ville, la météo est masquée.
  city: z.string().trim().max(80).optional(),
  plantLocationType: z.enum(["interieur", "balcon", "jardin", "plusieurs"]),
  pets: z.array(z.enum(["chat", "chien", "lapin"])).default([]),
  plantCountRange: z.enum(["1-5", "6-15", "16-30", "30+"]),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;
