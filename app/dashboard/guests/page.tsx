import { ContactRound, Hotel } from "lucide-react";
import { formatDate, getGuestsPageData } from "@/lib/dashboard";

export default async function GuestsPage() {
  const { guests } = await getGuestsPageData();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          Guests
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Guest directory
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          A presentation-friendly list of guests and their booking history
          across the property.
        </p>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {guests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 shadow-sm xl:col-span-2">
            No guest records yet. Check in a guest to populate the directory.
          </div>
        ) : (
          guests.map((guest) => (
            <article
              key={guest.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    {guest.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Added {formatDate(guest.created_at)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2 text-slate-700">
                  <Hotel className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <div className="mb-1 flex items-center gap-2 text-slate-900">
                    <ContactRound className="h-4 w-4 text-slate-400" />
                    Contact
                  </div>
                  <p>{guest.contact}</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="font-medium text-slate-900">Booking count</p>
                  <p>
                    {guest.booking_count} total • {guest.active_booking_count}{" "}
                    active
                  </p>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
