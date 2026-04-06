import { BedDouble, BrushCleaning, ClipboardList } from "lucide-react";
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const error = Array.isArray(params?.error) ? params.error[0] : params?.error;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e0f2fe,_#f8fafc_55%)] p-4 font-sans">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="hidden bg-slate-950 p-10 text-white lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-sky-300">
              StaySync ERP
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight">
              Hotel operations that feel ready for a real front desk.
            </h1>
            <p className="mt-4 max-w-md text-sm text-slate-300">
              Coordinate reception, rooms, guests, and housekeeping from one
              clean dashboard built for hotel teams.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-900 p-4">
                <BedDouble className="mt-0.5 h-5 w-5 text-sky-300" />
                <div>
                  <p className="font-semibold">Live room board</p>
                  <p className="text-sm text-slate-400">
                    Track available, occupied, and dirty rooms instantly.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-900 p-4">
                <ClipboardList className="mt-0.5 h-5 w-5 text-sky-300" />
                <div>
                  <p className="font-semibold">Booking flow</p>
                  <p className="text-sm text-slate-400">
                    Check guests in and out with presentation-ready front desk
                    actions.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-900 p-4">
                <BrushCleaning className="mt-0.5 h-5 w-5 text-sky-300" />
                <div>
                  <p className="font-semibold">Housekeeping queue</p>
                  <p className="text-sm text-slate-400">
                    Give managers and front desk teams role-safe access by
                    default.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 lg:p-10">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
                Staff sign in
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                Welcome back
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Sign in with your hotel staff account to access the live
                operations dashboard.
              </p>
            </div>

            {error ? (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            ) : null}

            <form className="space-y-5" action={login}>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                  htmlFor="email"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="staff@staysync.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                  htmlFor="password"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-sky-600 p-3 text-base font-bold text-white shadow-lg shadow-sky-200 transition-colors hover:bg-sky-700"
              >
                Log In
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
