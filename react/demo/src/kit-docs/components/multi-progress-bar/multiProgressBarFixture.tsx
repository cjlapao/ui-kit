/**
 * Everything the Multi Progress Bar page asserts, in one place.
 *
 * Two rules hold here. Nothing in this file may hard-code a string the kit owns:
 * the English the component prints is read out of the rendered document, and the
 * copy the playground types for the reader lives here so the stage, the controls
 * and the tests quote the same words. And nothing here may claim a behaviour the
 * source does not have — the tables, the key list and the excerpts below were
 * read out of `MultiProgressBar.tsx` and the theme, not invented.
 *
 * The component is a stacked breakdown bar, so the facts worth reading are
 * stacked too: what the meter published, which slices were drawn, which legend
 * rows exist, and which of the four blocks — content, skeleton, error, empty —
 * is standing in for them.
 */

export const ROOT_ATTR = "data-mpb-root";
export const STAGE_ATTR = "data-mpb-stage";
export const METER_ATTR = "data-mpb-meter";
export const CAPTION_ATTR = "data-mpb-caption";
export const REPORT_ATTR = "data-mpb-report";
export const FACT_ATTR = "data-mpb-fact";
export const CUSTOM_ATTR = "data-mpb-custom";

export const STAGE_CLASS = "kit-docs-multi-progress-bar-stage";

/** The selectors that reach the kit's own markup — nothing of ours is inside. */
export const SELECTORS = {
  meter: '[role="meter"]',
  track: '[data-meter-segment]',
  slice: "[data-meter-segment]",
  legend: 'ol[aria-label="Breakdown"]',
  legendRow: 'ol[aria-label="Breakdown"] > li',
  heading: '[data-mpb-heading]',
  /** The kit's `ScrollArea` frame — the window a capped legend reads through. */
  capFrame: '[data-slot="scrollarea"]',
} as const;

/* ------------------------------------------------------------------ the copy */

/**
 * The frame the page opened with before this page moved onto the engine, kept
 * on purpose: four capsule states, a ceiling of 20, and a heading block.
 */
export const APP_COPY = {
  heading: "Capsules",
  secondary: "across 3 regions",
  total: "20 total",
  error: "Could not reach the registry",
  tooltipHint: "Hover a slice to see its value follow the cursor.",
} as const;

export interface SeriesSeed {
  key: string;
  label: string;
  value: number;
  tone?: string;
  color?: string;
  icon?: string;
  displayValue?: string;
}

/** The pool the playground slices, in the order the bar stacks them. */
export const SERIES_POOL: readonly SeriesSeed[] = [
  { key: "running", label: "Running", value: 12 },
  { key: "paused", label: "Paused", value: 4 },
  { key: "stopped", label: "Stopped", value: 3 },
  { key: "failed", label: "Failed", value: 1 },
  { key: "queued", label: "Queued", value: 2 },
] as const;

/** What `toning: "named"` hands each series, in order. */
export const NAMED_TONES = [
  "emerald",
  "amber",
  "slate",
  "rose",
  "violet",
] as const;

/** What `toning: "raw"` hands each series — the deprecated raw class. */
export const RAW_CLASSES = [
  "bg-rose-500",
  "bg-sky-500",
  "bg-lime-500",
  "bg-orange-500",
  "bg-teal-500",
] as const;

/** What `icons` hands each series, in order. */
export const SERIES_ICONS = [
  "Rocket",
  "Clock",
  "Database",
  "Error",
  "Details",
] as const;

/** The line the page draws when it replaces one of the component's blocks. */
export const CUSTOM_COPY = "The page draws this block itself";

/** The value the ceiling is measured against when the pool is untouched. */
export const FRAME_CEILING = 20;

/** English the kit prints, read from the source rather than retyped here. */
export const KIT_COPY = {
  /** `aria-label={ariaLabel ?? label ?? "Breakdown"}` and the legend's name. */
  fallbackName: "Breakdown",
  /** `emptyMessage`'s documented default. */
  empty: "No items to display.",
  /** The error block's title, always this. */
  errorTitle: "Something went wrong",
  /** The subtitle when `error` is not a string. */
  errorBody: "An unexpected error occurred.",
  /** The character between a tooltip's value and its share. */
  separator: "·",
  /** The control that opens a capped legend while rows are still folded. */
  loadMore: "Load more",
  /** The same control, once the last row is on screen. */
  showLess: "Show less",
} as const;

/** Keys that would be in every catalog if the component asked for a translation. */
export const TRANSLATED_KEYS: readonly string[] = [];

/**
 * What this component prints in English, with the file that owns each one. The
 * snippet test checks both halves: that the string is still in that file, and
 * that no catalog anywhere carries a translation of it.
 */
