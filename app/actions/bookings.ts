"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function requireText(value: FormDataEntryValue | null, label: string) {
  const text = String(value ?? "").trim();

  if (!text) {
    throw new Error(`${label} is required.`);
  }

  return text;
}

export async function checkInGuest(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (
    !profile ||
    (profile.role !== "admin" && profile.role !== "receptionist")
  ) {
    throw new Error(
      "Forbidden: Only Receptionists and Admins can check in guests.",
    );
  }

  const roomId = Number(formData.get("roomId"));
  const guestName = requireText(formData.get("guestName"), "Guest name");
  const guestContact = requireText(
    formData.get("guestContact"),
    "Contact details",
  );
  const checkInDate = requireText(formData.get("checkInDate"), "Check-in date");
  const checkOutDate = requireText(
    formData.get("checkOutDate"),
    "Check-out date",
  );

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room selected.");
  }

  if (checkOutDate < checkInDate) {
    throw new Error("Check-out date must be on or after the check-in date.");
  }

  const { data, error } = await supabase.rpc("check_in_guest", {
    p_room_id: roomId,
    p_guest_name: guestName,
    p_guest_contact: guestContact,
    p_check_in: checkInDate,
    p_check_out: checkOutDate,
  });

  if (error) {
    console.error("Check-in failed:", error);
    throw new Error(
      error.message || "Failed to complete the check-in process.",
    );
  }

  revalidatePath("/dashboard");
  return data;
}

export async function checkOutGuest(roomId: number, bookingId?: number) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (
    !profile ||
    (profile.role !== "admin" && profile.role !== "receptionist")
  ) {
    throw new Error(
      "Forbidden: Only Receptionists and Admins can check out guests.",
    );
  }

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new Error("Invalid room selected.");
  }

  let activeBookingId = bookingId;

  if (!Number.isInteger(activeBookingId)) {
    const { data: activeBooking, error: activeBookingError } = await supabase
      .from("bookings")
      .select("id")
      .eq("room_id", roomId)
      .eq("status", "Active")
      .order("check_in_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeBookingError) {
      console.error("Failed to find active booking:", activeBookingError);
      throw new Error("Failed to look up the active booking for this room.");
    }

    if (!activeBooking) {
      throw new Error("No active booking found for this room.");
    }

    activeBookingId = activeBooking.id;
  }

  const { error: bookingError } = await supabase
    .from("bookings")
    .update({ status: "Completed" })
    .eq("id", activeBookingId)
    .eq("status", "Active");

  if (bookingError) {
    throw new Error(bookingError.message || "Failed to update booking status.");
  }

  const { error: roomError } = await supabase.rpc("update_room_status", {
    p_room_id: roomId,
    p_new_status: "Dirty",
  });

  if (roomError) {
    throw new Error(roomError.message || "Failed to mark room as Dirty.");
  }

  revalidatePath("/dashboard");
}
