"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updatePreferences } from "@/app/dashboard/settings/actions";
import { NativeSelect } from "@/components/shared/native-select";
import { Switch } from "@/components/ui/switch";
import type { Preferences, StartPage, WeekStart } from "@/types";
import { SettingRow } from "./setting-row";
import { SettingsCard } from "./settings-card";

type Saveable = Pick<
  Preferences,
  | "remindDeadlines"
  | "showCompleted"
  | "startPage"
  | "weekStartsOn"
  | "showSidebarCalendar"
  | "notifyActivity"
  | "notifyDueToday"
  | "notifyDueTomorrow"
  | "notifyOverdue"
>;

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </h3>
  );
}

export function PreferencesCard({ initial }: { initial: Preferences }) {
  const [preferences, setPreferences] = useState<Saveable>(initial);
  const [, startTransition] = useTransition();

  const save = (changes: Partial<Saveable>) => {
    const previous = preferences;
    setPreferences({ ...preferences, ...changes });

    startTransition(async () => {
      const result = await updatePreferences(changes);
      if (!result.ok) {
        setPreferences(previous);
        toast.error("Couldn’t save your preference. Try again.");
      }
    });
  };

  return (
    <SettingsCard title="Preferences" description="Changes save automatically.">
      <div className="space-y-6">
        <section aria-labelledby="pref-general" className="space-y-1">
          <SectionHeading id="pref-general">General</SectionHeading>
          <div className="divide-y">
            <SettingRow
              title="Deadline reminders"
              description="Show a reminder on your dashboard for overdue and upcoming tasks."
            >
              <Switch
                checked={preferences.remindDeadlines}
                onCheckedChange={(checked) => save({ remindDeadlines: checked })}
                aria-label="Deadline reminders"
              />
            </SettingRow>

            <SettingRow
              title="Show completed tasks"
              description="Keep the Done column and list visible in your groups."
            >
              <Switch
                checked={preferences.showCompleted}
                onCheckedChange={(checked) => save({ showCompleted: checked })}
                aria-label="Show completed tasks"
              />
            </SettingRow>

            <SettingRow
              stackOnMobile
              title="Open on startup"
              description="The first page you see after signing in."
            >
              <NativeSelect
                aria-label="Open on startup"
                value={preferences.startPage}
                onChange={(e) => save({ startPage: e.target.value as StartPage })}
                className="w-full sm:w-44"
              >
                <option value="dashboard">Dashboard</option>
                <option value="tasks">My tasks</option>
              </NativeSelect>
            </SettingRow>
          </div>
        </section>

        <section aria-labelledby="pref-notifications" className="space-y-1">
          <SectionHeading id="pref-notifications">Notifications</SectionHeading>
          <div className="divide-y">
            <SettingRow
              title="Updates about my tasks"
              description="Tell me when a task is given to me, someone comments, or a review is answered."
            >
              <Switch checked={preferences.notifyActivity} onCheckedChange={(checked) => save({ notifyActivity: checked })} aria-label="Updates about my tasks" />
            </SettingRow>
            <SettingRow title="Due today" description="Remind me about tasks that are due today.">
              <Switch checked={preferences.notifyDueToday} onCheckedChange={(checked) => save({ notifyDueToday: checked })} aria-label="Due today" />
            </SettingRow>
            <SettingRow title="Due tomorrow" description="Remind me a day ahead.">
              <Switch checked={preferences.notifyDueTomorrow} onCheckedChange={(checked) => save({ notifyDueTomorrow: checked })} aria-label="Due tomorrow" />
            </SettingRow>
            <SettingRow title="Overdue" description="Keep showing tasks that are past their deadline.">
              <Switch checked={preferences.notifyOverdue} onCheckedChange={(checked) => save({ notifyOverdue: checked })} aria-label="Overdue" />
            </SettingRow>
          </div>
        </section>

        <section aria-labelledby="pref-calendar" className="space-y-1">
          <SectionHeading id="pref-calendar">Deadline calendar</SectionHeading>
          <div className="divide-y">
            <SettingRow
              title="Show calendar in the sidebar"
              description="A small month view with your due dates highlighted."
            >
              <Switch
                checked={preferences.showSidebarCalendar}
                onCheckedChange={(checked) => save({ showSidebarCalendar: checked })}
                aria-label="Show calendar in the sidebar"
              />
            </SettingRow>

            <SettingRow stackOnMobile title="Week starts on" description="The first day shown in the calendar.">
              <NativeSelect
                aria-label="Week starts on"
                value={preferences.weekStartsOn}
                onChange={(e) => save({ weekStartsOn: Number(e.target.value) as WeekStart })}
                className="w-full sm:w-44"
                disabled={!preferences.showSidebarCalendar}
              >
                <option value={0}>Sunday</option>
                <option value={1}>Monday</option>
              </NativeSelect>
            </SettingRow>
          </div>
        </section>
      </div>
    </SettingsCard>
  );
}