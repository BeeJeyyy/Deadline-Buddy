import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { SidebarSkeleton } from "@/components/dashboard/sidebar-skeleton";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pendingInvite = (await cookies()).get("pending_invite")?.value;
  if (pendingInvite) redirect(`/join/${encodeURIComponent(pendingInvite)}/accept`);

  return (
    <SidebarProvider>
      <Suspense fallback={<SidebarSkeleton />}>
        <DashboardSidebar />
      </Suspense>
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}