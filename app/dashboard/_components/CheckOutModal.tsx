"use client";

import { ArrowRightLeft, CircleAlert, X } from "lucide-react";
import { useState } from "react";
import { checkOutGuest } from "@/app/actions/bookings";

type RoomBooking = {
  id: number;
  status: string;
};

type Room = {
  id: number;
  room_number: string | number;
  bookings?: RoomBooking[] | null;
};

export default function CheckOutModal({ room }: { room: Room }) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleCheckOut() {
    setIsLoading(true);
    setError(null);

    try {
      const activeBooking = room.bookings?.find(
        (booking) => booking.status === "Active",
      );

      if (!activeBooking) {
        throw new Error("No active booking was found for this room.");
      }

      await checkOutGuest(room.id, activeBooking.id);
      setIsOpen(false);
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to check out guest.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-600"
      >
        Check Out Guest
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-2xl">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5 inline-flex rounded-xl bg-amber-50 p-2 text-amber-700">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              Confirm check-out
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Room {room.room_number} will move to{" "}
              <span className="font-semibold text-slate-900">Dirty</span> so
              housekeeping can prepare it for the next guest.
            </p>

            {error ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                <CircleAlert className="mt-0.5 h-4 w-4" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckOut}
                disabled={isLoading}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Checking out..." : "Confirm check-out"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
