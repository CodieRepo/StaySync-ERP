export const appRoles = ["admin", "manager", "receptionist"] as const;

export type AppRole = (typeof appRoles)[number];

// Legacy cleaner users are mapped to receptionist during the transition.
export function normalizeAppRole(
  rawRole: string | null | undefined,
): AppRole {
  if (rawRole === "admin" || rawRole === "manager") {
    return rawRole;
  }

  return "receptionist";
}
