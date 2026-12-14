import { getDashboardData } from "@/lib/data/dashboard";
import { getNavData } from "@/lib/data/nav";
import { AppSidebar } from "./app-sidebar";

export async function DashboardSidebar() {
  const { user, groups, tasks, preferences } = await getDashboardData();
  const { myTaskCount, isGroupOwner, reviewCount } = await getNavData();
  const myTasks = tasks.filter((t) => t.assigneeId === user.id);

  return (
    <AppSidebar
      user={user}
      groups={groups}
      myTaskCount={myTaskCount}
      myTasks={myTasks}
      nowIso={new Date().toISOString()}
      weekStartsOn={preferences.weekStartsOn}
      showCalendar={preferences.showSidebarCalendar}
      isGroupOwner={isGroupOwner}
      reviewCount={reviewCount}
    />
  );
}