export const ENGLISH_ONLY = [
  {
    text: KIT_COPY.fallbackName,
    owner: "MultiProgressBar.tsx",
    usedFor: "the meter's name when no heading was given, and the legend's label",
  },
  {
    text: KIT_COPY.empty,
    owner: "MultiProgressBar.tsx",
    usedFor: "the empty block's title when nothing was passed for it",
  },
  {
    text: KIT_COPY.errorTitle,
    owner: "MultiProgressBar.tsx",
    usedFor: "the error block's title, whatever the error was",
  },
  {
    text: KIT_COPY.errorBody,
    owner: "MultiProgressBar.tsx",
    usedFor: "the error block's subtitle when `error` is not a string",
  },
  {
    text: KIT_COPY.loadMore,
    owner: "MultiProgressBar.tsx",
    usedFor:
      "the control under a capped legend, while rows are still folded away",
  },
  {
    text: KIT_COPY.showLess,
    owner: "MultiProgressBar.tsx",
    usedFor: "that control, once every row of the legend is on screen",
  },
] as const;

/** Names a locale could look for and will not find. */
export const NEVER_TRANSLATED = [
  "kit.multiProgressBar",
  "kit.multiProgress",
  "kit.meterGroup",
] as const;

/* ------------------------------------------------------------------- facts */

export interface SliceFact {
  /** The palette class painted on the slice, or the empty string. */
  fill: string;
  /** The inline size the component measured out for it. */
  size: string;
  /** Whether the slice reacts to the pointer at all. */
  hoverable: boolean;
}

export interface LegendRowFact {
  /** The row's text: the value, then the label, then the share. */
  text: string;
  /** Whether a colour dot stands at the row's head. */
  hasDot: boolean;
  /** Whether the row's dot carries the grown, brightened hover treatment. */
  dotRaised: boolean;
  /** Whether an icon stands where the dot would have been. */
  hasIcon: boolean;
}

export interface LegendCapFact {
  /** Whether a `ScrollArea` frame stands where the whole legend used to. */
  windowed: boolean;
  /** The control's own words, or the empty string when there is none. */
  control: string;
  /** `aria-expanded`, read as the attribute the component wrote. */
  expanded: string;
  /** The id the control claims to open, or the empty string. */
  controls: string;
  /** The `max-height` on the frame, as it was frozen, or the empty string. */
  maxHeight: string;
}

export interface MeterFacts {
  /** Whether the meter element is in the document at all. */
  present: boolean;
  /** `aria-label`, which the component resolves from the heading. */
  name: string;
  min: string;
  max: string;
  now: string;
  /** `aria-valuetext`, which names every slice. */
  published: string;
  /** `aria-busy`, or the empty string when the component omitted it. */
  busy: string;
  /** `data-orientation`. */
  orientation: string;
  /** The track's inline size, as the component wrote it. */
  track: string;
  /** The track's own classes, so the reader can see the corner treatment. */
  trackClass: string;
  /** The slices actually drawn, in stacking order. */
  slices: SliceFact[];
  /** The legend rows, which are not the same list as the slices. */
  rows: LegendRowFact[];
  /** The legend's classes, or the empty string when there is no legend. */
  legendClass: string;
  /** The heading block's text, or the empty string when there is none. */
  header: string;
  /** Which of the four blocks is standing where the bar would be. */
  block: "bar" | "skeleton" | "error" | "empty" | "custom" | "none";
  /** How many pulsing placeholders the block drew. */
  pulse: number;
  /** Whether the spread of leftover attributes landed on the meter. */
  idOnMeter: string;
  /** What the legend's window looks like, if `maxVisibleLabels` opened one. */
  cap: LegendCapFact;
}

export const EMPTY_FACTS: MeterFacts = {
  present: false,
  name: "",
  min: "",
  max: "",
  now: "",
  published: "",
  busy: "",
  orientation: "",
  track: "",
  trackClass: "",
  slices: [],
  rows: [],
  legendClass: "",
  header: "",
  block: "none",
  pulse: 0,
  idOnMeter: "",
  cap: {
    windowed: false,
    control: "",
    expanded: "",
    controls: "",
    maxHeight: "",
  },
};

/** The inline size the component wrote, in the order the reader would say it. */
const sizeOf = (node: Element | null): string => {
  if (!(node instanceof HTMLElement)) return "";
  const parts: string[] = [];
  if (node.style.height) parts.push(`height: ${node.style.height}`);
  if (node.style.width) parts.push(`width: ${node.style.width}`);
  return parts.join("; ");
};

