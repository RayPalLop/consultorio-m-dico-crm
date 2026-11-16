import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { canManagePayments } from "@/lib/permissions";
import { PageHeader, StatusBadge } from "@/components/page";
import { PaymentDialog } from "@/components/forms";
import { date, dateTime, money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/pagos")({
  head: () => ({ meta: pageMeta("Pagos — Clínica CRM", "Cobros y recibos del consultorio.") }),
  component: Payments,
});

type Row = { id: string; concept: string; amount: number; method: string; status: string; created_at: string; paid_at: string | null; patients: { first_name: string; last_name: string; document_id: string | null } | null };

function Payments() {
  const { data: me } = useMe();
  const can = canManagePayments(me?.roles ?? []);
  const qc = useQueryClient();
  const [receipt, setReceipt] = useState<Row | null>(null);
  const { data } = useQuery({
    queryKey: ["payments", "all"],
    queryFn: async () => ((await supabase.from("payments").select("*, patients(first_name,last_name,document_id)").order("created_at", { ascending: false })).data ?? []) as Row[],
  });
  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("payments").update({ status: "pagado", paid_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Marcado como pagado"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div>
      <PageHeader title="Pagos" subtitle="Cobros por consulta y servicios"
        action={can && <PaymentDialog trigger={<Button><Plus className="h-4 w-4" /> Registrar pago</Button>} />} />
      <div className="px-4 sm:px-8 pb-8 no-print">
        <div className="grid gap-3 md:hidden">
          {data?.map((p) => <article key={p.id} className="min-w-0 rounded-lg border bg-card p-4 space-y-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-start"><p className="min-w-0 break-words font-medium">{p.patients?.first_name} {p.patients?.last_name}</p><StatusBadge status={p.status} /></div>
            <p className="break-words text-sm">{p.concept}</p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center"><p className="min-w-0 text-xs text-muted-foreground">{date(p.created_at)} · <span className="capitalize">{p.method}</span></p><p className="font-semibold">{money(Number(p.amount))}</p></div>
            {can && p.status === "pendiente" && <Button className="w-full min-h-11" variant="outline" disabled={markPaid.isPending} onClick={() => markPaid.mutate(p.id)}>Cobrar</Button>}
            {p.status === "pagado" && <Button className="w-full min-h-11" variant="outline" onClick={() => setReceipt(p)}><Printer /> Recibo</Button>}
          </article>)}
          {data?.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Sin pagos registrados.</p>}
        </div>
        <div className="hidden md:block rounded-lg border bg-card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted text-muted-foreground text-left">
              <tr><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Paciente</th><th className="px-4 py-3">Concepto</th><th className="px-4 py-3">Método</th><th className="px-4 py-3 text-right">Monto</th><th className="px-4 py-3">Estado</th><th /></tr>
            </thead>
            <tbody className="divide-y">
              {data?.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">{date(p.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{p.patients?.first_name} {p.patients?.last_name}</td>
                  <td className="px-4 py-3">{p.concept}</td>
                  <td className="px-4 py-3 capitalize">{p.method}</td>
                  <td className="px-4 py-3 text-right">{money(Number(p.amount))}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {can && p.status === "pendiente" && <Button size="sm" variant="outline" onClick={() => markPaid.mutate(p.id)}>Cobrar</Button>}
                    {p.status === "pagado" && <Button size="sm" variant="ghost" onClick={() => setReceipt(p)}><Printer className="h-4 w-4" /> Recibo</Button>}
                  </td>
                </tr>
              ))}
              {data?.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Sin pagos registrados.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <Dialog open={!!receipt} onOpenChange={(o) => !o && setReceipt(null)}>
        <DialogContent>
          <DialogHeader className="no-print"><DialogTitle>Recibo</DialogTitle></DialogHeader>
          {receipt && (
            <div className="space-y-3 text-sm break-words">
              <h2 className="text-xl font-semibold">Recibo de pago</h2>
              <p className="text-muted-foreground">N.º {receipt.id.slice(0, 8).toUpperCase()} · {dateTime(receipt.paid_at ?? receipt.created_at)}</p>
              <p><strong>Paciente:</strong> {receipt.patients?.first_name} {receipt.patients?.last_name} {receipt.patients?.document_id && `(${receipt.patients.document_id})`}</p>
              <p><strong>Concepto:</strong> {receipt.concept}</p>
              <p className="capitalize"><strong>Método:</strong> {receipt.method}</p>
              <p className="text-2xl font-display font-semibold pt-2">{money(Number(receipt.amount))}</p>
              <Button className="no-print w-full" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
