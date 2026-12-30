import { VentaForm } from "./VentaForm";
import { formatFecha, getDashboardData } from "@/lib/data";
import {
  type Venta,
  type VentaTipo,
  labelUnidad,
  labelVentaTipo,
  money,
  num,
  todayISO,
} from "@/lib/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function VentaPage() {
  const supabase = await createSupabaseServerClient();
  const data = await getDashboardData(supabase);
  const { derived, season } = data;

  const lastPrices: Record<VentaTipo, number | null> = { entero: null, rallado: null, combo: null };
  for (const venta of data.ventas) {
    if (lastPrices[venta.tipo] === null) lastPrices[venta.tipo] = venta.precio_unitario;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Venta</h1>
        <p className="text-sm text-[#6b7268]">
          Entero, rallado o combo humitero · {season ? `Temporada ${season.name}` : "Sin temporada activa"}
        </p>
      </div>

      {!season && (
        <div className="card bg-amber-50 border-amber-200 text-sm">
          Creá la temporada actual en <strong>Inicio → Configuración</strong> antes de cargar ventas.
        </div>
      )}

      <VentaForm
        seasonId={season?.id ?? null}
        today={todayISO()}
        stockChoclos={derived.stockChoclos}
        stockBandejas={derived.stockBandejas}
        stockZapalloKg={derived.stockZapalloKg}
        costoBandejaFinal={derived.costoBandejaFinal}
        lastPrices={lastPrices}
      />

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Ventas de la temporada</h2>
          <span className="text-xs text-[#6b7268]">{data.ventas.length} registros</span>
        </div>
        {data.ventas.length === 0 ? (
          <p className="text-sm text-[#6b7268]">Todavía no hay ventas registradas.</p>
        ) : (
          <div className="divide-y divide-[#e4e2d8]">
            {data.ventas.map((v) => (
              <div key={v.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">
                    {labelVentaTipo(v.tipo)} · {num(v.cantidad)} {labelUnidad(v.unidad)}
                  </div>
                  <div className="text-xs text-[#6b7268]">
                    {formatFecha(v.fecha)}
                    {v.cliente ? ` · ${v.cliente}` : ""}
                    {v.costo_envio > 0 ? ` · envío ${money(v.costo_envio)}` : ""}
                    {v.venta_items?.length ? ` · ${detalleItems(v)}` : ""}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold">{money(v.total)}</div>
                  <div className="text-xs text-[#2f6b3c]">+{money(v.ganancia)}</div>
                  <div className="text-[11px] text-[#6b7268]">costo {money(v.costo_total)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function detalleItems(venta: Venta): string {
  const nombres: Record<string, string> = { choclo: "choclos", rallado: "bandejas", zapallo: "kg zapallo" };
  return (venta.venta_items ?? [])
    .map((i) => `${num(i.cantidad_base, 0)} ${nombres[i.producto] ?? i.producto}`)
    .join(" + ");
}
