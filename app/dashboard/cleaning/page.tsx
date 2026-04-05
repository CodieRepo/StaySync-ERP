import MetricCards from "../_components/MetricCards";
import RoomsGrid from "../_components/RoomsGrid";
import { getDashboardOverview } from "@/lib/dashboard";

export default async function CleaningQueuePage() {
  const { viewer, rooms, metrics } = await getDashboardOverview();
  const dirtyRooms = rooms.filter((room) => room.status === "Dirty");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm shadow-amber-100/70">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-700">
          Housekeeping
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Cleaning queue
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Focus on dirty rooms first and mark them ready for the next guest as
          soon as cleaning is complete.
        </p>
      </section>

      <MetricCards metrics={metrics} />

      <RoomsGrid
        rooms={dirtyRooms}
        role={viewer.role}
        title="Dirty rooms"
        description="This queue keeps housekeeping focused on the highest-priority rooms."
      />
    </div>
  );
}
