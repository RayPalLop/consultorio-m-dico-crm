import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useStaff } from "@/hooks/use-auth";
import { toLocalInput } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const selectCls = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function Field({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {
  return <div className={`space-y-1.5 ${full ? "sm:col-span-2" : ""}`}><Label>{label}</Label>{children}</div>;
}

type FieldName =
  | "first_name" | "last_name" | "document_id" | "birth_date" | "sex" | "phone" | "email" | "address"
  | "insurance" | "allergies" | "medical_history" | "patient_id" | "doctor_id" | "starts_at" | "duration"
  | "reason" | "status" | "concept" | "amount" | "method" | "presion" | "pulso" | "temperatura" | "peso"
  | "talla" | "spo2" | "diagnosis" | "treatment" | "prescription" | "notes";
type FormVals = { [K in FieldName]: string | null };

function fd(form: HTMLFormElement): FormVals {
  const o = {} as Record<string, string | null>;
  new FormData(form).forEach((v, k) => (o[k] = String(v).trim() || null));
  return new Proxy(o, { get: (t, k: string) => t[k] ?? null }) as unknown as FormVals;
}
function pick(v: FormVals, keys: FieldName[]) {
  const o: Record<string, string | null> = {};
  for (const k of keys) o[k] = v[k];
  return o;
}

export function PatientDialog({ patient, trigger }: { patient?: Tables<"patients">; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (v: FormVals) => {
      const row = {
        ...pick(v, ["document_id", "birth_date", "sex", "phone", "email", "address", "insurance", "allergies", "medical_history"]),
        first_name: v.first_name ?? "", last_name: v.last_name ?? "",
      };
      const { error } = patient
        ? await supabase.from("patients").update(row).eq("id", patient.id)
        : await supabase.from("patients").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["patients"] }); toast.success("Paciente guardado"); setOpen(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  const p = patient;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{p ? "Editar paciente" : "Nuevo paciente"}</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); m.mutate(fd(e.currentTarget)); }}>
          <Field label="Nombres"><Input name="first_name" required defaultValue={p?.first_name} /></Field>
          <Field label="Apellidos"><Input name="last_name" required defaultValue={p?.last_name} /></Field>
          <Field label="Cédula / documento"><Input name="document_id" defaultValue={p?.document_id ?? ""} /></Field>
          <Field label="Fecha de nacimiento"><Input name="birth_date" type="date" defaultValue={p?.birth_date ?? ""} /></Field>
          <Field label="Sexo">
            <select name="sex" className={selectCls} defaultValue={p?.sex ?? ""}>
              <option value="">—</option><option>Femenino</option><option>Masculino</option><option>Otro</option>
            </select>
          </Field>
          <Field label="Teléfono"><Input name="phone" defaultValue={p?.phone ?? ""} /></Field>
          <Field label="Correo"><Input name="email" type="email" defaultValue={p?.email ?? ""} /></Field>
          <Field label="Seguro médico"><Input name="insurance" defaultValue={p?.insurance ?? ""} /></Field>
          <Field label="Dirección" full><Input name="address" defaultValue={p?.address ?? ""} /></Field>
          <Field label="Alergias" full><Textarea name="allergies" rows={2} defaultValue={p?.allergies ?? ""} /></Field>
          <Field label="Antecedentes médicos" full><Textarea name="medical_history" rows={3} defaultValue={p?.medical_history ?? ""} /></Field>
          <div className="sm:col-span-2 flex justify-end"><Button disabled={m.isPending}>Guardar</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function usePatientsLite() {
  return useQuery({
    queryKey: ["patients", "lite"],
    queryFn: async () => (await supabase.from("patients").select("id,first_name,last_name").order("last_name")).data ?? [],
  });
}

export function AppointmentDialog({ appointment, patientId, trigger }: { appointment?: Tables<"appointments">; patientId?: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(appointment?.patient_id ?? patientId ?? "");
  const [selectedDoctor, setSelectedDoctor] = useState(appointment?.doctor_id ?? "");
  const qc = useQueryClient();
  const { data: staff } = useStaff();
  const { data: patients } = usePatientsLite();
  const doctors = (staff ?? []).filter((s) => s.roles.includes("medico") || s.roles.includes("admin"));
  const m = useMutation({
    mutationFn: async (v: FormVals) => {
      const start = new Date(v.starts_at!);
      const end = new Date(start.getTime() + Number(v.duration ?? 30) * 60000);
      const row = {
        patient_id: v.patient_id!, doctor_id: v.doctor_id!, reason: v.reason,
        status: v.status ?? "programada", starts_at: start.toISOString(), ends_at: end.toISOString(),
      };
      const { error } = appointment
        ? await supabase.from("appointments").update(row).eq("id", appointment.id)
        : await supabase.from("appointments").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Cita guardada"); setOpen(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  const a = appointment;
  const dur = a ? Math.round((+new Date(a.ends_at) - +new Date(a.starts_at)) / 60000) : 30;
  const defStart = a ? toLocalInput(new Date(a.starts_at)) : toLocalInput(new Date(Math.ceil(Date.now() / 1800000) * 1800000));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{a ? "Editar cita" : "Nueva cita"}</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); m.mutate(fd(e.currentTarget)); }}>
          <Field label="Paciente" full>
            <select name="patient_id" required className={selectCls} value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)}>
              <option value="" disabled>Seleccionar…</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
            </select>
          </Field>
          <Field label="Médico" full>
            <select name="doctor_id" required className={selectCls} value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)}>
              <option value="" disabled>Seleccionar…</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name || d.email}</option>)}
            </select>
          </Field>
          <Field label="Fecha y hora"><Input name="starts_at" type="datetime-local" required defaultValue={defStart} /></Field>
          <Field label="Duración (min)"><Input name="duration" type="number" min={5} step={5} defaultValue={dur} /></Field>
          <Field label="Motivo" full><Input name="reason" defaultValue={a?.reason ?? ""} /></Field>
          <Field label="Estado" full>
            <select name="status" className={selectCls} defaultValue={a?.status ?? "programada"}>
              <option value="programada">Programada</option><option value="confirmada">Confirmada</option>
              <option value="atendida">Atendida</option><option value="cancelada">Cancelada</option>
            </select>
          </Field>
          <div className="sm:col-span-2 flex justify-end"><Button disabled={m.isPending}>Guardar</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PaymentDialog({ patientId, trigger }: { patientId?: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(patientId ?? "");
  const qc = useQueryClient();
  const { data: patients } = usePatientsLite();
  const m = useMutation({
    mutationFn: async (v: FormVals) => {
      const { error } = await supabase.from("payments").insert({
        patient_id: v.patient_id!, concept: v.concept ?? "Consulta", amount: Number(v.amount),
        method: v.method ?? "efectivo", status: v.status ?? "pagado",
        paid_at: v.status === "pagado" ? new Date().toISOString() : null,
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Pago registrado"); setOpen(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Registrar pago</DialogTitle></DialogHeader>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); m.mutate(fd(e.currentTarget)); }}>
          <Field label="Paciente">
            <select name="patient_id" required className={selectCls} value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)}>
              <option value="" disabled>Seleccionar…</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
            </select>
          </Field>
          <Field label="Concepto"><Input name="concept" defaultValue="Consulta" /></Field>
          <Field label="Monto (USD)"><Input name="amount" type="number" min={0} step="0.01" required /></Field>
          <Field label="Método">
            <select name="method" className={selectCls}><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option></select>
          </Field>
          <Field label="Estado">
            <select name="status" className={selectCls}><option value="pagado">Pagado</option><option value="pendiente">Pendiente</option></select>
          </Field>
          <div className="flex justify-end"><Button disabled={m.isPending}>Guardar</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConsultationDialog({ patientId, trigger }: { patientId: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (v: FormVals) => {
      const { data: u } = await supabase.auth.getUser();
      const vitals = { presion: v.presion, pulso: v.pulso, temperatura: v.temperatura, peso: v.peso, talla: v.talla, spo2: v.spo2 };
      const { error } = await supabase.from("consultations").insert({
        patient_id: patientId, doctor_id: u.user!.id, reason: v.reason, vitals,
        diagnosis: v.diagnosis, treatment: v.treatment, prescription: v.prescription, notes: v.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consultations", patientId] }); toast.success("Consulta registrada"); setOpen(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Nueva consulta</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); m.mutate(fd(e.currentTarget)); }}>
          <Field label="Motivo de consulta" full><Input name="reason" required /></Field>
          <div className="sm:col-span-2 grid grid-cols-3 gap-3">
            <Field label="Presión"><Input name="presion" placeholder="120/80" /></Field>
            <Field label="Pulso"><Input name="pulso" placeholder="lpm" /></Field>
            <Field label="Temp. °C"><Input name="temperatura" /></Field>
            <Field label="Peso kg"><Input name="peso" /></Field>
            <Field label="Talla cm"><Input name="talla" /></Field>
            <Field label="SpO₂ %"><Input name="spo2" /></Field>
          </div>
          <Field label="Diagnóstico" full><Textarea name="diagnosis" rows={2} /></Field>
          <Field label="Tratamiento" full><Textarea name="treatment" rows={2} /></Field>
          <Field label="Receta" full><Textarea name="prescription" rows={3} /></Field>
          <Field label="Notas" full><Textarea name="notes" rows={2} /></Field>
          <div className="sm:col-span-2 flex justify-end"><Button disabled={m.isPending}>Guardar consulta</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
