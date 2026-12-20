export type NotificationKind =
  | "task_assigned"
  | "task_added"
  | "task_comment"
  | "review_requested"
  | "review_result"
  | "ownership"
  | "member_joined";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  groupId: string | null;
  taskId: string | null;
  createdAt: string;
  read: boolean;
}

export interface Reminder {
  taskId: string;
  groupId: string;
  groupName: string;
  title: string;
  dueDate: string;
  dueTime: string | null;
}

export type ReminderSection = "overdue" | "today" | "tomorrow";

export interface NotificationFeed {
  unread: number;
  items: AppNotification[];
  reminders: Record<ReminderSection, Reminder[]>;
}

export const EMPTY_FEED: NotificationFeed = { unread: 0, items: [], reminders: { overdue: [], today: [], tomorrow: [] } };

export const reminderCount = (feed: NotificationFeed) =>
  feed.reminders.overdue.length + feed.reminders.today.length + feed.reminders.tomorrow.length;

export const badgeCount = (feed: NotificationFeed) => feed.unread + feed.reminders.overdue.length + feed.reminders.today.length;

export function notificationHref(n: Pick<AppNotification, "kind" | "groupId" | "taskId">): string {
  if (n.kind === "review_requested") return "/dashboard/review";
  if (!n.groupId) return "/dashboard";
  if (n.kind === "ownership" || n.kind === "member_joined") return `/dashboard/groups/${n.groupId}?view=team`;
  return n.taskId ? `/dashboard/groups/${n.groupId}?task=${n.taskId}` : `/dashboard/groups/${n.groupId}`;
}

export const reminderHref = (r: Pick<Reminder, "groupId" | "taskId">) => `/dashboard/groups/${r.groupId}?task=${r.taskId}`;

export function timeAgoShort(iso: string, nowMs: number): string {
  const seconds = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric" }).format(new Date(iso));
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
function clock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function reminderWhen(r: Reminder, section: ReminderSection): string {
  const time = r.dueTime ? ` ${clock(r.dueTime)}` : "";
  if (section === "overdue") return `Was due ${dayFormat.format(new Date(`${r.dueDate}T00:00:00`))}${time}`;
  return `${section === "today" ? "Today" : "Tomorrow"}${time}`;
}