export const money = (n: number) =>
  new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(n);
export const dateTime = (s: string) =>
  new Date(s).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
export const date = (s: string) => new Date(s).toLocaleDateString("es-EC", { dateStyle: "medium" });
export const time = (s: string) =>
  new Date(s).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
export const STATUS_LABEL: Record<string, string> = {
  programada: "Programada",
  confirmada: "Confirmada",
  atendida: "Atendida",
  cancelada: "Cancelada",
};
export function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
