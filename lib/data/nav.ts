import "server-only";

import { cache } from "react";

import { getDashboardData } from "@/lib/data/dashboard";
import { createClient } from "@/lib/supabase/server";

export const getNavData = cache(async () => {
  const { user, tasks } = await getDashboardData();
  const supabase = await createClient();

  const [owned, pending] = await Promise.all([
    supabase.from("groups").select("id", { count: "exact", head: true }).eq("created_by", user.id),
    supabase.rpc("pending_review_count"),
  ]);

  return {
    myTaskCount: tasks.filter((t) => t.assigneeId === user.id && !t.completed).length,
    isGroupOwner: (owned.count ?? 0) > 0,
    reviewCount: typeof pending.data === "number" ? pending.data : 0,
  };
});