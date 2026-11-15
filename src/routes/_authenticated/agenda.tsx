import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/hooks/use-auth";
import { PageHeader, StatusBadge } from "@/components/page";
import { AppointmentDialog, selectCls } from "@/components/forms";
import { time } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({ meta: [{ title: "Agenda — Clínica CRM" }, { name: "description", content: "Agenda semanal de citas por médico." }] }),
  component: Agenda,
});

function startOfWeek(d: Date) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function Agenda() {
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [doctor, setDoctor] = useState("");
  const { data: staff } = useStaff();
  const doctors = (staff ?? []).filter((s) => s.roles.includes("medico") || s.roles.includes("admin"));
  const end = new Date(week); end.setDate(end.getDate() + 7);
  const { data } = useQuery({
    queryKey: ["appointments", "week", week.toISOString(), doctor],
    queryFn: async () => {
      let q = supabase.from("appointments").select("*, patients(first_name,last_name)").gte("starts_at", week.toISOString()).lt("starts_at", end.toISOString()).order("starts_at");
      if (doctor) q = q.eq("doctor_id", doctor);
      return (await q).data ?? [];
    },
  });
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(week); d.setDate(d.getDate() + i); return d; });
  const shift = (n: number) => { const d = new Date(week); d.setDate(d.getDate() + n); setWeek(d); };
  const today = new Date().toDateString();
  return (
    <div>
      <PageHeader title="Agenda" subtitle={`Semana del ${week.toLocaleDateString("es-EC", { day: "numeric", month: "long" })}`}
        action={<AppointmentDialog trigger={<Button><Plus className="h-4 w-4" /> Nueva cita</Button>} />} />
      <div className="px-8 flex flex-wrap items-center gap-3 mb-4">
        <Button variant="outline" size="icon" onClick={() => shift(-7)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="outline" onClick={() => setWeek(startOfWeek(new Date()))}>Hoy</Button>
        <Button variant="outline" size="icon" onClick={() => shift(7)}><ChevronRight className="h-4 w-4" /></Button>
        <select className={`${selectCls} max-w-xs`} value={doctor} onChange={(e) => setDoctor(e.target.value)}>
          <option value="">Todos los médicos</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name || d.email}</option>)}
        </select>
      </div>
      <div className="px-8 pb-8 grid gap-3 md:grid-cols-7">
        {days.map((d) => {
          const items = (data ?? []).filter((a) => new Date(a.starts_at).toDateString() === d.toDateString());
          return (
            <div key={d.toISOString()} className={`rounded-xl border bg-card min-h-48 ${d.toDateString() === today ? "ring-2 ring-accent" : ""}`}>
              <div className="px-3 py-2 border-b text-sm font-medium capitalize">{d.toLocaleDateString("es-EC", { weekday: "short", day: "numeric" })}</div>
              <div className="p-2 space-y-2">
                {items.map((a) => (
                  <AppointmentDialog key={a.id} appointment={a} trigger={
                    <button className="w-full text-left rounded-lg bg-secondary/60 hover:bg-secondary p-2 text-xs space-y-1">
                      <div className="flex justify-between font-mono"><span>{time(a.starts_at)}</span><StatusBadge status={a.status} /></div>
                      <div className="font-medium text-sm">{a.patients?.first_name} {a.patients?.last_name}</div>
                      {a.reason && <div className="text-muted-foreground truncate">{a.reason}</div>}
                    </button>} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {doctors.length === 0 && <p className="px-8 text-sm text-muted-foreground">Asigna el rol Médico a alguien en <Link to="/equipo" className="text-accent underline">Equipo</Link> para agendar citas.</p>}
    </div>
  );
}
