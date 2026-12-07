"use server";

import { revalidatePath } from "next/cache";

import { friendlyError } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export type SubmitResult = { ok: true; submissionId: string } | { ok: false; error: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

const refresh = () => revalidatePath("/dashboard", "layout");

async function getSupabase() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function submitForReview(taskId: string, note: string, workUrl: string): Promise<SubmitResult> {
  const { supabase, user } = await getSupabase();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { data, error } = await supabase.rpc("submit_for_review", {
    p_task_id: taskId,
    p_note: note,
    p_work_url: workUrl,
  });
  if (error || typeof data !== "string") {
    return { ok: false, error: friendlyError(error, "Couldn’t send it. Please try again.") };
  }

  refresh();
  return { ok: true, submissionId: data };
}

export async function reviewSubmission(
  submissionId: string,
  decision: "approve" | "changes",
  comment: string,
): Promise<ActionResult> {
  const { supabase, user } = await getSupabase();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { error } = await supabase.rpc("review_submission", {
    p_id: submissionId,
    p_decision: decision,
    p_comment: comment,
  });
  if (error) return { ok: false, error: friendlyError(error, "Couldn’t save your review. Please try again.") };

  refresh();
  revalidatePath(`/dashboard/review/${submissionId}`);
  return { ok: true };
}