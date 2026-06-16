import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.email("Introdu o adresa de email valida.").trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Parola trebuie sa aiba cel putin 8 caractere.")
    .max(128),
});

export const signupSchema = credentialsSchema.extend({
  name: z.string().trim().min(2, "Numele trebuie sa aiba cel putin 2 caractere."),
});

export const passwordResetSchema = z.object({
  password: z
    .string()
    .min(8, "Parola trebuie sa aiba cel putin 8 caractere.")
    .max(128),
});

export const predictionSchema = z.object({
  matchId: z.string().min(1),
  homeScore: z.coerce.number().int().min(0).max(30),
  awayScore: z.coerce.number().int().min(0).max(30),
});

export const championSchema = z.object({
  teamId: z.string().min(1, "Selecteaza o echipa."),
});

export const contestSettingsSchema = z.object({
  name: z.string().trim().min(3),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  registrationDeadline: z.string().min(1),
  rules: z.string().trim().optional(),
});

export const manualResultSchema = z.object({
  matchId: z.string().min(1),
  homeScore: z.coerce.number().int().min(0).max(30),
  awayScore: z.coerce.number().int().min(0).max(30),
});
