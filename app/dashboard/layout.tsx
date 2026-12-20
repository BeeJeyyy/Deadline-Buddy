import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { MobileTabBar } from "@/components/dashboard/mobile-tab-bar";
import { SidebarSkeleton } from "@/components/dashboard/sidebar-skeleton";
import { NotificationsProvider } from "@/components/notifications/notifications-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pendingInvite = (await cookies()).get("pending_invite")?.value;
  if (pendingInvite) redirect(`/join/${encodeURIComponent(pendingInvite)}/accept`);

  return (
    <NotificationsProvider>
      <SidebarProvider>
        <Suspense fallback={<SidebarSkeleton />}>
          <DashboardSidebar />
        </Suspense>
        <SidebarInset className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</SidebarInset>
        <Suspense fallback={<MobileTabBar myTaskCount={0} reviewCount={0} isGroupOwner={false} />}>
          <MobileNav />
        </Suspense>
      </SidebarProvider>
    </NotificationsProvider>
  );
}