import Link from "next/link";
import { formatDate, getBookingsPageData } from "@/lib/dashboard";
import { StatusPill, getRoomStatusClasses } from "../_components/StatusPill";

const filters = ["Active", "Completed", "All"] as const;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const requestedStatus = Array.isArray(params?.status)
    ? params?.status[0]
    : params?.status;
  const statusFilter = filters.includes(
    requestedStatus as (typeof filters)[number],
  )
    ? requestedStatus!
    : "Active";

  const { bookings } = await getBookingsPageData(statusFilter);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          Bookings
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Guest stay activity
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Review active and completed stays with room assignment, guest details,
          and stay dates.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {filters.map((filter) => {
            const isActive = statusFilter === filter;

            return (
              <Link
                key={filter}
                href={`/dashboard/bookings?status=${filter}`}
                className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {filter}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Booking</th>
                <th className="px-4 py-3 font-semibold">Guest</th>
                <th className="px-4 py-3 font-semibold">Room</th>
                <th className="px-4 py-3 font-semibold">Check-in</th>
                <th className="px-4 py-3 font-semibold">Check-out</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
              {bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    No bookings found for this filter yet.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      #{booking.id}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {booking.guest?.name ?? "Guest"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {booking.guest?.contact ?? "No contact"}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      Room {booking.room?.room_number ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {formatDate(booking.check_in_date)}
                    </td>
                    <td className="px-4 py-3">
                      {formatDate(booking.check_out_date)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        label={booking.status}
                        tone={getRoomStatusClasses(
                          booking.status === "Completed"
                            ? "Available"
                            : "Occupied",
                        )}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
