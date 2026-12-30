"use client";

import { useActionState } from "react";
import { login, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: ActionState = {};

export function LoginForm() {
  const [state, formAction] = useActionState(login, initialState);

  return (
    <form action={formAction} className="card flex flex-col gap-4 w-full max-w-sm">
      <div>
        <h1 className="text-xl font-bold">Ingresar</h1>
        <p className="text-sm text-[#6b7268] mt-1">Choclos Rodríguez</p>
      </div>
      <div className="field">
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state.error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {state.error}
        </p>
      )}
      <SubmitButton label="Entrar" />
    </form>
  );
}
