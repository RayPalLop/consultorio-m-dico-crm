import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, LayoutDashboard, LogOut, Menu, X, Stethoscope, Users, UserCog, Wallet, BarChart3 } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { canManageTeam, ROLE_LABEL } from "@/lib/permissions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const nav = [
  { to: "/dashboard", label: "Panel", icon: LayoutDashboard },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/pagos", label: "Pagos", icon: Wallet },
  { to: "/reportes", label: "Reportes", icon: BarChart3 },
] as const;

function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const roles = me?.roles ?? [];

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      <header className="no-print sticky top-0 z-40 lg:hidden grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-sidebar text-sidebar-foreground px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2 font-display font-semibold"><Stethoscope className="h-5 w-5 text-sidebar-primary" /> Clínica CRM</Link>
        <Button variant="ghost" size="icon" aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"} aria-expanded={menuOpen} aria-controls="clinic-navigation" onClick={() => setMenuOpen(!menuOpen)} className="h-11 w-11 shrink-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          {menuOpen ? <X /> : <Menu />}
        </Button>
      </header>
      <aside id="clinic-navigation" className={`no-print w-full lg:w-60 shrink-0 bg-sidebar text-sidebar-foreground flex-col lg:flex ${menuOpen ? "flex" : "hidden"}`}>
        <div className="hidden lg:flex px-5 py-6 items-center gap-2 font-display font-semibold text-sidebar-accent-foreground">
          <Stethoscope className="h-5 w-5 text-sidebar-primary" /> Clínica CRM
        </div>
        <nav aria-label="Navegación principal" className="flex-1 px-3 py-2 space-y-1 [&_a]:min-h-11">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}>
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
          {canManageTeam(roles) && (
            <Link to="/equipo" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}>
              <UserCog className="h-4 w-4" /> Equipo
            </Link>
          )}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <p className="text-sm font-medium text-sidebar-accent-foreground truncate">{me?.name}</p>
          <p className="text-xs opacity-70">{roles.map((r) => ROLE_LABEL[r]).join(", ") || "Sin rol asignado"}</p>
          <Button variant="ghost" size="sm" className="mt-3 w-full justify-start hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" onClick={signOut}>
            <LogOut className="h-4 w-4" /> Salir
          </Button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        {me && roles.length === 0 ? (
          <div className="p-10 max-w-lg">
            <h1 className="text-2xl font-semibold">Cuenta pendiente</h1>
            <p className="mt-2 text-muted-foreground">Un administrador debe asignarte un rol en la sección Equipo antes de que puedas usar el sistema.</p>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
