import { PageHeader } from "@/components/shared/page-header";
import { TasksView } from "@/components/tasks/tasks-view";
import { getDashboardData } from "@/lib/data/dashboard";
import type { SubmissionStatus, TaskSubmission } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export default async function TasksPage() {
  const { user, groups, tasks } = await getDashboardData();
  const myTasks = tasks.filter((task) => task.assigneeId === user.id);

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("task_submissions")
    .select("id, task_id, status, admin_comment")
    .eq("author_id", user.id)
    .order("created_at", { ascending: false });

  const submissions: Record<string, TaskSubmission> = {};
  for (const row of rows ?? []) {
    submissions[row.task_id] ??= {
      id: row.id,
      taskId: row.task_id,
      status: row.status as SubmissionStatus,
      adminComment: row.admin_comment,
    };
  }

  return (
    <>
      <PageHeader title="My tasks" />
      <TasksView
        groups={groups}
        initialTasks={myTasks}
        submissions={submissions}
        nowIso={new Date().toISOString()}
      />
    </>
  );
}