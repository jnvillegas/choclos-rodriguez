"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDashboardData } from "@/lib/data";
import {
  type ChocloUnidad,
  type VentaTipo,
  type VentaUnidad,
  choclosABase,
  todayISO,
} from "@/lib/domain";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: boolean };

function toNumber(value: FormDataEntryValue | null): number {
  if (value == null) return NaN;
  return Number(String(value).trim().replace(",", "."));
}

function text(value: FormDataEntryValue | null): string {
  return value == null ? "" : String(value).trim();
}

function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

async function requireUser() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = text(formData.get("email"));
  const password = text(formData.get("password"));
  if (!email || !password) return { error: "Ingresá correo y contraseña." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Correo o contraseña incorrectos." };

  redirect("/");
}

export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

type IngresoInput = {
  seasonId: string;
  fecha: string;
  producto: "choclo" | "zapallo";
  unidad: "unidad" | "docena" | "centena" | "kg";
  cantidad: number;
  precioUnitario: number;
  cantidadBase: number;
  costoTotal: number;
  costoUnitarioBase: number;
};

function parseIngresoForm(formData: FormData): { error: string } | { input: IngresoInput } {
  const seasonId = text(formData.get("season_id"));
  const fecha = text(formData.get("fecha")) || todayISO();
  const producto = text(formData.get("producto")) as "choclo" | "zapallo";
  const unidad = text(formData.get("unidad")) as "unidad" | "docena" | "centena" | "kg";
  const cantidad = toNumber(formData.get("cantidad"));
  const precioUnitario = toNumber(formData.get("precio_unitario"));

  if (!seasonId) return { error: "No hay temporada activa." };
  if (producto !== "choclo" && producto !== "zapallo") return { error: "Producto inválido." };
  if (producto === "choclo" && !["unidad", "docena", "centena"].includes(unidad)) {
    return { error: "Unidad inválida para choclo." };
  }
  if (producto === "zapallo" && unidad !== "kg") return { error: "El zapallo se carga en kg." };
  if (!(cantidad > 0)) return { error: "La cantidad debe ser mayor a cero." };
  if (!(precioUnitario >= 0)) return { error: "El precio debe ser mayor o igual a cero." };

  const factor = producto === "choclo" ? { unidad: 1, docena: 12, centena: 100 }[unidad as ChocloUnidad] : 1;
  const cantidadBase = round(cantidad * factor);
  const costoTotal = round(cantidad * precioUnitario);
  const costoUnitarioBase = round(costoTotal / cantidadBase, 4);

  return {
    input: { seasonId, fecha, producto, unidad, cantidad, precioUnitario, cantidadBase, costoTotal, costoUnitarioBase },
  };
}

