import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type Ingreso,
  type Produccion,
  type Profile,
  type Season,
  type Settings,
  type Venta,
} from "./domain";

export type Periodo = "dia" | "mes" | "temporada";

export interface DerivedData {
  costoChocloUnitario: number;
  costoZapalloKg: number;
  costoBandejaMateriaPrima: number;
  costoBandejaFinal: number;
  stockChoclos: number;
  stockBandejas: number;
  stockZapalloKg: number;
  rendimientoPromedio: number; // kg por 100 choclos
  totalBandejasProducidas: number;
  totalChoclosUsados: number;
}

export interface PeriodSummary {
  ventas: number;
  costos: number;
  ganancia: number;
  bandejasProducidas: number;
  choclosUsados: number;
  cantidadVentas: number;
  kgRalladosVendidos: number;
}

export interface DashboardData {
  season: Season | null;
  seasons: Season[];
  settings: Settings;
  ingresos: Ingreso[];
  producciones: Produccion[];
  ventas: Venta[];
  profiles: Profile[];
  derived: DerivedData;
}

function sum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

export function computeDerived(
  ingresos: Ingreso[],
  producciones: Produccion[],
  ventas: Venta[],
  packagingCost: number,
): DerivedData {
  const chocloIngresos = ingresos.filter((i) => i.producto === "choclo");
  const zapalloIngresos = ingresos.filter((i) => i.producto === "zapallo");

  const chocloIngresado = sum(chocloIngresos.map((i) => i.cantidad_base));
  const zapalloIngresado = sum(zapalloIngresos.map((i) => i.cantidad_base));
  const chocloCosto = sum(chocloIngresos.map((i) => i.costo_total));
  const zapalloCosto = sum(zapalloIngresos.map((i) => i.costo_total));

  const costoChocloUnitario = chocloIngresado > 0 ? chocloCosto / chocloIngresado : 0;
  const costoZapalloKg = zapalloIngresado > 0 ? zapalloCosto / zapalloIngresado : 0;

  const bandejasProducidas = sum(producciones.map((p) => p.bandejas_obtenidas));
  const choclosUsados = sum(producciones.map((p) => p.choclos_usados));
  const materiaPrimaProduccion = sum(producciones.map((p) => p.costo_materia_prima));
  const costoBandejaMateriaPrima =
    bandejasProducidas > 0 ? materiaPrimaProduccion / bandejasProducidas : 0;

  const items = ventas.flatMap((v) => v.venta_items ?? []);
  const chocloVendido = sum(items.filter((i) => i.producto === "choclo").map((i) => i.cantidad_base));
  const ralladoVendido = sum(items.filter((i) => i.producto === "rallado").map((i) => i.cantidad_base));
  const zapalloVendido = sum(items.filter((i) => i.producto === "zapallo").map((i) => i.cantidad_base));

  return {
    costoChocloUnitario,
    costoZapalloKg,
    costoBandejaMateriaPrima,
    costoBandejaFinal: costoBandejaMateriaPrima + packagingCost,
    stockChoclos: Math.max(0, chocloIngresado - choclosUsados - chocloVendido),
    stockBandejas: Math.max(0, bandejasProducidas - ralladoVendido),
    stockZapalloKg: Math.max(0, zapalloIngresado - zapalloVendido),
    rendimientoPromedio: choclosUsados > 0 ? (bandejasProducidas / choclosUsados) * 100 : 0,
    totalBandejasProducidas: bandejasProducidas,
    totalChoclosUsados: choclosUsados,
  };
}

export function summarizePeriod(
  ventas: Venta[],
  producciones: Produccion[],
  periodo: Periodo,
  fecha: string,
): PeriodSummary {
  const inRange = (value: string) => {
    if (periodo === "temporada") return true;
    if (periodo === "dia") return value === fecha;
    return value.slice(0, 7) === fecha.slice(0, 7);
  };

  const ventasPeriodo = ventas.filter((v) => inRange(v.fecha));
  const produccionesPeriodo = producciones.filter((p) => inRange(p.fecha));
  const items = ventasPeriodo.flatMap((v) => v.venta_items ?? []);

  const ingresos = sum(ventasPeriodo.map((v) => v.total));
  const costos = sum(ventasPeriodo.map((v) => v.costo_total));

  return {
    ventas: ingresos,
    costos,
    ganancia: ingresos - costos,
    bandejasProducidas: sum(produccionesPeriodo.map((p) => p.bandejas_obtenidas)),
    choclosUsados: sum(produccionesPeriodo.map((p) => p.choclos_usados)),
    cantidadVentas: ventasPeriodo.length,
    kgRalladosVendidos: sum(items.filter((i) => i.producto === "rallado").map((i) => i.cantidad_base)),
  };
}

export async function getDashboardData(
  supabase: SupabaseClient,
  seasonId?: string,
): Promise<DashboardData> {
  const [{ data: seasonsRaw }, { data: settingsRaw }] = await Promise.all([
    supabase.from("seasons").select("*").order("created_at", { ascending: false }),
    supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const seasons = (seasonsRaw ?? []) as unknown as Season[];
  const season = seasonId
    ? (seasons.find((s) => s.id === seasonId) ?? null)
    : (seasons.find((s) => s.is_active) ?? seasons[0] ?? null);

  const settings: Settings = {
    packaging_cost: Number((settingsRaw as { packaging_cost?: number } | null)?.packaging_cost ?? 0),
  };

  if (!season) {
    return {
      season: null,
      seasons,
      settings,
      ingresos: [],
      producciones: [],
      ventas: [],
      profiles: [],
      derived: computeDerived([], [], [], settings.packaging_cost),
    };
  }

  const [ingresosRes, produccionesRes, ventasRes, profilesRes] = await Promise.all([
    supabase.from("ingresos").select("*").eq("season_id", season.id).order("fecha", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("producciones").select("*").eq("season_id", season.id).order("fecha", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("ventas").select("*, venta_items(*)").eq("season_id", season.id).order("fecha", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("profiles").select("*").order("full_name", { ascending: true }),
  ]);

  const ingresos = (ingresosRes.data ?? []) as unknown as Ingreso[];
  const producciones = (produccionesRes.data ?? []) as unknown as Produccion[];
  const ventas = (ventasRes.data ?? []) as unknown as Venta[];
  const profiles = (profilesRes.data ?? []) as unknown as Profile[];

  return {
    season,
    seasons,
    settings,
    ingresos,
    producciones,
    ventas,
    profiles,
    derived: computeDerived(ingresos, producciones, ventas, settings.packaging_cost),
  };
}

export function formatFecha(fecha: string): string {
  const [y, m, d] = fecha.split("-");
  if (!y || !m || !d) return fecha;
  return `${d}/${m}/${y}`;
}
