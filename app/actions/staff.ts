"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getDashboardRoutes, normalizeRole, staffRoles } from "@/lib/dashboard";

export async function updateStaffRole(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (normalizeRole(profile?.role) !== "admin") {
    throw new Error("Only admins can update staff roles.");
  }

  const targetId = String(formData.get("userId") ?? "").trim();
  const nextRole = String(formData.get("role") ?? "").trim();

  if (!targetId) {
    throw new Error("Missing staff member.");
  }

  if (!staffRoles.includes(nextRole as (typeof staffRoles)[number])) {
    throw new Error("Invalid staff role.");
  }

  if (targetId === user.id && nextRole !== "admin") {
    throw new Error(
      "To keep admin access stable for the demo, you cannot demote your own account.",
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: nextRole })
    .eq("id", targetId);

  if (error) {
    throw new Error(error.message || "Failed to update staff role.");
  }

  for (const route of getDashboardRoutes()) {
    revalidatePath(route);
  }
}
