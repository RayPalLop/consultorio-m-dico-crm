import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page";
import { PatientDialog } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/pacientes/")({
  head: () => ({ meta: pageMeta("Pacientes — Clínica CRM", "Listado de pacientes del consultorio.") }),
  component: Patients,
});

function Patients() {
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["patients", "list"],
    queryFn: async () => (await supabase.from("patients").select("*").order("last_name")).data ?? [],
  });
  const term = q.toLowerCase();
  const list = (data ?? []).filter((p) => `${p.first_name} ${p.last_name} ${p.document_id ?? ""} ${p.phone ?? ""}`.toLowerCase().includes(term));
  return (
    <div>
      <PageHeader title="Pacientes" subtitle={`${data?.length ?? 0} registrados`}
        action={<PatientDialog trigger={<Button><Plus className="h-4 w-4" /> Nuevo paciente</Button>} />} />
      <div className="px-4 sm:px-8">
        <div className="relative max-w-sm mb-4">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9 h-11" aria-label="Buscar pacientes por nombre, cédula o teléfono" placeholder="Nombre, cédula o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="grid gap-3 md:hidden pb-6">
          {list.map((p) => <article key={p.id} className="min-w-0 rounded-lg border bg-card p-4">
            <Button asChild variant="link" className="h-auto min-h-11 w-full justify-start p-0 whitespace-normal text-left"><Link to="/pacientes/$id" params={{ id: p.id }} className="break-words">{p.last_name}, {p.first_name}</Link></Button>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Cédula</dt><dd className="break-words">{p.document_id || "—"}</dd>
              <dt className="text-muted-foreground">Teléfono</dt><dd className="break-words">{p.phone || "—"}</dd>
              <dt className="text-muted-foreground">Seguro</dt><dd className="break-words">{p.insurance || "—"}</dd>
            </dl>
          </article>)}
          {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Sin pacientes.</p>}
        </div>
        <div className="hidden md:block rounded-lg border bg-card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-muted text-muted-foreground text-left">
              <tr><th className="px-4 py-3">Paciente</th><th className="px-4 py-3">Cédula</th><th className="px-4 py-3">Teléfono</th><th className="px-4 py-3">Seguro</th></tr>
            </thead>
            <tbody className="divide-y">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-muted/50">
                  <td className="px-4 py-3"><Link to="/pacientes/$id" params={{ id: p.id }} className="font-medium hover:underline">{p.last_name}, {p.first_name}</Link></td>
                  <td className="px-4 py-3">{p.document_id}</td>
                  <td className="px-4 py-3">{p.phone}</td>
                  <td className="px-4 py-3">{p.insurance}</td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">Sin pacientes.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
