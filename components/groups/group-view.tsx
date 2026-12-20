"use client";

import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGroupTasks } from "@/hooks/use-group-tasks";
import { useNow } from "@/hooks/use-now";
import { EMPTY_FILTERS, countActiveFilters, filterTasks, type TaskFilters } from "@/lib/group-filters";
import { getProgress } from "@/lib/group";
import type { GroupInfo, Task, TaskStatus, User } from "@/types";
import { BoardView } from "./board-view";
import { EditTaskDialog } from "./edit-task-dialog";
import { GroupFilters } from "./group-filters";
import { GroupHeader } from "./group-header";
import { InviteDialog } from "./invite-dialog";
import { ListView } from "./list-view";
import { NewTaskDialog } from "./new-task-dialog";
import { ProgressSummary } from "./progress-summary";
import { TaskDetailsSheet } from "./task-details-sheet";
import { TeamView } from "./team-view";
import { ViewSwitcher, type GroupViewKey } from "./view-switcher";

interface GroupViewProps {
  group: GroupInfo;
  members: User[];
  initialTasks: Task[];
  currentUserId: string;
  showCompleted: boolean;
  nowIso: string;
  memberFilterId?: string | null;
  initialView?: GroupViewKey;
  /** Opens this task's details right away (from a notification). */
  initialTaskId?: string | null;
}

export function GroupView({
  group,
  members,
  initialTasks,
  currentUserId,
  showCompleted,
  nowIso,
  memberFilterId = null,
  initialView,
  initialTaskId = null,
}: GroupViewProps) {
  const now = useNow(nowIso);
  const { tasks, setStatus, applyEdit, addTask, unassignMember, removeTask } = useGroupTasks(initialTasks);
  const isAdmin = currentUserId === group.ownerId;
  const canEdit = isAdmin;
  const canAdd = isAdmin || Boolean(group.membersCanAddTasks);
  const canMoveTask = (task: Task) => isAdmin || task.assigneeId === currentUserId;

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(initialTaskId);
  const openTask = tasks.find((t) => t.id === openTaskId) ?? null;
  const [view, setView] = useState<GroupViewKey>(initialView ?? "board");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newTask, setNewTask] = useState<{ open: boolean; status: TaskStatus }>({
    open: false,
    status: "todo",
  });

  const membersById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const [filters, setFilters] = useState<TaskFilters>(() => ({
    ...EMPTY_FILTERS,
    assignee: memberFilterId && members.some((m) => m.id === memberFilterId) ? memberFilterId : "all",
  }));
  const visibleTasks = useMemo(
    () => filterTasks(tasks, filters, { now, currentUserId, membersById }),
    [tasks, filters, now, currentUserId, membersById],
  );
  const filtering = countActiveFilters(filters) > 0;
  const showDone = showCompleted || filters.assignee !== "all" || filters.status !== "all";
  const progress = useMemo(() => getProgress(tasks), [tasks]);

  const openNewTask = (status: TaskStatus = "todo") => setNewTask({ open: true, status });

  return (
    <>
      <GroupHeader
        groupId={group.id}
        name={group.name}
        canAdd={canAdd}
        onInvite={() => setInviteOpen(true)}
        onNewTask={() => openNewTask()}
      />

      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:p-6 lg:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ViewSwitcher value={view} onChange={setView} />
          <ProgressSummary {...progress} />
        </div>

        {view !== "team" && tasks.length > 0 && (
          <GroupFilters
            filters={filters}
            onChange={setFilters}
            members={members}
            currentUserId={currentUserId}
            total={tasks.length}
            shown={visibleTasks.length}
          />
        )}

        {view !== "team" && filtering && tasks.length > 0 && visibleTasks.length === 0 && (
          <div role="status" className="space-y-3 rounded-2xl border border-dashed py-12 text-center">
            <SearchX className="mx-auto size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No tasks match your search and filters.</p>
            <Button variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>
              Clear filters
            </Button>
          </div>
        )}

        {view === "board" && !(filtering && visibleTasks.length === 0 && tasks.length > 0) && (
          <BoardView
            tasks={visibleTasks}
            membersById={membersById}
            now={now}
            showCompleted={showDone}
            onAdd={openNewTask}
            onMove={setStatus}
            canAdd={canAdd}
            canMoveTask={canMoveTask}
            canEdit={canEdit}
            onEdit={setEditingTask}
            onOpen={(task) => setOpenTaskId(task.id)}
          />
        )}
        {view === "list" && !(filtering && visibleTasks.length === 0 && tasks.length > 0) && (
          <ListView
            tasks={visibleTasks}
            membersById={membersById}
            now={now}
            showCompleted={showDone}
            onSetStatus={setStatus}
            onNewTask={() => openNewTask()}
            canAdd={canAdd}
            canMoveTask={canMoveTask}
            canEdit={canEdit}
            onEdit={setEditingTask}
            onOpen={(task) => setOpenTaskId(task.id)}
          />
        )}
        {view === "team" && (
          <TeamView
            groupId={group.id}
            ownerId={group.ownerId}
            membersCanAddTasks={Boolean(group.membersCanAddTasks)}
            currentUserId={currentUserId}
            members={members}
            tasks={tasks}
            onInvite={() => setInviteOpen(true)}
            onMemberRemoved={unassignMember}
          />
        )}
      </div>

      <TaskDetailsSheet
        task={openTask}
        members={members}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
        canDelete={
          openTask !== null &&
          (isAdmin || (openTask.createdBy === currentUserId && openTask.assigneeId === currentUserId && !openTask.completed))
        }
        onClose={() => setOpenTaskId(null)}
        onChanged={applyEdit}
        onDeleted={(id) => {
          removeTask(id);
          setOpenTaskId(null);
        }}
      />
      <NewTaskDialog
        open={newTask.open}
        onOpenChange={(open) => setNewTask((prev) => ({ ...prev, open }))}
        groupId={group.id}
        status={newTask.status}
        members={members}
        currentUserId={currentUserId}
        assigneeLocked={!isAdmin}
        onCreated={addTask}
      />
      {canEdit && (
        <EditTaskDialog
          key={editingTask?.id ?? "none"}
          task={editingTask}
          members={members}
          currentUserId={currentUserId}
          onClose={() => setEditingTask(null)}
          onSaved={applyEdit}
        />
      )}
      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        groupId={group.id}
        inviteCode={group.inviteCode}
        isAdmin={isAdmin}
      />
    </>
  );
}