/**
 * Read the meter, the track, the slices and the legend out of a rendered stage.
 *
 * `scope` is the fixture's own wrapper, so a page with two bars on it can still
 * be read one at a time.
 */
export function meterFactsOf(scope: HTMLElement | null): MeterFacts {
  if (!scope) return EMPTY_FACTS;
  const meter = scope.querySelector<HTMLElement>(SELECTORS.meter);
  if (!meter) return { ...EMPTY_FACTS, present: false };

  /* The track is the only element in the bar carrying the inset shadow; the
     skeleton's placeholder is rounded but not inset, and exists when this does
     not. Finding it without help from the slices matters: a bar whose every
     value sits at or below the floor draws a track and no slice at all. */
  const track = meter.querySelector<HTMLElement>("div.shadow-inner");
  const slices = Array.from(
    meter.querySelectorAll<HTMLElement>(SELECTORS.slice),
  ).map((slice) => ({
    fill:
      Array.from(slice.classList)
        .filter((token) => token.startsWith("bg-") && token.endsWith("-500"))
        .join(" ") || "",
    size: sizeOf(slice),
    hoverable: slice.className.includes("cursor-pointer"),
  }));

  const legend = meter.querySelector<HTMLElement>(SELECTORS.legend);
  const rows = Array.from(
    meter.querySelectorAll<HTMLElement>(SELECTORS.legendRow),
  ).map((row) => {
    const dot = row.querySelector<HTMLElement>("span[aria-hidden='true']");
    /* The dot is the aria-hidden span; an icon sits in a plain flex wrapper
       taking the dot's place, so the two are told apart by shape of markup. */
    const iconWrap = Array.from(row.querySelectorAll("span")).find(
      (span) =>
        span.className.split(" ").includes("flex") &&
        span.className.split(" ").includes("items-center"),
    );
    return {
      text: row.textContent?.trim() ?? "",
      hasDot: dot !== null && dot.className.includes("rounded-full"),
      dotRaised: dot !== null && dot.className.includes("brightness-110"),
      hasIcon: iconWrap !== null,
    };
  });

  const header = meter.firstElementChild?.className.includes("mb-2")
    ? (meter.firstElementChild?.textContent?.trim() ?? "")
    : "";

  /* A capped legend puts the list inside the kit's own ScrollArea frame and
     the control beside it, never inside it — so the control is read from the
     frame's parent, which is the only place it can be. */
  const capFrame = meter.querySelector<HTMLElement>(SELECTORS.capFrame);
  const capButton =
    capFrame?.parentElement?.querySelector<HTMLButtonElement>("button") ??
    null;

  const pulse = meter.querySelectorAll(".animate-pulse").length;
  const hasTrack = track !== null;
  const hasSkeletonTrack = Array.from(meter.querySelectorAll("div")).some(
    (node) => node.className.includes("animate-pulse") && node.className.includes("rounded-full"),
  );
  const errorBlock = meter.textContent?.includes(KIT_COPY.errorTitle) ?? false;
  const emptyBlock = meter.textContent?.includes(KIT_COPY.empty) ?? false;
  const customBlock =
    meter.querySelector("[data-mpb-custom]") !== null;

  const block: MeterFacts["block"] = customBlock
    ? "custom"
    : errorBlock
      ? "error"
      : emptyBlock
        ? "empty"
        : hasSkeletonTrack && !hasTrack
          ? "skeleton"
          : hasTrack
            ? "bar"
            : "none";

  return {
    present: true,
    name: meter.getAttribute("aria-label") ?? "",
    min: meter.getAttribute("aria-valuemin") ?? "",
    max: meter.getAttribute("aria-valuemax") ?? "",
    now: meter.getAttribute("aria-valuenow") ?? "",
    published: meter.getAttribute("aria-valuetext") ?? "",
    busy: meter.getAttribute("aria-busy") ?? "",
    orientation: meter.getAttribute("data-orientation") ?? "",
    track: sizeOf(track),
    trackClass: track?.className ?? "",
    slices,
    rows,
    legendClass: legend?.className ?? "",
    header,
    block,
    pulse,
    idOnMeter: meter.getAttribute("id") ?? "",
    cap: {
      windowed: capFrame !== null,
      control: capButton?.textContent?.trim() ?? "",
      expanded: capButton?.getAttribute("aria-expanded") ?? "",
      controls: capButton?.getAttribute("aria-controls") ?? "",
      maxHeight: capFrame?.style.maxHeight ?? "",
    },
  };
}

/** The placeholder the playground shows for the empty message's own default. */
export const EMPTY_MESSAGE_PLACEHOLDER = KIT_COPY.empty;

