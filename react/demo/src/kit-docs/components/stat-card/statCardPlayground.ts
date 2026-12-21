/**
 * The Stat Card playground, as data: the groups, the fields, the fixtures and
 * the printer. One entry per option, so a control, the value it edits and the
 * line of code it produces cannot drift apart.
 *
 * Every `default` here is the component's own, read off the destructuring in
 * `StatCard.tsx` — including the two that differ from `Panel`'s (`corner` pins
 * `rounded-lg` for the card) and the three that are the card's English
 * (`progressLabel`, and the error copy, which is a prop default rather than a
 * catalogue entry).
 */
import { createElement } from "react";
import type {
  PanelCorner,
  PanelDecoration,
  PanelPadding,
  PanelVariant,
  StatCardIconPlacement,
  StatCardLoader,
  StatCardFormat,
  StatCardLabelLayout,
  StatCardPage,
  StatCardProgressType,
  StatPagerPlacement,
  StatCardSize,
  SurfaceTone,
  TrueColor,
} from "@cjlapao/ui-kit";
import {
  controlSizeOptions,
  panelCornerOptions,
  panelDecorationOptions,
  panelPaddingOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground";
import {
  APP_COPY,
  CARD_COPY,
  DRILLDOWN_ITEMS_SOURCE,
  DRILLDOWN_FETCHER_SOURCE,
  DRILLDOWN_LATENCY,
  consumeOutage,
  createDrilldownFetcher,
  hueControl,
  TONE_CONTROL,
} from "./statCardFixture";

/* ------------------------------------------------------------------ helpers */

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

const text = (state: PlaygroundState, id: string, fallback: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : fallback;

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

const on = (state: PlaygroundState, id: string): boolean =>
  state[id] === undefined ? false : Boolean(state[id]);

/** A hue field holds `"auto"` for *no decision*; anything else is a real hue. */
const hue = (state: PlaygroundState, id: string): TrueColor | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "auto" ? (value as TrueColor) : undefined;
};

const hueAttribute = (name: string) => (value: PlaygroundValue) =>
  typeof value === "string" && value !== "auto" ? `${name}=${JSON.stringify(value)}` : null;

/* --------------------------------------------------------------- predicates */

const iconOnOf = (state: PlaygroundState): boolean => on(state, "iconOn");
const trendOnOf = (state: PlaygroundState): boolean => on(state, "trendOn");
const metaOnOf = (state: PlaygroundState): boolean => on(state, "metaOn");
const progressOnOf = (state: PlaygroundState): boolean => on(state, "progressOn");
const barOf = (state: PlaygroundState): boolean => state.progressType === "bar";
const loadingOf = (state: PlaygroundState): boolean => on(state, "loading");
const coveredOf = (state: PlaygroundState): boolean =>
  loadingOf(state) && state.loaderType !== "skeleton";
const errorOnOf = (state: PlaygroundState): boolean => on(state, "errorOn");
const pagedOf = (state: PlaygroundState): boolean => on(state, "paged");
/** The row is the only composition with a word beside its figure to move. */
const mobileOf = (state: PlaygroundState): boolean =>
  str(state, "format", "desktop") === "mobile";
const drilldownOnOf = (state: PlaygroundState): boolean => on(state, "drilldownOn");
const clickableOf = (state: PlaygroundState): boolean =>
  on(state, "clickable") || drilldownOnOf(state);
const hoverKnobOf = (state: PlaygroundState): boolean => str(state, "hoverable", "auto") !== "auto";

/* ------------------------------------------------------------------ groups */

export const GROUPS = [
  { id: "surface", title: "The surface", defaultOpen: true },
  { id: "content", title: "What the card says" },
  { id: "progress", title: "Progress and loading" },
  { id: "paging", title: "Paging" },
  { id: "drilldown", title: "The list behind the card" },
  { id: "state", title: "State and pointer" },
];

/* ------------------------------------------------------------------ fields */

const SURFACE_FIELDS: PlaygroundField[] = [
  {
    id: "variant",
    kind: "choice",
    label: "Surface",
    group: "surface",
    default: "elevated",
    options: surfaceVariantOptions,
    control: "select",
  },
  {
    id: "tone",
    kind: "custom",
    label: "Tone",
    group: "surface",
    default: "none",
    render: TONE_CONTROL.render,
    emit: (value) => (value === "none" ? null : `tone=${JSON.stringify(String(value))}`),
  },
  {
    id: "size",
    kind: "choice",
    label: "Size",
    group: "surface",
    default: "md",
    options: controlSizeOptions,
  },
  {
    id: "format",
    kind: "choice",
    label: "Format",
    group: "surface",
    default: "desktop",
    options: [
      { label: "Desktop", value: "desktop" },
      { label: "Tablet", value: "tablet" },
      { label: "Mobile", value: "mobile" },
    ],
  },
  {
    id: "labelLayout",
    kind: "choice",
    label: "Label layout",
    group: "surface",
    default: "inline",
    options: [
      { label: "Beside the figure", value: "inline" },
      { label: "On the line below", value: "stacked" },
    ],
    // The stack already puts its title above the figure, so the knob — and the
    // line of code it prints — belongs to the row alone.
    when: mobileOf,
  },
  {
    id: "padding",
    kind: "choice",
    label: "Padding",
    group: "surface",
    default: "md",
    options: panelPaddingOptions,
    control: "select",
  },
  {
    id: "corner",
    kind: "choice",
    label: "Corner",
    group: "surface",
    default: "rounded-lg",
    options: panelCornerOptions,
    control: "select",
  },
  {
    id: "decoration",
    kind: "choice",
    label: "Decoration",
    group: "surface",
    default: "none",
    options: panelDecorationOptions,
  },
  { id: "raisedSurface", kind: "toggle", label: "Raised surface", group: "surface", default: false },
  { id: "square", kind: "toggle", label: "Square card", group: "surface", default: false },
  { id: "gradient", kind: "toggle", label: "Gradient wash", group: "surface", default: false },
];

const CONTENT_FIELDS: PlaygroundField[] = [
  { id: "label", kind: "text", label: "Label", group: "content", default: APP_COPY.label },
  { id: "value", kind: "number", label: "Value", group: "content", default: APP_COPY.value },
  { id: "subtitle", kind: "text", label: "Subtitle", group: "content", default: APP_COPY.subtitle },
  { id: "iconOn", kind: "toggle", label: "Icon", group: "content", default: true, prop: null,
    emit: (value) => (value === true ? 'icon="Database"' : null) },
  {
    id: "iconTone",
    kind: "custom",
    label: "Icon hue",
    group: "content",
    default: "auto",
    render: hueControl("Auto — the card's own hue", "iconTone").render,
    emit: hueAttribute("iconTone"),
    when: iconOnOf,
  },
  { id: "iconBackground", kind: "toggle", label: "Icon chip", group: "content", default: false, when: iconOnOf },
  {
    id: "iconPlacement",
    kind: "choice",
    label: "Icon placement",
    group: "content",
    default: "left",
    options: [
      { label: "Before the title", value: "left" },
      { label: "Top right", value: "right" },
    ],
    when: iconOnOf,
  },
  { id: "trendOn", kind: "toggle", label: "Trend pill", group: "content", default: true, prop: null },
  { id: "metaOn", kind: "toggle", label: "Meta and footer", group: "content", default: false, prop: null },
];

const PROGRESS_FIELDS: PlaygroundField[] = [
  {
    id: "progressOn",
    kind: "toggle",
    label: "Progress",
    group: "progress",
    default: false,
    // The knob is a switch; the prop it drives is `progress`, which also takes
    // a number. The id says "is it on", the printed name says what the card takes.
    prop: "progress",
  },
  {
    id: "progressType",
    kind: "choice",
    label: "Drawn as",
    group: "progress",
    default: "spinner",
    options: [
      { label: "Corner ring", value: "spinner" },
      { label: "Bottom bar", value: "bar" },
    ],
    when: progressOnOf,
  },
  {
    id: "progressLabel",
    kind: "text",
    label: "Bar caption",
    group: "progress",
    default: CARD_COPY.progressLabel,
    when: (state) => progressOnOf(state) && barOf(state),
  },
  {
    id: "progressTone",
    kind: "custom",
    label: "Progress hue",
    group: "progress",
    default: "auto",
    render: hueControl("Auto — the card's own hue", "progressTone").render,
    emit: hueAttribute("progressTone"),
    when: progressOnOf,
  },
  {
    id: "syncValueToProgress",
    kind: "toggle",
    label: "Read the figure",
    group: "progress",
    default: false,
    when: progressOnOf,
  },
  { id: "loading", kind: "toggle", label: "Loading", group: "progress", default: false },
  {
    id: "loaderType",
    kind: "choice",
    label: "Loader",
    group: "progress",
    default: "skeleton",
    options: [
      { label: "Skeleton", value: "skeleton" },
      { label: "Spinner", value: "spinner" },
      { label: "Progress", value: "progress" },
    ],
    when: loadingOf,
  },
  {
    id: "spinnerTone",
    kind: "custom",
    label: "Loader hue",
    group: "progress",
    default: "auto",
    render: hueControl("Auto — the card's own hue", "spinnerTone").render,
    emit: hueAttribute("spinnerTone"),
    when: coveredOf,
  },
  { id: "errorOn", kind: "toggle", label: "Error", group: "progress", default: false, prop: null },
  {
    id: "errorMessage",
    kind: "text",
    label: "What went wrong",
    group: "progress",
    default: APP_COPY.errorMessage,
    when: errorOnOf,
    prop: null,
  },
];

const PAGING_FIELDS: PlaygroundField[] = [
  { id: "paged", kind: "toggle", label: "Paged", group: "paging", default: false, prop: null },
  {
    id: "pagerPlacement",
    kind: "choice",
    label: "Pager",
    group: "paging",
    default: "top",
    options: [
      { label: "Above the figure", value: "top" },
      { label: "Below the content", value: "bottom" },
    ],
    when: pagedOf,
  },
  { id: "showPageIndicator", kind: "toggle", label: "Counter", group: "paging", default: true, when: pagedOf },
  { id: "loopPages", kind: "toggle", label: "Loop", group: "paging", default: false, when: pagedOf },
];

const DRILLDOWN_FIELDS: PlaygroundField[] = [
  { id: "drilldownOn", kind: "toggle", label: "List behind the card", group: "drilldown", default: false, prop: null },
  {
    id: "ddMatch",
    kind: "toggle",
    label: "Open at the card's width",
    group: "drilldown",
    default: false,
    prop: null,
    when: drilldownOnOf,
  },
  {
    id: "ddAlign",
    kind: "choice",
    label: "Stays",
    group: "drilldown",
    default: "start",
    options: [
      { label: "Left edge", value: "start" },
      { label: "Centred", value: "center" },
      { label: "Right edge", value: "end" },
    ],
    when: drilldownOnOf,
    prop: null,
  },
  {
    id: "ddMinHeight",
    kind: "choice",
    label: "Shortest list",
    group: "drilldown",
    default: "0",
    options: [
      { label: "As tall as it needs", value: "0" },
      { label: "200 px", value: "200" },
      { label: "320 px", value: "320" },
    ],
    when: drilldownOnOf,
    prop: null,
  },
  {
    id: "ddFill",
    kind: "toggle",
    label: "Fill the test area",
    group: "drilldown",
    default: false,
    prop: null,
    when: drilldownOnOf,
  },
  {
    id: "ddFlaky",
    kind: "toggle",
    label: "Fail the next request",
    group: "drilldown",
    default: false,
    prop: null,
    when: drilldownOnOf,
  },
];

const STATE_FIELDS: PlaygroundField[] = [
  {
    id: "clickable",
    kind: "toggle",
    label: "Clickable",
    group: "state",
    default: false,
    prop: null,
    // A card that opens the list has given its click away, so the printer stays
    // silent here rather than teaching a card that does both.
    emit: (value, state) =>
      value === true && !drilldownOnOf(state) ? "onClick={() => openQuota()}" : null,
  },
  {
    id: "hoverable",
    kind: "choice",
    label: "Answers the pointer",
    group: "state",
    default: "auto",
    options: [
      { label: "Only when clickable", value: "auto" },
      { label: "Always", value: "on" },
      { label: "Never", value: "off" },
    ],
    emit: (value) =>
      value === "on" ? "hoverable" : value === "off" ? "hoverable={false}" : null,
  },
  {
    id: "hoverColor",
    kind: "custom",
    label: "Hover hue",
    group: "state",
    default: "auto",
    render: hueControl("Auto — the selected hue, else the card's own", "hoverColor").render,
    emit: hueAttribute("hoverColor"),
    when: hoverKnobOf,
  },
  {
    id: "hoverEffect",
    kind: "toggle",
    label: "Lift on hover",
    group: "state",
    default: false,
    when: clickableOf,
  },
  { id: "active", kind: "toggle", label: "Selected", group: "state", default: false },
  {
    id: "activeTone",
    kind: "custom",
    label: "Selected hue",
    group: "state",
    default: "auto",
    render: hueControl("Auto — the card's own hue", "activeTone").render,
    emit: hueAttribute("activeTone"),
    when: (state) => on(state, "active"),
  },
  { id: "pulse", kind: "toggle", label: "Pulse", group: "state", default: false },
  {
    id: "pulseTone",
    kind: "custom",
    label: "Pulse hue",
    group: "state",
    default: "auto",
    render: hueControl("Auto — the selected hue", "pulseTone").render,
    emit: hueAttribute("pulseTone"),
    when: (state) => on(state, "pulse"),
  },
];

export const FIELDS: PlaygroundField[] = [
  ...SURFACE_FIELDS,
  ...CONTENT_FIELDS,
  ...PROGRESS_FIELDS,
  ...PAGING_FIELDS,
  ...DRILLDOWN_FIELDS,
  ...STATE_FIELDS,
];

/* -------------------------------------------------------------- the fixtures */

const footerElement = () =>
  createElement("span", { className: "text-xs opacity-60" }, APP_COPY.footer);

const trendValue = () => ({
  value: APP_COPY.trendValue,
  direction: "up" as const,
  label: APP_COPY.trendCaption,
});

const metaValue = () => [{ text: APP_COPY.metaText, icon: "Globe" as const }];

const pagesValue = (): StatCardPage[] =>
  APP_COPY.region.map((title, index) => ({
    id: title,
    title,
    value: APP_COPY.regionValues[index],
  }));

export const DATA: PlaygroundDataSource[] = [
  {
    id: "trend",
    constName: "TREND",
    prop: "trend",
    label: "The trend pill",
    note: "the direction picks the tone and the arrow",
    value: trendValue,
    emit: "literal",
    when: trendOnOf,
  },
  {
    id: "meta",
    constName: "META",
    prop: "meta",
    label: "The meta strip",
    note: "one item, its own glyph",
    value: metaValue,
    emit: "literal",
    when: metaOnOf,
  },
  {
    id: "footer",
    constName: "FOOTER",
    prop: "footer",
    label: "The footer line",
    note: "free-form content below the strip",
    value: footerElement,
    emit: "source",
    source: (_state, h) => h.jsx(footerElement(), {}),
    when: metaOnOf,
  },
  {
    id: "pages",
    constName: "PAGES",
    prop: "pages",
    label: "Three regions, one card",
    note: "a page overrides only what it says",
    value: pagesValue,
    emit: "source",
    source: () =>
      [
        "const PAGES = [",
        `  { id: "${APP_COPY.region[0]}", title: "${APP_COPY.region[0]}", value: ${APP_COPY.regionValues[0]} },`,
        `  { id: "${APP_COPY.region[1]}", title: "${APP_COPY.region[1]}", value: ${APP_COPY.regionValues[1]} },`,
        `  { id: "${APP_COPY.region[2]}", title: "${APP_COPY.region[2]}", value: ${APP_COPY.regionValues[2]} },`,
        "];",
      ].join("\n"),
    when: pagedOf,
  },
  {
    id: "error",
    constName: "FAILED",
    prop: "error",
    label: "The failure the card reports",
    note: "the message is the app's; the retry is a link the card builds",
    value: (state) => ({
      message: text(state, "errorMessage", APP_COPY.errorMessage),
      onRetry: () => undefined,
    }),
    emit: "source",
    source: (state) =>
      [
        "{",
        `  message: ${JSON.stringify(text(state, "errorMessage", APP_COPY.errorMessage))},`,
        "  onRetry: () => refetch(),",
        "}",
      ].join("\n"),
    when: errorOnOf,
  },
  {
    id: "drilldown",
    constName: "DRILLDOWN",
    prop: "drilldown",
    label: "The list behind the number",
    note: "rows stream in page by page; nothing is fetched until first open",
    value: (state) => {
      const minHeight = Number(str(state, "ddMinHeight", "0")) || 0;
      return {
      fetchItems: createDrilldownFetcher(consumeOutage),
      pageSize: 8,
      title: APP_COPY.drilldownTitle,
      align: str(state, "ddAlign", "start") as "start" | "center" | "end",
      minHeight: minHeight > 0 ? minHeight : undefined,
      footer: APP_COPY.drilldownFooter,
      };
    },
    emit: "source",
    source: (state) => {
      const listMinHeight = Number(str(state, "ddMinHeight", "0")) || 0;
      const lines = [
        "{",
        "  fetchItems,",
        "  pageSize: 8,",
        `  title: ${JSON.stringify(APP_COPY.drilldownTitle)},`,
        `  align: ${JSON.stringify(str(state, "ddAlign", "start"))},`,
      ];
      if (listMinHeight > 0) lines.push(`  minHeight: ${listMinHeight},`);
      lines.push(
        `  footer: ${JSON.stringify(APP_COPY.drilldownFooter)},`,
        "  onItemClick: (item) => open(item.id),",
        "}",
      );
      return lines.join("\n");
    },
    when: drilldownOnOf,
  },
];

export const STAT_CONFIG: PlaygroundConfig = { groups: GROUPS, fields: FIELDS, data: DATA };

/* ------------------------------------------------- the props the stage mounts */

export interface StatStageExtras {
  /** The measured stage width, for a menu asked to fill it. */
  stageWidth?: number;
  /** Hears the card's own activation, so the stage can report what pressed. */
  onActivate?: () => void;
  /** Hears a row of the open list being pressed. */
  onPick?: (title: unknown) => void;
}

/**
 * The props the stage mounts, resolved from the same state the Code view
 * prints. Composite props come from `data`, never re-derived here.
 */
export function statPropsOf(
  state: PlaygroundState,
  data: Record<string, unknown>,
  extras: StatStageExtras = {},
): Record<string, unknown> {
  const variant = str(state, "variant", "elevated") as PanelVariant;
  const tone = str(state, "tone", "none") as SurfaceTone;
  const size = str(state, "size", "md") as StatCardSize;
  const format = str(state, "format", "desktop") as StatCardFormat;
  const padding = str(state, "padding", "md") as PanelPadding;
  const corner = str(state, "corner", "rounded-lg") as PanelCorner;
  const decoration = str(state, "decoration", "none") as PanelDecoration;
  const loaderType = str(state, "loaderType", "skeleton") as StatCardLoader;
  const progressType = str(state, "progressType", "spinner") as StatCardProgressType;
  const pagerPlacement = str(state, "pagerPlacement", "top") as StatPagerPlacement;
  const hoverable = str(state, "hoverable", "auto");

  const drilldown = data.drilldown as Record<string, unknown> | undefined;
  const withDrilldown = drilldownOnOf(state) && drilldown;

  return {
    variant,
    tone,
    size,
    format,
    // The card defaults these per format itself — the row pins `xs` and
    // `rounded-sm` — so the stage only speaks when its knobs were moved,
    // leaving the preview and the snippet to show the card's own default.
    padding: padding === "md" ? undefined : padding,
    corner: corner === "rounded-lg" ? undefined : corner,
    decoration,
    raisedSurface: on(state, "raisedSurface"),
    square: on(state, "square"),
    gradient: on(state, "gradient"),
    label: text(state, "label", APP_COPY.label),
    value: num(state, "value", APP_COPY.value),
    subtitle: text(state, "subtitle", APP_COPY.subtitle) || undefined,
    // Only the row has the decision to make, and only the row is shown the
    // knob — so a stale `stacked` left in the state cannot print a line the
    // card would ignore.
    labelLayout: mobileOf(state)
      ? (str(state, "labelLayout", "inline") as StatCardLabelLayout)
      : undefined,
    icon: iconOnOf(state) ? ("Database" as const) : undefined,
    iconTone: hue(state, "iconTone"),
    iconBackground: on(state, "iconBackground"),
    iconPlacement: str(state, "iconPlacement", "left") as StatCardIconPlacement,
    trend: trendOnOf(state) ? data.trend : undefined,
    meta: metaOnOf(state) ? data.meta : undefined,
    footer: metaOnOf(state) ? data.footer : undefined,
    progress: progressOnOf(state),
    progressType,
    progressLabel: text(state, "progressLabel", CARD_COPY.progressLabel),
    progressTone: hue(state, "progressTone"),
    syncValueToProgress: on(state, "syncValueToProgress"),
    loading: loadingOf(state),
    loaderType,
    spinnerTone: hue(state, "spinnerTone"),
    error: errorOnOf(state) ? data.error : undefined,
    pages: pagedOf(state) ? data.pages : undefined,
    pagerPlacement,
    showPageIndicator: state.showPageIndicator === undefined ? true : on(state, "showPageIndicator"),
    loopPages: on(state, "loopPages"),
    hoverable: hoverable === "auto" ? undefined : hoverable === "on",
    hoverColor: hue(state, "hoverColor"),
    hoverEffect: on(state, "hoverEffect"),
    active: on(state, "active"),
    activeTone: hue(state, "activeTone"),
    pulse: on(state, "pulse"),
    pulseTone: hue(state, "pulseTone"),
    onClick:
      on(state, "clickable") && !withDrilldown ? () => extras.onActivate?.() : undefined,
    drilldown: withDrilldown
      ? {
          ...drilldown,
          matchTileWidth: on(state, "ddMatch") && !on(state, "ddFill"),
          width: on(state, "ddFill") ? extras.stageWidth : undefined,
          maxHeight: on(state, "ddFill") ? 1200 : undefined,
          onItemClick: (item: unknown) => {
            const title = (item as { title?: unknown } | null)?.title;
            extras.onPick?.(title);
          },
        }
      : undefined,
  };
}

/* --------------------------------------------------------------- the printer */

export function statCardCode({ state, data, h }: PlaygroundCodeContext): string {
  const decls: string[] = [];
  if (trendOnOf(state)) decls.push(h.decl("trend"));
  if (metaOnOf(state)) {
    decls.push(h.decl("meta"));
    decls.push(h.decl("footer"));
  }
  if (pagedOf(state)) decls.push(h.decl("pages"));
  if (errorOnOf(state)) decls.push(h.decl("error"));
  if (drilldownOnOf(state) && data.drilldown) {
    decls.push(
      h.const("ITEMS", {
        source: DRILLDOWN_ITEMS_SOURCE,
        label: "Sixty rows, made from their index",
        note: "invented for the docs — deterministic, no clock",
      }),
    );
    decls.push(
      h.const("fetchItems", {
        source: DRILLDOWN_FETCHER_SOURCE,
        label: "The app's own endpoint",
        note: `pretends to take ${DRILLDOWN_LATENCY} ms`,
      }),
    );
    decls.push(h.decl("drilldown"));
  }
  const body = h.demo(h.element("StatCard", h.props(), 1));
  return h.snippet({ imports: ["StatCard"], decls, body });
}

/* -------------------------------------------------------------------- hint */

export function hintFor(state: PlaygroundState): string {
  const notes: string[] = [];
  if (str(state, "format", "desktop") === "tablet") {
    notes.push(
      "The tablet rung wears the whole desktop composition — subtitle, pill, strip, progress, pager, nothing dropped — and only dresses tighter for the narrower shell: `sm` padding and a `rounded-md` corner, unless a knob pins its own.",
    );
  }
  if (str(state, "format", "desktop") === "mobile") {
    notes.push(
      "The row keeps the three parts a thumb has room for — glyph, figure, word — and mounts none of the stack: the subtitle, the pill, the strip below it, the progress and the pager's arrows are gone, and a tone now fills the whole item instead of the chip alone. It dresses tighter too — `xs` padding and a `rounded-sm` corner, unless a knob pins its own.",
    );
  }
  if (mobileOf(state) && str(state, "labelLayout", "inline") === "stacked") {
    notes.push(
      "The word has taken the line below the glyph and the figure, so it reads against the whole card instead of whatever the figure left — one line of height bought the label some width. `truncate` stands where it always did, only now at the edge of the padding box, and the failure keeps its single line because there is no word there to move.",
    );
  }
  if (on(state, "active") && str(state, "activeTone", "auto") !== "auto") {
    notes.push(
      "The selection rim, the wash and the hover all take the hue the card was chosen in, so a card painted in one hue can be chosen in another without the pointer contradicting it.",
    );
  }
  if (on(state, "gradient")) {
    notes.push(
      "A gradient card paints its own background, which outranks the selection wash: here selection arrives as rim and glow only, and the copy, the chip and the progress all switch to white.",
    );
  }
  if (on(state, "pulse")) {
    notes.push(
      "The pulse swells inward from the rim, clipped to the card, so it never spills into the grid around it — and a reader who asked for less motion gets the steady inner glow instead.",
    );
  }
  if (progressOnOf(state) && barOf(state)) {
    notes.push(
      "The bar is a real progress bar with the caption as its name, pinned to the bottom edge; the corner ring is the same figure drawn as a ring.",
    );
  }
  if (on(state, "syncValueToProgress")) {
    notes.push(
      "The figure is read as the percentage, so a metric that is a percentage is written once — a value that is not a number is simply ignored and the progress keeps whatever it was given.",
    );
  }
  if (loadingOf(state) && state.loaderType === "skeleton") {
    notes.push(
      "The skeleton is the card's own: shaped like the title, the figure and the bar, and hidden from assistive technology, so the grid keeps its height and nothing is announced.",
    );
  } else if (coveredOf(state)) {
    notes.push(
      "The other two loaders are handed to the panel underneath, which covers the card and keeps the previous figure in the tree rather than removing it.",
    );
  }
  if (errorOnOf(state)) {
    notes.push(
      "The failure replaces the figure and silences the progress, the subtitle and the strip below it; the retry is a link that stops the click so a clickable card does not fire at the same time.",
    );
  }
  if (drilldownOnOf(state)) {
    notes.push(
      on(state, "ddFill") || on(state, "ddMatch")
        ? "Asked to match the card or fill the test area, the menu opens at the width the stage measures — a measurement rather than a literal, so the Code view leaves the width out and the caption above says what the card was pressed into."
        : "The card is the trigger: it grows the overlay's own ARIA on itself, its click can never both navigate and open, and nothing is fetched until the first open.",
    );
  }
  if (pagedOf(state)) {
    notes.push(
      "Each page overrides only what it states and inherits the rest of the card, so a list of datasets does not restate the surface, the icon or the trend on every entry.",
    );
  }
  if (notes.length === 0) {
    return "An ordinary card: a div, a title, a figure. Switch on Clickable or the list behind the card and the same surface becomes a real button in the tab order.";
  }
  return notes.join(" ");
}
