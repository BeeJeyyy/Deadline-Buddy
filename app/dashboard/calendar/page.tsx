import { SidebarCalendar } from "@/components/dashboard/sidebar-calendar";
import { PageHeader } from "@/components/shared/page-header";
import { getDashboardData } from "@/lib/data/dashboard";

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const { user, groups, tasks, preferences } = await getDashboardData();
  const myTasks = tasks.filter((task) => task.assigneeId === user.id);

  return (
    <>
      <PageHeader title="Calendar" />
      <div className="mx-auto w-full max-w-md px-4 py-5 sm:p-6">
        <SidebarCalendar tasks={myTasks} groups={groups} nowIso={new Date().toISOString()} weekStartsOn={preferences.weekStartsOn} />
      </div>
    </>
  );
}