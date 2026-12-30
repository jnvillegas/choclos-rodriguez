import { UsuariosForm } from "./UsuariosForm";
import { getDashboardData } from "@/lib/data";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function UsuariosPage() {
  const supabase = await createSupabaseServerClient();
  const data = await getDashboardData(supabase);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Usuarios</h1>
        <p className="text-sm text-[#6b7268]">Acceso familiar · todos ven y cargan lo mismo</p>
      </div>

      <UsuariosForm />

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Usuarios habilitados</h2>
          <span className="text-xs text-[#6b7268]">{data.profiles.length} cuentas</span>
        </div>
        {data.profiles.length === 0 ? (
          <p className="text-sm text-[#6b7268]">Todavía no hay usuarios.</p>
        ) : (
          <div className="divide-y divide-[#e4e2d8]">
            {data.profiles.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.full_name || "Sin nombre"}</div>
                  <div className="text-xs text-[#6b7268] truncate">{p.email}</div>
                </div>
                <span className="text-xs text-[#2f6b3c] shrink-0">Acceso completo</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
