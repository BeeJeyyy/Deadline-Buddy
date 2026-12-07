"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ExternalLink, ListChecks, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";

import { reviewSubmission } from "@/app/dashboard/review/actions";
import { LocalTime } from "@/components/shared/local-time";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STATUS_LABEL, type SubmissionStatus } from "@/lib/reviews";

export interface ReviewDetails {
  id: string;
  status: SubmissionStatus;
  note: string | null;
  workUrl: string | null;
  adminComment: string | null;
  createdAt: string;
  taskTitle: string;
  dueDate: string | null;
  groupId: string;
  groupName: string;
  authorId: string;
  author: { name: string; initials: string; avatarUrl: string | null };
}

export function ReviewPanel({ details }: { details: ReviewDetails }) {
  const [status, setStatus] = useState(details.status);
  const [comment, setComment] = useState(details.adminComment ?? "");
  const [askingChanges, setAskingChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const reviewed = status !== "pending";

  const decide = (decision: "approve" | "changes") => {
    setError(null);
    startTransition(async () => {
      const result = await reviewSubmission(details.id, decision, comment);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStatus(decision === "approve" ? "approved" : "changes_requested");
      setAskingChanges(false);
      toast.success(decision === "approve" ? "Approved. The task is marked done." : "Sent back with your comment.");
    });
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-5 sm:p-6 lg:p-7">
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/dashboard/review" />} className="-ml-2">
        <ArrowLeft /> All reviews
      </Button>

      <section className="space-y-5 rounded-2xl border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <UserAvatar user={details.author} className="size-11" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{details.author.name}</p>
            <p className="text-sm text-muted-foreground">
              Sent this <LocalTime iso={details.createdAt} withTime /> · {details.groupName}
            </p>
          </div>
          <Badge variant={status === "pending" ? "default" : "outline"} className="shrink-0 rounded-full">
            {STATUS_LABEL[status]}
          </Badge>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Task</p>
          <p className="text-lg font-semibold leading-snug">{details.taskTitle}</p>
          {details.dueDate && (
            <p className="text-sm text-muted-foreground">
              Due <LocalTime iso={`${details.dueDate}T12:00:00`} />
            </p>
          )}
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Their note</p>
          <p className="whitespace-pre-wrap break-words text-sm">{details.note ?? "No note."}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/dashboard/groups/${details.groupId}?member=${details.authorId}&view=board`} />}
            className="h-11 rounded-xl"
          >
            <ListChecks /> See {details.author.name.split(" ")[0]}&apos;s tasks
          </Button>
          {details.workUrl && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={details.workUrl} target="_blank" rel="noopener noreferrer" />}
              className="h-11 rounded-xl"
            >
              <ExternalLink /> Open their work
            </Button>
          )}
        </div>
      </section>

      {reviewed ? (
        <section className="space-y-2 rounded-2xl border bg-muted/40 p-5 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            {status === "approved" ? <Check className="size-4" /> : <MessageSquareWarning className="size-4" />}
            {status === "approved" ? "You approved this. The task is done." : "You asked for changes."}
          </p>
          {comment && <p className="text-muted-foreground">“{comment}”</p>}
          <Button variant="outline" nativeButton={false} render={<Link href={`/dashboard/groups/${details.groupId}`} />}>
            Open the group
          </Button>
        </section>
      ) : (
        <section className="space-y-4 rounded-2xl border p-5 sm:p-6">
          {askingChanges ? (
            <div className="space-y-2">
              <label htmlFor="review-comment" className="text-sm font-medium">
                What should they change?
              </label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={500}
                rows={3}
                autoFocus
                disabled={isPending}
                placeholder="e.g. Pakidagdag ng sources at ayusin ang format."
                className="w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Approving marks the task done and credits {details.author.name.split(" ")[0]}.
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            {askingChanges ? (
              <>
                <Button variant="outline" onClick={() => setAskingChanges(false)} disabled={isPending} className="h-11 rounded-xl sm:flex-1">
                  Back
                </Button>
                <Button onClick={() => decide("changes")} disabled={isPending || !comment.trim()} className="h-11 rounded-xl sm:flex-1">
                  {isPending ? "Sending…" : "Send back"}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setAskingChanges(true)} disabled={isPending} className="h-11 rounded-xl sm:flex-1">
                  Ask for changes
                </Button>
                <Button onClick={() => decide("approve")} disabled={isPending} className="h-11 rounded-xl sm:flex-1">
                  <Check /> {isPending ? "Approving…" : "Approve"}
                </Button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}