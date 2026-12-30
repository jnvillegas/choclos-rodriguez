"use client";

import { useActionState, useState } from "react";
import { deleteIngreso, updateIngreso, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { formatFecha } from "@/lib/data";
import { type Ingreso, type IngresoUnidad, money, num } from "@/lib/domain";

const initial: ActionState = {};

const actionBtn =
  "text-xs font-semibold rounded-lg border border-[#e4e2d8] px-2.5 py-1.5 text-[#3f473d] hover:border-[#2f6b3c]";
const dangerBtn =
  "text-xs font-semibold rounded-lg border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50";

export function IngresoList({ ingresos }: { ingresos: Ingreso[] }) {
  return (
    <div className="divide-y divide-[#e4e2d8]">
      {ingresos.map((i) => (
        <IngresoRow key={i.id} ingreso={i} />
      ))}
    </div>
  );
}

function IngresoRow({ ingreso }: { ingreso: Ingreso }) {
  const [editState, editAction] = useActionState(updateIngreso, initial);
  const [delState, delAction] = useActionState(deleteIngreso, initial);
  const [editing, setEditing] = useState(false);
  const [prevEdit, setPrevEdit] = useState<ActionState>(initial);

  if (editState !== prevEdit) {
    setPrevEdit(editState);
    if (editState.ok) setEditing(false);
  }

  if (editing) {
    return (
      <IngresoEditForm
        ingreso={ingreso}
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
            {ingreso.producto === "choclo" ? "Choclo" : "Zapallo"} · {num(ingreso.cantidad)} {ingreso.unidad}
            {ingreso.producto === "choclo" ? ` (${num(ingreso.cantidad_base, 0)} u.)` : ""}
          </div>
          <div className="text-xs text-[#6b7268]">
            {formatFecha(ingreso.fecha)} · {money(ingreso.precio_unitario)} / {ingreso.unidad}
          </div>
        </div>
        <div className="font-semibold shrink-0">{money(ingreso.costo_total)}</div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setEditing(true)} className={actionBtn}>
          Editar
        </button>
        <form
          action={delAction}
          onSubmit={(e) => {
            if (!window.confirm("¿Eliminar este ingreso?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={ingreso.id} />
          <input type="hidden" name="season_id" value={ingreso.season_id} />
          <button type="submit" className={dangerBtn}>
            Eliminar
          </button>
        </form>
      </div>
      {delState.error && <p className="text-xs text-red-700">{delState.error}</p>}
    </div>
  );
}

function IngresoEditForm({
  ingreso,
  action,
  error,
  onCancel,
}: {
  ingreso: Ingreso;
  action: (payload: FormData) => void;
  error?: string;
  onCancel: () => void;
}) {
  const [producto, setProducto] = useState<"choclo" | "zapallo">(ingreso.producto);
  const [unidad, setUnidad] = useState<IngresoUnidad>(ingreso.unidad);
  const [cantidad, setCantidad] = useState(String(ingreso.cantidad));
  const [precio, setPrecio] = useState(String(ingreso.precio_unitario));

  const unidades: readonly IngresoUnidad[] =
    producto === "choclo" ? ["unidad", "docena", "centena"] : ["kg"];

  return (
    <form action={action} className="py-3 flex flex-col gap-3">
      <input type="hidden" name="id" value={ingreso.id} />
      <input type="hidden" name="season_id" value={ingreso.season_id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor={`fecha-${ingreso.id}`}>Fecha</label>
          <input id={`fecha-${ingreso.id}`} name="fecha" type="date" defaultValue={ingreso.fecha} required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor={`producto-${ingreso.id}`}>Producto</label>
          <select
            id={`producto-${ingreso.id}`}
            name="producto"
            className="select"
            value={producto}
            onChange={(e) => {
              const next = e.target.value as "choclo" | "zapallo";
              setProducto(next);
              setUnidad(next === "choclo" ? "docena" : "kg");
            }}
          >
            <option value="choclo">Choclo</option>
            <option value="zapallo">Zapallo</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="field">
          <label className="label" htmlFor={`unidad-${ingreso.id}`}>Unidad</label>
          <select
            id={`unidad-${ingreso.id}`}
            name="unidad"
            className="select"
            value={unidad}
            onChange={(e) => setUnidad(e.target.value as IngresoUnidad)}
          >
            {unidades.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`cantidad-${ingreso.id}`}>Cantidad</label>
          <input
            id={`cantidad-${ingreso.id}`}
            name="cantidad"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            required
            className="input"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor={`precio-${ingreso.id}`}>
            Precio referencia / {producto === "choclo" ? unidad : "kg"}
          </label>
          <input
            id={`precio-${ingreso.id}`}
            name="precio_unitario"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            required
            className="input"
          />
        </div>
      </div>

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
