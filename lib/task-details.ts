export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskLink {
  id: string;
  title: string | null;
  url: string;
}

export interface TaskComment {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl: string | null } | null;
}

export interface TaskDetails {
  taskId: string;
  description: string | null;
  dueTime: string | null;
  checklist: ChecklistItem[];
  links: TaskLink[];
  comments: TaskComment[];
}

export const LIMITS = { description: 2000, checklistItem: 200, linkTitle: 80, comment: 500, checklistItems: 20, links: 5 } as const;

export function formatDueTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function metaFromDetails(details: TaskDetails) {
  return {
    dueTime: details.dueTime,
    checklistTotal: details.checklist.length,
    checklistDone: details.checklist.filter((item) => item.done).length,
    commentCount: details.comments.length,
    linkCount: details.links.length,
  };
}

export function linkLabel(link: TaskLink): string {
  if (link.title) return link.title;
  try {
    return new URL(link.url).hostname.replace(/^www\./, "");
  } catch {
    return link.url;
  }
}

const commentTime = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
export const formatCommentTime = (iso: string) => commentTime.format(new Date(iso));