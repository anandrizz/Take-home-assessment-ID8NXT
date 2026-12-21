import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard/sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DashboardNav />
      <main className="dashboard-width py-6">{children}</main>
    </>
  );
}
