export type ChocloUnidad = "unidad" | "docena" | "centena";
export type IngresoUnidad = ChocloUnidad | "kg";
export type VentaTipo = "entero" | "rallado" | "combo";
export type VentaUnidad = ChocloUnidad | "bandeja" | "combo";

export interface Season {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export interface Settings {
  packaging_cost: number;
}

export interface Ingreso {
  id: string;
  season_id: string;
  fecha: string;
  producto: "choclo" | "zapallo";
  cantidad: number;
  unidad: IngresoUnidad;
  cantidad_base: number;
  precio_unitario: number;
  costo_total: number;
  costo_unitario_base: number;
  created_at: string;
}

export interface Produccion {
  id: string;
  season_id: string;
  fecha: string;
  choclos_usados: number;
  bandejas_obtenidas: number;
  costo_choclo_unitario: number;
  costo_materia_prima: number;
  costo_por_bandeja: number;
  created_at: string;
}

export interface VentaItem {
  id: string;
  venta_id: string;
  producto: "choclo" | "rallado" | "zapallo";
  cantidad_base: number;
  costo_unitario: number;
  costo_linea: number;
}

export interface Venta {
  id: string;
  season_id: string;
  fecha: string;
  tipo: VentaTipo;
  cantidad: number;
  unidad: VentaUnidad;
  cliente: string | null;
  precio_unitario: number;
  total: number;
  costo_total: number;
  ganancia: number;
  costo_envio: number;
  created_at: string;
  venta_items: VentaItem[] | null;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export const CHOCLO_FACTOR: Record<ChocloUnidad, number> = {
  unidad: 1,
  docena: 12,
  centena: 100,
};

export function choclosABase(cantidad: number, unidad: ChocloUnidad): number {
  return Math.round(cantidad * CHOCLO_FACTOR[unidad] * 100) / 100;
}

export function money(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function num(value: number, decimals = 2): string {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function labelVentaTipo(tipo: VentaTipo): string {
  if (tipo === "entero") return "Choclo entero";
  if (tipo === "rallado") return "Choclo rallado";
  return "Combo humitero";
}

export function labelUnidad(unidad: VentaUnidad): string {
  const labels: Record<VentaUnidad, string> = {
    unidad: "unidad(es)",
    docena: "docena(s)",
    centena: "centena(s)",
    bandeja: "bandeja(s) 1 kg",
    combo: "combo(s)",
  };
  return labels[unidad];
}