export function sameFacts(a: MeterFacts, b: MeterFacts): boolean {
  if (a.present !== b.present) return false;
  if (a.block !== b.block || a.pulse !== b.pulse) return false;
  if (
    a.name !== b.name ||
    a.min !== b.min ||
    a.max !== b.max ||
    a.now !== b.now ||
    a.published !== b.published ||
    a.busy !== b.busy ||
    a.orientation !== b.orientation ||
    a.track !== b.track ||
    a.legendClass !== b.legendClass ||
    a.header !== b.header ||
    a.idOnMeter !== b.idOnMeter ||
    a.cap.windowed !== b.cap.windowed ||
    a.cap.control !== b.cap.control ||
    a.cap.expanded !== b.cap.expanded ||
    a.cap.controls !== b.cap.controls ||
    a.cap.maxHeight !== b.cap.maxHeight
  ) {
    return false;
  }
  if (a.slices.length !== b.slices.length || a.rows.length !== b.rows.length) {
    return false;
  }
  return a.slices.every(
    (slice, i) =>
      slice.fill === b.slices[i]?.fill &&
      slice.size === b.slices[i]?.size &&
      slice.hoverable === b.slices[i]?.hoverable,
  ) && a.rows.every(
    (row, i) =>
      row.text === b.rows[i]?.text &&
      row.hasDot === b.rows[i]?.hasDot &&
      row.dotRaised === b.rows[i]?.dotRaised &&
      row.hasIcon === b.rows[i]?.hasIcon,
  );
}

/**
 * The line under the stage, in the reader's language rather than the DOM's.
 * It says what the meter published and what was drawn, because those two are
 * not the same list: a series at or below the floor keeps its legend row.
 */
export function captionOf(facts: MeterFacts): string {
  if (!facts.present) return "Nothing rendered yet.";
  if (facts.block === "error") {
    return `The bar gave way to the error block, and the meter still publishes a figure: ${facts.now} between ${facts.min} and ${facts.max}.`;
  }
  if (facts.block === "empty") {
    return `No series, so no bar: the empty block stands in, and the meter still carries the range and an empty value text.`;
  }
  if (facts.block === "skeleton") {
    return `A skeleton of the bar and its legend, ${facts.pulse} pulsing placeholders, with the meter marked busy and still publishing ${facts.now}.`;
  }
  if (facts.block === "custom") {
    return `The page's own content stands in for the block, and the meter around it is untouched: ${facts.now} named ${facts.name}.`;
  }
  const drawn =
    facts.slices.length === facts.rows.length
      ? `${facts.slices.length} slices for ${facts.rows.length} legend rows`
      : `${facts.slices.length} slices for ${facts.rows.length} legend rows — the rows with no slice are the ones at or below the floor`;
  const named = facts.published
    ? `naming ${facts.published}`
    : `publishing no value text at all`;
  /* The rows read here are the ones standing in the document, which under a
     cap is a page of the legend rather than all of it. */
  const windowed = facts.cap.windowed
    ? `, ${facts.rows.length} of them open in a window with a “${facts.cap.control}” control`
    : "";
  return `${drawn}${windowed}, ${named}, on a ${facts.orientation} track of ${facts.track}.`;
}

/* ------------------------------------------------------------------ tables */

export const METER_TABLE_TITLES = [
  "MultiProgressBar",
  "A series",
  "What the component takes away",
] as const;

/** Shapes in `A11ySections`, kept loose here so the file needs no React import. */
export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: string;
}

