import { ContentHeader, ExpandableButton, type ComponentFormat, type ControlSize, type HelpButtonProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundCodeContext, PlaygroundConfig, PlaygroundPreviewProps, PlaygroundState } from "../../shared/playground/schema";

const choices = (values: string[]) => values.map((value) => ({ label: value, value }));
const optionalText = (name: string) => (value: string | number | boolean, _state: PlaygroundState, h: PlaygroundCodeContext["h"]) =>
  String(value) ? `${name}=${h.lit(String(value))}` : null;

export const contentHeaderConfig: PlaygroundConfig = {
  groups: [
    { id: "content", title: "Content", defaultOpen: true },
    { id: "layout", title: "Layout and typography", defaultOpen: true },
    { id: "help", title: "Help", defaultOpen: false },
    { id: "actions", title: "Actions", defaultOpen: false },
    { id: "root", title: "Root element", defaultOpen: false },
  ],
  fields: [
    { id: "title", label: "Title", group: "content", kind: "text", default: "Models", alwaysEmit: true },
    { id: "eyebrow", label: "Eyebrow", group: "content", kind: "text", default: "Agents & access", alwaysEmit: true, emit: optionalText("eyebrow") },
    { id: "description", label: "Description", group: "content", kind: "text", multiline: true, default: "The models Aeon can call: what each one is, what it can do, and what it costs.", alwaysEmit: true, emit: optionalText("description") },
    { id: "format", label: "Format", group: "layout", kind: "choice", default: "desktop", options: choices(["desktop", "tablet", "mobile"]) },
    { id: "size", label: "Text size", group: "layout", kind: "choice", default: "format default", options: choices(["format default", "xs", "sm", "md", "lg", "xl"]), emit: (value, _state, h) => value === "format default" ? null : `size=${h.lit(value)}` },
    { id: "headingLevel", label: "Heading level", group: "layout", kind: "choice", default: "1", options: choices(["1", "2", "3", "4", "5", "6"]), valueType: "number" },
    { id: "width", label: "Preview width (px)", group: "layout", kind: "number", default: 560, min: 160, max: 1200, step: 10, prop: null },
    { id: "help", label: "Help content", group: "help", kind: "text", multiline: true, default: "Learn about the available models.", alwaysEmit: true, emit: optionalText("help") },
    { id: "helpProps", label: "Help button props (JSON)", group: "help", kind: "text", multiline: true, default: "{}", prop: null },
    { id: "actions", label: "Actions", group: "actions", kind: "choice", default: "one", options: choices(["none", "one", "three"]), prop: null },
    { id: "reserveMargin", label: "Reserve margin (%)", group: "actions", kind: "number", default: 10, min: 0, max: 100, step: 5 },
    { id: "className", label: "Root class", group: "root", kind: "text", default: "", emit: optionalText("className") },
    { id: "ariaLabel", label: "Root aria-label", group: "root", kind: "text", default: "", prop: "aria-label", emit: optionalText("aria-label") },
  ],
};

type HelpOptions = Omit<HelpButtonProps, "content">;
function helpOptions(value: unknown): HelpOptions | undefined {
  try {
    const parsed: unknown = JSON.parse(String(value ?? "{}"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return undefined;
    const { content: _content, ...options } = parsed as Record<string, unknown>;
    return Object.keys(options).length ? options as HelpOptions : undefined;
  } catch { return undefined; }
}

const actionList = (state: PlaygroundState) => state.actions === "none" ? [] : state.actions === "three"
  ? [{ icon: "Add", label: "Add model" }, { icon: "Edit", label: "Edit model" }, { icon: "Copy", label: "Copy model" }] as const
  : [{ icon: "Add", label: "Add model" }] as const;

function Stage({ state }: PlaygroundPreviewProps) {
  const size = state.size === "format default" ? undefined : String(state.size) as ControlSize;
  const actions = actionList(state);
  const width = Math.max(160, Math.min(1200, Number(state.width) || 560));
  return <div className="w-full min-w-0">
    <div className="max-w-full min-w-0 resize-x overflow-auto rounded-lg border border-neutral-300 dark:border-neutral-700" style={{ width, minWidth: 160 }}>
      <ContentHeader title={String(state.title)} eyebrow={String(state.eyebrow) || undefined} description={String(state.description) || undefined}
        help={String(state.help) || undefined} helpProps={helpOptions(state.helpProps)} format={String(state.format) as ComponentFormat} size={size}
        headingLevel={Number(state.headingLevel) as 1 | 2 | 3 | 4 | 5 | 6} reserveMargin={Number(state.reserveMargin)}
        className={String(state.className) || undefined} aria-label={String(state.ariaLabel) || undefined}
        actions={actions.length ? <>{actions.map((action) => <ExpandableButton key={action.label} icon={action.icon} label={action.label} />)}</> : undefined} />
    </div>
    {String(state.helpProps).trim() !== "{}" && !helpOptions(state.helpProps) && <p role="status" className="mt-2 text-sm text-amber-600">Enter a valid, non-empty JSON object for help button props.</p>}
  </div>;
}

export function contentHeaderCode({ state, h }: PlaygroundCodeContext): string {
  const actions = actionList(state);
  const props = h.props();
  const help = String(state.help ?? "");
  const helpConfig = help && helpOptions(state.helpProps);
  if (helpConfig) props.push(`helpProps={${JSON.stringify(helpConfig)}}`);
  if (actions.length) props.push(`actions={<>${actions.map((action) => `<ExpandableButton icon=${h.lit(action.icon)} label=${h.lit(action.label)} />`).join("")}</>}`);
  return h.snippet({ imports: ["ContentHeader", ...(actions.length ? ["ExpandableButton"] : [])], body: h.demo(h.element("ContentHeader", props, 0)) });
}

export function ContentHeaderPlayground() {
  const playground = usePlayground(contentHeaderConfig);
  return <Playground playground={playground} preview={Stage} code={contentHeaderCode} filename="ContentHeaderDemo.tsx"
    hint={'Formats control spacing and default typography. Text size overrides the title, description and eyebrow together. Resize the preview to see actions move to a scrollable row when their reserved width exceeds half the available width. Help button props accepts a JSON object, for example {"placement":"bottom"}.'} />;
}
