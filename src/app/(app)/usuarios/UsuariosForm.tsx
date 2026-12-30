"use client";

import { useActionState, useEffect, useRef } from "react";
import { createUser, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initial: ActionState = {};

export function UsuariosForm() {
  const [state, formAction] = useActionState(createUser, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="card flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Crear usuario</h2>
        <p className="text-xs text-[#6b7268] mt-0.5">
          Los usuarios tienen acceso completo a todos los módulos (sin roles ni permisos).
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor="user-name">Nombre</label>
          <input id="user-name" name="full_name" type="text" required placeholder="Nombre y apellido" className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="user-email">Correo</label>
          <input id="user-email" name="email" type="email" autoComplete="email" required placeholder="nombre@correo.com" className="input" />
        </div>
      </div>

      <div className="field max-w-xs">
        <label className="label" htmlFor="user-password">Contraseña</label>
        <input
          id="user-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="Mínimo 8 caracteres"
          className="input"
        />
      </div>

      {state.error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-sm text-[#2f6b3c] bg-green-50 border border-green-200 rounded-lg px-3 py-2">Usuario creado.</p>
      )}

      <SubmitButton label="Crear usuario" />
    </form>
  );
}