export const METER_TABLES: PropDoc[][] = [
  [
    {
      name: "series",
      type: "MultiProgressBarSeries[]",
      description:
        "The breakdown itself. Required, and an empty array is a different thing from a missing one: an empty array draws the empty block, while the bar's own values never reach the DOM as text — they reach it as widths and as the published value text.",
    },
    {
      name: "label",
      type: "string",
      description:
        "The heading above the bar, and the meter's accessible name unless ariaLabel overrides it. Also what decides whether a heading block exists at all, together with the two below.",
    },
    {
      name: "labelClassName",
      type: "string",
      description:
        "On the heading. A text colour in here suppresses the one the surrounding surface chose, which is what hasTextColor exists to notice.",
    },
    {
      name: "secondaryLabel",
      type: "ReactNode",
      description:
        "The muted line under the heading. Its own class hook is secondaryLabelClassName, with the same colour rule.",
    },
    {
      name: "totalLabel",
      type: "ReactNode",
      description:
        "Right-aligned in the heading block, on the surface's muted tone. Nothing computes it for you: it is the one number in the header the reader of the component has to format.",
    },
    {
      name: "min",
      type: "number",
      default: "0",
      description:
        "The floor. Published as aria-valuemin unchanged, and subtracted from every value before the share is measured, so a value below it lands on zero width.",
    },
    {
      name: "max",
      type: "number",
      default: "100",
      description:
        "The ceiling, taken as max if present, then total, then 100. Published as aria-valuemax. A ceiling equal to the floor is pinned to a span of 1 rather than dividing by zero.",
    },
    {
      name: "total",
      type: "number",
      description:
        "Deprecated name for max, still read when max is absent. Both are accepted on the same element and max wins, so a call site carrying both is silently governed by max.",
    },
    {
      name: "size",
      type: "ControlSize",
      default: '"md"',
      description:
        "One of the kit's five. Each brings a track thickness in pixels and three type sizes — for the heading, for the legend, and for the dot that stands at each legend row's head.",
    },
    {
      name: "barSize",
      type: "number",
      description:
        "Exact thickness in pixels, overriding the one size picked. Read as the width when the bar is vertical, which is also when height becomes meaningful.",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description:
        "Which way the stack runs. Also written to data-orientation on the meter, so a stylesheet can find the axis without a class of its own.",
    },
    {
      name: "height",
      type: "string | number",
      default: '"200px"',
      description:
        "The track's length when the bar is vertical; ignored horizontally, where the track runs the width it is given. A number becomes pixels.",
    },
    {
      name: "labelPosition",
      type: '"start" | "end"',
      default: '"end"',
      description:
        "Which side of the bar the legend sits on — below and above for a horizontal bar, the near and far side for a vertical one. Implemented by reversing the flex direction.",
    },
    {
      name: "labelOrientation",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description:
        "Whether the legend rows run as a wrapping row or as a column. Independent of the bar's own orientation, so a horizontal bar may well carry a column of rows.",
    },
    {
      name: "showLabels",
      type: "boolean",
      default: "true",
      description:
        "Whether the legend exists. The legend is an ordered list named Breakdown, so turning it off removes a landmark rather than some decoration.",
    },
    {
      name: "hideLegend",
      type: "boolean",
      default: "false",
      description:
        "Deprecated way to say the same thing. The legend is drawn when showLabels is true and this is false, so either one alone is enough to hide it.",
    },
    {
      name: "showPercent",
      type: "boolean",
      default: "false",
      description:
        "Adds each share, rounded, in brackets to the legend row. The published value text carries the unrounded one, so the two never read identically.",
    },
    {
      name: "maxVisibleLabels",
      type: "number",
      description:
        "Opens the legend at this many rows and hands the rest to the control under the window, which brings them a page at a time and turns into the folding control once the last row is in. The window is capped at the height the first page measured, so the control stands outside it and costs the legend none of its space — four rows' height plus a control, never three rows plus a control. The control carries `aria-expanded` and names the list with `aria-controls`. Left out, or zero or less, every row renders as it always did: no wrapper, no scroller, nothing measured.",
    },
    {
      name: "loadMoreLabel",
      type: "string",
      default: '"Load more"',
      description:
        "The words on the control while rows are still folded away. English in every locale, like the four the error and empty blocks print — this component asks the dictionary for nothing.",
    },
    {
      name: "showLessLabel",
      type: "string",
      default: '"Show less"',
      description:
        "The same control once every row is on screen. Folding is not the mirror of opening: the rows below the reader go away, so the window is sent back to the top of its first page rather than left holding an offset into rows that no longer exist.",
    },
    {
      name: "ariaLabel",
      type: "string",
      description:
        "The meter's name, in front of the heading. Without either, the meter is named Breakdown — never unnamed.",
    },
    {
      name: "loading",
      type: "boolean",
      default: "false",
      description:
        "Draws a skeleton shaped like the bar and its legend, and marks the meter busy. The range and the figure the component knows stay published while it shows.",
    },
    {
      name: "loadingState",
      type: "ReactNode",
      description:
        "Replaces the skeleton. Nothing else changes: the heading block and the meter around it are the component's, not the caller's.",
    },
    {
      name: "error",
      type: "ReactNode | null",
      description:
        "Any truthy value swaps the bar for the error block. A string becomes that block's subtitle; anything else gets a fixed one.",
    },
    {
      name: "errorState",
      type: "ReactNode",
      description:
        "Replaces the error block entirely, in which case the title and subtitle the component would have passed are never rendered.",
    },
    {
      name: "emptyMessage",
      type: "string",
      default: '"No items to display."',
      description:
        "The title of the block drawn when the series array is empty. English in every locale, like the three strings the component passes to the error block.",
    },
    {
      name: "emptyState",
      type: "ReactNode",
      description:
        "Replaces the empty block, and with it the only line of text the component would have printed for itself.",
    },
    {
      name: "className",
      type: "string",
      description:
        "On the meter element itself, after a w-full the component always applies. It is the meter, not a wrapper, so a border here sits around the heading too.",
    },
    {
      name: "…every other div attribute",
      type: "HTMLAttributes<HTMLDivElement>",
      description:
        "Spread onto the meter, which is how an id, a data attribute or a title reaches it. Exactly one name is taken out of them — see the third table.",
    },
  ],
  [
    {
      name: "key",
      type: "string",
      description:
        "Identifies the series. It is what the hover state compares, so two series sharing a key light up together and share a tooltip.",
    },
    {
      name: "label",
      type: "string",
      description:
        "The row's text, and the first line of the tooltip. Also part of the published value text, which is how a slice keeps its name without a pointer.",
    },
    {
      name: "value",
      type: "number",
      description:
        "The quantity this series contributes. Measured against the floor and the ceiling, never against the sum, so shares do not have to add to a hundred — but their widths are scaled together if they overflow the track.",
    },
    {
      name: "tone",
      type: "TrueColor",
      description:
        "The series' accent. Omit it and one is taken from the kit's ordered palette by position, which is a pure function of how many series there are.",
    },
    {
      name: "color",
      type: "string",
      description:
        "Deprecated: a raw Tailwind class used as the fill, and still the winner over tone. A class from outside the palette cannot be dimmed or safelisted with the rest, which is why it is on the way out.",
    },
    {
      name: "displayValue",
      type: "ReactNode",
      description:
        "What the legend and the tooltip print instead of the raw value. The published value text still carries the raw number, because that is the figure the meter is claiming.",
    },
    {
      name: "icon",
      type: "Parameters<IconRenderer>[0]",
      description:
        "Drawn in the row where the colour dot would stand, tinted with the series' accent. The slice keeps the fill either way.",
    },
    {
      name: "labelClassName",
      type: "string",
      description:
        "Declared on a series and never read — the only prop in this component that goes nowhere. The heading's labelClassName is a different prop, on the component, and does work.",
    },
  ],
  [
    {
      name: "color",
      type: "string",
      description:
        "Left out of the div attributes so a series' colour cannot be confused with the bar's. The per-series one still exists, and is itself deprecated.",
    },
    {
      name: "…everything else",
      type: "HTMLAttributes<HTMLDivElement>",
      description:
        "Everything else a div takes is accepted and lands on the meter element, including id, role-free data attributes and title. Only the one name above is removed.",
    },
  ],
];

