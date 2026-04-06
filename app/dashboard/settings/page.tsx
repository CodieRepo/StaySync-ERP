import { ShieldCheck, Sparkles } from "lucide-react";
import { getSettingsPageData } from "@/lib/dashboard";

export default async function SettingsPage() {
  const { hotelName, hotelEmail } = await getSettingsPageData();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          Settings
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Hotel profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Lightweight settings for the presentation build, keeping the demo safe
          and operational.
        </p>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
          <div className="mb-4 inline-flex rounded-xl bg-sky-50 p-2 text-sky-700">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Property information
          </h2>
          <dl className="mt-4 space-y-3 text-sm text-slate-600">
            <div>
              <dt className="font-medium text-slate-900">Hotel name</dt>
              <dd>{hotelName}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-900">Operations email</dt>
              <dd>{hotelEmail}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
          <div className="mb-4 inline-flex rounded-xl bg-violet-50 p-2 text-violet-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Access model</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>
              <span className="font-semibold text-slate-900">Admin:</span> full
              operational control and staff access management.
            </li>
            <li>
              <span className="font-semibold text-slate-900">
                Receptionist:
              </span>{" "}
              check-in, check-out, room and guest operations.
            </li>
            <li>
              <span className="font-semibold text-slate-900">Manager:</span>{" "}
              performance oversight, reports, and operational coordination.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
