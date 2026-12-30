import { VentaForm } from "./VentaForm";
import { VentaList } from "./VentaList";
import { getDashboardData } from "@/lib/data";
import { type VentaTipo, todayISO } from "@/lib/domain";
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
          <VentaList ventas={data.ventas} />
        )}
      </section>
    </div>
  );
}
