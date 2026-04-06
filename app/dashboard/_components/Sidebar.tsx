"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  ClipboardList,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { UserRole } from "@/lib/dashboard";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const navItemsByRole: Record<UserRole, NavItem[]> = {
  admin: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/rooms", label: "Rooms", icon: BedDouble },
    { href: "/dashboard/bookings", label: "Bookings", icon: ClipboardList },
    { href: "/dashboard/guests", label: "Guests", icon: Users },
    { href: "/dashboard/staff", label: "Staff", icon: ShieldCheck },
    { href: "/dashboard/settings", label: "Settings", icon: Settings2 },
  ],
  receptionist: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/rooms", label: "Rooms", icon: BedDouble },
    { href: "/dashboard/bookings", label: "Bookings", icon: ClipboardList },
    { href: "/dashboard/guests", label: "Guests", icon: Users },
  ],
  manager: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/rooms", label: "Rooms", icon: BedDouble },
    { href: "/dashboard/bookings", label: "Bookings", icon: ClipboardList },
    { href: "/dashboard/guests", label: "Guests", icon: Users },
    { href: "/dashboard/settings", label: "Settings", icon: Settings2 },
  ],
};

export default function Sidebar({
  role,
  hotelName,
}: {
  role: UserRole;
  hotelName: string;
}) {
  const pathname = usePathname();
  const items = navItemsByRole[role];

  return (
    <>
      <aside className="border-b border-slate-200 bg-slate-950 px-4 py-4 text-slate-100 md:fixed md:inset-y-0 md:left-0 md:w-72 md:border-b-0 md:border-r md:border-slate-800 md:px-5 md:py-6">
        <div className="mb-5 md:mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">
            StaySync ERP
          </p>
          <h1 className="mt-2 text-xl font-bold text-white">{hotelName}</h1>
          <p className="mt-1 text-sm text-slate-400">
            Hotel operations, front desk, and housekeeping in one place.
          </p>
        </div>

        <nav className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors md:w-full ${
                  isActive
                    ? "bg-sky-500/15 text-white"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
