import { IngresoForm } from "./IngresoForm";
import { formatFecha, getDashboardData } from "@/lib/data";
import { money, num, todayISO } from "@/lib/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function IngresoPage() {
  const supabase = await createSupabaseServerClient();
  const data = await getDashboardData(supabase);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ingreso</h1>
        <p className="text-sm text-[#6b7268]">
          Materia prima que llega de la chacra · {data.season ? `Temporada ${data.season.name}` : "Sin temporada activa"}
        </p>
      </div>

      {!data.season && (
        <div className="card bg-amber-50 border-amber-200 text-sm">
          Creá la temporada actual en <strong>Inicio → Configuración</strong> antes de cargar ingresos.
        </div>
      )}

      <IngresoForm
        seasonId={data.season?.id ?? null}
        today={todayISO()}
        costoChocloUnitario={data.derived.costoChocloUnitario}
        costoZapalloKg={data.derived.costoZapalloKg}
      />

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Ingresos de la temporada</h2>
          <span className="text-xs text-[#6b7268]">{data.ingresos.length} registros</span>
        </div>
        {data.ingresos.length === 0 ? (
          <p className="text-sm text-[#6b7268]">Todavía no hay ingresos registrados.</p>
        ) : (
          <div className="divide-y divide-[#e4e2d8]">
            {data.ingresos.map((i) => (
              <div key={i.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">
                    {i.producto === "choclo" ? "Choclo" : "Zapallo"} · {num(i.cantidad)} {i.unidad}
                    {i.producto === "choclo" ? ` (${num(i.cantidad_base, 0)} u.)` : ""}
                  </div>
                  <div className="text-xs text-[#6b7268]">
                    {formatFecha(i.fecha)} · {money(i.precio_unitario)} / {i.unidad}
                  </div>
                </div>
                <div className="font-semibold shrink-0">{money(i.costo_total)}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
