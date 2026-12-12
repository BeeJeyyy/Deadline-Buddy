import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type {
  AdminFeedback,
  AdminGroup,
  AdminOverview,
  AdminUser,
  FeedbackCategory,
  FeedbackStatus,
} from "@/types/admin";


export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/admin-login");

  const { data, error } = await supabase.rpc("is_site_admin");
  if (error) redirect("/admin-login?error=check");
  if (data !== true) redirect("/admin-login?denied=1");
  return auth.user;
});

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(`${name} failed: ${error.message}`);
  return data as unknown as T;
}

export async function getAdminOverview() {
  await requireAdmin();
  return rpc<AdminOverview>("admin_overview");
}

export async function getAdminFeedback(opts: {
  status: FeedbackStatus | null;
  category: FeedbackCategory | null;
  limit: number;
  offset: number;
}) {
  await requireAdmin();
  return rpc<{ total: number; items: AdminFeedback[] }>("admin_list_feedback", {
    p_status: opts.status,
    p_category: opts.category,
    p_limit: opts.limit,
    p_offset: opts.offset,
  });
}

export async function getNewFeedbackCount() {
  const { total } = await getAdminFeedback({ status: "new", category: null, limit: 1, offset: 0 });
  return total;
}

export async function getFeedbackCounts() {
  const count = (status: FeedbackStatus) =>
    getAdminFeedback({ status, category: null, limit: 1, offset: 0 }).then((r) => r.total);
  const [newCount, inProgress, done] = await Promise.all([count("new"), count("in_progress"), count("done")]);
  return { new: newCount, in_progress: inProgress, done, all: newCount + inProgress + done };
}

export async function getAdminUsers(opts: { search: string | null; limit: number; offset: number }) {
  await requireAdmin();
  return rpc<{ total: number; users: AdminUser[] }>("admin_list_users", {
    p_search: opts.search,
    p_limit: opts.limit,
    p_offset: opts.offset,
  });
}

export async function getAdminGroups(opts: { limit: number; offset: number }) {
  await requireAdmin();
  return rpc<{ total: number; groups: AdminGroup[] }>("admin_list_groups", {
    p_limit: opts.limit,
    p_offset: opts.offset,
  });
}