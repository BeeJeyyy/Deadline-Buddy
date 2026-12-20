"use client";

import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useOptionalNotifications } from "./notifications-provider";

export function NotificationBell() {
  const notifications = useOptionalNotifications();
  if (!notifications) return null;
  const { badge, openSheet } = notifications;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative shrink-0 max-sm:size-10"
      aria-label={badge > 0 ? `Notifications, ${badge} need your attention` : "Notifications"}
      onClick={openSheet}
    >
      <Bell />
      {badge > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-background"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Button>
  );
}