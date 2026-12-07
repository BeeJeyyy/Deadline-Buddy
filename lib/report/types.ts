import type { TaskPriority, TaskStatus } from "@/types";

export interface ReportMember {
  id: string;
  name: string;
}

export interface ReportTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  createdAt: string;
  completedAt: string | null;
  completedById: string | null;
}

export interface ReportData {
  group: { id: string; name: string };
  members: ReportMember[];
  tasks: ReportTask[];
  generatedBy: string;
}