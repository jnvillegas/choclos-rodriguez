"use client";

import { useActionState, useState } from "react";
import { deleteVenta, updateVenta, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { formatFecha } from "@/lib/data";
import {
  type ChocloUnidad,
  type Venta,
  type VentaTipo,
  labelUnidad,
  labelVentaTipo,
  money,
  num,
} from "@/lib/domain";

const initial: ActionState = {};

const actionBtn =
  "text-xs font-semibold rounded-lg border border-[#e4e2d8] px-2.5 py-1.5 text-[#3f473d] hover:border-[#2f6b3c]";
const dangerBtn =
  "text-xs font-semibold rounded-lg border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50";

export function VentaList({ ventas }: { ventas: Venta[] }) {
  return (
    <div className="divide-y divide-[#e4e2d8]">
      {ventas.map((v) => (
        <VentaRow key={v.id} venta={v} />
      ))}
    </div>
  );
}

function detalleItems(venta: Venta): string {
  const nombres: Record<string, string> = { choclo: "choclos", rallado: "bandejas", zapallo: "kg zapallo" };
  return (venta.venta_items ?? [])
    .map((i) => `${num(i.cantidad_base, 0)} ${nombres[i.producto] ?? i.producto}`)
    .join(" + ");
}

function VentaRow({ venta }: { venta: Venta }) {
  const [editState, editAction] = useActionState(updateVenta, initial);
  const [delState, delAction] = useActionState(deleteVenta, initial);
  const [editing, setEditing] = useState(false);
  const [prevEdit, setPrevEdit] = useState<ActionState>(initial);

  if (editState !== prevEdit) {
    setPrevEdit(editState);
    if (editState.ok) setEditing(false);
  }

  if (editing) {
    return (
      <VentaEditForm
        venta={venta}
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
            {labelVentaTipo(venta.tipo)} · {num(venta.cantidad)} {labelUnidad(venta.unidad)}
          </div>
          <div className="text-xs text-[#6b7268]">
            {formatFecha(venta.fecha)}
            {venta.cliente ? ` · ${venta.cliente}` : ""}
            {venta.costo_envio > 0 ? ` · envío ${money(venta.costo_envio)}` : ""}
            {venta.venta_items?.length ? ` · ${detalleItems(venta)}` : ""}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-semibold">{money(venta.total)}</div>
          <div className="text-xs text-[#2f6b3c]">+{money(venta.ganancia)}</div>
          <div className="text-[11px] text-[#6b7268]">costo {money(venta.costo_total)}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setEditing(true)} className={actionBtn}>
          Editar
        </button>
        <form
          action={delAction}
          onSubmit={(e) => {
            if (!window.confirm("¿Eliminar esta venta?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={venta.id} />
          <input type="hidden" name="season_id" value={venta.season_id} />
          <button type="submit" className={dangerBtn}>
            Eliminar
          </button>
        </form>
      </div>
      {delState.error && <p className="text-xs text-red-700">{delState.error}</p>}
    </div>
  );
}

function VentaEditForm({
  venta,
  action,
  error,
  onCancel,
}: {
  venta: Venta;
  action: (payload: FormData) => void;
  error?: string;
  onCancel: () => void;
}) {
  const items = venta.venta_items ?? [];
  const baseOf = (producto: "choclo" | "rallado" | "zapallo") =>
    items.filter((i) => i.producto === producto).reduce((acc, i) => acc + i.cantidad_base, 0);

  const [tipo, setTipo] = useState<VentaTipo>(venta.tipo);
  const [unidad, setUnidad] = useState<ChocloUnidad>(
    venta.tipo === "entero" && venta.unidad !== "bandeja" && venta.unidad !== "combo"
      ? venta.unidad
      : "docena",
  );
  const [cantidad, setCantidad] = useState(String(venta.cantidad));
  const [precio, setPrecio] = useState(String(venta.precio_unitario));
  const [comboBandejas, setComboBandejas] = useState(String(baseOf("rallado") || ""));
  const [comboZapallo, setComboZapallo] = useState(String(baseOf("zapallo") || ""));
  const [comboChoclos, setComboChoclos] = useState(String(baseOf("choclo") || ""));

  const q = Number(cantidad.replace(",", ".")) || 0;
  const p = Number(precio.replace(",", ".")) || 0;
  const total = q * p;

  return (
    <form action={action} className="py-3 flex flex-col gap-4">
      <input type="hidden" name="id" value={venta.id} />
      <input type="hidden" name="season_id" value={venta.season_id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor={`fecha-${venta.id}`}>Fecha</label>
          <input id={`fecha-${venta.id}`} name="fecha" type="date" defaultValue={venta.fecha} required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor={`tipo-${venta.id}`}>Tipo de venta</label>
          <select
            id={`tipo-${venta.id}`}
            name="tipo"
            className="select"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as VentaTipo)}
          >
            <option value="rallado">Choclo rallado (bandeja 1 kg)</option>
            <option value="entero">Choclo entero</option>
            <option value="combo">Combo humitero (contenido variable)</option>
          </select>
        </div>
      </div>

      {tipo === "entero" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="field">
            <label className="label" htmlFor={`cantidad-${venta.id}`}>Cantidad</label>
            <input
              id={`cantidad-${venta.id}`}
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
            <label className="label" htmlFor={`unidad-${venta.id}`}>Unidad</label>
            <select
              id={`unidad-${venta.id}`}
              name="unidad"
              className="select"
              value={unidad}
              onChange={(e) => setUnidad(e.target.value as ChocloUnidad)}
            >
              <option value="unidad">Unidad</option>
              <option value="docena">Docena (12 u.)</option>
              <option value="centena">Centena (100 u.)</option>
            </select>
          </div>
        </div>
      )}

      {tipo === "rallado" && (
        <div className="field">
          <label className="label" htmlFor={`cantidad-${venta.id}`}>Cantidad de bandejas (1 kg)</label>
          <input
            id={`cantidad-${venta.id}`}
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
          <input type="hidden" name="unidad" value="bandeja" />
        </div>
      )}

      {tipo === "combo" && (
        <div className="flex flex-col gap-3 rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] p-3">
          <p className="text-xs text-[#6b7268]">
            Cargá la cantidad de combos y el <strong>total de componentes</strong> de todos los combos.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="field">
              <label className="label" htmlFor={`cantidad-${venta.id}`}>Cantidad de combos</label>
              <input
                id={`cantidad-${venta.id}`}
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
              <input type="hidden" name="unidad" value="combo" />
            </div>
            <div className="field">
              <label className="label" htmlFor={`combo-bandejas-${venta.id}`}>Bandejas ralladas (total)</label>
              <input
                id={`combo-bandejas-${venta.id}`}
                name="combo_bandejas"
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={comboBandejas}
                onChange={(e) => setComboBandejas(e.target.value)}
                className="input"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor={`combo-zapallo-${venta.id}`}>Zapallo kg (total)</label>
              <input
                id={`combo-zapallo-${venta.id}`}
                name="combo_zapallo_kg"
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={comboZapallo}
                onChange={(e) => setComboZapallo(e.target.value)}
                className="input"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor={`combo-choclos-${venta.id}`}>Choclos enteros (total, unidades)</label>
              <input
                id={`combo-choclos-${venta.id}`}
                name="combo_choclos"
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={comboChoclos}
                onChange={(e) => setComboChoclos(e.target.value)}
                className="input"
              />
              <input type="hidden" name="combo_choclos_unidad" value="unidad" />
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor={`precio-${venta.id}`}>
            Precio cobrado {tipo === "entero" ? ` / ${unidad}` : tipo === "rallado" ? " / bandeja" : " / combo"}
          </label>
          <input
            id={`precio-${venta.id}`}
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
        <div className="field">
          <label className="label" htmlFor={`cliente-${venta.id}`}>Cliente (opcional)</label>
          <input
            id={`cliente-${venta.id}`}
            name="cliente"
            type="text"
            defaultValue={venta.cliente ?? ""}
            placeholder="Nombre"
            className="input"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor={`envio-${venta.id}`}>Costo de envío (solo si hubo)</label>
          <input
            id={`envio-${venta.id}`}
            name="costo_envio"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            defaultValue={venta.costo_envio || ""}
            placeholder="0"
            className="input"
          />
        </div>
        <div className="flex items-end">
          <div className="rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] px-3 py-2.5 text-sm w-full">
            Total cobrado: <strong>{money(total)}</strong>
          </div>
        </div>
      </div>

      <p className="text-xs text-[#6b7268]">
        Al guardar se recalculan los costos de los productos vendidos con los costos promedio actuales de la temporada.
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
