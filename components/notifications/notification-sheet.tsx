"use client";

import { useRouter } from "next/navigation";
import { CalendarClock, CircleCheck, ClipboardCheck, ClipboardList, Crown, MessageSquare, Plus, Settings2, UserPlus, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  notificationHref,
  reminderCount,
  reminderHref,
  reminderWhen,
  timeAgoShort,
  type AppNotification,
  type NotificationFeed,
  type NotificationKind,
  type Reminder,
  type ReminderSection,
} from "@/lib/notifications";
import { useNotifications, type NotificationTab } from "./notifications-provider";

const ICONS: Record<NotificationKind, LucideIcon> = {
  task_assigned: ClipboardList,
  task_added: Plus,
  task_comment: MessageSquare,
  review_requested: ClipboardCheck,
  review_result: CircleCheck,
  ownership: Crown,
  member_joined: UserPlus,
};

const SECTIONS: { key: ReminderSection; label: string; tone: string }[] = [
  { key: "overdue", label: "Overdue", tone: "text-destructive" },
  { key: "today", label: "Due today", tone: "text-foreground" },
  { key: "tomorrow", label: "Due tomorrow", tone: "text-muted-foreground" },
];

export function NotificationSheet() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { feed, open, tab, setTab, closeSheet, markRead, markAllRead } = useNotifications();

  const go = (href: string) => {
    closeSheet();
    router.push(href);
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeSheet()}>
      <SheetContent side={isMobile ? "bottom" : "right"} className={isMobile ? "h-[85dvh] max-h-[85dvh] rounded-t-2xl" : "sm:max-w-md"}>
        <SheetHeader className="pr-12 pt-4">
          <span aria-hidden="true" className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-muted sm:hidden" />
          <SheetTitle className="text-lg">Notifications</SheetTitle>
          <SheetDescription className="sr-only">Updates about your tasks and groups, and what is due soon.</SheetDescription>
        </SheetHeader>

        <NotificationPanel
          feed={feed}
          tab={tab}
          onTab={setTab}
          nowMs={Date.now()}
          onOpenUpdate={(n) => {
            if (!n.read) markRead([n.id]);
            go(notificationHref(n));
          }}
          onOpenReminder={(r) => go(reminderHref(r))}
          onMarkAll={markAllRead}
          onSettings={() => go("/dashboard/settings")}
        />
      </SheetContent>
    </Sheet>
  );
}

interface PanelProps {
  feed: NotificationFeed;
  tab: NotificationTab;
  onTab: (tab: NotificationTab) => void;
  nowMs: number;
  onOpenUpdate: (n: AppNotification) => void;
  onOpenReminder: (r: Reminder) => void;
  onMarkAll: () => void;
  onSettings: () => void;
}

export function NotificationPanel({ feed, tab, onTab, nowMs, onOpenUpdate, onOpenReminder, onMarkAll, onSettings }: PanelProps) {
  const due = reminderCount(feed);
  const tabClass = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground"}`;
  const count = (n: number, hot: boolean) =>
    n > 0 ? <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${hot ? "bg-destructive text-white" : "bg-muted text-muted-foreground"}`}>{n}</span> : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" aria-label="Notification type" className="mx-4 flex gap-1 rounded-xl bg-muted p-1">
        <button type="button" role="tab" aria-selected={tab === "updates"} onClick={() => onTab("updates")} className={tabClass(tab === "updates")}>
          Updates {count(feed.unread, true)}
        </button>
        <button type="button" role="tab" aria-selected={tab === "due"} onClick={() => onTab("due")} className={tabClass(tab === "due")}>
          Due soon {count(due, feed.reminders.overdue.length > 0)}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 pt-3">
        {tab === "updates" ? (
          feed.items.length === 0 ? (
            <Empty title="No updates yet" text="You will see it here when someone assigns you a task, comments, or answers a review." />
          ) : (
            <>
              {feed.unread > 0 && (
                <div className="flex justify-end px-2 pb-1">
                  <Button type="button" variant="ghost" size="sm" onClick={onMarkAll}>
                    Mark all as read
                  </Button>
                </div>
              )}
              <ul className="space-y-0.5">
                {feed.items.map((n) => {
                  const Icon = ICONS[n.kind] ?? ClipboardList;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => onOpenUpdate(n)}
                        className="flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted/60"
                      >
                        <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${n.read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm leading-snug ${n.read ? "text-muted-foreground" : "font-medium"}`}>{n.title}</span>
                          {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>}
                          <span className="mt-1 block text-[11px] text-muted-foreground">{timeAgoShort(n.createdAt, nowMs)}</span>
                        </span>
                        {!n.read && <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )
        ) : due === 0 ? (
          <Empty title="You’re all caught up" text="Nothing is overdue or due soon. Tasks assigned to you show up here a day ahead." icon />
        ) : (
          <div className="space-y-4">
            {SECTIONS.map(({ key, label, tone }) =>
              feed.reminders[key].length === 0 ? null : (
                <section key={key} aria-label={label}>
                  <h3 className={`px-2 pb-1 text-xs font-semibold uppercase tracking-wide ${tone}`}>
                    {label} · {feed.reminders[key].length}
                  </h3>
                  <ul className="space-y-0.5">
                    {feed.reminders[key].map((r) => (
                      <li key={r.taskId}>
                        <button type="button" onClick={() => onOpenReminder(r)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted/60">
                          <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${key === "overdue" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
                            <CalendarClock className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{r.title}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {r.groupName} · <span className={key === "overdue" ? "text-destructive" : undefined}>{reminderWhen(r, key)}</span>
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ),
            )}
          </div>
        )}
      </div>

      <div className="border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <Button type="button" variant="ghost" size="sm" className="w-full justify-center text-muted-foreground" onClick={onSettings}>
          <Settings2 /> Notification settings
        </Button>
      </div>
    </div>
  );
}

function Empty({ title, text, icon }: { title: string; text: string; icon?: boolean }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && (
        <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <CircleCheck className="size-6" aria-hidden="true" />
        </span>
      )}
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>
    </div>
  );
}