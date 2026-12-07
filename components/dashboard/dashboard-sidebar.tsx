import { getDashboardData } from "@/lib/data/dashboard";
import { createClient } from "@/lib/supabase/server";
import { AppSidebar } from "./app-sidebar";

export async function DashboardSidebar() {
  const { user, groups, tasks, preferences } = await getDashboardData();
  const myTasks = tasks.filter((t) => t.assigneeId === user.id);
  const myTaskCount = myTasks.filter((t) => !t.completed).length;

  const supabase = await createClient();
  const [owned, pending] = await Promise.all([
    supabase.from("groups").select("id", { count: "exact", head: true }).eq("created_by", user.id),
    supabase.rpc("pending_review_count"),
  ]);

  return (
    <AppSidebar
      user={user}
      groups={groups}
      myTaskCount={myTaskCount}
      myTasks={myTasks}
      nowIso={new Date().toISOString()}
      weekStartsOn={preferences.weekStartsOn}
      showCalendar={preferences.showSidebarCalendar}
      isGroupOwner={(owned.count ?? 0) > 0}
      reviewCount={typeof pending.data === "number" ? pending.data : 0}
    />
  );
}