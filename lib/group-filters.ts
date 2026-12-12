import type { Task, TaskPriority, TaskStatus, User } from "@/types";

export type DueFilter = "all" | "overdue" | "week" | "none";

export interface TaskFilters {
  query: string;
  assignee: string;
  priority: "all" | TaskPriority;
  due: DueFilter;
  status: "all" | TaskStatus;
}

export const EMPTY_FILTERS: TaskFilters = { query: "", assignee: "all", priority: "all", due: "all", status: "all" };

export function countActiveFilters(filters: TaskFilters) {
  return [
    filters.query.trim() !== "",
    filters.assignee !== "all",
    filters.priority !== "all",
    filters.due !== "all",
    filters.status !== "all",
  ].filter(Boolean).length;
}

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

interface FilterContext {
  now: Date;
  currentUserId: string;
  membersById: Map<string, User>;
}

export function filterTasks(tasks: Task[], filters: TaskFilters, { now, currentUserId, membersById }: FilterContext): Task[] {
  const query = filters.query.trim().toLowerCase();
  const today = dayKey(now);
  const inAWeek = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));

  return tasks.filter((task) => {
    if (query) {
      const assignee = task.assigneeId ? (membersById.get(task.assigneeId)?.name ?? "") : "";
      if (!task.title.toLowerCase().includes(query) && !assignee.toLowerCase().includes(query)) return false;
    }

    if (filters.assignee === "me" && task.assigneeId !== currentUserId) return false;
    if (filters.assignee === "unassigned" && task.assigneeId) return false;
    if (filters.assignee !== "all" && filters.assignee !== "me" && filters.assignee !== "unassigned") {
      if (task.assigneeId !== filters.assignee) return false;
    }

    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.status !== "all" && task.status !== filters.status) return false;

    if (filters.due === "none" && task.dueDate) return false;
    if (filters.due === "overdue" && (task.completed || !task.dueDate || task.dueDate >= today)) return false;
    if (filters.due === "week" && (task.completed || !task.dueDate || task.dueDate < today || task.dueDate > inAWeek)) return false;

    return true;
  });
}