import { describe, expect, it } from "vitest";
import { normalizePhone, reminderLink } from "./whatsapp";

describe("recordatorio por WhatsApp", () => {
  it("convierte celular ecuatoriano a formato internacional", () => {
    expect(normalizePhone("099 123 4567")).toBe("593991234567");
    expect(normalizePhone("+593 99 123 4567")).toBe("593991234567");
  });
  it("sin teléfono no hay enlace", () => {
    expect(reminderLink(null, "Ana", "2026-11-18T15:00:00Z")).toBeNull();
  });
  it("el enlace abre WhatsApp al número del paciente", () => {
    expect(reminderLink("0991234567", "Ana", "2026-11-18T15:00:00Z")).toMatch(/^https:\/\/wa\.me\/593991234567\?text=/);
  });
});
