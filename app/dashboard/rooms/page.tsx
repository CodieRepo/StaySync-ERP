import MetricCards from "../_components/MetricCards";
import RoomsGrid from "../_components/RoomsGrid";
import { getDashboardOverview } from "@/lib/dashboard";

export default async function RoomsPage() {
  const { viewer, rooms, metrics } = await getDashboardOverview();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          Rooms
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Live room status
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Track room readiness, current stays, and housekeeping status in one
          operational view.
        </p>
      </section>

      <MetricCards metrics={metrics} />

      <RoomsGrid
        rooms={rooms}
        role={viewer.role}
        title="Room inventory"
        description="All rooms are sorted for front desk and housekeeping visibility."
      />
    </div>
  );
}
