import { BookingRecord, formatDate } from "@/lib/dashboard";
import { StatusPill, getRoomStatusClasses } from "./StatusPill";

export default function RecentBookings({
  bookings,
}: {
  bookings: BookingRecord[];
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recent bookings
          </h2>
          <p className="text-sm text-slate-500">
            Front desk activity across active and completed stays.
          </p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          No bookings yet. Check in a guest to start today’s activity.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">
                    {booking.guest?.name ?? "Guest"}
                  </p>
                  <StatusPill
                    label={booking.status}
                    tone={getRoomStatusClasses(
                      booking.status === "Completed" ? "Available" : "Occupied",
                    )}
                  />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Room {booking.room?.room_number ?? "—"} •{" "}
                  {booking.room?.type ?? "Room"}
                </p>
              </div>

              <div className="grid gap-1 text-sm text-slate-600 md:text-right">
                <p>
                  <span className="font-medium text-slate-900">Check-in:</span>{" "}
                  {formatDate(booking.check_in_date)}
                </p>
                <p>
                  <span className="font-medium text-slate-900">Check-out:</span>{" "}
                  {formatDate(booking.check_out_date)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
