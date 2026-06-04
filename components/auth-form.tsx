"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  loginAction,
  signupAction,
  type AuthState,
} from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? loginAction : signupAction;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {mode === "signup" && (
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Nume complet</span>
          <Input name="name" autoComplete="name" required />
        </label>
      )}
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Email</span>
        <Input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Parola</span>
        <Input
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          required
        />
      </label>
      {state.error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}
      <SubmitButton className="w-full" pendingLabel="Se proceseaza...">
        {mode === "login" ? "Intra in cont" : "Creeaza cont"}
      </SubmitButton>
      <p className="text-center text-sm text-slate-500">
        {mode === "login" ? "Nu ai cont? " : "Ai deja cont? "}
        <Link
          href={mode === "login" ? "/inregistrare" : "/login"}
          className="font-semibold text-emerald-700 hover:underline"
        >
          {mode === "login" ? "Inscrie-te" : "Autentifica-te"}
        </Link>
      </p>
    </form>
  );
}
