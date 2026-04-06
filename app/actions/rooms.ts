"use server";

import { revalidatePath } from "next/cache";
import { requireRoles } from "@/features/auth/server/permissions";
import { getDashboardRoutes } from "@/lib/dashboard";

const allowedStatuses = new Set(["Available", "Dirty"]);

export async function updateRoomStatus(roomId: number, newStatus: string) {
  const { supabase } = await requireRoles([
    "admin",
    "manager",
    "receptionist",
  ]);

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room selected.");
  }

  if (!allowedStatuses.has(newStatus)) {
    throw new Error("Invalid room status requested.");
  }

  const { error: roomError } = await supabase
    .from("rooms")
    .select("id")
    .eq("id", roomId)
    .single();

  if (roomError) {
    throw new Error(roomError.message || "Failed to validate this room.");
  }

  const { error } = await supabase.rpc("update_room_status", {
    p_room_id: roomId,
    p_new_status: newStatus,
  });

  if (error) {
    console.error("Failed to update room:", error);
    throw new Error(error.message || "Failed to update room status.");
  }

  for (const route of getDashboardRoutes()) {
    revalidatePath(route);
  }
}
