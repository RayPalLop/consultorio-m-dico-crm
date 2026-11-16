import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useStaff } from "@/hooks/use-auth";
import { canManageTeam, ROLE_LABEL, type AppRole } from "@/lib/permissions";
import { PageHeader } from "@/components/page";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/_authenticated/equipo")({
  head: () => ({ meta: pageMeta("Equipo — Clínica CRM", "Gestión de usuarios y roles.") }),
  component: Team,
});

const ROLES: AppRole[] = ["admin", "medico", "recepcion"];

function Team() {
  const { data: me } = useMe();
  const { data: staff } = useStaff();
  const qc = useQueryClient();
  const toggle = useMutation({
    mutationFn: async ({ userId, role, on }: { userId: string; role: AppRole; on: boolean }) => {
      const { error } = on
        ? await supabase.from("user_roles").insert({ user_id: userId, role })
        : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["staff"] }); qc.invalidateQueries({ queryKey: ["me"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!canManageTeam(me?.roles ?? [])) return <div className="p-4 sm:p-8 text-muted-foreground">Solo administradores.</div>;
  return (
    <div>
      <PageHeader title="Equipo" subtitle="Las personas se registran en la página de acceso; aquí les asignas su rol." />
      <div className="px-4 sm:px-8 pb-8">
        <div className="rounded-lg border bg-card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted text-muted-foreground text-left">
              <tr><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Correo</th>{ROLES.map((r) => <th key={r} className="px-4 py-3 text-center">{ROLE_LABEL[r]}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {staff?.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">{s.full_name || "—"}</td>
                  <td className="px-4 py-3">{s.email}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-4 py-3 text-center">
                      <Checkbox checked={s.roles.includes(r)} disabled={s.id === me?.id && r === "admin"}
                        onCheckedChange={(v) => toggle.mutate({ userId: s.id, role: r, on: !!v })} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
