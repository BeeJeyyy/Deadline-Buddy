export type FeedbackStatus = "new" | "in_progress" | "done";
export type FeedbackCategory = "bug" | "idea" | "other";
export type AckStatus = "pending" | "sent" | "failed" | "skipped";

export interface AdminFeedback {
  id: string;
  category: FeedbackCategory;
  message: string;
  page: string | null;
  userAgent: string | null;
  createdAt: string;
  status: FeedbackStatus;
  adminNote: string | null;
  ackStatus: AckStatus;
  ackSentAt: string | null;
  user: { id: string; name: string; email: string | null; avatarUrl: string | null } | null;
}

export interface AdminOverview {
  totalUsers: number;
  newUsers7d: number;
  newUsers30d: number;
  signedIn24h: number;
  signedIn7d: number;
  signedIn30d: number;
  totalGroups: number;
  totalTasks: number;
  tasksDone: number;
  tasksOverdue: number;
  pendingReviews: number;
  feedbackNew: number;
  feedbackTotal: number;
  openBugs: number;
  signupsByDay: { day: string; count: number }[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  groupsOwned: number;
  groupsJoined: number;
  tasksAssigned: number;
  tasksDone: number;
}

export interface AdminGroup {
  id: string;
  name: string;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  members: number;
  tasks: number;
  tasksDone: number;
  tasksOverdue: number;
}