export async function createIngreso(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const parsed = parseIngresoForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { input } = parsed;

  const { error } = await supabase.from("ingresos").insert({
    season_id: input.seasonId,
    fecha: input.fecha,
    producto: input.producto,
    unidad: input.unidad,
    cantidad: input.cantidad,
    cantidad_base: input.cantidadBase,
    precio_unitario: input.precioUnitario,
    costo_total: input.costoTotal,
    costo_unitario_base: input.costoUnitarioBase,
    created_by: user.id,
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/ingreso");
  return { ok: true };
}

export async function updateIngreso(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = text(formData.get("id"));
  const parsed = parseIngresoForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { input } = parsed;
  if (!id) return { error: "Ingreso inválido." };

  const data = await getDashboardData(supabase, input.seasonId);
  const original = data.ingresos.find((i) => i.id === id);
  if (!original) return { error: "El ingreso ya no existe." };

  if (input.producto === "choclo") {
    const disponible = data.derived.stockChoclos + (original.producto === "choclo" ? original.cantidad_base : 0);
    if (input.cantidadBase > disponible + 0.01) {
      return { error: `Stock insuficiente: como máximo podés cargar ${round(disponible, 2)} choclos (el resto ya se usó o vendió).` };
    }
  } else {
    const disponible = data.derived.stockZapalloKg + (original.producto === "zapallo" ? original.cantidad_base : 0);
    if (input.cantidadBase > disponible + 0.01) {
      return { error: `Stock insuficiente: como máximo podés cargar ${round(disponible, 2)} kg de zapallo (el resto ya se usó o vendió).` };
    }
  }

  const { error } = await supabase
    .from("ingresos")
    .update({
      fecha: input.fecha,
      producto: input.producto,
      unidad: input.unidad,
      cantidad: input.cantidad,
      cantidad_base: input.cantidadBase,
      precio_unitario: input.precioUnitario,
      costo_total: input.costoTotal,
      costo_unitario_base: input.costoUnitarioBase,
    })
    .eq("id", id)
    .eq("season_id", input.seasonId);

  if (error) return { error: `No se pudo actualizar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/ingreso");
  return { ok: true };
}

export async function deleteIngreso(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = text(formData.get("id"));
  const seasonId = text(formData.get("season_id"));
  if (!id || !seasonId) return { error: "Ingreso inválido." };

  const data = await getDashboardData(supabase, seasonId);
  const original = data.ingresos.find((i) => i.id === id);
  if (!original) return { ok: true };

  if (original.producto === "choclo") {
    if (original.cantidad_base > data.derived.stockChoclos + 0.01) {
      return {
        error: `No se puede eliminar: de estos choclos ya se usaron o vendieron. Stock actual: ${round(data.derived.stockChoclos, 2)}.`,
      };
    }
  } else if (original.cantidad_base > data.derived.stockZapalloKg + 0.01) {
    return {
      error: `No se puede eliminar: de este zapallo ya se vendió. Stock actual: ${round(data.derived.stockZapalloKg, 2)} kg.`,
    };
  }

  const { error } = await supabase.from("ingresos").delete().eq("id", id).eq("season_id", seasonId);
  if (error) return { error: `No se pudo eliminar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/ingreso");
  return { ok: true };
}

type ProduccionInput = {
  seasonId: string;
  fecha: string;
  choclosUsados: number;
  bandejasObtenidas: number;
};

function parseProduccionForm(formData: FormData): { error: string } | { input: ProduccionInput } {
  const seasonId = text(formData.get("season_id"));
  const fecha = text(formData.get("fecha")) || todayISO();
  const choclosUsados = Math.round(toNumber(formData.get("choclos_usados")));
  const bandejasObtenidas = Math.round(toNumber(formData.get("bandejas_obtenidas")));

  if (!seasonId) return { error: "No hay temporada activa." };
  if (!(choclosUsados > 0) || !(bandejasObtenidas > 0)) {
    return { error: "Ingresá choclos usados y bandejas obtenidas mayores a cero." };
  }
  return { input: { seasonId, fecha, choclosUsados, bandejasObtenidas } };
}

function ralladoVendidoEn(ventas: { venta_items: { producto: string; cantidad_base: number }[] | null }[]): number {
  return ventas
    .flatMap((v) => v.venta_items ?? [])
    .filter((i) => i.producto === "rallado")
    .reduce((acc, i) => acc + i.cantidad_base, 0);
}

export async function createProduccion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const parsed = parseProduccionForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { input } = parsed;

  const data = await getDashboardData(supabase, input.seasonId);
  if (data.derived.stockChoclos + 0.01 < input.choclosUsados) {
    return {
      error: `Stock insuficiente: hay ${data.derived.stockChoclos} choclos enteros disponibles.`,
    };
  }

  const costoChocloUnitario = round(data.derived.costoChocloUnitario, 4);
  const costoMateriaPrima = round(input.choclosUsados * costoChocloUnitario);
  const costoPorBandeja = round(costoMateriaPrima / input.bandejasObtenidas, 4);

  const { error } = await supabase.from("producciones").insert({
    season_id: input.seasonId,
    fecha: input.fecha,
    choclos_usados: input.choclosUsados,
    bandejas_obtenidas: input.bandejasObtenidas,
    costo_choclo_unitario: costoChocloUnitario,
    costo_materia_prima: costoMateriaPrima,
    costo_por_bandeja: costoPorBandeja,
    created_by: user.id,
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/produccion");
  return { ok: true };
}

export async function updateProduccion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = text(formData.get("id"));
  const parsed = parseProduccionForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { input } = parsed;
  if (!id) return { error: "Producción inválida." };

  const data = await getDashboardData(supabase, input.seasonId);
  const original = data.producciones.find((p) => p.id === id);
  if (!original) return { error: "La producción ya no existe." };

  const choclosDisponibles = data.derived.stockChoclos + original.choclos_usados;
  if (input.choclosUsados > choclosDisponibles + 0.01) {
    return {
      error: `Stock insuficiente: como máximo podés usar ${round(choclosDisponibles, 0)} choclos enteros.`,
    };
  }

  const otrasBandejas = data.derived.totalBandejasProducidas - original.bandejas_obtenidas;
  const vendidas = ralladoVendidoEn(data.ventas);
  if (otrasBandejas + input.bandejasObtenidas + 0.01 < vendidas) {
    return {
      error: `No se puede reducir: ya se vendieron ${round(vendidas, 2)} bandejas ralladas en la temporada.`,
    };
  }

  const costoChocloUnitario = round(data.derived.costoChocloUnitario, 4);
  const costoMateriaPrima = round(input.choclosUsados * costoChocloUnitario);
  const costoPorBandeja = round(costoMateriaPrima / input.bandejasObtenidas, 4);

  const { error } = await supabase
    .from("producciones")
    .update({
      fecha: input.fecha,
      choclos_usados: input.choclosUsados,
      bandejas_obtenidas: input.bandejasObtenidas,
      costo_choclo_unitario: costoChocloUnitario,
      costo_materia_prima: costoMateriaPrima,
      costo_por_bandeja: costoPorBandeja,
    })
    .eq("id", id)
    .eq("season_id", input.seasonId);

  if (error) return { error: `No se pudo actualizar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/produccion");
  return { ok: true };
}

export async function deleteProduccion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = text(formData.get("id"));
  const seasonId = text(formData.get("season_id"));
  if (!id || !seasonId) return { error: "Producción inválida." };

  const data = await getDashboardData(supabase, seasonId);
  const original = data.producciones.find((p) => p.id === id);
  if (!original) return { ok: true };

  const otrasBandejas = data.derived.totalBandejasProducidas - original.bandejas_obtenidas;
  const vendidas = ralladoVendidoEn(data.ventas);
  if (otrasBandejas + 0.01 < vendidas) {
    return {
      error: `No se puede eliminar: ya se vendieron ${round(vendidas, 2)} bandejas ralladas de la temporada.`,
    };
  }

  const { error } = await supabase.from("producciones").delete().eq("id", id).eq("season_id", seasonId);
  if (error) return { error: `No se pudo eliminar: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/produccion");
  return { ok: true };
}

export async function createVenta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const seasonId = text(formData.get("season_id"));
  const fecha = text(formData.get("fecha")) || todayISO();
  const tipo = text(formData.get("tipo")) as VentaTipo;
  const cantidad = toNumber(formData.get("cantidad"));
  const unidad = text(formData.get("unidad")) as VentaUnidad;
  const precioUnitario = toNumber(formData.get("precio_unitario"));
  const cliente = text(formData.get("cliente")) || null;
  const costoEnvio = toNumber(formData.get("costo_envio")) || 0;

  if (!seasonId) return { error: "No hay temporada activa." };
  if (!["entero", "rallado", "combo"].includes(tipo)) return { error: "Tipo de venta inválido." };
  if (!(cantidad > 0)) return { error: "La cantidad debe ser mayor a cero." };
  if (!(precioUnitario >= 0)) return { error: "El precio debe ser mayor o igual a cero." };
  if (!(costoEnvio >= 0)) return { error: "El costo de envío no puede ser negativo." };

  const data = await getDashboardData(supabase, seasonId);
  const { costoChocloUnitario, costoZapalloKg, costoBandejaFinal } = data.derived;
  const items: { producto: "choclo" | "rallado" | "zapallo"; cantidad_base: number; costo_unitario: number; costo_linea: number }[] = [];

  if (tipo === "entero") {
    if (!["unidad", "docena", "centena"].includes(unidad)) {
      return { error: "Elegí unidad, docena o centena." };
    }
    const base = choclosABase(cantidad, unidad as ChocloUnidad);
    if (data.derived.stockChoclos < base) {
      return { error: `Stock insuficiente: hay ${data.derived.stockChoclos} choclos enteros.` };
    }
    items.push({
      producto: "choclo",
      cantidad_base: base,
      costo_unitario: round(costoChocloUnitario, 4),
      costo_linea: round(base * costoChocloUnitario),
    });
  } else if (tipo === "rallado") {
    const base = round(cantidad);
    if (data.derived.stockBandejas < base) {
      return { error: `Stock insuficiente: hay ${data.derived.stockBandejas} bandejas ralladas.` };
    }
    items.push({
      producto: "rallado",
      cantidad_base: base,
      costo_unitario: round(costoBandejaFinal, 4),
      costo_linea: round(base * costoBandejaFinal),
    });
  } else {
    // Combo humitero: contenido variable. Se cargan cantidades TOTALES de componentes.
    const bandejas = toNumber(formData.get("combo_bandejas")) || 0;
    const zapalloKg = toNumber(formData.get("combo_zapallo_kg")) || 0;
    const choclosCantidad = toNumber(formData.get("combo_choclos")) || 0;
    const choclosUnidad = (text(formData.get("combo_choclos_unidad")) || "unidad") as ChocloUnidad;

    if (bandejas + zapalloKg + choclosCantidad <= 0) {
      return { error: "Cargá al menos un componente del combo." };
    }
    if (bandejas > 0) {
      if (data.derived.stockBandejas < bandejas) {
        return { error: `Stock insuficiente de rallado: hay ${data.derived.stockBandejas} bandejas.` };
      }
      items.push({
        producto: "rallado",
        cantidad_base: round(bandejas),
        costo_unitario: round(costoBandejaFinal, 4),
        costo_linea: round(bandejas * costoBandejaFinal),
      });
    }
    if (zapalloKg > 0) {
      if (data.derived.stockZapalloKg < zapalloKg) {
        return { error: `Stock insuficiente de zapallo: hay ${data.derived.stockZapalloKg} kg.` };
      }
      items.push({
        producto: "zapallo",
        cantidad_base: round(zapalloKg),
        costo_unitario: round(costoZapalloKg, 4),
        costo_linea: round(zapalloKg * costoZapalloKg),
      });
    }
    if (choclosCantidad > 0) {
      const base = choclosABase(choclosCantidad, choclosUnidad);
      if (data.derived.stockChoclos < base) {
        return { error: `Stock insuficiente de choclo entero: hay ${data.derived.stockChoclos}.` };
      }
      items.push({
        producto: "choclo",
        cantidad_base: base,
        costo_unitario: round(costoChocloUnitario, 4),
        costo_linea: round(base * costoChocloUnitario),
      });
    }
  }

  const total = round(cantidad * precioUnitario);
  const costoTotal = round(sumCost(items) + costoEnvio);
  const ventaUnidad: VentaUnidad = tipo === "entero" ? (unidad as ChocloUnidad) : tipo === "rallado" ? "bandeja" : "combo";

  const { data: inserted, error: ventaError } = await supabase
    .from("ventas")
    .insert({
      season_id: seasonId,
      fecha,
      tipo,
      cantidad,
      unidad: ventaUnidad,
      cliente,
      precio_unitario: precioUnitario,
      total,
      costo_total: costoTotal,
      ganancia: round(total - costoTotal),
      costo_envio: round(costoEnvio),
      created_by: user.id,
    })
    .select("id")
    .single();

  if (ventaError || !inserted) return { error: `No se pudo guardar: ${ventaError?.message ?? "error"}` };

  const { error: itemsError } = await supabase.from("venta_items").insert(
    items.map((item) => ({ ...item, venta_id: (inserted as { id: string }).id })),
  );

  if (itemsError) {
    await supabase.from("ventas").delete().eq("id", (inserted as { id: string }).id);
    return { error: `No se pudo guardar el detalle: ${itemsError.message}` };
  }

  revalidatePath("/");
  revalidatePath("/venta");
  return { ok: true };
}

function sumCost(items: { costo_linea: number }[]): number {
  return items.reduce((acc, i) => acc + i.costo_linea, 0);
}

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const fullName = text(formData.get("full_name"));
  const email = text(formData.get("email")).toLowerCase();
  const password = text(formData.get("password"));

  if (!fullName || !email || !password) return { error: "Completá nombre, correo y contraseña." };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error) return { error: `No se pudo crear el usuario: ${error.message}` };
  revalidatePath("/usuarios");
  return { ok: true };
}

export async function updateSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const packagingCost = toNumber(formData.get("packaging_cost"));
  if (!(packagingCost >= 0)) return { error: "El costo de empaque no puede ser negativo." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("settings")
    .update({ packaging_cost: round(packagingCost), updated_at: new Date().toISOString() })
    .eq("id", 1);

  if (error) return { error: `No se pudo guardar: ${error.message}` };
  revalidatePath("/");
  return { ok: true };
}

export async function createSeason(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const name = text(formData.get("name"));
  const startDate = text(formData.get("start_date")) || null;
  if (!name) return { error: "Ingresá el nombre de la temporada (ej. 27/28)." };

  const supabase = await createSupabaseServerClient();
  await supabase.from("seasons").update({ is_active: false }).eq("is_active", true);
  const { error } = await supabase.from("seasons").insert({
    name,
    start_date: startDate,
    is_active: true,
  });

  if (error) return { error: `No se pudo crear la temporada: ${error.message}` };
  revalidatePath("/");
  return { ok: true };
}

export async function closeSeason(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const seasonId = text(formData.get("season_id"));
  if (!seasonId) return { error: "No hay temporada activa." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("seasons")
    .update({ is_active: false, end_date: todayISO() })
    .eq("id", seasonId);

  if (error) return { error: `No se pudo cerrar la temporada: ${error.message}` };
  revalidatePath("/");
  return { ok: true };
}
