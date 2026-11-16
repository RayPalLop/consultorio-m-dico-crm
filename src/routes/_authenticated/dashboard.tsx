import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatusBadge } from "@/components/page";
import { money, time } from "@/lib/format";
import { useMe } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: pageMeta("Panel — Clínica CRM", "Resumen del día del consultorio.") }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const end = new Date(start); end.setDate(end.getDate() + 1);
      const month = new Date(start.getFullYear(), start.getMonth(), 1);
      const [appts, newPatients, paid, pending] = await Promise.all([
        supabase.from("appointments").select("*, patients(first_name,last_name)").gte("starts_at", start.toISOString()).lt("starts_at", end.toISOString()).order("starts_at"),
        supabase.from("patients").select("id", { count: "exact", head: true }).gte("created_at", month.toISOString()),
        supabase.from("payments").select("amount").eq("status", "pagado").gte("paid_at", month.toISOString()),
        supabase.from("payments").select("amount").eq("status", "pendiente"),
      ]);
      return {
        appts: appts.data ?? [],
        newPatients: newPatients.count ?? 0,
        income: (paid.data ?? []).reduce((s, p) => s + Number(p.amount), 0),
        pending: (pending.data ?? []).reduce((s, p) => s + Number(p.amount), 0),
      };
    },
  });
  const stats = [
    { label: "Citas de hoy", value: data?.appts.length ?? "—" },
    { label: "Pacientes nuevos (mes)", value: data?.newPatients ?? "—" },
    { label: "Ingresos del mes", value: data ? money(data.income) : "—" },
    { label: "Pagos pendientes", value: data ? money(data.pending) : "—" },
  ];
  return (
    <div>
      <PageHeader title={`Hola, ${me?.name?.split(" ")[0] ?? ""}`} subtitle={new Date().toLocaleDateString("es-EC", { dateStyle: "full" })} />
      <div className="px-4 sm:px-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-2 break-words font-display text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="px-4 sm:px-8 py-8">
        <div className="rounded-xl border bg-card">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Citas de hoy</h2>
            <Link to="/agenda" className="text-sm text-accent hover:underline">Ver agenda</Link>
          </div>
          {data?.appts.length === 0 && <p className="p-5 text-sm text-muted-foreground">No hay citas para hoy.</p>}
          <ul className="divide-y">
            {data?.appts.map((a) => (
              <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                <span className="w-14 font-mono text-sm">{time(a.starts_at)}</span>
                <Link to="/pacientes/$id" params={{ id: a.patient_id }} className="flex-1 font-medium hover:underline">
                  {a.patients?.first_name} {a.patients?.last_name}
                </Link>
                <span className="text-sm text-muted-foreground hidden md:block">{a.reason}</span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
