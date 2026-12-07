import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

import { ReviewPanel, type ReviewDetails } from "@/components/reviews/review-panel";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDashboardData } from "@/lib/data/dashboard";
import { STATUS_LABEL, one, type SubmissionStatus } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Task update", robots: { index: false, follow: false } };

interface Row {
  id: string;
  status: SubmissionStatus;
  note: string | null;
  work_url: string | null;
  admin_comment: string | null;
  created_at: string;
  author_id: string;
  group: { id: string; name: string; created_by: string } | { id: string; name: string; created_by: string }[] | null;
  task: { title: string; due_date: string | null } | { title: string; due_date: string | null }[] | null;
  author: { full_name: string | null; email: string; avatar_url: string | null } | { full_name: string | null; email: string; avatar_url: string | null }[] | null;
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]!.toUpperCase()).join("") || "?";

export default async function ReviewPage({ params }: { params: Promise<{ submissionId: string }> }) {
  const { submissionId } = await params;
  const { user } = await getDashboardData();

  const supabase = await createClient();
  const { data } = await supabase
    .from("task_submissions")
    .select(
      "id, status, note, work_url, admin_comment, created_at, author_id, group:groups(id, name, created_by), task:tasks(title, due_date), author:profiles(full_name, email, avatar_url)",
    )
    .eq("id", submissionId)
    .maybeSingle();

  const row = data as Row | null;
  const group = one(row?.group);
  const task = one(row?.task);
  const author = one(row?.author);
  if (!row || !group || !task) return <NoAccess />;

  const authorName = author?.full_name?.trim() || author?.email.split("@")[0] || "A member";
  const details: ReviewDetails = {
    id: row.id,
    status: row.status,
    note: row.note,
    workUrl: row.work_url,
    adminComment: row.admin_comment,
    createdAt: row.created_at,
    taskTitle: task.title,
    dueDate: task.due_date,
    groupId: group.id,
    groupName: group.name,
    authorId: row.author_id,
    author: { name: authorName, initials: initialsOf(authorName), avatarUrl: author?.avatar_url ?? null },
  };

  const isAdmin = group.created_by === user.id;
  if (isAdmin) {
    return (
      <>
        <PageHeader title="Review" />
        <ReviewPanel details={details} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Your request" />
      <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-5 sm:p-6 lg:p-7">
        <section className="space-y-4 rounded-2xl border p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sent to your admin</p>
              <p className="text-lg font-semibold leading-snug">{task.title}</p>
              <p className="text-sm text-muted-foreground">{group.name}</p>
            </div>
            <Badge variant="outline" className="shrink-0 rounded-full">
              {STATUS_LABEL[row.status]}
            </Badge>
          </div>
          {row.admin_comment && (
            <p className="rounded-xl border bg-muted/40 p-3 text-sm">
              <span className="font-semibold">Admin: </span>
              {row.admin_comment}
            </p>
          )}
          <Button variant="outline" nativeButton={false} render={<Link href="/dashboard/tasks" />}>
            <ArrowLeft /> Back to my tasks
          </Button>
        </section>
      </div>
    </>
  );
}

function NoAccess() {
  return (
    <>
      <PageHeader title="Task update" />
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <Lock className="size-5" />
        </div>
        <h2 className="text-xl font-bold">Only the group admin can view this</h2>
        <p className="text-sm text-muted-foreground">
          This link was shared for the admin of a group. If you&apos;re the admin, make sure you&apos;re signed in with the
          same Google account you use for the group.
        </p>
        <Button nativeButton={false} render={<Link href="/dashboard" />}>
          Back to dashboard
        </Button>
      </div>
    </>
  );
}