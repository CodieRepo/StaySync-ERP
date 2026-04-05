"use client";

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
    } catch (error: unknown) {
      setError(
        error instanceof Error ? error.message : "Failed to check out guest.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="mt-6 w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
      >
        Check Out Guest
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm relative text-center">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              Check-Out Confirmation
            </h2>

            {error && (
              <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">
                {error}
              </div>
            )}

            <p className="text-gray-600 mb-6">
              Are you sure you want to check out Room {room.room_number}? This
              will mark the room as &quot;Dirty&quot;.
            </p>

            <button
              onClick={handleCheckOut}
              disabled={isLoading}
              className="w-full p-3 font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Processing..." : "Confirm Check-Out"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
