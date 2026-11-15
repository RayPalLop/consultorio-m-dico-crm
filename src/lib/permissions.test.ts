import { describe, expect, it } from "vitest";
import { canManagePayments, canManageTeam, canViewClinical, canWriteClinical } from "./permissions";

describe("permisos por rol", () => {
  it("recepción no ve historia clínica", () => {
    expect(canViewClinical(["recepcion"])).toBe(false);
  });
  it("médico ve y escribe historia clínica", () => {
    expect(canViewClinical(["medico"])).toBe(true);
    expect(canWriteClinical(["medico"])).toBe(true);
  });
  it("médico no registra pagos, recepción sí", () => {
    expect(canManagePayments(["medico"])).toBe(false);
    expect(canManagePayments(["recepcion"])).toBe(true);
  });
  it("solo admin gestiona el equipo", () => {
    expect(canManageTeam(["medico", "recepcion"])).toBe(false);
    expect(canManageTeam(["admin"])).toBe(true);
  });
});
