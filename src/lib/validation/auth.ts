import { z } from "zod";
import { LEGAL } from "@/config/legal";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Ton prénom nous aidera à mieux t'accueillir").max(80),
  email: z.string().trim().toLowerCase().email("Adresse email invalide"),
  // Recommandation CNIL (2022) pour un mot de passe sans autre protection :
  // 12 caractères avec les quatre types de caractères.
  password: z
    .string()
    .min(12, "Ton mot de passe doit contenir au moins 12 caractères")
    .regex(/\p{Ll}/u, "Ajoute une lettre minuscule à ton mot de passe")
    .regex(/\p{Lu}/u, "Ajoute une lettre majuscule à ton mot de passe")
    .regex(/\p{N}/u, "Ajoute un chiffre à ton mot de passe")
    .regex(/[^\p{L}\p{N}\s]/u, "Ajoute un caractère spécial à ton mot de passe (par exemple ! ou ?)"),
  ageConfirmed: z.literal("on", {
    errorMap: () => ({ message: `Il faut avoir au moins ${LEGAL.minimumAge} ans pour créer un compte` }),
  }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});
export type LoginInput = z.infer<typeof loginSchema>;
