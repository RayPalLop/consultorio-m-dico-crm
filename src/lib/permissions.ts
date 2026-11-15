export type AppRole = "admin" | "medico" | "recepcion";

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Administrador",
  medico: "Médico",
  recepcion: "Recepción",
};

export function canViewClinical(roles: AppRole[]) {
  return roles.includes("admin") || roles.includes("medico");
}
export function canWriteClinical(roles: AppRole[]) {
  return roles.includes("admin") || roles.includes("medico");
}
export function canManagePayments(roles: AppRole[]) {
  return roles.includes("admin") || roles.includes("recepcion");
}
export function canManageTeam(roles: AppRole[]) {
  return roles.includes("admin");
}
