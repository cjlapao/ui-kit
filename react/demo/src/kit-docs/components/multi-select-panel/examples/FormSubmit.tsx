import { useState, type FormEvent, type ReactNode } from "react";
import { Button, MultiSelectPanel } from "@cjlapao/ui-kit";
import type { MultiSelectPanelOption } from "@cjlapao/ui-kit";

const Caption = ({ children }: { children: ReactNode }) => (
  <span className="text-[11px] font-semibold uppercase tracking-wide opacity-60">
    {children}
  </span>
);

const MODALITIES: MultiSelectPanelOption[] = [
  { value: "text", title: "Text", icon: "File", subtitle: "Prompt in, prose out" },
  {
    value: "structured",
    title: "Structured",
    icon: "List",
    subtitle: "JSON validated against your schema",
  },
  {
    value: "image",
    title: "Image",
    icon: "Image",
    subtitle: "Generated stills up to 4K",
    labels: ["Beta"],
  },
  {
    value: "voice",
    title: "Voice",
    icon: "Chat",
    subtitle: "Audio to text, on request",
    disabled: true,
  },
];

const PLANS: MultiSelectPanelOption[] = [
  { value: "free", title: "Free", icon: "Gauge", subtitle: "Shared queue, 50 runs a day" },
  {
    value: "team",
    title: "Team",
    icon: "Rocket",
    subtitle: "Priority queue, 5,000 runs",
    labels: ["Popular"],
  },
  {
    value: "dedicated",
    title: "Dedicated",
    icon: "Shield",
    subtitle: "Your own GPUs, billed by the hour",
    labels: ["Sales"],
  },
];

/**
 * Both modes in one real `<form>`, so the request is the proof rather than a
 * caption: the checkbox grid submits `modalities[]=…` per picked card, the
 * radiogroup submits one plain `plan=…`, and a group with nothing in it submits
 * no key at all. The `Voice` card is disabled per-option, which also keeps it out
 * of the body — a disabled input is never submitted. `allowDeselect={false}` is
 * what stops a reader clicking their way to a request with no plan in it.
 */
const FormSubmit = () => {
  const [modalities, setModalities] = useState<string[]>(["text", "structured"]);
  const [plan, setPlan] = useState<string[]>(["team"]);
  const [body, setBody] = useState("Not submitted yet — press Deploy.");

  const deploy = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget).entries()];
    setBody(
      entries.length > 0
        ? entries.map(([key, value]) => `${key}=${String(value)}`).join("&")
        : "An empty group submits no key at all.",
    );
  };

  return (
    <form onSubmit={deploy} className="flex w-full flex-col gap-4">
      <MultiSelectPanel
        name="modalities"
        options={MODALITIES}
        value={modalities}
        onChange={setModalities}
        label="What this run may accept"
        description="Every checked card is one field in the request."
        gap="sm"
      />
      <MultiSelectPanel
        name="plan"
        options={PLANS}
        value={plan}
        onChange={setPlan}
        selectionMode="single"
        allowDeselect={false}
        label="Which plan runs it"
        description="One card only, and clicking the picked one keeps it."
        tone="emerald"
        checkboxVariant="elevated"
        gap="sm"
      />
      <div className="flex items-center gap-3">
        <Button type="submit">Deploy</Button>
        <Caption>
          Two field names, two shapes — brackets only where the grid is a stack of
          checkboxes
        </Caption>
      </div>
      <code className="rounded-lg bg-black/5 px-3 py-2 text-xs dark:bg-white/10">
        {body}
      </code>
    </form>
  );
};

export default FormSubmit;
