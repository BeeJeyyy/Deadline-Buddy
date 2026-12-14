"use server";

import { friendlyError } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";
import type { TaskDetails } from "@/lib/task-details";

export type DetailsResult = { ok: true; details: TaskDetails } | { ok: false; error: string };

async function call(fn: string, args: Record<string, unknown>): Promise<DetailsResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    console.error(`${fn} failed:`, error);
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: false, error: "Task details aren’t set up in the database yet. Run the 019_task_details.sql migration." };
    }
    return { ok: false, error: friendlyError(error, "Something went wrong. Please try again.") };
  }
  return { ok: true, details: data as TaskDetails };
}

export async function getTaskDetails(taskId: string) {
  return call("get_task_details", { p_task_id: taskId });
}
export async function saveTaskDetails(taskId: string, description: string, dueTime: string) {
  return call("set_task_details", { p_task_id: taskId, p_description: description, p_due_time: dueTime });
}
export async function addChecklistItem(taskId: string, text: string) {
  return call("add_checklist_item", { p_task_id: taskId, p_text: text });
}
export async function toggleChecklistItem(itemId: string, done: boolean) {
  return call("toggle_checklist_item", { p_item_id: itemId, p_done: done });
}
export async function deleteChecklistItem(itemId: string) {
  return call("delete_checklist_item", { p_item_id: itemId });
}
export async function addTaskLink(taskId: string, title: string, url: string) {
  return call("add_task_link", { p_task_id: taskId, p_title: title, p_url: url });
}
export async function deleteTaskLink(linkId: string) {
  return call("delete_task_link", { p_link_id: linkId });
}
export async function addTaskComment(taskId: string, body: string) {
  return call("add_task_comment", { p_task_id: taskId, p_body: body });
}
export async function deleteTaskComment(commentId: string) {
  return call("delete_task_comment", { p_comment_id: commentId });
}