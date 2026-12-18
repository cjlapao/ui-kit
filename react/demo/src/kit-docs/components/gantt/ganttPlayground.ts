/**
 * The Gantt playground's declarative layer: one field list that produces the
 * controls column, the preview's props and the printed snippet.
 *
 * The chart takes about fifty props; this list holds the ones a reader can see
 * a difference in. Each entry is a control, a value and a line of code at once,
 * so the three cannot drift — and a prop that only means something next to
 * another one (`loaderType` under `loading`, the glass pair under
 * `liquid-glass`, the alignment of header buttons that are switched off) is
 * gated by a `when` that says so, rather than printing an attribute that does
 * nothing on the screen the reader is looking at.
 */

import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import type { GanttVariant } from "@cjlapao/ui-kit";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import {
  GANTT_SPANS,
  columnsLiteralOf,
  columnsOf,
  LOCALE_LABEL,
  PRESET_LABEL,
  lanesOf,
  linksOf,
  tasksOf,
  type GanttPresetId,
  type GanttSpan,
  type UiLocale,
} from "./ganttFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const SURFACE_VARIANTS = [
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "liquid-glass",
  "simple",
];

const SURFACE_TONES = ["none", "neutral", "blue", "emerald", "amber", "rose", "violet"];

const CORNERS = [
  option("none", "Sharp"),
  option("rounded", "Slight"),
  option("rounded-sm", "Soft"),
  option("rounded-md", "Medium"),
  option("rounded-lg", "Large"),
  option("rounded-xl", "Round"),
];

const PADDINGS = [
  option("none", "None"),
  option("xs", "XS"),
  option("sm", "SM"),
  option("md", "MD"),
  option("lg", "LG"),
  option("xl", "XL"),
];

const COLUMN_SETS = [
  option("three", "Task · Owner · Progress"),
  option("badge", "Add a badge column"),
  option("lean", "Just the task name"),
];

const LOADER_TYPES = [
  option("skeleton", "Skeleton rows"),
  option("spinner", "Spinner over the rows"),
  option("progress", "Progress over the rows"),
];

/**
 * What the copy switch hands to `labels`. Deliberately not the catalog's own
 * words: an override that printed the same sentence as the default would prove
 * nothing to a reader watching the chart.
 */
export const OWN_WORDS: Record<string, string> = {
  empty: "Nothing on the board yet",
  today: "Now",
};

const HEADER_ALIGN = [
  option("end", "Right, before the zoom pill"),
  option("start", "Left, after the title"),
];

/* ── gates: the one place a dependency between two controls is written ─────── */

export const presetOf = (state: PlaygroundState): GanttPresetId =>
  (state.preset as GanttPresetId) ?? "release";

export const spanOf = (state: PlaygroundState): GanttSpan =>
  (state.span as GanttSpan) ?? "week";

export const localeOf = (state: PlaygroundState): UiLocale =>
  (state.locale as UiLocale) ?? "en";

export const isTranslated = (state: PlaygroundState): boolean => localeOf(state) !== "en";

const isOn = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const showsLanes = (state: PlaygroundState): boolean =>
  isOn(state, "swimlanes") && lanesOf(presetOf(state)).length > 0;

export const showsLinks = (state: PlaygroundState): boolean =>
  isOn(state, "dependencies") && linksOf(presetOf(state)).length > 0;

export const isEmptyPlan = (state: PlaygroundState): boolean =>
  tasksOf(presetOf(state)).length === 0;

const isLoading = (state: PlaygroundState): boolean => isOn(state, "loading");

/** The header strip always renders; what it *holds* is what these control. */
const showsHeaderButtons = (state: PlaygroundState): boolean =>
  isOn(state, "showHeaderActions") && !isLoading(state);

const isPainted = (state: PlaygroundState): boolean => {
  const variant = (state.variant as GanttVariant) ?? "elevated";
  return variant !== "none";
};

const isGlassy = (state: PlaygroundState): boolean =>
  state.variant === "liquid-glass" || state.variant === "glass";

const isEditable = (state: PlaygroundState): boolean => isOn(state, "editable");

/** The mobile rung replaced the chart with the list — its knobs are live only
 *  there, and printing one on the desktop screen would lie to the reader. */
