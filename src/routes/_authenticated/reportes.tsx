import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { date, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/reportes")({
  head: () => ({ meta: pageMeta("Reportes — Clínica CRM", "Ingresos, citas por médico, pacientes nuevos y pagos pendientes.") }),
  component: Reports,
});

const ymd = (d: Date) => d.toLocaleDateString("en-CA");

function Reports() {
  const now = new Date();
  const [from, setFrom] = useState(ymd(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(ymd(now));
  const { data: staff } = useStaff();
  const { data } = useQuery({
    queryKey: ["reportes", from, to],
    queryFn: async () => {
      const start = new Date(`${from}T00:00:00`).toISOString();
      const endD = new Date(`${to}T00:00:00`); endD.setDate(endD.getDate() + 1);
      const end = endD.toISOString();
      const [paid, appts, pats, pending] = await Promise.all([
        supabase.from("payments").select("amount, method").eq("status", "pagado").gte("paid_at", start).lt("paid_at", end),
        supabase.from("appointments").select("doctor_id, status").gte("starts_at", start).lt("starts_at", end),
        supabase.from("patients").select("id", { count: "exact", head: true }).gte("created_at", start).lt("created_at", end),
        supabase.from("payments").select("id, amount, created_at, patients(first_name,last_name)").eq("status", "pendiente").order("created_at"),
      ]);
      const byMethod: Record<string, number> = {};
      for (const p of paid.data ?? []) byMethod[p.method] = (byMethod[p.method] ?? 0) + Number(p.amount);
      const byDoctor: Record<string, { total: number; atendidas: number; canceladas: number }> = {};
      for (const a of appts.data ?? []) {
        const r = (byDoctor[a.doctor_id] ??= { total: 0, atendidas: 0, canceladas: 0 });
        r.total++; if (a.status === "atendida") r.atendidas++; if (a.status === "cancelada") r.canceladas++;
      }
      return {
        income: (paid.data ?? []).reduce((s, p) => s + Number(p.amount), 0),
        byMethod, byDoctor, newPatients: pats.count ?? 0, pending: pending.data ?? [],
      };
    },
  });
  const doctorName = (id: string) => staff?.find((s) => s.id === id)?.full_name || staff?.find((s) => s.id === id)?.email || "—";
  const pendingTotal = (data?.pending ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const METHOD: Record<string, string> = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia" };

  return (
    <div>
      <PageHeader title="Reportes" subtitle="Elige el período a revisar." />
      <div className="px-4 sm:px-8 pb-8 space-y-6">
        <div className="flex flex-wrap gap-4 no-print">
          <div className="space-y-1"><Label htmlFor="from">Desde</Label><Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-11" /></div>
          <div className="space-y-1"><Label htmlFor="to">Hasta</Label><Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-11" /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card label="Ingresos cobrados" value={data ? money(data.income) : "—"} />
          <Card label="Pacientes nuevos" value={data?.newPatients ?? "—"} />
          <Card label="Pendiente de cobro (total)" value={data ? money(pendingTotal) : "—"} />
        </div>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold mb-3">Ingresos por método</h2>
          {data && Object.keys(data.byMethod).length === 0 && <p className="text-sm text-muted-foreground">Sin cobros en este período.</p>}
          <ul className="space-y-1 text-sm">{Object.entries(data?.byMethod ?? {}).map(([m, v]) => <li key={m} className="flex justify-between"><span>{METHOD[m] ?? m}</span><span className="font-medium">{money(v)}</span></li>)}</ul>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold mb-3">Citas por médico</h2>
          {data && Object.keys(data.byDoctor).length === 0 && <p className="text-sm text-muted-foreground">Sin citas en este período.</p>}
          <ul className="divide-y text-sm">{Object.entries(data?.byDoctor ?? {}).map(([id, r]) => (
            <li key={id} className="py-2 flex flex-wrap justify-between gap-2"><span className="font-medium">{doctorName(id)}</span><span className="text-muted-foreground">{r.total} citas · {r.atendidas} atendidas · {r.canceladas} canceladas</span></li>
          ))}</ul>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold mb-3">Pagos pendientes</h2>
          {data?.pending.length === 0 && <p className="text-sm text-muted-foreground">No hay pagos pendientes.</p>}
          <ul className="divide-y text-sm">{data?.pending.map((p) => (
            <li key={p.id} className="py-2 flex flex-wrap justify-between gap-2"><span>{p.patients?.first_name} {p.patients?.last_name} <span className="text-muted-foreground">· {date(p.created_at)}</span></span><span className="font-medium">{money(Number(p.amount))}</span></li>
          ))}</ul>
        </section>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold font-display">{value}</p></div>;
}
