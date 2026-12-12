"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type LeaveResult = { ok: false; error: string };

const fail = (error: string): LeaveResult => ({ ok: false, error });

export async function leaveGroup(groupId: string): Promise<LeaveResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Please sign in again.");

  const { data: group } = await supabase.from("groups").select("created_by").eq("id", groupId).maybeSingle();
  if (!group) return fail("Group not found.");
  if (group.created_by === user.id) return fail("You own this group, so you can't leave it. Delete the group instead.");

  const { error: taskError } = await supabase
    .from("tasks")
    .update({ assignee_id: null })
    .eq("group_id", groupId)
    .eq("assignee_id", user.id);
  if (taskError) return fail("Couldn't leave the group. Please try again.");

  const { data, error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .select("user_id");
  if (error || !data?.length) return fail("Couldn't leave the group. Please try again.");

  revalidatePath("/dashboard", "layout"); 
  redirect("/dashboard");
}