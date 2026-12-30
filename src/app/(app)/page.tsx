import Link from "next/link";
import { formatFecha, getDashboardData, summarizePeriod, type Periodo } from "@/lib/data";
import {
  type Venta,
  labelUnidad,
  labelVentaTipo,
  money,
  num,
  todayISO,
} from "@/lib/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ConfigSection } from "./ConfigSection";

export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; fecha?: string }>;
}) {
  const params = await searchParams;
  const periodo: Periodo =
    params.periodo === "dia" || params.periodo === "mes" || params.periodo === "temporada"
      ? params.periodo
      : "dia";
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(params.fecha ?? "") ? params.fecha! : todayISO();

  const supabase = await createSupabaseServerClient();
  const data = await getDashboardData(supabase);
  const resumen = summarizePeriod(data.ventas, data.producciones, periodo, fecha);
  const { derived, season } = data;

  const docenas = Math.floor(derived.stockChoclos / 12);
  const choclosSueltos = Math.round(derived.stockChoclos % 12);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resumen</h1>
          <p className="text-sm text-[#6b7268]">
            {season ? `Temporada ${season.name}` : "Todavía no hay temporada creada"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/ingreso" className="btn-secondary text-sm">+ Ingreso</Link>
          <Link href="/produccion" className="btn-secondary text-sm">+ Producción</Link>
          <Link href="/venta" className="btn-primary text-sm">+ Venta</Link>
        </div>
      </div>

      {!season && (
        <div className="card bg-amber-50 border-amber-200 text-sm">
          Creá la temporada actual (por ejemplo <strong>26/27</strong>) en la sección Configuración para empezar a registrar movimientos.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(["dia", "mes", "temporada"] as Periodo[]).map((p) => {
          const label = p === "dia" ? "Día" : p === "mes" ? "Mes" : `Temporada${season ? ` ${season.name}` : ""}`;
          const active = periodo === p;
          return (
            <Link
              key={p}
              href={`/?periodo=${p}&fecha=${fecha}`}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold border ${
                active
                  ? "bg-[#2f6b3c] text-white border-[#2f6b3c]"
                  : "bg-white text-[#3f473d] border-[#e4e2d8] hover:border-[#2f6b3c]"
              }`}
            >
              {label}
            </Link>
          );
        })}

        {periodo !== "temporada" && (
          <form method="get" action="/" className="flex items-center gap-2 ml-auto">
            <input type="hidden" name="periodo" value={periodo} />
            <input
              type={periodo === "mes" ? "month" : "date"}
              name="fecha"
              defaultValue={periodo === "mes" ? fecha.slice(0, 7) : fecha}
              className="input w-auto text-sm"
              aria-label="Fecha"
            />
            <button type="submit" className="btn-secondary text-sm">Ver</button>
          </form>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Ventas" value={money(resumen.ventas)} tone="default" />
        <Kpi label="Costos" value={money(resumen.costos)} tone="default" />
        <Kpi label="Ganancia" value={money(resumen.ganancia)} tone={resumen.ganancia >= 0 ? "positive" : "negative"} />
        <Kpi label="Bandejas producidas" value={num(resumen.bandejasProducidas, 0)} tone="default" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="font-semibold text-sm mb-3">Stock disponible</h2>
          <div className="flex flex-col gap-2.5 text-sm">
            <StockRow label="Choclo entero" value={`${docenas} docenas${choclosSueltos ? ` + ${choclosSueltos} u.` : ""}`} detail={`${num(derived.stockChoclos, 0)} unidades`} />
            <StockRow label="Choclo rallado" value={`${num(derived.stockBandejas, 0)} bandejas`} detail="bandejas de 1 kg" />
            <StockRow label="Zapallo" value={`${num(derived.stockZapalloKg)} kg`} detail="para combos" />
          </div>
        </section>

        <section className="card">
          <h2 className="font-semibold text-sm mb-3">Producción y costos</h2>
          <div className="flex flex-col gap-2.5 text-sm">
            <StockRow label="Rendimiento" value={`${num(derived.rendimientoPromedio, 1)} kg / 100 choclos`} detail="promedio de la temporada" />
            <StockRow label="Costo choclo" value={money(derived.costoChocloUnitario)} detail="por unidad (referencia)" />
            <StockRow label="Costo bandeja" value={money(derived.costoBandejaFinal)} detail="materia prima + empaque" />
            <StockRow label="Costo zapallo" value={money(derived.costoZapalloKg)} detail="por kg (referencia)" />
          </div>
        </section>
      </div>

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Últimas ventas</h2>
          <span className="text-xs text-[#6b7268]">{resumen.cantidadVentas} ventas en el período</span>
        </div>
        {data.ventas.length === 0 ? (
          <p className="text-sm text-[#6b7268]">Todavía no hay ventas registradas.</p>
        ) : (
          <div className="divide-y divide-[#e4e2d8]">
            {data.ventas.slice(0, 8).map((v) => (
              <VentaRow key={v.id} venta={v} />
            ))}
          </div>
        )}
      </section>

      <ConfigSection
        packagingCost={data.settings.packaging_cost}
        seasonId={season?.id ?? null}
        seasonName={season?.name ?? null}
      />
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone: "default" | "positive" | "negative" }) {
  const color = tone === "positive" ? "text-[#2f6b3c]" : tone === "negative" ? "text-red-700" : "text-[#1d231c]";
  return (
    <div className="card">
      <div className="text-xs font-medium text-[#6b7268]">{label}</div>
      <div className={`text-xl md:text-2xl font-bold mt-1 ${color}`}>{value}</div>
    </div>
  );
}

function StockRow({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-xs text-[#6b7268]">{detail}</div>
      </div>
      <div className="font-semibold text-right">{value}</div>
    </div>
  );
}

function VentaRow({ venta }: { venta: Venta }) {
  return (
    <div className="py-2.5 flex items-center justify-between gap-3 text-sm">
      <div className="min-w-0">
        <div className="font-medium truncate">
          {labelVentaTipo(venta.tipo)} · {num(venta.cantidad)} {labelUnidad(venta.unidad)}
        </div>
        <div className="text-xs text-[#6b7268]">
          {formatFecha(venta.fecha)}
          {venta.cliente ? ` · ${venta.cliente}` : ""}
          {venta.venta_items?.length ? ` · ${detalleItems(venta)}` : ""}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-semibold">{money(venta.total)}</div>
        <div className="text-xs text-[#2f6b3c]">+{money(venta.ganancia)}</div>
      </div>
    </div>
  );
}

function detalleItems(venta: Venta): string {
  const nombres: Record<string, string> = { choclo: "choclo", rallado: "bandejas", zapallo: "zapallo kg" };
  return (venta.venta_items ?? [])
    .map((i) => `${num(i.cantidad_base, 0)} ${nombres[i.producto] ?? i.producto}`)
    .join(" + ");
}
