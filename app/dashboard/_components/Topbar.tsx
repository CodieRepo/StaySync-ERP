import { CalendarDays, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { ViewerProfile, formatDate } from "@/lib/dashboard";
import { StatusPill, formatRoleLabel, getRoleClasses } from "./StatusPill";

export default function Topbar({ viewer }: { viewer: ViewerProfile }) {
  const today = formatDate(new Date().toISOString());

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50/95 backdrop-blur">
      <div className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            Operations center
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome back, {viewer.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm">
            <CalendarDays className="h-4 w-4 text-slate-500" />
            <span>{today}</span>
          </div>

          <StatusPill
            label={formatRoleLabel(viewer.role)}
            tone={getRoleClasses(viewer.role)}
          />

          <form action={logout}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
