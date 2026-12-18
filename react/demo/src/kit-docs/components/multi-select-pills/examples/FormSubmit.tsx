import { useState, type FormEvent, type ReactNode } from "react";
import { Button, MultiSelectPills } from "@cjlapao/ui-kit";
import type { MultiSelectPillOption } from "@cjlapao/ui-kit";

const Caption = ({ children }: { children: ReactNode }) => (
  <span className="text-[11px] font-semibold uppercase tracking-wide opacity-60">
    {children}
  </span>
);

const FIELDS: MultiSelectPillOption[] = [
  { value: "logs", label: "Logs", icon: "Server" },
  { value: "metrics", label: "Metrics", icon: "BarChart" },
  { value: "traces", label: "Traces", icon: "Activity" },
  { value: "budgets", label: "Budgets", icon: "Gauge", disabled: true },
];

const SCHEDULE: MultiSelectPillOption[] = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

/**
 * Both modes in one real `<form>`, so the request is the proof rather than a
 * caption: the checkbox group submits `resources[]=…` per picked pill, the
 * radiogroup submits one plain `schedule=…`, and a group with nothing in it
 * submits no key at all. The `Budgets` pill is disabled per-option, which also
 * keeps it out of the body — a disabled input is never submitted.
 */
const FormSubmit = () => {
  const [fields, setFields] = useState<string[]>(["logs", "traces"]);
  const [schedule, setSchedule] = useState<string[]>(["daily"]);
  const [body, setBody] = useState("Not submitted yet — press Collect.");

  const collect = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget).entries()];
    setBody(
      entries.length > 0
        ? entries.map(([key, value]) => `${key}=${String(value)}`).join("&")
        : "An empty group submits no key at all.",
    );
  };

  return (
    <form onSubmit={collect} className="flex w-full flex-col gap-4">
      <MultiSelectPills
        name="resources"
        options={FIELDS}
        value={fields}
        onChange={setFields}
        legend="What to collect"
        description="The checked boxes behind the pills are what the request carries."
      />
      <MultiSelectPills
        name="schedule"
        options={SCHEDULE}
        value={schedule}
        onChange={setSchedule}
        selectionMode="single"
        allowDeselect={false}
        checkmark
        legend="How often"
        tone="emerald"
      />
      <div className="flex items-center gap-3">
        <Button type="submit">Collect</Button>
        <Caption>
          Two field names, two shapes — brackets only where the group is a stack
          of checkboxes
        </Caption>
      </div>
      <code className="rounded-lg bg-black/5 px-3 py-2 text-xs dark:bg-white/10">
        {body}
      </code>
    </form>
  );
};

export default FormSubmit;
