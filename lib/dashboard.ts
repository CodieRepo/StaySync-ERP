import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const staffRoles = ["admin", "receptionist", "cleaner"] as const;

export type UserRole = (typeof staffRoles)[number];

export type ViewerProfile = {
  id: string;
  name: string;
  role: UserRole;
  created_at?: string;
};

export type GuestSummary = {
  id: number;
  name: string;
  contact: string;
};

export type ActiveBooking = {
  id: number;
  status: string;
  check_in_date: string;
  check_out_date: string;
  guest: GuestSummary | null;
};

export type RoomRecord = {
  id: number;
  room_number: string;
  type: string;
  price_per_night: number;
  status: "Available" | "Occupied" | "Dirty" | "Maintenance" | string;
  activeBooking: ActiveBooking | null;
};

export type BookingRecord = {
  id: number;
  status: string;
  check_in_date: string;
  check_out_date: string;
  created_at: string;
  room: {
    room_number: string;
    type: string;
  } | null;
  guest: GuestSummary | null;
};

export type GuestDirectoryRecord = GuestSummary & {
  created_at: string;
  booking_count: number;
  active_booking_count: number;
};

export type StaffRecord = {
  id: string;
  name: string;
  role: UserRole;
  created_at: string;
};

const dashboardRoutes = [
  "/dashboard",
  "/dashboard/rooms",
  "/dashboard/bookings",
  "/dashboard/guests",
  "/dashboard/staff",
  "/dashboard/settings",
  "/dashboard/cleaning",
] as const;

export function getDashboardRoutes() {
  return dashboardRoutes;
}

export function normalizeRole(role: string | null | undefined): UserRole {
  if (role === "admin" || role === "cleaner") {
    return role;
  }

  return "receptionist";
}

export function requireRole(role: UserRole, allowedRoles: UserRole[]) {
  if (!allowedRoles.includes(role)) {
    redirect("/dashboard");
  }
}

export function formatDate(date: string | null | undefined) {
  if (!date) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function normalizeGuest(rawGuest: unknown): GuestSummary | null {
  if (Array.isArray(rawGuest)) {
    return normalizeGuest(rawGuest[0]);
  }

  if (!rawGuest || typeof rawGuest !== "object") {
    return null;
  }

  const guest = rawGuest as {
    id?: number;
    name?: string;
    contact?: string;
  };

  return {
    id: Number(guest.id ?? 0),
    name: guest.name ?? "Guest",
    contact: guest.contact ?? "—",
  };
}

export async function getDashboardShellData() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, name, role, created_at")
      .eq("id", user.id)
      .single(),
    supabase
      .from("app_settings")
      .select("hotel_name, contact_email")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  return {
    supabase,
    viewer: {
      id: user.id,
      name: profile?.name ?? user.email?.split("@")[0] ?? "Staff Member",
      role: normalizeRole(profile?.role),
      created_at: profile?.created_at,
    } satisfies ViewerProfile,
    hotelName: settings?.hotel_name ?? "StaySync Hotel",
    hotelEmail: settings?.contact_email ?? "admin@staysync.com",
  };
}

type RawRoomRow = {
  id: number;
  room_number: string;
  type: string;
  price_per_night: number | string;
  status: RoomRecord["status"];
  bookings: Array<{
    id: number;
    status: string;
    check_in_date: string;
    check_out_date: string;
    guests?: unknown;
  }> | null;
};

function normalizeRoomRows(
  rows: RawRoomRow[] | null | undefined,
): RoomRecord[] {
  return (rows ?? []).map((room) => {
    const activeBookingRow = (room.bookings ?? []).find(
      (booking) => booking.status === "Active",
    );

    return {
      id: room.id,
      room_number: room.room_number,
      type: room.type,
      price_per_night: Number(room.price_per_night ?? 0),
      status: room.status,
      activeBooking: activeBookingRow
        ? {
            id: activeBookingRow.id,
            status: activeBookingRow.status,
            check_in_date: activeBookingRow.check_in_date,
            check_out_date: activeBookingRow.check_out_date,
            guest: normalizeGuest(activeBookingRow.guests),
          }
        : null,
    };
  });
}

type RawBookingRow = {
  id: number;
  status: string;
  check_in_date: string;
  check_out_date: string;
  created_at: string;
  rooms?:
    | { room_number?: string; type?: string }
    | { room_number?: string; type?: string }[]
    | null;
  guests?: unknown;
};

