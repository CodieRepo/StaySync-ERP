"use client";

import { CalendarDays, Phone, UserRound, X } from "lucide-react";
import { useMemo, useState } from "react";
import { checkInGuest } from "@/app/actions/bookings";

type Room = {
  id: number;
  room_number: string | number;
};

export default function CheckInModal({ room }: { room: Room }) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { today, tomorrow } = useMemo(() => {
    const base = new Date();
    const next = new Date(base);
    next.setDate(base.getDate() + 1);

    return {
      today: base.toISOString().split("T")[0],
      tomorrow: next.toISOString().split("T")[0],
    };
  }, []);

  async function handleSubmit(formData: FormData) {
    setIsLoading(true);
    setError(null);

    try {
      await checkInGuest(formData);
      setIsOpen(false);
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to check in guest.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
      >
        Check In Guest
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-600">
                Front desk
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Check in Room {room.room_number}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Capture the guest’s details and start the stay in one step.
              </p>
            </div>

            {error ? (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
                {error}
              </div>
            ) : null}

            <form action={handleSubmit} className="space-y-4">
              <input type="hidden" name="roomId" value={room.id} />

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <UserRound className="h-4 w-4 text-slate-400" />
                  Guest name
                </label>
                <input
                  type="text"
                  name="guestName"
                  required
                  placeholder="Alex Johnson"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Phone className="h-4 w-4 text-slate-400" />
                  Phone or contact
                </label>
                <input
                  type="text"
                  name="guestContact"
                  required
                  placeholder="+1 555 0123"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    Check-in date
                  </label>
                  <input
                    type="date"
                    name="checkInDate"
                    required
                    min={today}
                    defaultValue={today}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    Expected check-out
                  </label>
                  <input
                    type="date"
                    name="checkOutDate"
                    required
                    min={today}
                    defaultValue={tomorrow}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Checking in..." : "Confirm check-in"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