const isMobileRung = (state: PlaygroundState): boolean => state.format === "mobile";

/* ── the fields ───────────────────────────────────────────────────────────── */

export const GANTT_FIELDS: PlaygroundField[] = [
  /* — the plan —————————————————————————————————────────────────────────────── */
  {
    kind: "choice",
    id: "preset",
    label: "What the chart has been handed",
    group: "plan",
    prop: null,
    default: "release",
    options: (Object.keys(PRESET_LABEL) as GanttPresetId[]).map((id) =>
      option(id, PRESET_LABEL[id]),
    ),
  },
  {
    kind: "toggle",
    id: "swimlanes",
    label: "Swimlanes",
    group: "plan",
    prop: null,
    default: true,
    when: (state) => lanesOf(presetOf(state)).length > 0,
  },
  {
    kind: "toggle",
    id: "dependencies",
    label: "Dependencies",
    group: "plan",
    prop: null,
    default: true,
    when: (state) => linksOf(presetOf(state)).length > 0,
  },
  {
    kind: "choice",
    id: "columns",
    label: "The fixed table",
    group: "plan",
    prop: null,
    default: "three",
    options: COLUMN_SETS,
    emit: (value) =>
        value === "three" ? null : `columns={${columnsLiteralOf(String(value))}}`,
  },

  /* — interaction —————————————————──────────────────────────────────────────── */
  {
    kind: "toggle",
    id: "editable",
    label: "Editable by pointer",
    group: "interaction",
    default: true,
  },
  {
    kind: "choice",
    id: "snap",
    label: "A drag snaps to",
    group: "interaction",
    default: "day",
    options: [option("none", "Nothing"), option("hour"), option("day"), option("week")],
    when: isEditable,
  },
  {
    kind: "toggle",
    id: "showToday",
    label: "Today line",
    group: "interaction",
    default: true,
  },
  {
    kind: "toggle",
    id: "autoScrollToToday",
    label: "Open with today in view",
    group: "interaction",
    default: true,
  },
  {
    kind: "toggle",
    id: "resizableColumns",
    label: "Columns resize by drag",
    group: "interaction",
    default: false,
  },

  /* — surface —————————————————───────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "format",
    label: "Format",
    group: "surface",
    default: "desktop",
    options: [
      option("desktop", "Desktop — the full chart"),
      option("tablet", "Tablet — the chart, denser"),
      option("mobile", "Mobile — the expandable list"),
    ],
  },
  {
    kind: "choice",
    id: "variant",
    label: "Surface",
    group: "surface",
    default: "elevated",
    control: "select",
    options: SURFACE_VARIANTS.map((v) =>
      option(
        v,
        v === "none"
          ? "None — no card"
          : v === "default"
            ? "Default (glassy)"
            : undefined,
      ),
    ),
  },
  {
    kind: "choice",
    id: "tone",
    label: "Container tint",
    group: "surface",
    default: "none",
    control: "select",
    options: SURFACE_TONES.map((t) => option(t, t === "none" ? "None — no tint" : undefined)),
    when: isPainted,
  },
  {
    kind: "custom",
    id: "accent",
    label: "Accent",
    group: "surface",
    default: "blue",
    emit: (value) =>
      value === "blue" || value === "" ? null : `color="${String(value)}"`,
    render: ({ state, set }) =>
      createElement(HueSwatches, {
        value: (String(state.accent ?? "blue") || "blue") as TrueColor,
        autoLabel: "Blue — the kit default",
        onSelect: (tone?: TrueColor) => set("accent", tone ?? "blue"),
      }),
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "surface",
    default: "rounded-sm",
    control: "select",
    options: CORNERS,
  },
  {
    kind: "choice",
    id: "padding",
    label: "Padding",
    group: "surface",
    default: "none",
    control: "select",
    options: PADDINGS,
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Raised above its background",
    group: "surface",
    default: false,
    when: isPainted,
  },
  {
    kind: "toggle",
    id: "columnEdges",
    label: "Box the fixed table",
    group: "surface",
    default: false,
  },
  {
    kind: "choice",
    id: "controlsVariant",
    label: "Zoom pill surface",
    group: "surface",
    prop: null,
    default: "auto",
    control: "select",
    options: [option("auto", "Follow the chart"), ...SURFACE_VARIANTS.map((v) => option(v))],
    emit: (value) => (value === "auto" ? null : `controlsVariant="${value}"`),
  },
  {
    kind: "choice",
    id: "controlsTone",
    label: "Zoom pill tint",
    group: "surface",
    prop: null,
    default: "auto",
    control: "select",
    options: [option("auto", "Follow the chart"), ...SURFACE_TONES.map((t) => option(t))],
    emit: (value) => (value === "auto" ? null : `controlsTone="${value}"`),
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "Backdrop vibrancy",
    group: "surface",
    default: "medium",
    options: [option("low"), option("medium"), option("high")],
    when: isGlassy,
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "Glass opacity",
    group: "surface",
    default: "frosted",
    options: [option("light"), option("frosted"), option("heavy")],
    when: isGlassy,
  },

  /* — layout —————————————————─────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "span",
    label: "Opens at",
    group: "layout",
    prop: "initialSpan",
    docDefault: "week",
    // The release plan spans a fortnight either side of today; the month
    // rung's ±45 d horizon shows all of it, so the page arrives whole. The
    // horizon clip (and the continuation marks) appear one rung deeper.
    default: "month",
    options: GANTT_SPANS.map((s) => option(s, s === "10min" ? "10 min" : s)),
  },
  {
    kind: "choice",
    id: "continuationStyle",
    label: "Off-window edges",
    group: "layout",
    prop: "continuationStyle",
    docDefault: "chevron",
    default: "chevron",
    options: [
      option("chevron", "Chevron »"),
      option("fade", "Fade out"),
      option("hatch", "Hatched edge"),
    ],
  },
  {
    kind: "number",
    id: "height",
    label: "Height",
    group: "layout",
    default: 520,
    min: 240,
    max: 900,
    step: 20,
  },
  {
    kind: "number",
    id: "rowHeight",
    label: "Row height",
    group: "layout",
    default: 44,
    min: 28,
    max: 96,
    step: 4,
  },
  {
    kind: "toggle",
    id: "fullHeight",
    label: "Fill the parent's height",
    group: "layout",
    default: false,
  },
  {
    kind: "toggle",
    id: "fullWidth",
    label: "Full width",
    group: "layout",
    default: false,
  },

  /* — mobile —————————————————─────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "mobileGrouping",
    label: "Sections or a flat list",
    group: "mobile",
    default: "lane",
    options: [option("lane", "Lanes as sections"), option("flat", "One flat list")],
    when: isMobileRung,
  },
  {
    kind: "choice",
    id: "mobileDateScope",
    label: "Which days to show",
    group: "mobile",
    default: "all",
    options: [
      option("all", "The whole plan"),
      option("today", "Only today"),
      option("week", "Only this week"),
    ],
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileShowGrouping",
    label: "Grouping switch",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileShowDateScope",
    label: "Date filter",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileLaneCount",
    label: "Task count on sections",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileLaneProgress",
    label: "Roll-up on sections",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileStatus",
    label: "Status pills",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileTimes",
    label: "Time sentences",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileTimeBar",
    label: "Elapsed bar on running rows",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },
  {
    kind: "toggle",
    id: "mobileOpenAll",
    label: "Sections start open",
    group: "mobile",
    default: true,
    when: isMobileRung,
  },

  /* — header —————————————————──────────────────────────────────────────────────── */
  {
    kind: "toggle",
    id: "showTitle",
    label: "Title and eyebrow",
    group: "header",
    prop: null,
    default: true,
    emit: (value) =>
      value === true
        ? `title="${HEADLINE.title}"\nsubtitle="${HEADLINE.subtitle}"`
        : null,
  },
  {
    kind: "toggle",
    id: "showIcon",
    label: "Header icon",
    group: "header",
    prop: null,
    default: true,
    emit: (value) =>
      value === true
        ? `icon={<Rocket className=${JSON.stringify(ICON_CLASS)} />}`
        : null,
  },
  {
    kind: "toggle",
    id: "showPill",
    label: "Status pill in the header",
    group: "header",
    prop: null,
    default: true,
    emit: (value) =>
      value === true
        ? `actions={<Pill tone="emerald" size="sm">${PILL_COPY}</Pill>}`
        : null,
  },
  {
    kind: "toggle",
    id: "showHeaderActions",
    label: "Buttons beside the zoom pill",
    group: "header",
    prop: null,
    default: true,
    emit: (value) => (value === true ? `headerActions={${HEADER_ACTIONS_CONST}}` : null),
  },
  {
    kind: "choice",
    id: "headerActionsAlign",
    label: "Where those buttons ride",
    group: "header",
    default: "end",
    options: HEADER_ALIGN,
    when: showsHeaderButtons,
  },

  /* — states —————————————————───────────────────────────────────────────────────── */
  {
    kind: "toggle",
    id: "loading",
    label: "Loading",
    group: "states",
    default: false,
  },
  {
    kind: "choice",
    id: "loaderType",
    label: "Loading treatment",
    group: "states",
    default: "skeleton",
    control: "select",
    options: LOADER_TYPES,
    when: isLoading,
  },
  {
    kind: "text",
    id: "emptyWords",
    label: "Empty message",
    group: "states",
    default: "",
    placeholder: "No tasks to display",
    when: isEmptyPlan,
    emit: (value) =>
      typeof value === "string" && value.trim() !== ""
        ? `emptyState="${value.replace(/"/g, "'")}"`
        : null,
  },

  /* — copy —————————————————──────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "locale",
    label: "Language of the chrome",
    group: "copy",
    prop: null,
    default: "en",
    options: (Object.keys(LOCALE_LABEL) as UiLocale[]).map((l) => option(l, LOCALE_LABEL[l])),
  },
  {
    kind: "choice",
    id: "dateLocale",
    label: "Locale of the dates",
    group: "copy",
    default: "follow",
    control: "select",
    options: [
      option("follow", "Same as the chrome"),
      option("en-GB"),
      option("de-DE"),
      option("fr-FR"),
    ],
    emit: (value) => (value === "follow" ? null : `locale="${value}"`),
  },
  {
    kind: "toggle",
    id: "ownWords",
    label: "Say it in your own words",
    group: "copy",
    prop: null,
    default: false,
    emit: (value) => (value === true ? `labels={${LABELS_CONST}}` : null),
  },
];

/** The two groupings the header's buttons switch between — stage and snippet agree. */
export const GROUPINGS = ["epic", "priority"] as const;

/**
 * The JSX the header-buttons switch hands over. The stage mounts exactly this,
 * map and all, so the printed `headerActions` is the row of buttons the reader
 * can see rather than a picture of it.
 */
/**
 * The ad-hoc header buttons, as printed. Indentation is *relative*: the printer
 * pads the whole block, so a literal never carries alignment it cannot know.
 */
export const headerActionsLiteral = (): string =>
  [
    `(`,
    `  <div className="flex items-center gap-1.5">`,
    `    {GROUPINGS.map((key) => (`,
    `      <Button`,
    `        key={key}`,
    `        size="sm"`,
    `        variant={groupBy === key ? "solid" : "outline"}`,
    `        onClick={() => setGroupBy(key)}`,
    `      >`,
    `        By {key}`,
    `      </Button>`,
    `    ))}`,
    `  </div>`,
    `)`,
  ].join("\n");

/** The `labels` object the copy switch hands over, spelled out in the snippet. */
export const LABELS_CONST = "LABELS";
const TODAY_CONST = "TODAY";
const TASKS_CONST = "TASKS";
const LINKS_CONST = "LINKS";
const LANES_CONST = "LANES";

/** The header's own words, shared by the stage's JSX and the Code view. */
export const HEADLINE = {
  title: "Northwind Logistics GmbH",
  subtitle: "Vendor onboarding · REQ-4128",
};

/** The const the printed header buttons are hoisted into, so the tag stays narrow. */
export const HEADER_ACTIONS_CONST = "HEADER_ACTIONS";

/** The one word on the status pill, so the preview and the Code view say the same. */
export const PILL_COPY = "LIVE";

/** The class the icon tile wears, same reason. */
export const ICON_CLASS = "h-5 w-5 text-blue-600 dark:text-blue-400";

/** The data the chart is handed, as printed — state when editable, const when not. */
export const planAttributesOf = (
  state: PlaygroundState,
  editable: boolean,
): string[] => {
  const preset = presetOf(state);
  const out = [editable ? "tasks={tasks}" : `tasks={${TASKS_CONST}}`];
  /* Only what is actually there: a plan with no links, or one whose bands have
   * been switched off, prints no attribute for them. */
  if (showsLinks(state) && linksOf(preset).length > 0) {
    out.push(editable ? "links={links}" : `links={${LINKS_CONST}}`);
  }
  if (showsLanes(state) && lanesOf(preset).length > 0) {
    out.push(`lanes={${LANES_CONST}}`);
  }
  return out;
};

/* ── lookups the stage and the tests share ────────────────────────────────── */

export const byId = (id: string): PlaygroundField => {
  const found = GANTT_FIELDS.find((field) => field.id === id);
  if (!found) throw new Error(`no playground field named ${id}`);
  return found;
};

export const shown = (state: PlaygroundState): PlaygroundField[] =>
  GANTT_FIELDS.filter((field) => !field.when || field.when(state));

export const fieldIdsOf = (group: string): string[] =>
  GANTT_FIELDS.filter((field) => field.group === group).map((field) => field.id);

export const GANTT_GROUPS: PlaygroundGroup[] = [
  { id: "plan", title: "The plan", defaultOpen: true },
  { id: "interaction", title: "Interaction" },
  { id: "surface", title: "Surface" },
  { id: "layout", title: "Layout" },
  { id: "mobile", title: "Mobile" },
  { id: "header", title: "Header" },
  { id: "states", title: "States" },
  { id: "copy", title: "Copy" },
];

/** What `usePlayground` is handed: the groups and the one field list. */
export const ganttConfig: PlaygroundConfig = {
  groups: GANTT_GROUPS,
  fields: GANTT_FIELDS,
};

/** Fields that print themselves through the shared emitter, not a page `emit`. */
export const PLAIN: PlaygroundField[] = GANTT_FIELDS.filter(
  (field) => field.kind !== "custom" && field.emit === undefined && field.prop !== null,
);

export const plainFieldIds = PLAIN.map((field) => field.id);

export const plainProps = (state: PlaygroundState): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const field of PLAIN) {
    if (field.when && !field.when(state)) continue;
    const value = state[field.id];
    if (value === undefined) continue;
    if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) continue;
    out[typeof field.prop === "string" ? field.prop : field.id] = value;
  }
  return out;
};