/* -------------------------------------------------------------------- keys */

export interface KeyboardBinding {
  keys: string[];
  action: string;
}

/**
 * The one honest row. Neither file contains a key handler, so the bar is not a
 * control and no key is bound to it. `maxVisibleLabels` is the single case in
 * which anything inside the meter takes focus at all.
 */
export const METER_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Goes straight past the bar while the whole legend is on screen: no slice, no legend row, no tooltip takes focus, so the reader moves from whatever precedes it to whatever follows. The one exception is maxVisibleLabels — the control that opens the rest of the legend is a real button, and the window its rows scroll through joins the tab order while they overflow.",
  },
];

/** Keys a reader might reach for, because a slider would answer them. */
export const METER_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
    action:
      "Nothing on the bar, and the stack cannot be walked, so the only route to a single slice's figure is the value text the meter publishes. A capped legend answers them the browser's own way when the window holds focus: arrows, Page Up and Page Down move the folded rows.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Nothing to activate on the bar: the slices answer the pointer alone, and the legend rows are list items styled to look clickable rather than controls. The one control this component owns is the capped legend's, and pressing it brings the next page of rows.",
  },
  {
    keys: ["Home", "End"],
    action:
      "Nothing on the bar. A meter reports a range; it does not let the reader move along it. A focused legend window scrolls to its first and last open row, which is the scroller behaving, not the meter.",
  },
  {
    keys: ["Esc"],
    action:
      "Nothing to dismiss. The tooltip follows the cursor and disappears when the pointer leaves the slice, so it was never modal in the first place.",
  },
];

/* ---------------------------------------------------------------- excerpts */

/** One quoted line per entry, verbatim from the file named in the header. */
export function excerpt(file: string, lines: readonly string[]): string[] {
  return [`// ${file}`, ...lines];
}

export const METER_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  // A stacked bar is a breakdown of one quantity, so it is a `meter` — and the",
  "  // value text names every slice, because the numbers otherwise exist only",
  "  // inside a hover tooltip.",
  '      role="meter"',
  "      aria-label={ariaLabel ?? label ?? \"Breakdown\"}",
  "      aria-valuemin={min}",
  "      aria-valuemax={upper}",
  "      aria-valuenow={sum}",
  "      aria-valuetext={summary || undefined}",
  "      aria-busy={loading || undefined}",
  "      data-orientation={orientation}",
]);

