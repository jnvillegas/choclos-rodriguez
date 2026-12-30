"use client";

import { useActionState, useState } from "react";
import { createProduccion, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { money, num } from "@/lib/domain";

const initial: ActionState = {};

export function ProduccionForm({
  seasonId,
  today,
  stockChoclos,
  costoChocloUnitario,
  packagingCost,
}: {
  seasonId: string | null;
  today: string;
  stockChoclos: number;
  costoChocloUnitario: number;
  packagingCost: number;
}) {
  const [state, formAction] = useActionState(createProduccion, initial);
  const [prevState, setPrevState] = useState<ActionState>(initial);
  const [formKey, setFormKey] = useState(0);

  if (state !== prevState) {
    setPrevState(state);
    if (state.ok) setFormKey((k) => k + 1);
  }

  return (
    <div className="flex flex-col gap-3">
      <ProduccionFields
        key={formKey}
        formAction={formAction}
        seasonId={seasonId}
        today={today}
        stockChoclos={stockChoclos}
        costoChocloUnitario={costoChocloUnitario}
        packagingCost={packagingCost}
      />
      {state.error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-sm text-[#2f6b3c] bg-green-50 border border-green-200 rounded-lg px-3 py-2">Producción guardada.</p>
      )}
    </div>
  );
}

function ProduccionFields({
  formAction,
  seasonId,
  today,
  stockChoclos,
  costoChocloUnitario,
  packagingCost,
}: {
  formAction: (payload: FormData) => void;
  seasonId: string | null;
  today: string;
  stockChoclos: number;
  costoChocloUnitario: number;
  packagingCost: number;
}) {
  const [choclos, setChoclos] = useState("");
  const [bandejas, setBandejas] = useState("");

  const c = Number(choclos.replace(",", ".")) || 0;
  const b = Number(bandejas.replace(",", ".")) || 0;
  const rendimiento = c > 0 ? (b / c) * 100 : 0;
  const materiaPrima = c * costoChocloUnitario;
  const costoBandeja = b > 0 ? materiaPrima / b + packagingCost : 0;

  return (
    <form action={formAction} className="card flex flex-col gap-4">
      <input type="hidden" name="season_id" value={seasonId ?? ""} />
      <div>
        <h2 className="text-base font-semibold">Nueva producción de rallado</h2>
        <p className="text-xs text-[#6b7268] mt-0.5">
          Cargá cuántos choclos usaste y cuántas bandejas de 1 kg salieron. El rendimiento se mide en cada carga.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="field">
          <label className="label" htmlFor="prod-fecha">Fecha</label>
          <input id="prod-fecha" name="fecha" type="date" defaultValue={today} required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="prod-choclos">Choclos usados (unidades)</label>
          <input
            id="prod-choclos"
            name="choclos_usados"
            type="number"
            inputMode="numeric"
            step="1"
            min="1"
            placeholder="0"
            value={choclos}
            onChange={(e) => setChoclos(e.target.value)}
            required
            className="input"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="prod-bandejas">Bandejas obtenidas (1 kg)</label>
          <input
            id="prod-bandejas"
            name="bandejas_obtenidas"
            type="number"
            inputMode="numeric"
            step="1"
            min="1"
            placeholder="0"
            value={bandejas}
            onChange={(e) => setBandejas(e.target.value)}
            required
            className="input"
          />
        </div>
      </div>

      <div className="rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] px-3 py-2.5 text-sm flex flex-wrap gap-x-5 gap-y-1">
        <span>Rendimiento: <strong>{num(rendimiento, 1)} kg / 100 choclos</strong></span>
        <span>Materia prima: <strong>{money(materiaPrima)}</strong></span>
        <span>Costo estimado por bandeja: <strong>{money(costoBandeja)}</strong></span>
      </div>

      <p className="text-xs text-[#6b7268]">
        Stock disponible de choclo entero: <strong>{num(stockChoclos, 0)} unidades</strong> · costo choclo {money(costoChocloUnitario)} / u. · empaque {money(packagingCost)} / bandeja
      </p>

      <SubmitButton label="Guardar producción" disabled={!seasonId} />
    </form>
  );
}
