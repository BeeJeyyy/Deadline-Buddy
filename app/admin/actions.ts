"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };


export async function updateFeedback(id: string, status: string, note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_feedback", { p_id: id, p_status: status, p_note: note });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteFeedback(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_feedback", { p_id: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function resendThankYou(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resend_ack", { p_id: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}