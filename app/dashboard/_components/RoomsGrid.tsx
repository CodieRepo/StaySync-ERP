import Link from "next/link";
import { CalendarRange, Phone, Sparkles } from "lucide-react";
import { updateRoomStatus } from "@/app/actions/rooms";
import {
  RoomRecord,
  UserRole,
  formatCurrency,
  formatDate,
} from "@/lib/dashboard";
import CheckInModal from "./CheckInModal";
import CheckOutModal from "./CheckOutModal";
import { StatusPill, getRoomStatusClasses } from "./StatusPill";

export default function RoomsGrid({
  rooms,
  role,
  title,
  description,
}: {
  rooms: RoomRecord[];
  role: UserRole;
  title?: string;
  description?: string;
}) {
  return (
    <section className="space-y-4">
      {(title || description) && (
        <div>
          {title ? (
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          ) : null}
          {description ? (
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          ) : null}
        </div>
      )}

      {rooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 shadow-sm">
          No rooms match this view yet.
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          {rooms.map((room) => (
            <article
              key={room.id}
              className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
                    Room {room.room_number}
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {room.type}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatCurrency(room.price_per_night)} / night
                  </p>
                </div>
                <StatusPill
                  label={room.status}
                  tone={getRoomStatusClasses(room.status)}
                />
              </div>

              <div className="flex-1 rounded-2xl bg-slate-50 p-4">
                {room.activeBooking ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-slate-500">Current guest</p>
                      <p className="text-base font-semibold text-slate-900">
                        {room.activeBooking.guest?.name ?? "Guest name pending"}
                      </p>
                    </div>

                    <div className="grid gap-2 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span>
                          {room.activeBooking.guest?.contact ??
                            "No contact added"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarRange className="h-4 w-4 text-slate-400" />
                        <span>
                          {formatDate(room.activeBooking.check_in_date)} –{" "}
                          {formatDate(room.activeBooking.check_out_date)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-center gap-2 text-sm text-slate-500">
                    <div className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <Sparkles className="h-4 w-4 text-sky-500" />
                      {room.status === "Dirty"
                        ? "Awaiting cleaning confirmation"
                        : "Ready for the next guest"}
                    </div>
                    <p>
                      {room.status === "Dirty"
                        ? "Housekeeping can mark this room available once it has been cleaned."
                        : "Use the check-in action to assign a guest and start a stay."}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(role === "admin" || role === "manager" || role === "receptionist") &&
                room.status === "Available" ? (
                  <CheckInModal room={room} />
                ) : null}

                {role === "admin" &&
                room.status === "Occupied" &&
                !room.activeBooking ? (
                  <p className="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-700">
                    Room marked Occupied but has no active booking — fix via
                    Supabase dashboard.
                  </p>
                ) : null}

                {(role === "admin" || role === "manager" || role === "receptionist") &&
                room.status === "Occupied" && room.activeBooking ? (
                  <>
                    <div className="min-w-45 flex-1">
                      <CheckOutModal
                        room={{
                          id: room.id,
                          room_number: room.room_number,
                          bookings: room.activeBooking
                            ? [
                                {
                                  id: room.activeBooking.id,
                                  status: room.activeBooking.status,
                                },
                              ]
                            : [],
                        }}
                      />
                    </div>
                    <Link
                      href="/dashboard/bookings"
                      className="inline-flex min-w-35 flex-1 items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      View Booking
                    </Link>
                  </>
                ) : null}

                {room.status === "Dirty" ? (
                  <form
                    action={async () => {
                      "use server";
                      await updateRoomStatus(room.id, "Available");
                    }}
                    className="w-full"
                  >
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      Mark room ready
                    </button>
                  </form>
                ) : null}

                {(role === "admin" || role === "manager" || role === "receptionist") &&
                room.activeBooking?.guest ? (
                  <Link
                    href="/dashboard/guests"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    View Guest Directory
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
