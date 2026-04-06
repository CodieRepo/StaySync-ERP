import { type AppRole } from "@/features/auth/types";
import { requireSessionContext } from "@/features/auth/server/session";

export async function requireRoles(
  allowedRoles: AppRole[],
  deniedMessage = "You do not have permission to perform this action.",
) {
  const context = await requireSessionContext();

  if (!allowedRoles.includes(context.user.role)) {
    throw new Error(deniedMessage);
  }

  return context;
}