/** Every attribute the Code view may print — each one must be a table row. */
export const printedAttributes = (): string[] =>
  [
    "actions",
    "autoScrollToToday",
    "columnEdges",
    "columns",
    "controlsTone",
    "controlsVariant",
    "corner",
    "continuationStyle",
    "editable",
    "emptyState",
    "format",
    "fullHeight",
    "fullWidth",
    "glassOpacity",
    "headerActions",
    "headerActionsAlign",
    "height",
    "icon",
    "initialSpan",
    "labels",
    "lanes",
    "links",
    "loading",
    "loaderType",
    "locale",
    "mobileDateScope",
    "mobileGrouping",
    "mobileLaneCount",
    "mobileLaneProgress",
    "mobileOpenAll",
    "mobileShowDateScope",
    "mobileShowGrouping",
    "mobileStatus",
    "mobileTimeBar",
    "mobileTimes",
    "padding",
    "raisedSurface",
    "resizableColumns",
    "rowHeight",
    "showToday",
    "snap",
    "subtitle",
    "title",
    "today",
    "tone",
    "variant",
    "vibrancy",
  ].sort();

/* ── what the preview is handed ───────────────────────────────────────────── */

export interface GanttPreviewProps {
  preset: GanttPresetId;
  span: GanttSpan;
  locale: UiLocale;
  tasks: ReturnType<typeof tasksOf>;
  links: ReturnType<typeof linksOf>;
  lanes: ReturnType<typeof lanesOf>;
  accent: TrueColor;
  props: Record<string, unknown>;
  /** The chart header's slots, resolved to the nodes the stage mounts. */
  header: {
    title: boolean;
    icon: boolean;
    pill: boolean;
    actions: boolean;
    align: "start" | "end";
  };
  /** `labels` overrides, or `undefined` when the chart keeps the catalog's copy. */
  labels: Record<string, string> | undefined;
  editable: boolean;
  loading: boolean;
}

