import {
  BedDouble,
  BrushCleaning,
  CalendarClock,
  CheckCircle2,
  DoorOpen,
} from "lucide-react";

export default function MetricCards({
  metrics,
}: {
  metrics: {
    totalRooms: number;
    availableRooms: number;
    occupiedRooms: number;
    dirtyRooms: number;
    activeBookings: number;
  };
}) {
  const items = [
    {
      label: "Total Rooms",
      value: metrics.totalRooms,
      hint: "Inventory overview",
      icon: BedDouble,
      tone: "bg-slate-900 text-white",
    },
    {
      label: "Available Rooms",
      value: metrics.availableRooms,
      hint: "Ready for arrivals",
      icon: DoorOpen,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Occupied Rooms",
      value: metrics.occupiedRooms,
      hint: "Active stays",
      icon: CheckCircle2,
      tone: "bg-rose-50 text-rose-700",
    },
    {
      label: "Dirty Rooms",
      value: metrics.dirtyRooms,
      hint: "Need housekeeping",
      icon: BrushCleaning,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Active Bookings",
      value: metrics.activeBookings,
      hint: "Front desk live",
      icon: CalendarClock,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/60"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  {item.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {item.value}
                </p>
              </div>
              <div className={`rounded-xl p-2.5 ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs font-medium text-slate-500">{item.hint}</p>
          </div>
        );
      })}
    </div>
  );
}
