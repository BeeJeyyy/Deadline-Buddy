import Link from "next/link";
import { Check, Send } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DueBadge } from "@/components/shared/due-badge";
import { cn } from "@/lib/utils";
import type { TaskSubmission } from "@/lib/reviews";
import type { Group, Task } from "@/types";

interface TaskRowProps {
  task: Task;
  group?: Group;
  now: Date;
  onToggle: (taskId: string) => void;
  submission?: TaskSubmission;
  onSubmitForReview: (task: Task) => void;
}

export function TaskRow({ task, group, now, onToggle, submission, onSubmitForReview }: TaskRowProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Checkbox
        checked={task.completed}
        onCheckedChange={() => onToggle(task.id)}
        aria-label={`Mark “${task.title}” as ${task.completed ? "not done" : "done"}`}
        className="size-5 rounded-full"
      />

      <div className="min-w-0 flex-1 leading-tight">
        <p className={cn("truncate font-medium", task.completed && "text-muted-foreground line-through")}>
          {task.title}
        </p>
        {group && (
          <Link
            href={`/dashboard/groups/${group.id}`}
            className="truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            {group.name}
          </Link>
        )}
        {submission?.status === "pending" && (
          <p className="truncate text-xs text-muted-foreground">Sent to your admin · waiting for review</p>
        )}
        {submission?.status === "changes_requested" && (
          <p className="truncate text-xs font-medium text-destructive">
            Changes requested{submission.adminComment ? `: ${submission.adminComment}` : ""}
          </p>
        )}
      </div>

      {task.priority === "high" && !task.completed && (
        <Badge variant="outline" className="rounded-full">
          High
        </Badge>
      )}
      <DueBadge task={task} now={now} />

      {submission?.status === "approved" ? (
        <Badge variant="outline" className="shrink-0 gap-1 rounded-full">
          <Check className="size-3" /> Approved
        </Badge>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onSubmitForReview(task)}
          aria-label={`Send “${task.title}” to your admin for checking`}
          title="Tell your group admin this is ready to check"
          className="h-8 shrink-0 rounded-full px-2.5 text-xs sm:px-3"
        >
          <Send className="size-3.5" />
          <span className="hidden sm:inline">
            {submission?.status === "pending" ? "Share again" : submission ? "Send again" : "Tapos na"}
          </span>
        </Button>
      )}
    </div>
  );
}