/** Resolve the whole preview at once, so the DOM and the snippet agree. */
export const previewPropsOf = (state: PlaygroundState): GanttPreviewProps => {
  const preset = presetOf(state);
  const props = plainProps(state);
  const accent = (String(state.accent ?? "blue") || "blue") as TrueColor;
  const columns = columnsOf(String(state.columns ?? "three"));
  const emptyWords = typeof state.emptyWords === "string" ? state.emptyWords.trim() : "";
  const render: Record<string, unknown> = { ...props };
  if (columns) render.columns = columns;
  if (state.controlsVariant !== "auto") render.controlsVariant = state.controlsVariant;
  if (state.controlsTone !== "auto") render.controlsTone = state.controlsTone;
  if (state.dateLocale !== "follow") render.locale = state.dateLocale;
  if (emptyWords !== "") render.emptyState = emptyWords;
  return {
    preset,
    span: spanOf(state),
    locale: localeOf(state),
    tasks: tasksOf(preset),
    links: showsLinks(state) ? linksOf(preset) : [],
    lanes: showsLanes(state) ? lanesOf(preset) : [],
    accent,
    props: { ...render, color: accent, editable: isEditable(state) },
    header: {
      title: isOn(state, "showTitle"),
      icon: isOn(state, "showIcon"),
      pill: isOn(state, "showPill"),
      actions: isOn(state, "showHeaderActions"),
      align: (state.headerActionsAlign as "start" | "end") ?? "end",
    },
    labels: isOn(state, "ownWords") ? { ...OWN_WORDS } : undefined,
    editable: isEditable(state),
    loading: isLoading(state),
  };
};

