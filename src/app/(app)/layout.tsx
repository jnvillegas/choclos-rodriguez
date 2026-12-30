import { redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const [{ data: profile }, { data: activeSeason }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", data.user.id).maybeSingle(),
    supabase.from("seasons").select("name").eq("is_active", true).maybeSingle(),
  ]);

  const userName =
    (profile as { full_name?: string; email?: string } | null)?.full_name ||
    (profile as { full_name?: string; email?: string } | null)?.email ||
    data.user.email ||
    "Usuario";

  const seasonName = (activeSeason as { name?: string } | null)?.name ?? null;

  return (
    <div className="min-h-full md:pl-60">
      <AppNav userName={userName} seasonName={seasonName} />
      <main className="mx-auto max-w-4xl px-4 py-5 md:py-8 pb-24 md:pb-10">{children}</main>
    </div>
  );
}
