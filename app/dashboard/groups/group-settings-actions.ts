"use server";

import { revalidatePath } from "next/cache";

import { friendlyError } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export type SettingsResult = { ok: true } | { ok: false; error: string };

async function call(fn: string, args: Record<string, unknown>, fallback: string): Promise<SettingsResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { error } = await supabase.rpc(fn, args);
  if (error) {
    console.error(`${fn} failed:`, error);
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: false, error: "This isn’t set up in the database yet. Run the 020_group_abilities.sql migration." };
    }
    return { ok: false, error: friendlyError(error, fallback) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function setMembersCanAddTasks(groupId: string, value: boolean) {
  return call("set_members_can_add_tasks", { p_group_id: groupId, p_value: value }, "Couldn’t save the setting. Try again.");
}

export async function transferOwnership(groupId: string, newOwnerId: string) {
  return call("transfer_group_ownership", { p_group_id: groupId, p_new_owner: newOwnerId }, "Couldn’t transfer ownership. Try again.");
}

export async function deleteTask(taskId: string) {
  return call("delete_task", { p_task_id: taskId }, "Couldn’t delete the task. Try again.");
}