/* ── the snippet ──────────────────────────────────────────────────────────── */

/** `new Date(2026, 2, 5)` — month is zero-based, which the printed comment says. */
export const dateLiteral = (date: Date): string =>
  `new Date(${date.getFullYear()}, ${date.getMonth()}, ${date.getDate()})`;

/** The day every printed offset is measured from. */
export const ANCHOR_FOR_CODE = new Date(2026, 2, 5);

/** One task or link as a literal, carrying only the fields it actually has. */
const entryLiteral = (entry: Record<string, unknown>): string => {
  const parts = Object.entries(entry)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) =>
      value instanceof Date
        ? `${key}: ${dateLiteral(value)}`
        : `${key}: ${JSON.stringify(value)}`,
    );
  return `{ ${parts.join(", ")} }`;
};

const arrayLiteral = (values: readonly unknown[], indent: number): string => {
  if (values.length === 0) return "[]";
  const pad = " ".repeat(indent);
  const rows = values.map((v) => `${pad}${entryLiteral(v as Record<string, unknown>)},`);
  return `[\n${rows.join("\n")}\n${" ".repeat(indent - 2)}]`;
};

/** The how-was-this-made line above the task literal. */
export const planNote = (
  preset: GanttPresetId,
  tasks: number,
  links: number,
  lanes: number,
): string => {
  const parts = [
    `${tasks} task${tasks === 1 ? "" : "s"}`,
    `${lanes} lane${lanes === 1 ? "" : "s"}`,
    `${links} dependenc${links === 1 ? "y" : "ies"}`,
  ];
  return `${PRESET_LABEL[preset]} — ${parts.join(", ")}, every date an offset from the day the chart is told is today`;
};

