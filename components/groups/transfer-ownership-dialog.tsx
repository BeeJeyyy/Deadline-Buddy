"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { transferOwnership } from "@/app/dashboard/groups/group-settings-actions";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { User } from "@/types";

interface TransferOwnershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  candidates: User[];
}

export function TransferOwnershipDialog({ open, onOpenChange, groupId, candidates }: TransferOwnershipDialogProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selected = candidates.find((c) => c.id === selectedId) ?? null;

  const close = () => {
    if (isPending) return;
    onOpenChange(false);
    setSelectedId(null);
    setConfirming(false);
    setError(null);
  };

  const submit = () => {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await transferOwnership(groupId, selected.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(`${selected.name} is now the group owner`);
      onOpenChange(false);
      setSelectedId(null);
      setConfirming(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent showCloseButton={false} className="rounded-2xl sm:max-w-md">
        {confirming && selected ? (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Make {selected.name} the owner?</DialogTitle>
              <DialogDescription>
                You will stay in the group as a normal member. You will no longer be able to add or edit tasks for others,
                review &ldquo;Tapos na&rdquo; requests, reset the invite link, remove members or delete the group. Any
                requests still waiting will go to {selected.name}. Only {selected.name} can give ownership back.
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter className="gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setConfirming(false)} disabled={isPending}>
                Back
              </Button>
              <Button type="button" variant="destructive" onClick={submit} disabled={isPending}>
                {isPending ? "Transferring…" : "Transfer ownership"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Transfer ownership</DialogTitle>
              <DialogDescription>Choose who takes over this group.</DialogDescription>
            </DialogHeader>

            {candidates.length === 0 ? (
              <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
                There is nobody else in this group yet. Invite a groupmate first.
              </p>
            ) : (
              <div role="radiogroup" aria-label="New owner" className="max-h-72 space-y-2 overflow-y-auto">
                {candidates.map((member) => {
                  const active = member.id === selectedId;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedId(member.id)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        active ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                      }`}
                    >
                      <UserAvatar user={member} className="size-10" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{member.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{member.email}</span>
                      </span>
                      {active && <Check className="size-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            <DialogFooter className="gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="button" disabled={!selected} onClick={() => setConfirming(true)}>
                Continue
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}