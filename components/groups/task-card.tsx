import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAdjacentStatus, getStatusLabel } from "@/lib/group";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus, User } from "@/types";
import { DueBadge } from "@/components/shared/due-badge";
import { MemberAvatar } from "./member-avatar";
import { TaskMeta } from "./task-meta";

interface TaskCardProps {
  task: Task;
  assignee?: User;
  now: Date;
  onMove: (status: TaskStatus) => void;
  canMove: boolean;
  canEdit: boolean;
  onEdit: () => void;
  onOpen: () => void;
}

export function TaskCard({ task, assignee, now, onMove, canMove, canEdit, onEdit, onOpen }: TaskCardProps) {
  const previous = getAdjacentStatus(task.status, -1);
  const next = getAdjacentStatus(task.status, 1);
  const done = task.status === "done";

  return (
    <Card className="group gap-2.5 rounded-xl px-3.5 py-3 shadow-none">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open details: ${task.title}`}
          className={cn(
            "min-w-0 flex-1 cursor-pointer wrap-break-words text-left text-sm font-medium leading-snug outline-none hover:underline focus-visible:underline",
            done && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </button>

        <div className="-mr-1.5 -mt-1 flex shrink-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
          {canEdit && (
            <Button variant="ghost" size="icon" className="size-6" aria-label="Edit task" onClick={onEdit}>
              <Pencil className="size-3.5" />
            </Button>
          )}
          {canMove && previous && (
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label={`Move to ${getStatusLabel(previous)}`}
              onClick={() => onMove(previous)}
            >
              <ChevronLeft className="size-4" />
            </Button>
          )}
          {canMove && next && (
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label={`Move to ${getStatusLabel(next)}`}
              onClick={() => onMove(next)}
            >
              <ChevronRight className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <DueBadge task={task} now={now} />
          {task.priority === "high" && !done && (
            <Badge variant="outline" className="rounded-full">
              High
            </Badge>
          )}
          <TaskMeta task={task} />
        </div>
        <MemberAvatar user={assignee} />
      </div>
    </Card>
  );
}