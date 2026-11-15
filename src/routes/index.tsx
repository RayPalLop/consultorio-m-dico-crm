import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ClipboardList, Users, Wallet, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clínica CRM — Gestión para consultorios médicos" },
      { name: "description", content: "Pacientes, agenda, historia clínica y cobros de tu consultorio en un solo lugar." },
      { property: "og:title", content: "Clínica CRM — Gestión para consultorios médicos" },
      { property: "og:description", content: "Pacientes, agenda, historia clínica y cobros de tu consultorio en un solo lugar." },
    ],
  }),
  component: Index,
});

const features = [
  { icon: Users, title: "Pacientes", text: "Fichas completas con alergias, antecedentes y seguro." },
  { icon: CalendarDays, title: "Agenda", text: "Citas por médico con estados y reprogramación." },
  { icon: ClipboardList, title: "Historia clínica", text: "Signos vitales, diagnóstico, tratamiento y receta." },
  { icon: Wallet, title: "Pagos", text: "Cobros por consulta y recibos imprimibles." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-semibold">
            <Stethoscope className="h-6 w-6" /> Clínica CRM
          </div>
          <Button asChild variant="secondary"><Link to="/auth">Iniciar sesión</Link></Button>
        </div>
        <div className="mx-auto max-w-6xl px-6 pt-16 pb-28">
          <h1 className="max-w-3xl text-4xl md:text-6xl font-semibold leading-tight">
            Tu consultorio, ordenado de la recepción al diagnóstico.
          </h1>
          <p className="mt-6 max-w-xl text-lg opacity-85">
            Un CRM pensado para médicos y su equipo: cada paciente, cada cita y cada cobro en un mismo lugar.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-10"><Link to="/auth">Entrar al sistema</Link></Button>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 -mt-14 pb-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border bg-card p-6 shadow-soft">
            <f.icon className="h-7 w-7 text-accent" />
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
