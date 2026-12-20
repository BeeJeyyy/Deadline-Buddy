import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";

import { getDashboardData } from "@/lib/data/dashboard";
import { TASK_COLUMNS, toTask, type TaskRow } from "@/lib/data/tasks";
import { createClient } from "@/lib/supabase/server";
import type { GroupInfo, Task, User } from "@/types";

export interface GroupDetail {
  group: GroupInfo;
  members: User[];
  tasks: Task[];
  currentUserId: string;
  showCompleted: boolean;
}

type TaskMeta = Pick<Task, "checklistTotal" | "checklistDone" | "commentCount" | "linkCount">;

export const getGroupDetail = cache(async (groupId: string): Promise<GroupDetail> => {
  const { user, users, groups, preferences } = await getDashboardData();
  const membership = groups.find((g) => g.id === groupId);
  if (!membership) notFound();

  const supabase = await createClient();
  const [groupRes, taskRes, metaRes] = await Promise.all([
    supabase.from("groups").select("id, name, created_by, invite_code, members_can_add_tasks").eq("id", groupId).single(),
    supabase.from("tasks").select(TASK_COLUMNS).eq("group_id", groupId),
    supabase.rpc("group_task_meta", { p_group_id: groupId }),
  ]);

  if (groupRes.error) notFound();
  if (taskRes.error) throw new Error(`Failed to load tasks: ${taskRes.error.message}`);

  const meta = (metaRes.error || !metaRes.data ? {} : metaRes.data) as Record<string, TaskMeta>;

  return {
    group: {
      id: groupRes.data.id,
      name: groupRes.data.name,
      inviteCode: groupRes.data.invite_code,
      ownerId: groupRes.data.created_by,
      membersCanAddTasks: Boolean(groupRes.data.members_can_add_tasks),
    },
    members: users.filter((u) => membership.memberIds.includes(u.id)),
    tasks: ((taskRes.data ?? []) as unknown as TaskRow[]).map((row) => ({ ...toTask(row), ...meta[row.id] })),
    currentUserId: user.id,
    showCompleted: preferences.showCompleted,
  };
});