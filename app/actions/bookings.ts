"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getDashboardRoutes, normalizeRole } from "@/lib/dashboard";

function requireText(value: FormDataEntryValue | null, label: string) {
  const text = String(value ?? "").trim();

  if (!text) {
    throw new Error(`${label} is required.`);
  }

  return text;
}

async function requireFrontDeskRole() {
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

  const role = normalizeRole(profile?.role);

  if (role !== "admin" && role !== "receptionist") {
    throw new Error(
      "Only receptionists and admins can manage check-ins and check-outs.",
    );
  }

  return { supabase, userId: user.id, role };
}

function revalidateDashboardViews() {
  for (const route of getDashboardRoutes()) {
    revalidatePath(route);
  }
}

export async function checkInGuest(formData: FormData) {
  const { supabase } = await requireFrontDeskRole();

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

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("status")
    .eq("id", roomId)
    .single();

  if (roomError) {
    throw new Error(
      roomError.message || "Failed to validate the selected room.",
    );
  }

  if (room?.status !== "Available") {
    throw new Error("This room is no longer available for check-in.");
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

  revalidateDashboardViews();
  return data;
}

export async function checkOutGuest(roomId: number, bookingId?: number) {
  const { supabase } = await requireFrontDeskRole();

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

  const { data: updatedBooking, error: bookingError } = await supabase
    .from("bookings")
    .update({ status: "Completed" })
    .eq("id", activeBookingId)
    .eq("status", "Active")
    .select("id")
    .maybeSingle();

  if (bookingError) {
    throw new Error(bookingError.message || "Failed to update booking status.");
  }

  if (!updatedBooking) {
    throw new Error("This booking has already been checked out.");
  }

  const { error: roomError } = await supabase.rpc("update_room_status", {
    p_room_id: roomId,
    p_new_status: "Dirty",
  });

  if (roomError) {
    throw new Error(roomError.message || "Failed to mark the room as Dirty.");
  }

  revalidateDashboardViews();
}
