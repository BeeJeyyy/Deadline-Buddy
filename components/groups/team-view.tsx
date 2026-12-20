"use client";

import { useMemo, useState, useTransition } from "react";
import { Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";

import { deleteGroup, removeMember } from "@/app/dashboard/groups/actions";
import { leaveGroup } from "@/app/dashboard/groups/leave-actions";
import { setMembersCanAddTasks } from "@/app/dashboard/groups/group-settings-actions";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getMemberProgress } from "@/lib/group";
import type { Task, User } from "@/types";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MemberCard } from "./member-card";
import { RemindDialog } from "@/components/reviews/remind-dialog";
import { SettingRow } from "@/components/settings/setting-row";
import { TransferOwnershipDialog } from "./transfer-ownership-dialog";

interface TeamViewProps {
  groupId: string;
  ownerId: string;
  currentUserId: string;
  /** The group owner's setting: members may add tasks for themselves. */
  membersCanAddTasks: boolean;
  members: User[];
  tasks: Task[];
  onInvite: () => void;
  onMemberRemoved: (userId: string) => void;
}

export function TeamView({
  groupId,
  ownerId,
  currentUserId,
  membersCanAddTasks,
  members,
  tasks,
  onInvite,
  onMemberRemoved,
}: TeamViewProps) {
  const [memberToRemove, setMemberToRemove] = useState<User | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [remindMember, setRemindMember] = useState<User | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [allowMembers, setAllowMembers] = useState(membersCanAddTasks);
  const [isPending, startTransition] = useTransition();

  const isOwner = currentUserId === ownerId;

  const sortedMembers = useMemo(
    () =>
      [...members].sort((a, b) =>
        a.id === currentUserId ? -1 : b.id === currentUserId ? 1 : a.name.localeCompare(b.name),
      ),
    [members, currentUserId],
  );

  const toggleAllowMembers = (next: boolean) => {
    setAllowMembers(next);
    startTransition(async () => {
      const result = await setMembersCanAddTasks(groupId, next);
      if (!result.ok) {
        setAllowMembers(!next);
        toast.error(result.error);
        return;
      }
      toast.success(next ? "Members can now add their own tasks" : "Only you can add tasks now");
    });
  };

  const confirmRemove = () => {
    if (!memberToRemove) return;
    const member = memberToRemove;

    startTransition(async () => {
      const result = await removeMember(groupId, member.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onMemberRemoved(member.id);
      toast.success(`${member.name} was removed`);
      setMemberToRemove(null);
    });
  };

  const confirmLeave = () => {
    startTransition(async () => {
      const result = await leaveGroup(groupId);
      if (!result.ok) {
        toast.error(result.error);
        setLeaveOpen(false);
      }
    });
  };

  const confirmDelete = () => {
    startTransition(async () => {
      const result = await deleteGroup(groupId);
      if (!result.ok) toast.error(result.error);
    });
  };

  return (
    <div role="tabpanel" className="space-y-6">
      <section aria-labelledby="members-heading" className="space-y-3">
        <h2 id="members-heading" className="text-sm font-semibold text-muted-foreground">
          {members.length} {members.length === 1 ? "member" : "members"}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sortedMembers.map((member) => {
            const openTasks = tasks.filter((t) => t.assigneeId === member.id && !t.completed);
            const canRemind = isOwner && member.id !== currentUserId && openTasks.length > 0;

            return (
              <div key={member.id} className="flex flex-col gap-2">
                <MemberCard
                  member={member}
                  progress={getMemberProgress(tasks, member.id)}
                  isYou={member.id === currentUserId}
                  isOwner={member.id === ownerId}
                  onRemove={isOwner && member.id !== currentUserId ? () => setMemberToRemove(member) : undefined}
                />
                {canRemind && (
                  <Button variant="outline" className="h-10 rounded-xl" onClick={() => setRemindMember(member)}>
                    <Megaphone /> Remind {member.name.split(" ")[0]} · {openTasks.length} open
                  </Button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onInvite}
            className="flex min-h-[84px] items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-left font-semibold transition-colors hover:bg-muted/50 sm:justify-start sm:gap-3"
          >
            <Plus className="size-5" /> Invite a groupmate
          </button>
        </div>
      </section>

      {isOwner && (
        <section aria-labelledby="settings-heading" className="space-y-1 rounded-xl border p-4">
          <h2 id="settings-heading" className="pb-1 font-semibold">
            Group settings
          </h2>
          <div className="divide-y">
            <SettingRow
              title="Members can add their own tasks"
              description="Each member can add tasks for themselves (up to 30). You still decide who gets everything else."
            >
              <Switch checked={allowMembers} onCheckedChange={toggleAllowMembers} disabled={isPending} aria-label="Members can add their own tasks" />
            </SettingRow>
            <SettingRow
              stackOnMobile
              title="Transfer ownership"
              description="Hand this group to another member. You stay in the group as a normal member."
            >
              <Button variant="outline" onClick={() => setTransferOpen(true)} className="w-full sm:w-auto">
                Transfer
              </Button>
            </SettingRow>
          </div>
        </section>
      )}

      {isOwner && (
        <section
          aria-labelledby="danger-heading"
          className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <div className="min-w-0 space-y-0.5">
            <h2 id="danger-heading" className="font-semibold">
              Delete this group
            </h2>
            <p className="text-sm text-muted-foreground">
              Permanently deletes the group and all of its tasks for everyone.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto sm:shrink-0"
            onClick={() => setDeleteOpen(true)}
          >
            Delete group
          </Button>
        </section>
      )}

      {!isOwner && (
        <section
          aria-labelledby="leave-heading"
          className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <div className="min-w-0 space-y-0.5">
            <h2 id="leave-heading" className="font-semibold">
              Leave this group
            </h2>
            <p className="text-sm text-muted-foreground">
              You&apos;ll lose access to this group, and the tasks assigned to you become unassigned.
            </p>
          </div>
          <Button variant="outline" className="w-full sm:w-auto sm:shrink-0" onClick={() => setLeaveOpen(true)}>
            Leave group
          </Button>
        </section>
      )}

      <TransferOwnershipDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        groupId={groupId}
        candidates={members.filter((m) => m.id !== currentUserId)}
      />

      <RemindDialog
        key={remindMember?.id ?? "none"}
        member={remindMember}
        tasks={remindMember ? tasks.filter((t) => t.assigneeId === remindMember.id && !t.completed) : []}
        groupId={groupId}
        onClose={() => setRemindMember(null)}
      />

      <ConfirmDialog
        open={memberToRemove !== null}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title={`Remove ${memberToRemove?.name ?? "member"}?`}
        description="They'll lose access to this group. Their tasks will become unassigned."
        confirmLabel="Remove"
        pending={isPending}
        onConfirm={confirmRemove}
      />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave this group?"
        description="You'll lose access to it. Your tasks here become unassigned, and a group leader can invite you back with the link."
        confirmLabel="Leave group"
        pending={isPending}
        onConfirm={confirmLeave}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this group?"
        description="All tasks in this group will be permanently deleted for everyone. This can't be undone."
        confirmLabel="Delete group"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}