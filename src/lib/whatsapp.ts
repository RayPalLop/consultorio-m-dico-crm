/** Convierte un teléfono de Ecuador a formato internacional sin "+" (ej. 0991234567 → 593991234567). */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "593" + d.slice(1);
  else if (d.length === 9 && d.startsWith("9")) d = "593" + d;
  return d.length >= 10 ? d : null;
}

export function reminderLink(phone: string | null | undefined, patientName: string, startsAt: string) {
  const n = normalizePhone(phone);
  if (!n) return null;
  const d = new Date(startsAt);
  const day = d.toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long" });
  const hour = d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
  const text = `Hola ${patientName}, le recordamos su cita el ${day} a las ${hour}. Por favor confirme su asistencia respondiendo este mensaje.`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
