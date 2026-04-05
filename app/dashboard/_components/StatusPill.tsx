import { UserRole } from "@/lib/dashboard";

export function getRoomStatusClasses(status: string) {
  switch (status) {
    case "Available":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "Occupied":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "Dirty":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "Maintenance":
      return "border-slate-200 bg-slate-100 text-slate-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

export function getRoleClasses(role: UserRole) {
  switch (role) {
    case "admin":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "cleaner":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    default:
      return "border-sky-200 bg-sky-50 text-sky-700";
  }
}

export function formatRoleLabel(role: UserRole) {
  switch (role) {
    case "admin":
      return "Admin";
    case "cleaner":
      return "Cleaner";
    default:
      return "Receptionist";
  }
}

export function StatusPill({ label, tone }: { label: string; tone: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}
    >
      {label}
    </span>
  );
}
