import Sidebar from "./_components/Sidebar";
import Topbar from "./_components/Topbar";
import { getDashboardShellData } from "@/lib/dashboard";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { viewer, hotelName } = await getDashboardShellData();

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar role={viewer.role} hotelName={hotelName} />
      <div className="min-h-screen md:pl-72">
        <Topbar viewer={viewer} />
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
