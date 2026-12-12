"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { NativeSelect } from "@/components/shared/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EMPTY_FILTERS, countActiveFilters, type TaskFilters } from "@/lib/group-filters";
import type { User } from "@/types";

interface GroupFiltersProps {
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
  members: User[];
  currentUserId: string;
  total: number;
  shown: number;
}

export function GroupFilters({ filters, onChange, members, currentUserId, total, shown }: GroupFiltersProps) {
  const [open, setOpen] = useState(false);
  const active = countActiveFilters(filters);
  const set = (changes: Partial<TaskFilters>) => onChange({ ...filters, ...changes });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Search tasks or people"
            aria-label="Search tasks"
            className="h-11 rounded-xl pl-9"
          />
        </div>
        <Button
          variant="outline"
          className="h-11 rounded-xl sm:hidden"
          aria-expanded={open}
          aria-controls="group-filter-fields"
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal /> Filters{active > 0 ? ` (${active})` : ""}
        </Button>
      </div>

      <div id="group-filter-fields" className={`grid gap-2 sm:grid-cols-2 lg:grid-cols-4 ${open ? "" : "max-sm:hidden"}`}>
        <NativeSelect aria-label="Assignee" value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
          <option value="all">All assignees</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
          {members
            .filter((member) => member.id !== currentUserId)
            .map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Priority"
          value={filters.priority}
          onChange={(e) => set({ priority: e.target.value as TaskFilters["priority"] })}
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </NativeSelect>

        <NativeSelect aria-label="Due date" value={filters.due} onChange={(e) => set({ due: e.target.value as TaskFilters["due"] })}>
          <option value="all">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="week">Due this week</option>
          <option value="none">No due date</option>
        </NativeSelect>

        <NativeSelect
          aria-label="Status"
          value={filters.status}
          onChange={(e) => set({ status: e.target.value as TaskFilters["status"] })}
        >
          <option value="all">All statuses</option>
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
        </NativeSelect>
      </div>

      {active > 0 && (
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground" aria-live="polite">
          <span>
            Showing {shown} of {total} {total === 1 ? "task" : "tasks"}
          </span>
          <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_FILTERS)}>
            <X /> Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}