import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useStaff } from "@/hooks/use-auth";
import { canManagePayments, canViewClinical, canWriteClinical } from "@/lib/permissions";
import { date, dateTime, money } from "@/lib/format";
import { StatusBadge } from "@/components/page";
import { AppointmentDialog, ConsultationDialog, PatientDialog, PaymentDialog } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/pacientes/$id")({
  head: () => ({ meta: pageMeta("Ficha del paciente — Clínica CRM", "Datos, historia clínica, citas y pagos del paciente.") }),
  component: PatientDetail,
});

function age(b: string | null) {
  if (!b) return null;
  const d = new Date(b); const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
}

function PatientDetail() {
  const { id } = Route.useParams();
  const { data: me } = useMe();
  const roles = me?.roles ?? [];
  const { data: staff } = useStaff();
  const docName = (did: string) => staff?.find((s) => s.id === did)?.full_name ?? "";
  const { data: p } = useQuery({ queryKey: ["patients", id], queryFn: async () => (await supabase.from("patients").select("*").eq("id", id).maybeSingle()).data });
  const { data: appts } = useQuery({ queryKey: ["appointments", "patient", id], queryFn: async () => (await supabase.from("appointments").select("*").eq("patient_id", id).order("starts_at", { ascending: false })).data ?? [] });
  const { data: pays } = useQuery({ queryKey: ["payments", "patient", id], queryFn: async () => (await supabase.from("payments").select("*").eq("patient_id", id).order("created_at", { ascending: false })).data ?? [] });
  const { data: cons } = useQuery({
    queryKey: ["consultations", id], enabled: canViewClinical(roles),
    queryFn: async () => (await supabase.from("consultations").select("*").eq("patient_id", id).order("created_at", { ascending: false })).data ?? [],
  });
  if (!p) return <div className="p-4 sm:p-8 text-muted-foreground">Cargando…</div>;
  const info: [string, string | null][] = [
    ["Cédula", p.document_id], ["Nacimiento", p.birth_date ? `${date(p.birth_date)} (${age(p.birth_date)} años)` : null],
    ["Sexo", p.sex], ["Teléfono", p.phone], ["Correo", p.email], ["Seguro", p.insurance], ["Dirección", p.address],
  ];
  return (
    <div className="px-4 sm:px-8 py-8">
      <Link to="/pacientes" className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:underline"><ArrowLeft className="h-4 w-4" /> Pacientes</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold break-words">{p.first_name} {p.last_name}</h1>
          {p.allergies && <p className="mt-2 inline-flex rounded-md bg-destructive/10 px-2 py-1 text-sm text-destructive">Alergias: {p.allergies}</p>}
        </div>
        <PatientDialog patient={p} trigger={<Button variant="outline"><Pencil className="h-4 w-4" /> Editar</Button>} />
      </div>
      <Tabs defaultValue="datos" className="mt-6">
        <TabsList className="flex h-auto w-fit max-w-full flex-wrap">
          <TabsTrigger value="datos">Datos</TabsTrigger>
          {canViewClinical(roles) && <TabsTrigger value="historia">Historia clínica</TabsTrigger>}
          <TabsTrigger value="citas">Citas</TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
        </TabsList>
        <TabsContent value="datos">
          <div className="rounded-xl border bg-card p-6 grid gap-4 sm:grid-cols-2">
            {info.map(([k, v]) => <div key={k}><p className="text-xs text-muted-foreground">{k}</p><p className="break-words">{v || "—"}</p></div>)}
            <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Antecedentes</p><p className="whitespace-pre-wrap">{p.medical_history || "—"}</p></div>
          </div>
        </TabsContent>
        {canViewClinical(roles) && (
          <TabsContent value="historia" className="space-y-4">
            {canWriteClinical(roles) && <ConsultationDialog patientId={id} trigger={<Button><Plus className="h-4 w-4" /> Nueva consulta</Button>} />}
            {cons?.length === 0 && <p className="text-muted-foreground">Sin consultas registradas.</p>}
            {cons?.map((c) => {
              const v = (c.vitals ?? {}) as Record<string, string | null>;
              const vitals = Object.entries(v).filter(([, x]) => x);
              return (
                <div key={c.id} className="rounded-xl border bg-card p-5">
                  <div className="flex justify-between text-sm text-muted-foreground"><span>{dateTime(c.created_at)}</span><span>Dr(a). {docName(c.doctor_id)}</span></div>
                  <h3 className="mt-1 font-semibold">{c.reason}</h3>
                  {vitals.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{vitals.map(([k, x]) => <span key={k} className="rounded bg-secondary px-2 py-0.5 text-xs capitalize">{k}: {x}</span>)}</div>}
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                    {([["Diagnóstico", c.diagnosis], ["Tratamiento", c.treatment], ["Receta", c.prescription], ["Notas", c.notes]] as const).filter(([, x]) => x).map(([k, x]) => (
                      <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="whitespace-pre-wrap">{x}</dd></div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </TabsContent>
        )}
        <TabsContent value="citas" className="space-y-4">
          <AppointmentDialog patientId={id} trigger={<Button><Plus className="h-4 w-4" /> Nueva cita</Button>} />
          <div className="rounded-xl border bg-card divide-y">
            {appts?.map((a) => (
              <AppointmentDialog key={a.id} appointment={a} trigger={
                <Button variant="ghost" className="h-auto w-full flex flex-wrap justify-start gap-3 px-5 py-3 text-left whitespace-normal hover:bg-muted/50">
                  <span className="w-full sm:w-48 text-sm">{dateTime(a.starts_at)}</span>
                  <span className="flex-1">{a.reason}</span>
                  <span className="text-sm text-muted-foreground">{docName(a.doctor_id)}</span>
                  <StatusBadge status={a.status} />
                </Button>} />
            ))}
            {appts?.length === 0 && <p className="p-5 text-muted-foreground">Sin citas.</p>}
          </div>
        </TabsContent>
        <TabsContent value="pagos" className="space-y-4">
          {canManagePayments(roles) && <PaymentDialog patientId={id} trigger={<Button><Plus className="h-4 w-4" /> Registrar pago</Button>} />}
          <div className="rounded-xl border bg-card divide-y">
            {pays?.map((x) => (
              <div key={x.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="w-32 text-sm">{date(x.created_at)}</span>
                <span className="flex-1">{x.concept} · <span className="capitalize text-muted-foreground">{x.method}</span></span>
                <span className="font-medium">{money(Number(x.amount))}</span>
                <StatusBadge status={x.status} />
              </div>
            ))}
            {pays?.length === 0 && <p className="p-5 text-muted-foreground">Sin pagos.</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
