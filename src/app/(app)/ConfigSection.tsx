"use client";

import { useActionState } from "react";
import { closeSeason, createSeason, updateSettings, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initial: ActionState = {};

export function ConfigSection({
  packagingCost,
  seasonId,
  seasonName,
}: {
  packagingCost: number;
  seasonId: string | null;
  seasonName: string | null;
}) {
  const [settingsState, settingsAction] = useActionState(updateSettings, initial);
  const [seasonState, seasonAction] = useActionState(createSeason, initial);
  const [closeState, closeAction] = useActionState(closeSeason, initial);

  return (
    <section className="card mt-6">
      <h2 className="font-semibold text-base mb-4">Configuración</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <form action={settingsAction} className="flex flex-col gap-2">
          <div className="text-sm font-semibold">Costo de empaque del rallado</div>
          <p className="text-xs text-[#6b7268]">Valor unificado por bandeja de 1 kg (bandeja + bolsita).</p>
          <div className="flex gap-2">
            <input
              name="packaging_cost"
              type="number"
              step="0.01"
              min="0"
              defaultValue={packagingCost}
              className="input"
              aria-label="Costo de empaque"
            />
            <SubmitButton className="btn-primary whitespace-nowrap" label="Guardar" />
          </div>
          {settingsState.error && <p className="text-xs text-red-700">{settingsState.error}</p>}
          {settingsState.ok && <p className="text-xs text-[#2f6b3c]">Guardado.</p>}
        </form>

        <form action={seasonAction} className="flex flex-col gap-2">
          <div className="text-sm font-semibold">Nueva temporada</div>
          <p className="text-xs text-[#6b7268]">Ej. 27/28. Queda activa y la anterior se archiva.</p>
          <div className="flex gap-2">
            <input name="name" type="text" placeholder="27/28" className="input" aria-label="Nombre de temporada" />
            <SubmitButton className="btn-primary whitespace-nowrap" label="Crear" />
          </div>
          {seasonState.error && <p className="text-xs text-red-700">{seasonState.error}</p>}
          {seasonState.ok && <p className="text-xs text-[#2f6b3c]">Temporada creada.</p>}
        </form>
      </div>

      {seasonId && seasonName && (
        <form action={closeAction} className="mt-5 pt-4 border-t border-[#e4e2d8] flex flex-wrap items-center gap-3">
          <input type="hidden" name="season_id" value={seasonId} />
          <span className="text-xs text-[#6b7268]">
            Cerrar temporada <strong>{seasonName}</strong> (marca la fecha de fin y deja de estar activa).
          </span>
          <SubmitButton className="btn-secondary text-xs" label="Cerrar temporada" />
          {closeState.error && <p className="text-xs text-red-700">{closeState.error}</p>}
          {closeState.ok && <p className="text-xs text-[#2f6b3c]">Temporada cerrada.</p>}
        </form>
      )}
    </section>
  );
}