export const ganttCode = ({ state, h }: PlaygroundCodeContext): string => {
  const preset = presetOf(state);
  const tasks = tasksOf(preset);
  const links = showsLinks(state) ? linksOf(preset) : [];
  const lanes = showsLanes(state) ? lanesOf(preset) : [];
  const editable = isEditable(state);
  const translated = isTranslated(state);

  const attributes: string[] = [...planAttributesOf(state, editable)];
  for (const line of h.props({ fields: PLAIN })) attributes.push(line);
  for (const field of GANTT_FIELDS) {
    if (field.emit === undefined) continue;
    if (field.when && !field.when(state)) continue;
    const value = state[field.id];
    if (value === undefined) continue;
    const printed = field.emit(value, state, h);
    if (printed) attributes.push(printed);
  }
  attributes.push(`today={${TODAY_CONST}}`);
  if (editable) {
    attributes.push("onTasksChange={setTasks}");
    if (links.length > 0) attributes.push("onLinksChange={setLinks}");
    attributes.push("onReorder={setOrder}");
    attributes.push("rowOrder={order}");
  }
  if (state.resizableColumns === true) {
    attributes.push("onColumnWidthChange={setWidths}");
    attributes.push("columnWidths={widths}");
  }

  const chart = h.element("Gantt", attributes, 0);
  const inner = translated
    ? h.element(
        "I18nProvider",
        [
          "locales={{}}",
          `locale=${h.lit(localeOf(state))}`,
          "detect={false}",
          "updateDocument={false}",
        ],
        0,
        chart,
      )
    : chart;

  /* Only the components the printed chart actually renders. A reader copying
   * this must not be handed an import for a node they cannot find in the code. */
  const imports = ["Gantt"];
  if (isOn(state, "showIcon")) imports.push("Rocket");
  if (isOn(state, "showPill")) imports.push("Pill");
  if (isOn(state, "showHeaderActions")) imports.push("Button");
  if (translated) imports.push("I18nProvider");

  /* A hook is printed for every piece of state the tag hands back to React —
   * nothing more, nothing less, or the snippet references a name it never
   * declared. */
  const wantsWidths = state.resizableColumns === true;
  const wantsHooks = editable || isOn(state, "showHeaderActions") || wantsWidths;

  const decls: string[] = [];
  if (wantsHooks) {
    decls.push('import { useState } from "react";');
  }
  decls.push('import type { GanttTask } from "@cjlapao/ui-kit";');
  if (links.length > 0) {
    decls.push('import type { GanttLink } from "@cjlapao/ui-kit";');
  }
  if (lanes.length > 0) {
    decls.push('import type { GanttLane } from "@cjlapao/ui-kit";');
  }
  decls.push(
    `// ${planNote(preset, tasks.length, links.length, lanes.length)}`,
    `const ${TODAY_CONST} = ${dateLiteral(ANCHOR_FOR_CODE)};`,
  );
  decls.push(`const ${TASKS_CONST}: GanttTask[] = ${arrayLiteral(tasks, 2)};`);
  if (links.length > 0) {
    decls.push(`const ${LINKS_CONST}: GanttLink[] = ${arrayLiteral(links, 2)};`);
  }
  if (lanes.length > 0) {
    decls.push(`const ${LANES_CONST}: GanttLane[] = ${arrayLiteral(lanes, 2)};`);
  }
  if (isOn(state, "showHeaderActions")) {
    decls.push(
      `// the two ad-hoc buttons the page puts beside the zoom pill, driven by its own state`,
      `const GROUPINGS = [${GROUPINGS.map((key) => `"${key}"`).join(", ")}] as const;`,
      `const ${HEADER_ACTIONS_CONST} = ${headerActionsLiteral()};`,
    );
  }
  if (isOn(state, "ownWords")) {
    decls.push(
      `// five of the chart's strings are reachable through labels; the rest are the catalog's`,
      `const ${LABELS_CONST} = { empty: ${h.lit(OWN_WORDS.empty)}, today: ${h.lit(OWN_WORDS.today)} };`,
    );
  }

  const body: string[] = ["export default function GanttDemo() {"];
  if (wantsHooks) {
    if (editable) {
      body.push(`  const [tasks, setTasks] = useState<GanttTask[]>(${TASKS_CONST});`);
      if (links.length > 0) {
        body.push(`  const [links, setLinks] = useState<GanttLink[]>(${LINKS_CONST});`);
      }
      body.push("  const [order, setOrder] = useState<string[]>([]);");
    }
    if (wantsWidths) {
      body.push("  const [widths, setWidths] = useState<Record<string, number>>({});");
    }
    if (isOn(state, "showHeaderActions")) {
      body.push(
        '  const [groupBy, setGroupBy] = useState<(typeof GROUPINGS)[number]>("epic");',
      );
    }
    body.push("");
  }
  body.push("  return (", h.indent(inner, 4), "  );", "}");

  return h.snippet({ imports, decls, body: body.join("\n") });
};
