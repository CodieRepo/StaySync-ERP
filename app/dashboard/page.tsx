import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateRoomStatus } from "@/app/actions/rooms";
import CheckInModal from "./_components/CheckInModal";
import CheckOutModal from "./_components/CheckOutModal";

type RoomBooking = {
  id: number;
  status: string;
};

type Room = {
  id: number;
  room_number: string;
  type: string;
  status: "Available" | "Occupied" | "Dirty" | string;
  bookings: RoomBooking[] | null;
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: rooms, error: roomsError }, { data: profile }] =
    await Promise.all([
      supabase
        .from("rooms")
        .select("*, bookings(id, status)")
        .order("room_number", { ascending: true }),
      supabase.from("profiles").select("role").eq("id", user.id).single(),
    ]);

  if (roomsError) {
    console.error("Failed to load rooms:", roomsError);
    return (
      <div className="mx-auto max-w-2xl p-8">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          Failed to load rooms. Please refresh and try again.
        </div>
      </div>
    );
  }

  const processedRooms: Room[] = (rooms ?? []).map((room: Room) => ({
    ...room,
    bookings: (room.bookings ?? []).filter(
      (booking) => booking.status === "Active",
    ),
  }));

  return (
    <div className="mx-auto max-w-6xl p-8 font-sans">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">
          Room Status Dashboard
        </h1>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold uppercase tracking-wide text-blue-800">
          Role: {profile?.role || "Unknown"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {processedRooms.map((room) => (
          <div
            key={room.id}
            className="flex flex-col justify-between rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <div>
              <div className="mb-4 flex items-start justify-between">
                <h2 className="text-2xl font-bold text-gray-800">
                  Room {room.room_number}
                </h2>
                <span
                  className={`rounded-md px-2 py-1 text-xs font-bold ${
                    room.status === "Available"
                      ? "bg-green-100 text-green-700"
                      : room.status === "Occupied"
                        ? "bg-red-100 text-red-700"
                        : room.status === "Dirty"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {room.status}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-500">{room.type}</p>
            </div>

            {profile?.role === "cleaner" && room.status === "Dirty" && (
              <form
                action={async () => {
                  "use server";
                  await updateRoomStatus(room.id, "Available");
                }}
                className="mt-6"
              >
                <button
                  type="submit"
                  className="w-full rounded-lg bg-green-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-green-600"
                >
                  Mark as Cleaned
                </button>
              </form>
            )}

            {(profile?.role === "receptionist" || profile?.role === "admin") &&
              room.status === "Available" && <CheckInModal room={room} />}

            {(profile?.role === "receptionist" || profile?.role === "admin") &&
              room.status === "Occupied" && <CheckOutModal room={room} />}
          </div>
        ))}
      </div>
    </div>
  );
}
