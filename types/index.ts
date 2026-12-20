export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
}

export interface Group {
  id: string;
  name: string;
  memberIds: string[];
  starred: boolean;
}

export interface Task {
  id: string;
  title: string;
  groupId: string;
  assigneeId: string | null;
  dueDate: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  completed: boolean;
  createdBy?: string | null;
  dueTime?: string | null;
  checklistTotal?: number;
  checklistDone?: number;
  commentCount?: number;
  linkCount?: number;
}

export interface DashboardStats {
  openTasks: number;
  dueThisWeek: number;
  overdue: number;
  groups: number;
}

export interface GroupSummary {
  group: Group;
  members: User[];
  totalTasks: number;
  doneTasks: number;
  /** 0–100 */
  progress: number;
  overdueTasks: number;
}

export interface GroupInfo {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  membersCanAddTasks?: boolean;
}

export type StartPage = "dashboard" | "tasks";

export type WeekStart = 0 | 1;

export interface Preferences {
  remindDeadlines: boolean;
  showCompleted: boolean;
  startPage: StartPage;
  weekStartsOn: WeekStart;
  showSidebarCalendar: boolean;
  notifyActivity: boolean;
  notifyDueToday: boolean;
  notifyDueTomorrow: boolean;
  notifyOverdue: boolean;
  reminderHour: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl?: string | null;
}