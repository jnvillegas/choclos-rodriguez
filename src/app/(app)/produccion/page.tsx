import { ProduccionForm } from "./ProduccionForm";
import { formatFecha, getDashboardData } from "@/lib/data";
import { money, num, todayISO } from "@/lib/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ProduccionPage() {
  const supabase = await createSupabaseServerClient();
  const data = await getDashboardData(supabase);
  const { derived, season } = data;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Producción</h1>
        <p className="text-sm text-[#6b7268]">
          Choclo entero → bandejas de rallado · {season ? `Temporada ${season.name}` : "Sin temporada activa"}
        </p>
      </div>

      {!season && (
        <div className="card bg-amber-50 border-amber-200 text-sm">
          Creá la temporada actual en <strong>Inicio → Configuración</strong> antes de cargar producción.
        </div>
      )}

      <ProduccionForm
        seasonId={season?.id ?? null}
        today={todayISO()}
        stockChoclos={derived.stockChoclos}
        costoChocloUnitario={derived.costoChocloUnitario}
        packagingCost={data.settings.packaging_cost}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card">
          <div className="text-xs text-[#6b7268]">Bandejas producidas</div>
          <div className="text-xl font-bold mt-1">{num(derived.totalBandejasProducidas, 0)}</div>
        </div>
        <div className="card">
          <div className="text-xs text-[#6b7268]">Choclos usados</div>
          <div className="text-xl font-bold mt-1">{num(derived.totalChoclosUsados, 0)}</div>
        </div>
        <div className="card">
          <div className="text-xs text-[#6b7268]">Rendimiento promedio</div>
          <div className="text-xl font-bold mt-1">{num(derived.rendimientoPromedio, 1)}</div>
          <div className="text-[11px] text-[#6b7268]">kg / 100 choclos</div>
        </div>
        <div className="card">
          <div className="text-xs text-[#6b7268]">Stock de bandejas</div>
          <div className="text-xl font-bold mt-1">{num(derived.stockBandejas, 0)}</div>
        </div>
      </div>

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Producciones de la temporada</h2>
          <span className="text-xs text-[#6b7268]">{data.producciones.length} registros</span>
        </div>
        {data.producciones.length === 0 ? (
          <p className="text-sm text-[#6b7268]">Todavía no hay producciones registradas.</p>
        ) : (
          <div className="divide-y divide-[#e4e2d8]">
            {data.producciones.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">
                    {num(p.choclos_usados, 0)} choclos → {num(p.bandejas_obtenidas, 0)} bandejas
                  </div>
                  <div className="text-xs text-[#6b7268]">
                    {formatFecha(p.fecha)} · {num((p.bandejas_obtenidas / p.choclos_usados) * 100, 1)} kg / 100 choclos
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold">{money(p.costo_materia_prima)}</div>
                  <div className="text-xs text-[#6b7268]">{money(p.costo_por_bandeja)} / bandeja</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
