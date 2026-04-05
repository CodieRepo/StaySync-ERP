"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const allowedStatuses = new Set(["Available", "Occupied", "Dirty"]);

export async function updateRoomStatus(roomId: number, newStatus: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room selected.");
  }

  if (!allowedStatuses.has(newStatus)) {
    throw new Error("Invalid room status requested.");
  }

  const { error } = await supabase.rpc("update_room_status", {
    p_room_id: roomId,
    p_new_status: newStatus,
  });

  if (error) {
    console.error("Failed to update room:", error);
    throw new Error(error.message || "Failed to update room status.");
  }

  revalidatePath("/dashboard");
}