export const SUMMARY_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  const summary = segments",
  "    .map((s) => `${s.label}: ${s.value} (${s.pct.toFixed(1)}%)`)",
  '    .join(", ");',
]);

export const SLICE_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "    const raw = resolvedSeries",
  "      .filter((s) => s.value > 0)",
  "      .map((s) => {",
  "        const p = ((s.value - min) / range) * 100;",
  "        return {",
  "          ...s,",
  "          pct: Math.max(0, Math.min(100, Number.isFinite(p) ? p : 0)),",
  "        };",
  "      });",
  "    const totalPct = raw.reduce((acc, s) => acc + s.pct, 0);",
  "    const factor = totalPct > 100 ? 100 / totalPct : 1;",
]);

export const UPPER_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  // `total` is the old name for the upper bound.",
  "  const upper = max ?? total ?? 100;",
  "  // A degenerate range would divide by zero; pin it to 1 so the share stays finite.",
  "  const range = upper - min || 1;",
  "  const sum = series.reduce(",
  "    (acc, s) => acc + (Number.isFinite(s.value) ? s.value : 0),",
  "    0,",
  "  );",
]);

export const LEGEND_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  const legendVisible = showLabels && !hideLegend;",
  '      aria-label="Breakdown"',
  "            onMouseEnter={() => setHoveredKey(s.key)}",
  "            onMouseLeave={() => setHoveredKey(null)}",
  "              {s.displayValue ?? s.value}",
  "            {s.label}",
  "              <span className={text.muted}>({Math.round(pct)}%)</span>",
]);

export const TOOLTIP_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  const handleSegmentEnter = (key: string, e: React.MouseEvent) => {",
  "    setHoveredKey(key);",
  "    setTooltip({ key, x: e.clientX, y: e.clientY });",
  "  };",
  "  const tooltipSegment = tooltip",
  "    ? segments.find((s) => s.key === tooltip.key)",
  "    : null;",
  '            className="pointer-events-none fixed z-[9999]"',
  "                {tooltipSegment.pct.toFixed(1)}%",
  "          document.body,",
]);

export const SIZE_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  md: { track: 10, label: \"text-sm\", meta: \"text-xs\", dot: \"w-2 h-2\", dotActive: \"w-3 h-3\" },",
  "  const tokens = SIZE_TOKENS[size] ?? SIZE_TOKENS.md;",
  "  const thickness = barSize ?? tokens.track;",
]);

export const PALETTE_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "    const palette = getColorPaletteNames(series.length);",
  "      const tone = s.tone ?? palette[i];",
  "        // A raw `color` class still wins, so existing call sites keep working.",
  "        fill: s.color ?? `bg-${tone}-500`,",
  "        tint: `text-${tone}-600 dark:text-${tone}-400`,",
]);

export const CYCLE_EXCERPTS: string[] = excerpt("common/theme/randomThemeColor.ts", [
  "// Ordered spectrum colors from TrueColor — used as the primary palette before falling back to random.",
  "  Array.from(",
  "    { length: count },",
  "    (_, i) => THEME_MULTI_COLORS[i % THEME_MULTI_COLORS.length],",
  "  );",
]);

export const STATES_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  const content = loading ? (",
  "    (loadingState ?? skeleton)",
  "  ) : error ? (",
  '        title="Something went wrong"',
  '          typeof error === "string" ? error : "An unexpected error occurred."',
  "  ) : series.length === 0 ? (",
  '      <EmptyState variant="plain" icon="ViewGrid" title={emptyMessage} showIcon />',
  "  );",
]);

export const SKELETON_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  '  "animate-pulse bg-black/10 motion-reduce:animate-none dark:bg-white/10";',
  "        // Mirrors the content layout — legend on the cross axis.",
]);

export const CATALOG_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "import React, {",
  "  useLayoutEffect,",
  'import { createPortal } from "react-dom";',
  'import ScrollArea from "./ScrollArea";',
  'import Button from "./Button";',
  'import { getColorPaletteNames } from "../theme";',
  'import { useSurfaceText } from "../contexts/SurfaceContext";',
  'import EmptyState from "./EmptyState";',
]);

/**
 * The capped legend: what opens it, what holds the window open at one height,
 * and what the control does to each.
 */
