import { useMemo } from "react";

import { cn } from "@/lib/utils";
import { TASK_STATUSES, groupByStatus } from "@/lib/group";
import type { Task, TaskStatus, User } from "@/types";
import { BoardColumn } from "./board-column";

interface BoardViewProps {
  tasks: Task[];
  membersById: Map<string, User>;
  now: Date;
  showCompleted: boolean;
  onAdd: (status: TaskStatus) => void;
  onMove: (taskId: string, status: TaskStatus) => void;
  canAdd: boolean;
  canMoveTask: (task: Task) => boolean;
  canEdit: boolean;
  onEdit: (task: Task) => void;
  onOpen: (task: Task) => void;
}

export function BoardView({
  tasks,
  membersById,
  now,
  showCompleted,
  onAdd,
  onMove,
  canAdd,
  canMoveTask,
  canEdit,
  onEdit,
  onOpen,
}: BoardViewProps) {
  const columns = useMemo(() => groupByStatus(tasks), [tasks]);
  const statuses = showCompleted ? TASK_STATUSES : TASK_STATUSES.filter((s) => s.value !== "done");

  return (
    <div
      role="tabpanel"
      className={cn("grid items-start gap-4", showCompleted ? "md:grid-cols-3" : "md:grid-cols-2")}
    >
      {statuses.map(({ value, label }) => (
        <BoardColumn
          key={value}
          status={value}
          label={label}
          tasks={columns[value]}
          membersById={membersById}
          now={now}
          onAdd={onAdd}
          onMove={onMove}
          canAdd={canAdd}
          canMoveTask={canMoveTask}
          canEdit={canEdit}
          onEdit={onEdit}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}