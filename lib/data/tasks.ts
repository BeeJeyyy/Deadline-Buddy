import type { Task, TaskPriority, TaskStatus } from "@/types";

export const TASK_COLUMNS = "id, title, group_id, assignee_id, due_date, due_time, status, priority";

export interface TaskRow {
  id: string;
  title: string;
  group_id: string;
  assignee_id: string | null;
  due_date: string | null;
  due_time: string | null;
  status: TaskStatus;
  priority: TaskPriority;
}

export const toTask = (row: TaskRow): Task => ({
  id: row.id,
  title: row.title,
  groupId: row.group_id,
  assigneeId: row.assignee_id,
  dueDate: row.due_date,
  dueTime: row.due_time ? row.due_time.slice(0, 5) : null, // the database sends 23:59:00
  status: row.status,
  priority: row.priority,
  completed: row.status === "done",
});