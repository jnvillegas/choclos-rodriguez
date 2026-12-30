"use client";

import { useActionState, useState } from "react";
import { createIngreso, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { type IngresoUnidad, money, num } from "@/lib/domain";

const initial: ActionState = {};

const FACTOR: Record<IngresoUnidad, number> = {
  unidad: 1,
  docena: 12,
  centena: 100,
  kg: 1,
};

export function IngresoForm({
  seasonId,
  today,
  costoChocloUnitario,
  costoZapalloKg,
}: {
  seasonId: string | null;
  today: string;
  costoChocloUnitario: number;
  costoZapalloKg: number;
}) {
  const [state, formAction] = useActionState(createIngreso, initial);
  const [prevState, setPrevState] = useState<ActionState>(initial);
  const [formKey, setFormKey] = useState(0);

  if (state !== prevState) {
    setPrevState(state);
    if (state.ok) setFormKey((k) => k + 1);
  }

  return (
    <div className="flex flex-col gap-3">
      <IngresoFields
        key={formKey}
        formAction={formAction}
        seasonId={seasonId}
        today={today}
        costoChocloUnitario={costoChocloUnitario}
        costoZapalloKg={costoZapalloKg}
      />
      {state.error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-sm text-[#2f6b3c] bg-green-50 border border-green-200 rounded-lg px-3 py-2">Ingreso guardado.</p>
      )}
    </div>
  );
}

function IngresoFields({
  formAction,
  seasonId,
  today,
  costoChocloUnitario,
  costoZapalloKg,
}: {
  formAction: (payload: FormData) => void;
  seasonId: string | null;
  today: string;
  costoChocloUnitario: number;
  costoZapalloKg: number;
}) {
  const [producto, setProducto] = useState<"choclo" | "zapallo">("choclo");
  const [unidad, setUnidad] = useState<IngresoUnidad>("docena");
  const [cantidad, setCantidad] = useState("");
  const [precio, setPrecio] = useState("");

  const q = Number(cantidad.replace(",", ".")) || 0;
  const p = Number(precio.replace(",", ".")) || 0;
  const base = q * FACTOR[unidad];
  const total = q * p;

  const unidadesChoclo = producto === "choclo" ? (["unidad", "docena", "centena"] as const) : (["kg"] as const);

  return (
    <form action={formAction} className="card flex flex-col gap-4">
      <input type="hidden" name="season_id" value={seasonId ?? ""} />
      <div>
        <h2 className="text-base font-semibold">Nuevo ingreso de materia prima</h2>
        <p className="text-xs text-[#6b7268] mt-0.5">
          Se registra lo que entra de la chacra. El costo se descuenta cuando se vende.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor="ingreso-fecha">Fecha</label>
          <input id="ingreso-fecha" name="fecha" type="date" defaultValue={today} required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="ingreso-producto">Producto</label>
          <select
            id="ingreso-producto"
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
          <label className="label" htmlFor="ingreso-unidad">Unidad</label>
          <select
            id="ingreso-unidad"
            name="unidad"
            className="select"
            value={unidad}
            onChange={(e) => setUnidad(e.target.value as IngresoUnidad)}
          >
            {unidadesChoclo.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="ingreso-cantidad">Cantidad</label>
          <input
            id="ingreso-cantidad"
            name="cantidad"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            required
            className="input"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="ingreso-precio">Precio referencia / {producto === "choclo" ? unidad : "kg"}</label>
          <input
            id="ingreso-precio"
            name="precio_unitario"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            required
            className="input"
          />
        </div>
      </div>

      <div className="rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] px-3 py-2.5 text-sm flex flex-wrap gap-x-5 gap-y-1">
        <span>
          {producto === "choclo" ? "Equivale a" : "Total"}: <strong>{num(base)} {producto === "choclo" ? "choclos" : "kg"}</strong>
        </span>
        <span>
          Costo del ingreso: <strong>{money(total)}</strong>
        </span>
      </div>

      <p className="text-xs text-[#6b7268]">
        Referencia actual: choclo {money(costoChocloUnitario)} / unidad · zapallo {money(costoZapalloKg)} / kg
      </p>

      <SubmitButton label="Guardar ingreso" disabled={!seasonId} />
    </form>
  );
}
