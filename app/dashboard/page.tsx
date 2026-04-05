import { ArrowRight, BrushCleaning, Sparkles } from "lucide-react";
import MetricCards from "./_components/MetricCards";
import RecentBookings from "./_components/RecentBookings";
import RoomsGrid from "./_components/RoomsGrid";
import { getDashboardOverview } from "@/lib/dashboard";

export default async function DashboardPage() {
  const { viewer, hotelName, rooms, recentBookings, metrics } =
    await getDashboardOverview();

  const dirtyRooms = rooms.filter((room) => room.status === "Dirty");
  const occupiedRooms = rooms.filter((room) => room.status === "Occupied");

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1.5fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-lg shadow-slate-300/30">
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-sky-300">
            Presentation dashboard
          </p>
          <h1 className="mt-3 text-3xl font-bold">
            {viewer.role === "cleaner"
              ? "Housekeeping room status"
              : `${hotelName} operations overview`}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300">
            {viewer.role === "cleaner"
              ? "Focus on dirty rooms first, confirm room readiness, and keep housekeeping moving smoothly for the next arrivals."
              : "Track live room availability, current guests, and front-desk activity from a polished admin view built for tomorrow’s demo."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60">
          <div className="mb-4 inline-flex rounded-xl bg-amber-50 p-2 text-amber-700">
            {viewer.role === "cleaner" ? (
              <BrushCleaning className="h-5 w-5" />
            ) : (
              <Sparkles className="h-5 w-5" />
            )}
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Today&apos;s focus
          </h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span>Occupied rooms</span>
              <span className="font-semibold text-slate-900">
                {occupiedRooms.length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span>Dirty rooms</span>
              <span className="font-semibold text-slate-900">
                {dirtyRooms.length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span>Recent bookings</span>
              <span className="font-semibold text-slate-900">
                {recentBookings.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      <MetricCards metrics={metrics} />

      {viewer.role === "cleaner" ? (
        <RoomsGrid
          rooms={dirtyRooms}
          role={viewer.role}
          title="Cleaning queue"
          description="Dirty rooms are prioritized here so housekeeping can move them back to Available quickly."
        />
      ) : (
        <div className="grid gap-6 2xl:grid-cols-[1.35fr_0.9fr]">
          <RoomsGrid
            rooms={rooms}
            role={viewer.role}
            title="Live room board"
            description="Available rooms can be checked in instantly, while occupied rooms surface guest and stay details for the front desk."
          />

          <div className="space-y-6">
            <RecentBookings bookings={recentBookings} />

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
              <div className="mb-3 flex items-center gap-2 text-slate-900">
                <ArrowRight className="h-4 w-4 text-sky-600" />
                <h2 className="text-lg font-semibold">Demo talking points</h2>
              </div>
              <ul className="space-y-3 text-sm text-slate-600">
                <li>
                  • Check in a guest to any available room from the room board.
                </li>
                <li>
                  • Check out an occupied room and show it move into the
                  cleaning queue.
                </li>
                <li>
                  • Open Bookings and Guests from the sidebar to review current
                  activity.
                </li>
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