export const CAP_EXCERPTS: string[] = excerpt("MultiProgressBar.tsx", [
  "  const totalRows = resolvedSeries.length;",
  "  const firstPage = Math.min(maxVisibleLabels ?? 0, totalRows);",
  "  const shownCount = capped",
  "    ? Math.min(Math.max(visibleCount, firstPage), totalRows)",
  "    : totalRows;",
  "  const hasMore = capped && shownCount < totalRows;",
  "    if (!capped) return;",
  "    if (!node || node.children.length !== firstPage) return;",
  "    const height = node.offsetHeight;",
  "    if (height > 0) setFrozenMaxPx(height);",
  "    ? resolvedSeries.slice(0, shownCount)",
  '          variant="hover"',
  "          horizontal={false}",
  "            frozenMaxPx != null ? { maxHeight: frozenMaxPx } : undefined",
  "            aria-expanded={!hasMore}",
  "            aria-controls={listId}",
  "                  Math.min(count + (maxVisibleLabels ?? 0), totalRows),",
  "              if (viewportRef.current) viewportRef.current.scrollTop = 0;",
  "            {hasMore ? loadMoreLabel : showLessLabel}",
]);

/* ------------------------------------------------------------- the report */

export const FACT_LABELS = {
  name: "Meter named",
  floor: "Floor published",
  ceiling: "Ceiling published",
  figure: "Figure published",
  valueText: "Value text",
  busy: "Busy",
  axis: "Axis",
  track: "Track",
  slices: "Slices drawn",
  widths: "Slice widths",
  fills: "Fills",
  legend: "Legend rows",
  cap: "Legend window",
  header: "Heading block",
  block: "Block in place",
  hover: "Hover",
  nameless: "Fallback name",
} as const;

export interface FactRow {
  label: string;
  read: string;
}

const BLOCK_NAMES: Record<MeterFacts["block"], string> = {
  bar: "The bar itself",
  skeleton: "A skeleton of the bar and its legend",
  error: "The error block",
  empty: "The empty block",
  custom: "The page's own content",
  none: "Nothing at all",
};

export function factRowsOf(facts: MeterFacts): FactRow[] {
  const rows: FactRow[] = [
    {
      label: FACT_LABELS.name,
      read: facts.name ? `“${facts.name}”` : "No meter element",
    },
    {
      label: FACT_LABELS.floor,
      read: facts.min === "" ? "No aria-valuemin" : facts.min,
    },
    {
      label: FACT_LABELS.ceiling,
      read: facts.max === "" ? "No aria-valuemax" : facts.max,
    },
    {
      label: FACT_LABELS.figure,
      read: facts.now === "" ? "No aria-valuenow" : facts.now,
    },
    {
      label: FACT_LABELS.valueText,
      read: facts.published || "Nothing — no slice to name",
    },
    {
      label: FACT_LABELS.busy,
      read: facts.busy === "true" ? "The meter says it is busy" : "Silent",
    },
    {
      label: FACT_LABELS.axis,
      read: facts.orientation || "No data-orientation",
    },
    {
      label: FACT_LABELS.track,
      read: facts.track || "No track drawn",
    },
    {
      label: FACT_LABELS.slices,
      read:
        facts.slices.length === 0
          ? "None"
          : `${facts.slices.length}`,
    },
    {
      label: FACT_LABELS.widths,
      read:
        facts.slices.length === 0
          ? "Nothing to measure"
          : facts.slices.map((slice) => slice.size || "no size").join(", "),
    },
    {
      label: FACT_LABELS.fills,
      read:
        facts.slices.length === 0
          ? "Nothing painted"
          : facts.slices.map((slice) => slice.fill || "no class").join(", "),
    },
    {
      label: FACT_LABELS.legend,
      read:
        facts.rows.length === 0
          ? "No legend"
          : facts.rows.map((row) => row.text).join(", "),
    },
    {
      label: FACT_LABELS.cap,
      read: facts.cap.windowed
        ? `${facts.rows.length} open rows in a ${facts.cap.maxHeight || "unmeasured"} window, under a “${facts.cap.control}” control`
        : "Every row stands in the document — nothing folded, nothing to open",
    },
    {
      label: FACT_LABELS.header,
      read: facts.header || "No heading block",
    },
    {
      label: FACT_LABELS.block,
      read: BLOCK_NAMES[facts.block],
    },
    {
      label: FACT_LABELS.hover,
      read: facts.slices.every((slice) => slice.hoverable)
        ? "Every slice answers the pointer; none of them answers the keyboard"
        : "Some slices carry no pointer handlers",
    },
  ];
  if (facts.idOnMeter) {
    rows.push({ label: FACT_LABELS.nameless, read: `id ${facts.idOnMeter} landed on the meter` });
  }
  return rows;
}