function normalizeBookingRows(
  rows: RawBookingRow[] | null | undefined,
): BookingRecord[] {
  return (rows ?? []).map((booking) => {
    const room = Array.isArray(booking.rooms)
      ? (booking.rooms[0] ?? null)
      : (booking.rooms ?? null);

    return {
      id: booking.id,
      status: booking.status,
      check_in_date: booking.check_in_date,
      check_out_date: booking.check_out_date,
      created_at: booking.created_at,
      room: room
        ? {
            room_number: room.room_number ?? "—",
            type: room.type ?? "Room",
          }
        : null,
      guest: normalizeGuest(booking.guests),
    };
  });
}

export async function getDashboardOverview() {
  const { supabase, viewer, hotelName, hotelEmail } =
    await getDashboardShellData();

  const [
    { data: roomRows, error: roomsError },
    { data: bookingRows, error: bookingsError },
  ] = await Promise.all([
    supabase
      .from("rooms")
      .select(
        "id, room_number, type, price_per_night, status, bookings(id, status, check_in_date, check_out_date, guests(id, name, contact))",
      )
      .order("room_number", { ascending: true }),
    supabase
      .from("bookings")
      .select(
        "id, status, check_in_date, check_out_date, created_at, rooms(room_number, type), guests(id, name, contact)",
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (roomsError) {
    throw new Error(roomsError.message || "Failed to load room overview.");
  }

  if (bookingsError) {
    throw new Error(
      bookingsError.message || "Failed to load bookings overview.",
    );
  }

  const rooms = normalizeRoomRows(roomRows as RawRoomRow[] | null | undefined);
  const recentBookings = normalizeBookingRows(
    bookingRows as RawBookingRow[] | null | undefined,
  );

  const metrics = {
    totalRooms: rooms.length,
    availableRooms: rooms.filter((room) => room.status === "Available").length,
    occupiedRooms: rooms.filter((room) => room.status === "Occupied").length,
    dirtyRooms: rooms.filter((room) => room.status === "Dirty").length,
    activeBookings: rooms.filter((room) => room.status === "Occupied").length,
  };

  return {
    viewer,
    hotelName,
    hotelEmail,
    rooms,
    recentBookings,
    metrics,
  };
}

export async function getBookingsPageData(statusFilter: string) {
  const { supabase, viewer, hotelName, hotelEmail } =
    await getDashboardShellData();
  requireRole(viewer.role, ["admin", "receptionist"]);

  let query = supabase
    .from("bookings")
    .select(
      "id, status, check_in_date, check_out_date, created_at, rooms(room_number, type), guests(id, name, contact)",
    )
    .order("check_in_date", { ascending: false });

  if (statusFilter !== "All") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || "Failed to load bookings.");
  }

  return {
    viewer,
    hotelName,
    hotelEmail,
    bookings: normalizeBookingRows(data as RawBookingRow[] | null | undefined),
    statusFilter,
  };
}

export async function getGuestsPageData() {
  const { supabase, viewer, hotelName, hotelEmail } =
    await getDashboardShellData();
  requireRole(viewer.role, ["admin", "receptionist"]);

  const { data, error } = await supabase
    .from("guests")
    .select("id, name, contact, created_at, bookings(id, status)")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load guests.");
  }

  const guests: GuestDirectoryRecord[] = (data ?? []).map(
    (guest: {
      id: number;
      name: string;
      contact: string;
      created_at: string;
      bookings?: Array<{ id: number; status: string }> | null;
    }) => ({
      id: guest.id,
      name: guest.name,
      contact: guest.contact,
      created_at: guest.created_at,
      booking_count: (guest.bookings ?? []).length,
      active_booking_count: (guest.bookings ?? []).filter(
        (booking) => booking.status === "Active",
      ).length,
    }),
  );

  return {
    viewer,
    hotelName,
    hotelEmail,
    guests,
  };
}

export async function getStaffPageData() {
  const { supabase, viewer, hotelName, hotelEmail } =
    await getDashboardShellData();
  requireRole(viewer.role, ["admin"]);

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, role, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load staff.");
  }

  const staff: StaffRecord[] = (data ?? []).map(
    (member: {
      id: string;
      name: string;
      role: string;
      created_at: string;
    }) => ({
      id: member.id,
      name: member.name,
      role: normalizeRole(member.role),
      created_at: member.created_at,
    }),
  );

  return {
    viewer,
    hotelName,
    hotelEmail,
    staff,
  };
}

export async function getSettingsPageData() {
  const { viewer, hotelName, hotelEmail } = await getDashboardShellData();
  requireRole(viewer.role, ["admin"]);

  return {
    viewer,
    hotelName,
    hotelEmail,
  };
}
