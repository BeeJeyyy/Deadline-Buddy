"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { getNotificationFeed, markNotificationsRead } from "@/app/dashboard/notification-actions";
import { EMPTY_FEED, badgeCount, reminderCount, type NotificationFeed } from "@/lib/notifications";
import { NotificationSheet } from "./notification-sheet";

export type NotificationTab = "updates" | "due";

interface NotificationsContextValue {
  feed: NotificationFeed;
  badge: number;
  open: boolean;
  tab: NotificationTab;
  setTab: (tab: NotificationTab) => void;
  openSheet: () => void;
  closeSheet: () => void;
  markRead: (ids: string[]) => void;
  markAllRead: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error("useNotifications must be used inside <NotificationsProvider>.");
  return value;
}

export function useOptionalNotifications() {
  return useContext(NotificationsContext);
}

const REFRESH_EVERY_MS = 60_000;

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [feed, setFeed] = useState<NotificationFeed>(EMPTY_FEED);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationTab>("updates");
  const busy = useRef(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const result = await getNotificationFeed();
      if (alive.current && result.ok) setFeed(result.feed);
    } catch {
  
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = setInterval(refreshIfVisible, REFRESH_EVERY_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      alive.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [refresh]);

  const markRead = useCallback(
    (ids: string[]) => {
      setFeed((prev) => {
        const newlyRead = prev.items.filter((item) => ids.includes(item.id) && !item.read).length;
        return { ...prev, unread: Math.max(0, prev.unread - newlyRead), items: prev.items.map((item) => (ids.includes(item.id) ? { ...item, read: true } : item)) };
      });
      markNotificationsRead(ids)
        .then((result) => {
          if (!result.ok) void refresh();
        })
        .catch(() => void refresh());
    },
    [refresh],
  );

  const markAllRead = useCallback(() => {
    setFeed((prev) => ({ ...prev, unread: 0, items: prev.items.map((item) => ({ ...item, read: true })) }));
    markNotificationsRead()
      .then((result) => {
        if (!result.ok) void refresh();
      })
      .catch(() => void refresh());
  }, [refresh]);

  const openSheet = useCallback(() => {
    setTab(feed.unread > 0 ? "updates" : reminderCount(feed) > 0 ? "due" : "updates");
    setOpen(true);
    void refresh();
  }, [feed, refresh]);

  const value = useMemo<NotificationsContextValue>(
    () => ({ feed, badge: badgeCount(feed), open, tab, setTab, openSheet, closeSheet: () => setOpen(false), markRead, markAllRead }),
    [feed, open, tab, openSheet, markRead, markAllRead],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <NotificationSheet />
    </NotificationsContext.Provider>
  );
}