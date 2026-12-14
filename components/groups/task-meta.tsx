import { Clock, Link2, ListChecks, MessageSquare } from "lucide-react";

import { formatDueTime } from "@/lib/task-details";
import type { Task } from "@/types";

export function TaskMeta({ task }: { task: Task }) {
  const checklist = task.checklistTotal ?? 0;
  const comments = task.commentCount ?? 0;
  const links = task.linkCount ?? 0;
  if (!task.dueTime && checklist === 0 && comments === 0 && links === 0) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
      {task.dueTime && (
        <span className="inline-flex items-center gap-1" title="Deadline time">
          <Clock className="size-3" aria-hidden="true" />
          {formatDueTime(task.dueTime)}
        </span>
      )}
      {checklist > 0 && (
        <span className="inline-flex items-center gap-1" title="Checklist">
          <ListChecks className="size-3" aria-hidden="true" />
          {task.checklistDone ?? 0}/{checklist}
        </span>
      )}
      {comments > 0 && (
        <span className="inline-flex items-center gap-1" title="Comments">
          <MessageSquare className="size-3" aria-hidden="true" />
          {comments}
        </span>
      )}
      {links > 0 && (
        <span className="inline-flex items-center gap-1" title="Links">
          <Link2 className="size-3" aria-hidden="true" />
          {links}
        </span>
      )}
    </span>
  );
}