"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getDashboardRoutes, normalizeRole } from "@/lib/dashboard";

const allowedStatuses = new Set(["Available", "Dirty"]);

export async function updateRoomStatus(roomId: number, newStatus: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room selected.");
  }

  if (!allowedStatuses.has(newStatus)) {
    throw new Error("Invalid room status requested.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = normalizeRole(profile?.role);

  if (!["admin", "receptionist", "cleaner"].includes(role)) {
    throw new Error("You do not have permission to update this room.");
  }

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("status")
    .eq("id", roomId)
    .single();

  if (roomError) {
    throw new Error(roomError.message || "Failed to validate this room.");
  }

  if (role === "cleaner" && room?.status !== "Dirty") {
    throw new Error(
      "Cleaners can only complete rooms that are currently marked Dirty.",
    );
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
