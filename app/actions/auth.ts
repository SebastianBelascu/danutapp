"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { credentialsSchema, signupSchema } from "@/lib/validators";

export type AuthState = {
  error?: string;
};

export async function loginAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await auth.api.signInEmail({
      headers: await headers(),
      body: parsed.data,
    });
  } catch (error) {
    return {
      error:
        error instanceof APIError
          ? "Emailul sau parola sunt incorecte."
          : "Autentificarea nu a putut fi finalizata.",
    };
  }

  redirect("/dashboard");
}

export async function signupAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await auth.api.signUpEmail({
      headers: await headers(),
      body: parsed.data,
    });
  } catch (error) {
    return {
      error:
        error instanceof APIError
          ? "Inscrierea este inchisa sau adresa este deja folosita."
          : "Contul nu a putut fi creat.",
    };
  }

  redirect("/campioana");
}

export async function logoutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
