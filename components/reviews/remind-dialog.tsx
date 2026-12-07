"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Task, User } from "@/types";
import { ShareMessage } from "./share-messages";

interface RemindDialogProps {
  member: User | null;
  tasks: Task[];
  groupId: string;
  onClose: () => void;
}

const MAX_LISTED = 5;
const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const pad = (n: number) => String(n).padStart(2, "0");
const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

function describe(task: Task, today: string) {
  if (!task.dueDate) return `• ${task.title}`;
  const date = dayFormat.format(new Date(`${task.dueDate}T00:00:00`));
  return `• ${task.title} (${task.dueDate < today ? `overdue since ${date}` : `due ${date}`})`;
}

export function RemindDialog({ member, tasks, groupId, onClose }: RemindDialogProps) {
  if (!member) return null;

  const first = member.name.split(" ")[0];
  const today = todayKey();
  const listed = [...tasks]
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))
    .slice(0, MAX_LISTED)
    .map((task) => describe(task, today));
  const more = tasks.length - listed.length;

  const link = `${window.location.origin}/dashboard/groups/${groupId}`;
  const message = [
    `Hi ${first}, reminder lang! May ${tasks.length} ka pang task na hindi pa tapos:`,
    ...listed,
    ...(more > 0 ? [`…at ${more} pa`] : []),
    `Check mo dito: ${link}`,
    "Salamat!",
  ].join("\n");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Remind {first}</DialogTitle>
          <DialogDescription>
            Send this in your group chat. Edit it first if you like. Everyone in the chat will see it.
          </DialogDescription>
        </DialogHeader>
        <ShareMessage initialText={message} label="Reminder message" />
      </DialogContent>
    </Dialog>
  );
}