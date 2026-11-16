import type { ReactNode } from "react";
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="no-print flex flex-wrap items-end justify-between gap-4 px-4 sm:px-8 pt-6 sm:pt-8 pb-6">
      <div className="min-w-0 break-words">
        <h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    programada: "bg-secondary text-secondary-foreground",
    confirmada: "bg-accent/15 text-accent",
    atendida: "bg-success/15 text-success",
    cancelada: "bg-destructive/10 text-destructive",
    pagado: "bg-success/15 text-success",
    pendiente: "bg-warning/20 text-foreground",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${cls[status] ?? "bg-muted"}`}>{status}</span>;
}
