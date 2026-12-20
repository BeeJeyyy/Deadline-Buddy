"use server";

import { friendlyError } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";
import type { NotificationFeed } from "@/lib/notifications";

export type FeedResult = { ok: true; feed: NotificationFeed } | { ok: false; error: string };
export type MarkResult = { ok: true } | { ok: false; error: string };

export async function getNotificationFeed(): Promise<FeedResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { data, error } = await supabase.rpc("my_notification_feed", { p_limit: 30 });
  if (error) {
    if (error.code !== "PGRST202" && error.code !== "42883") console.error("my_notification_feed failed:", error);
    return { ok: false, error: friendlyError(error, "Couldn’t load your notifications.") };
  }
  return { ok: true, feed: data as NotificationFeed };
}

export async function markNotificationsRead(ids?: string[]): Promise<MarkResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { error } = await supabase.rpc("mark_notifications_read", { p_ids: ids && ids.length > 0 ? ids : null });
  if (error) {
    console.error("mark_notifications_read failed:", error);
    return { ok: false, error: friendlyError(error, "Couldn’t update your notifications.") };
  }
  return { ok: true };
}