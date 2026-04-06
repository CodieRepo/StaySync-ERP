import Link from "next/link";
import { updateStaffRole } from "@/app/actions/staff";
import { formatDate, getStaffPageData } from "@/lib/dashboard";
import {
  StatusPill,
  formatRoleLabel,
  getRoleClasses,
} from "../_components/StatusPill";

const roleFilters = ["all", "admin", "manager", "receptionist"] as const;

export default async function StaffPage({
  searchParams,
}: {
  searchParams?: Promise<{ role?: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const requestedRole = Array.isArray(params?.role)
    ? params?.role[0]
    : params?.role;
  const roleFilter = roleFilters.includes(
    requestedRole as (typeof roleFilters)[number],
  )
    ? requestedRole!
    : "all";

  const { viewer, staff } = await getStaffPageData();
  const filteredStaff =
    roleFilter === "all"
      ? staff
      : staff.filter((member) => member.role === roleFilter);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          Staff
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Access control
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Demo-safe staff management powered by the existing{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">profiles</code>{" "}
          table.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {roleFilters.map((filter) => {
            const isActive = roleFilter === filter;

            return (
              <Link
                key={filter}
                href={`/dashboard/staff?role=${filter}`}
                className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {filter === "all"
                  ? "All roles"
                  : `${filter.charAt(0).toUpperCase()}${filter.slice(1)}`}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
          <div className="space-y-4">
            {filteredStaff.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
                No staff members matched this role filter.
              </div>
            ) : (
              filteredStaff.map((member) => (
                <div
                  key={member.id}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900">
                          {member.name}
                        </p>
                        {member.id === viewer.id ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            You
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        Created {formatDate(member.created_at)}
                      </p>
                    </div>

                    <StatusPill
                      label={formatRoleLabel(member.role)}
                      tone={getRoleClasses(member.role)}
                    />
                  </div>

                  <form
                    action={updateStaffRole}
                    className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center"
                  >
                    <input type="hidden" name="userId" value={member.id} />
                    <select
                      name="role"
                      defaultValue={member.role}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
                    >
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                      <option value="receptionist">Receptionist</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
                    >
                      Update role
                    </button>
                  </form>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60">
          <h2 className="text-lg font-semibold text-slate-900">Add staff</h2>
          <p className="mt-2 text-sm text-slate-600">
            For the demo build, staff accounts are created in Supabase Auth and
            access is controlled here by role.
          </p>
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
            This keeps tomorrow’s presentation reliable without introducing
            risky auth changes.
          </div>
        </aside>
      </div>
    </div>
  );
}
