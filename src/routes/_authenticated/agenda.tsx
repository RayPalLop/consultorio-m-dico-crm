import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/hooks/use-auth";
import { reminderLink } from "@/lib/whatsapp";
import { MessageCircle } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/page";
import { AppointmentDialog, selectCls } from "@/components/forms";
import { time } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({ meta: pageMeta("Agenda — Clínica CRM", "Agenda semanal de citas por médico.") }),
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
      let q = supabase.from("appointments").select("*, patients(first_name,last_name,phone)").gte("starts_at", week.toISOString()).lt("starts_at", end.toISOString()).order("starts_at");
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
      <div className="px-4 sm:px-8 grid grid-cols-[auto_minmax(0,1fr)_auto] sm:flex sm:flex-wrap items-center gap-3 mb-4 [&_button]:min-h-11 [&_button]:min-w-11">
        <Button variant="outline" size="icon" aria-label="Semana anterior" title="Semana anterior" onClick={() => shift(-7)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="outline" onClick={() => setWeek(startOfWeek(new Date()))}>Hoy</Button>
        <Button variant="outline" size="icon" aria-label="Semana siguiente" title="Semana siguiente" onClick={() => shift(7)}><ChevronRight className="h-4 w-4" /></Button>
        <select aria-label="Filtrar por médico" className={`${selectCls} min-w-0 h-11 col-span-3 sm:max-w-xs`} value={doctor} onChange={(e) => setDoctor(e.target.value)}>
          <option value="">Todos los médicos</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name || d.email}</option>)}
        </select>
      </div>
      <div className="px-4 sm:px-8 pb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        {days.map((d) => {
          const items = (data ?? []).filter((a) => new Date(a.starts_at).toDateString() === d.toDateString());
          return (
            <div key={d.toISOString()} className={`min-w-0 border-b xl:border xl:rounded-lg xl:min-h-48 ${d.toDateString() === today ? "border-accent" : ""}`}>
              <div className="px-3 py-2 border-b text-sm font-medium capitalize">{d.toLocaleDateString("es-EC", { weekday: "short", day: "numeric" })}</div>
              <div className="p-2 space-y-2">
                {items.length === 0 && <p className="py-2 text-xs text-muted-foreground">Sin citas.</p>}
                {items.map((a) => {
                  const wa = a.status !== "cancelada" && a.status !== "atendida" ? reminderLink(a.patients?.phone, a.patients?.first_name ?? "", a.starts_at) : null;
                  return (<div key={a.id} className="space-y-1">
                  <AppointmentDialog appointment={a} trigger={
                    <Button variant="secondary" className="h-auto w-full flex-col items-stretch text-left whitespace-normal rounded-lg p-2 text-xs gap-1">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-1 gap-1 items-center font-mono"><span className="min-w-0 break-words">{time(a.starts_at)}</span><span className="justify-self-start"><StatusBadge status={a.status} /></span></div>
                      <div className="min-w-0 break-words font-medium text-sm">{a.patients?.first_name} {a.patients?.last_name}</div>
                      {a.reason && <div className="min-w-0 break-words text-muted-foreground">{a.reason}</div>}
                    </Button>} />
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center justify-center gap-1 rounded-md border text-xs font-medium text-accent hover:bg-muted"><MessageCircle className="h-3.5 w-3.5" /> Recordar por WhatsApp</a>}
                  </div>);
                })}
              </div>
            </div>
          );
        })}
      </div>
      {doctors.length === 0 && <p className="px-4 sm:px-8 text-sm text-muted-foreground">Asigna el rol Médico a alguien en <Link to="/equipo" className="text-accent underline">Equipo</Link> para agendar citas.</p>}
    </div>
  );
}
