"use client";

import { useActionState, useState } from "react";
import { deleteProduccion, updateProduccion, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { formatFecha } from "@/lib/data";
import { type Produccion, money, num } from "@/lib/domain";

const initial: ActionState = {};

const actionBtn =
  "text-xs font-semibold rounded-lg border border-[#e4e2d8] px-2.5 py-1.5 text-[#3f473d] hover:border-[#2f6b3c]";
const dangerBtn =
  "text-xs font-semibold rounded-lg border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50";

export function ProduccionList({ producciones }: { producciones: Produccion[] }) {
  return (
    <div className="divide-y divide-[#e4e2d8]">
      {producciones.map((p) => (
        <ProduccionRow key={p.id} produccion={p} />
      ))}
    </div>
  );
}

function ProduccionRow({ produccion }: { produccion: Produccion }) {
  const [editState, editAction] = useActionState(updateProduccion, initial);
  const [delState, delAction] = useActionState(deleteProduccion, initial);
  const [editing, setEditing] = useState(false);
  const [prevEdit, setPrevEdit] = useState<ActionState>(initial);

  if (editState !== prevEdit) {
    setPrevEdit(editState);
    if (editState.ok) setEditing(false);
  }

  if (editing) {
    return (
      <ProduccionEditForm
        produccion={produccion}
        action={editAction}
        error={editState.error}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="py-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="min-w-0">
          <div className="font-medium">
            {num(produccion.choclos_usados, 0)} choclos → {num(produccion.bandejas_obtenidas, 0)} bandejas
          </div>
          <div className="text-xs text-[#6b7268]">
            {formatFecha(produccion.fecha)} · {num((produccion.bandejas_obtenidas / produccion.choclos_usados) * 100, 1)} kg / 100 choclos
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-semibold">{money(produccion.costo_materia_prima)}</div>
          <div className="text-xs text-[#6b7268]">{money(produccion.costo_por_bandeja)} / bandeja</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setEditing(true)} className={actionBtn}>
          Editar
        </button>
        <form
          action={delAction}
          onSubmit={(e) => {
            if (!window.confirm("¿Eliminar esta producción?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={produccion.id} />
          <input type="hidden" name="season_id" value={produccion.season_id} />
          <button type="submit" className={dangerBtn}>
            Eliminar
          </button>
        </form>
      </div>
      {delState.error && <p className="text-xs text-red-700">{delState.error}</p>}
    </div>
  );
}

function ProduccionEditForm({
  produccion,
  action,
  error,
  onCancel,
}: {
  produccion: Produccion;
  action: (payload: FormData) => void;
  error?: string;
  onCancel: () => void;
}) {
  return (
    <form action={action} className="py-3 flex flex-col gap-3">
      <input type="hidden" name="id" value={produccion.id} />
      <input type="hidden" name="season_id" value={produccion.season_id} />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="field">
          <label className="label" htmlFor={`fecha-${produccion.id}`}>Fecha</label>
          <input
            id={`fecha-${produccion.id}`}
            name="fecha"
            type="date"
            defaultValue={produccion.fecha}
            required
            className="input"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor={`choclos-${produccion.id}`}>Choclos usados (unidades)</label>
          <input
            id={`choclos-${produccion.id}`}
            name="choclos_usados"
            type="number"
            inputMode="numeric"
            step="1"
            min="1"
            defaultValue={produccion.choclos_usados}
            required
            className="input"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor={`bandejas-${produccion.id}`}>Bandejas obtenidas (1 kg)</label>
          <input
            id={`bandejas-${produccion.id}`}
            name="bandejas_obtenidas"
            type="number"
            inputMode="numeric"
            step="1"
            min="1"
            defaultValue={produccion.bandejas_obtenidas}
            required
            className="input"
          />
        </div>
      </div>

      <p className="text-xs text-[#6b7268]">
        Al guardar se recalculan el rendimiento y el costo de materia prima con el costo promedio actual del choclo.
      </p>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex gap-2">
        <SubmitButton label="Guardar cambios" />
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  );
}
