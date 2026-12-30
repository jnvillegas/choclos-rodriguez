"use client";

import { useActionState, useState } from "react";
import { createVenta, type ActionState } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { type ChocloUnidad, type VentaTipo, money, num } from "@/lib/domain";

const initial: ActionState = {};

export function VentaForm({
  seasonId,
  today,
  stockChoclos,
  stockBandejas,
  stockZapalloKg,
  costoBandejaFinal,
  lastPrices,
}: {
  seasonId: string | null;
  today: string;
  stockChoclos: number;
  stockBandejas: number;
  stockZapalloKg: number;
  costoBandejaFinal: number;
  lastPrices: Record<VentaTipo, number | null>;
}) {
  const [state, formAction] = useActionState(createVenta, initial);
  const [prevState, setPrevState] = useState<ActionState>(initial);
  const [formKey, setFormKey] = useState(0);

  if (state !== prevState) {
    setPrevState(state);
    if (state.ok) setFormKey((k) => k + 1);
  }

  return (
    <div className="flex flex-col gap-3">
      <VentaFields
        key={formKey}
        formAction={formAction}
        seasonId={seasonId}
        today={today}
        stockChoclos={stockChoclos}
        stockBandejas={stockBandejas}
        stockZapalloKg={stockZapalloKg}
        costoBandejaFinal={costoBandejaFinal}
        lastPrices={lastPrices}
      />
      {state.error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-sm text-[#2f6b3c] bg-green-50 border border-green-200 rounded-lg px-3 py-2">Venta guardada.</p>
      )}
    </div>
  );
}

function VentaFields({
  formAction,
  seasonId,
  today,
  stockChoclos,
  stockBandejas,
  stockZapalloKg,
  costoBandejaFinal,
  lastPrices,
}: {
  formAction: (payload: FormData) => void;
  seasonId: string | null;
  today: string;
  stockChoclos: number;
  stockBandejas: number;
  stockZapalloKg: number;
  costoBandejaFinal: number;
  lastPrices: Record<VentaTipo, number | null>;
}) {
  const [tipo, setTipo] = useState<VentaTipo>("rallado");
  const [unidad, setUnidad] = useState<ChocloUnidad>("docena");
  const [cantidad, setCantidad] = useState("");
  const [precio, setPrecio] = useState("");

  const q = Number(cantidad.replace(",", ".")) || 0;
  const p = Number(precio.replace(",", ".")) || 0;
  const total = q * p;

  return (
    <form action={formAction} className="card flex flex-col gap-4">
      <input type="hidden" name="season_id" value={seasonId ?? ""} />
      <div>
        <h2 className="text-base font-semibold">Nueva venta</h2>
        <p className="text-xs text-[#6b7268] mt-0.5">
          Cargá el precio realmente cobrado. El costo de los productos se descuenta al vender.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor="venta-fecha">Fecha</label>
          <input id="venta-fecha" name="fecha" type="date" defaultValue={today} required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="venta-tipo">Tipo de venta</label>
          <select
            id="venta-tipo"
            name="tipo"
            className="select"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as VentaTipo);
              setCantidad("");
              setPrecio("");
            }}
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
            <label className="label" htmlFor="venta-cantidad">Cantidad</label>
            <input
              id="venta-cantidad"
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
            <label className="label" htmlFor="venta-unidad">Unidad</label>
            <select
              id="venta-unidad"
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
          <label className="label" htmlFor="venta-cantidad">Cantidad de bandejas (1 kg)</label>
          <input
            id="venta-cantidad"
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
          <input type="hidden" name="unidad" value="bandeja" />
        </div>
      )}

      {tipo === "combo" && (
        <div className="flex flex-col gap-3 rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] p-3">
          <p className="text-xs text-[#6b7268]">
            Cargá la cantidad de combos y el <strong>total de componentes</strong> de todos los combos de esta venta.
            Ejemplo: 1 combo con 1 bandeja + 1 kg de zapallo → cantidad 1, bandejas 1, zapallo 1 kg.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="field">
              <label className="label" htmlFor="combo-cantidad">Cantidad de combos</label>
              <input
                id="combo-cantidad"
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
              <input type="hidden" name="unidad" value="combo" />
            </div>
            <div className="field">
              <label className="label" htmlFor="combo-bandejas">Bandejas ralladas (total)</label>
              <input id="combo-bandejas" name="combo_bandejas" type="number" step="0.01" min="0" placeholder="0" className="input" />
            </div>
            <div className="field">
              <label className="label" htmlFor="combo-zapallo">Zapallo kg (total)</label>
              <input id="combo-zapallo" name="combo_zapallo_kg" type="number" step="0.01" min="0" placeholder="0" className="input" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="field">
                <label className="label" htmlFor="combo-choclos">Choclos enteros (total)</label>
                <input id="combo-choclos" name="combo_choclos" type="number" step="0.01" min="0" placeholder="0" className="input" />
              </div>
              <div className="field">
                <label className="label" htmlFor="combo-choclos-unidad">Unidad</label>
                <select id="combo-choclos-unidad" name="combo_choclos_unidad" className="select">
                  <option value="unidad">u.</option>
                  <option value="docena">docena</option>
                  <option value="centena">centena</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor="venta-precio">
            Precio cobrado {tipo === "entero" ? ` / ${unidad}` : tipo === "rallado" ? " / bandeja" : " / combo"}
          </label>
          <input
            id="venta-precio"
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
          {lastPrices[tipo] !== null && (
            <span className="text-xs text-[#6b7268]">
              Última vez: {money(lastPrices[tipo]!)} · bandeja cuesta {money(costoBandejaFinal)}
            </span>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="venta-cliente">Cliente (opcional)</label>
          <input id="venta-cliente" name="cliente" type="text" placeholder="Nombre" className="input" />
        </div>
      </div>

      <div className="field max-w-xs">
        <label className="label" htmlFor="venta-envio">Costo de envío (solo si hubo)</label>
        <input id="venta-envio" name="costo_envio" type="number" inputMode="decimal" step="0.01" min="0" placeholder="0" className="input" />
      </div>

      <div className="rounded-lg bg-[#f7f6f1] border border-[#e4e2d8] px-3 py-2.5 text-sm flex flex-wrap gap-x-5 gap-y-1">
        <span>Total cobrado: <strong>{money(total)}</strong></span>
        <span className="text-xs text-[#6b7268]">
          Disponible: {num(stockChoclos, 0)} choclos · {num(stockBandejas, 0)} bandejas · {num(stockZapalloKg)} kg zapallo
        </span>
      </div>

      <SubmitButton label="Guardar venta" disabled={!seasonId} />
    </form>
  );
}
