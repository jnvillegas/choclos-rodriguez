"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";

const items = [
  { href: "/", label: "Inicio", icon: "▦" },
  { href: "/ingreso", label: "Ingreso", icon: "↓" },
  { href: "/produccion", label: "Producción", icon: "◈" },
  { href: "/venta", label: "Venta", icon: "↑" },
  { href: "/usuarios", label: "Usuarios", icon: "☰" },
];

export function AppNav({ userName, seasonName }: { userName: string; seasonName: string | null }) {
  const pathname = usePathname();

  return (
    <>
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-[#1f3f26] text-white p-5">
        <div className="mb-8">
          <div className="text-xl font-bold tracking-tight">Choclos Rodríguez</div>
          <div className="text-xs text-white/70 mt-1">
            {seasonName ? `Temporada ${seasonName}` : "Sin temporada activa"}
          </div>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-base leading-none w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/15 pt-4">
          <div className="text-sm font-medium truncate">{userName || "Usuario"}</div>
          <form action={logout}>
            <button type="submit" className="mt-2 text-xs text-white/70 hover:text-white underline">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-20 bg-[#1f3f26] text-white px-4 py-3 flex items-center justify-between">
        <div>
          <div className="font-bold text-base leading-tight">Choclos Rodríguez</div>
          <div className="text-[11px] text-white/70">
            {seasonName ? `Temporada ${seasonName}` : "Sin temporada activa"}
          </div>
        </div>
        <form action={logout}>
          <button type="submit" className="text-xs text-white/80 underline">
            Salir
          </button>
        </form>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[#e4e2d8] flex justify-around px-1 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-2 text-[11px] font-medium ${
                active ? "text-[#2f6b3c]" : "text-[#6b7268]"
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
