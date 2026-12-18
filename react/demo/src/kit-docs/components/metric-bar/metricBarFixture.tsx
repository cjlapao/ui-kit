/**
 * Everything the Metric Bar page tells a reader that is not an example.
 *
 * The component is twenty lines over `Progress`, so almost every fact here was
 * read in one of three places: `MetricBar.tsx` for what the wrapper hands over,
 * `Progress.tsx` for what the bar then does with it, and `react/src/styles.css`
 * for the motion. The stage's report is read out of the rendered document by
 * the same `barFactsOf` the stage itself uses, so a line cannot flatter the
 * knobs.
 */
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";

/* --------------------------------------------------------------- the stage */

export const ROOT_ATTR = "data-mb-root";
export const STAGE_ATTR = "data-mb-stage";
export const BAR_ATTR = "data-mb-bar";
export const CAPTION_ATTR = "data-mb-caption";
export const REPORT_ATTR = "data-mb-report";
export const FACT_ATTR = "data-mb-fact";
export const STAGE_CLASS = "kit-docs-metric-bar-stage";

/** Stable hooks the preview test reaches for — ARIA and structure, never CSS. */
export const SELECTORS = {
  bar: '[role="progressbar"]',
  shimmer: '[aria-hidden="true"][class*="progress-shimmer"]',
  stripes: '[aria-hidden="true"][class*="progress-stripes"]',
  sweep: '[class*="progress-indeterminate"]',
  button: "button",
  heading: "h3",
} as const;

export const STAGE_CAPTION = "Disk usage, on the row you assembled";

export const STAGE_HINT =
  "The report under the row is read out of the rendered document, not from the " +
  "knobs: what the bar is named by, what it announces, how wide the fill was " +
  "told to be, and which overlays the motion props actually drew. The reading " +
  "on the right is display text only — the fill comes from the percentage, and " +
  "the two can disagree on purpose.";

/** The application's own words — the row draws them, it does not own them. */
export const APP_COPY = {
  label: "Disk usage",
  /** The frame's original reading: derived from the fill, as the page had it. */
  derived: (percentage: number) => `${Math.round(percentage * 0.2)} / 20 GB`,
  freeForm: "12 / 20 GB",
} as const;

/**
 * Words the bar prints itself. There are exactly two, and both come from
 * `Progress.tsx`, not from this component.
 */
export const BAR_COPY = {
  /** The reading when work is happening but its extent is unknown. */
  indeterminate: "…",
  /** What `Progress` appends when no `formatValue` was handed one. */
  percentSuffix: "%",
} as const;

/** The dictionary keys the folder asks for. There are none, and that is the finding. */
export const TRANSLATED_KEYS: readonly { key: string; usedFor: string }[] = [];

/**
 * What a page in another language still gets in English. Neither of these is a
 * `MetricBar` literal — they are `Progress`’s, which is what makes them easy to
 * miss: the caption and the reading are the caller’s, so they translate with
 * the page, and these two are not.
 */
export const ENGLISH_ONLY = [
  {
    text: BAR_COPY.indeterminate,
    owner: "Progress.tsx",
    usedFor: "the value cell while the extent is unknown",
  },
  {
    text: BAR_COPY.percentSuffix,
    owner: "Progress.tsx",
    usedFor: "the text announced when no reading was supplied",
  },
] as const;

/** Keys no catalog has, because nothing in this path asks the dictionary. */
export const NEVER_TRANSLATED = [
  BAR_COPY.indeterminate,
  BAR_COPY.percentSuffix,
] as const;

/* --------------------------------------------------------------- the facts */

export interface BarFacts {
  /** Whether the header row was drawn at all. */
  header: boolean;
  /** The caption’s text, read out of the element the bar points at. */
  namedFrom: string;
  /** The `aria-labelledby` id, or "" when the bar has no name. */
  nameRef: string;
  /** The reading on the right, or "" when there is none. */
  readout: string;
  valueNow: string;
  valueMin: string;
  valueMax: string;
  /** What a screen reader is told instead of the number. */
  valueText: string;
  /** The fill’s own width, as the style says it. */
  fill: string;
  /** The track’s height class — the only trace `size` leaves in jsdom. */
  thickness: string;
  corner: string;
  shimmer: boolean;
  stripes: boolean;
  pulse: boolean;
  sweep: boolean;
  duration: string;
  direction: string;
  /** Whether the tone reached the bar’s own classes. */
  tinted: boolean;
}

export const EMPTY_FACTS: BarFacts = {
  header: false,
  namedFrom: "",
  nameRef: "",
  readout: "",
  valueNow: "",
  valueMin: "",
  valueMax: "",
  valueText: "",
  fill: "",
  thickness: "",
  corner: "",
  shimmer: false,
  stripes: false,
  pulse: false,
  sweep: false,
  duration: "",
  direction: "",
  tinted: false,
};

const token = (node: Element | null, prefix: string): string => {
  if (!node) return "";
  const found = Array.from(node.classList).find((name) => name.startsWith(prefix));
  return found ?? "";
};

export function barFactsOf(root: Element | null, tint = ""): BarFacts {
  if (!root) return EMPTY_FACTS;
  const scope = root.querySelector(`[${BAR_ATTR}]`) ?? root;
  const bar = scope.querySelector<HTMLElement>(SELECTORS.bar);
  if (!bar) return EMPTY_FACTS;
  const row = bar.previousElementSibling;
  const labelId = bar.getAttribute("aria-labelledby") ?? "";
  /* The header row holds the caption and the reading, in that order, and the
     caption is the element the bar points at. The reading is whatever else is in
     there — which is why a row holding only a caption has no reading. */
  const cells = row ? Array.from(row.children) : [];
  const named = labelId
    ? scope.querySelector<HTMLElement>(`[id="${labelId.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`)
    : null;
  const valueCell = [...cells].reverse().find((node) => node !== named) ?? null;
  const fill = bar.firstElementChild as HTMLElement | null;
  const styles = bar.style;
  const classes = fill ? Array.from(fill.classList).join(" ") : "";
  const tinted =
    tint.length > 0 &&
    `${bar.className} ${classes}`.toLowerCase().includes(tint.toLowerCase());
  return {
    header: !!row,
    namedFrom: named?.textContent?.trim() ?? "",
    nameRef: labelId,
    readout: valueCell?.textContent?.trim() ?? "",
    valueNow: bar.getAttribute("aria-valuenow") ?? "",
    valueMin: bar.getAttribute("aria-valuemin") ?? "",
    valueMax: bar.getAttribute("aria-valuemax") ?? "",
    valueText: bar.getAttribute("aria-valuetext") ?? "",
    fill: fill?.style.width ?? "",
    thickness: token(bar, "h-"),
    corner: token(bar, "rounded"),
    shimmer: !!bar.querySelector(SELECTORS.shimmer),
    stripes: !!bar.querySelector(SELECTORS.stripes),
    pulse: classes.includes("animate-pulse"),
    sweep: !!bar.querySelector(SELECTORS.sweep),
    duration: styles.getPropertyValue("--progress-duration").trim(),
    direction: styles.getPropertyValue("--progress-direction").trim(),
    tinted,
  };
}

export function sameFacts(a: BarFacts, b: BarFacts): boolean {
  return (
    a.header === b.header &&
    a.namedFrom === b.namedFrom &&
    a.nameRef === b.nameRef &&
    a.readout === b.readout &&
    a.valueNow === b.valueNow &&
    a.valueMin === b.valueMin &&
    a.valueMax === b.valueMax &&
    a.valueText === b.valueText &&
    a.fill === b.fill &&
    a.thickness === b.thickness &&
    a.corner === b.corner &&
    a.shimmer === b.shimmer &&
    a.stripes === b.stripes &&
    a.pulse === b.pulse &&
    a.sweep === b.sweep &&
    a.duration === b.duration &&
    a.direction === b.direction &&
    a.tinted === b.tinted
  );
}

/** One sentence saying what the stage is looking at, in the reader’s words. */
export function captionOf(facts: BarFacts): string {
  if (!facts.valueNow) {
    const reading =
      facts.readout === "" ? "no reading was asked for" : `the reading says “${facts.readout}”`;
    return `Indeterminate: no figure is published, the bar sweeps, and ${reading}.`;
  }
  const named = facts.namedFrom
    ? `named by “${facts.namedFrom}”`
    : "announced as just a progress bar";
  const overlays = [
    facts.shimmer && "a shimmer",
    facts.stripes && "stripes",
    facts.pulse && "a pulse",
  ]
    .filter(Boolean)
    .join(" and ");
  const motion = overlays ? `; ${overlays} drawn` : "; no overlay drawn";
  return `A bar at ${facts.fill || "an unknown width"}, ${named}, announcing “${facts.valueText}”${motion}.`;
}

/* ------------------------------------------------------------- prop tables */

export const BAR_TABLE_TITLES = [
  "MetricBar",
  "What the wrapper hands straight to Progress",
  "What MetricBar takes away",
] as const;

export const BAR_TABLES: PropDoc[][] = [
  /* 1 — the component’s own props. */
  [
    {
      name: "label",
      type: "ReactNode",
      description: "Required. The caption on the left, and the bar’s accessible name: `Progress` points `aria-labelledby` at the element holding it. A `role=\"progressbar\"` with no name is announced as just “progress bar”, which is the whole reason this component delegates its header. Leave it `undefined` anyway — the type allows it — and the header row is not drawn at all, the reading with it.",
    },
    {
      name: "value",
      type: "ReactNode",
      description: "Free-form display text on the right — “12 / 20 GB”, “4 runs”, “87%”. It is not the geometry: the fill comes from `percentage`. It is also the switch: the reading cell exists exactly when this is not `undefined`, so there is no way to show the computed percentage visibly, though `aria-valuetext` still carries it.",
    },
    {
      name: "percentage",
      type: "number",
      description: "Required. The fill. Handed to `Progress` as its `value`, which means it is clamped between `min` and `max` before it becomes a width — pass `min{40} max{80}` and a percentage of 20 fills nothing at all.",
    },
    {
      name: "color",
      type: "TrueColor",
      description: "The bar’s colour. `tone` answers first, so supplying both makes this one dead; with neither, the bar is `blue`.",
    },
    {
      name: "tone",
      type: "TrueColor",
      description: "Alias for `color`, named the way the input family names it, and the one that wins: the wrapper resolves `tone ?? color ?? \"blue\"` and hands the result to `Progress` as `color`. It never reaches `Progress`’s own `tone`.",
    },
    {
      name: "size",
      type: "ControlSize",
      description: "The track’s thickness, from `HEIGHTS`: `xs` 0.25rem, `sm` 0.375rem, `md` 0.5rem, `lg` 0.75rem, `xl` 1rem. An unknown value falls back to `md`. This is the wrapper’s own default — `sm`, where `Progress` itself starts at `md`.",
      default: "\"sm\"",
    },
    {
      name: "className",
      type: "string",
      description: "The wrapper’s, as long as there is a caption — which is the shape the type asks for, and the one `Progress` returns a wrapper div for. `w-full` is already applied, before your classes. Only the headerless shape hands `className` to the track instead, and the fill is `barClassName` either way.",
    },
  ],
  /* 2 — the props that travel through `...rest` and really arrive. */
  [
    {
      name: "min",
      type: "number",
      default: "0",
      description: "The bottom of the range `percentage` is measured against, and `aria-valuemin`.",
    },
    {
      name: "max",
      type: "number",
      default: "100",
      description: "The top of it, and `aria-valuemax`. A range where the two are equal is treated as no progress rather than a division by zero.",
    },
    {
      name: "indeterminate",
      type: "boolean",
      default: "false",
      description: "Work is happening, its extent is unknown. `percentage` stops mattering, `aria-valuenow` and `aria-valuetext` are omitted entirely — that absence is what tells assistive technology the progress is indeterminate — the bar sweeps instead of filling, and a reading that was asked for shows “…”.",
    },
    {
      name: "corner",
      type: "ProgressCorner",
      default: "\"full\"",
      description: "`full` round, `rounded` a small radius, `none` square. Applied to the track and the fill together.",
    },
    {
      name: "motion",
      type: "ProgressMotion",
      description: "`shimmer`, `pulse`, `shimmer-pulse`, `stripes`, `stripes-shimmer` or `none`. Not supplied, `Progress` resolves it from `showShimmer`, which defaults to true — so a bar nobody touched shimmers.",
    },
    {
      name: "motionSpeed",
      type: "ProgressMotionSpeed",
      default: "\"normal\"",
      description: "`slow`, `normal`, `fast`: 2.4s / 1.8s / 1.2s, and 2.6s / 1.9s / 1.3s while indeterminate, because the sweep reads better a little slower. Lands on `--progress-duration`, not on an inline `animation`.",
    },
    {
      name: "motionDirection",
      type: "ProgressMotionDirection",
      default: "\"forward\"",
      description: "`reverse` sets `--progress-direction` to `reverse`, which sends the shimmer and the stripes the other way.",
    },
    {
      name: "barClassName",
      type: "string",
      description: "The only route to the fill. The track’s own classes go to `className` — but only in the headerless shape, which this component reaches just when the caption is left `undefined`.",
    },
    {
      name: "labelClassName",
      type: "string",
      description: "The caption’s classes. The neutral pair `Progress` gives it is dropped as soon as `hasTextColor` sees a colour of yours in here, which is what you want on a tinted or gradient surface.",
    },
    {
      name: "valueClassName",
      type: "string",
      description: "Same for the reading. Both are the two places where a dark theme needs a word.",
    },
    {
      name: "showShimmer",
      type: "boolean",
      default: "true",
      description: "Deprecated in favour of `motion`. It still decides the default: with `motion` unsupplied, `false` here is what stops the shimmer. The moment `motion` is supplied this does nothing at all.",
    },
    {
      name: "…every other div attribute",
      type: "HTMLAttributes<HTMLDivElement>",
      description: "`id`, `data-*`, `aria-*`, the event handlers — they go through to `Progress`, which puts them on the wrapper when there is a header and on the track when there is not. `ref` is the exception: it is not in `MetricBarProps`, so the element itself is not reachable.",
    },
  ],
  /* 3 — the props the wrapper removes from ProgressProps. */
  [
    {
      name: "showValue",
      type: "not available",
      description: "`Progress` has it; this component derives it from `value !== undefined`, so the reading appears exactly when there is a reading to show.",
    },
    {
      name: "formatValue",
      type: "not available",
      description: "`Progress` has it; here it is supplied for you as `() => String(value)`, and only when `value` is set. That is why the visible reading can never be the computed percentage. `Progress` is exported by the kit, so a row that wants the percentage drops the wrapper rather than fighting it.",
    },
    {
      name: "value",
      type: "not available as a number",
      description: "`Progress`’s numeric `value` becomes `percentage` here. The name is taken by the free-form text on the right, which is why the type of `value` is `ReactNode`.",
    },
    {
      name: "children",
      type: "not available",
      description: "The header row is `Progress`’s: caption, reading, nothing else. A row with a control in it is a different component.",
    },
  ],
];

/* ---------------------------------------------------------------- keyboard */

/**
 * Nothing in this path compares `event.key`: `MetricBar.tsx` and `Progress.tsx`
 * contain no key handler, no `tabIndex` and no focusable element. The table is
 * therefore a record of the absence, which is the honest version.
 */
export const BAR_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: "Goes straight past the row. Neither this component nor the bar under it is focusable: no tabIndex, no key handler, no role that takes one.",
  },
];

export const BAR_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Arrows"],
    action: "Do nothing. A range input would answer them; this is a div with role=\"progressbar\", and setting progress is the application’s job.",
  },
  {
    keys: ["Enter", "Space"],
    action: "Do nothing. There is no activation here — the row is a reading, not a control.",
  },
  {
    keys: ["Home", "End"],
    action: "Do nothing, because there is nothing to jump to. The document still scrolls.",
  },
];

/* ---------------------------------------------------------------- excerpts */

const excerpt = (file: string, lines: string[]): string =>
  `// ${file}\n${lines.join("\n")}`;

export const NAME_EXCERPTS = [
  excerpt("MetricBar.tsx", [
    "  <Progress",
    "    {...rest}",
    "    value={percentage}",
    "    label={label}",
    "    showValue={value !== undefined}",
    "    formatValue={value !== undefined ? () => String(value) : undefined}",
  ]),
  excerpt("Progress.tsx", [
    "    const hasHeader = label !== undefined || showValue;",
    "    const ariaLabelledBy = label !== undefined ? labelId : undefined;",
    '        aria-labelledby={ariaLabelledBy}',
  ]),
];

export const READING_EXCERPTS = [
  excerpt("Progress.tsx", [
    "    const display = formatValue",
    "      ? formatValue(clampedValue, percent)",
    '      : `${Math.round(percent)}%`;',
    "    const clampedValue = Math.min(max, Math.max(min, value));",
    "    const percent =",
    "      span > 0 ? Math.min(100, Math.max(0, ((clampedValue - min) / span) * 100)) : 0;",
  ]),
];

export const ARIA_EXCERPTS = [
  excerpt("Progress.tsx", [
    '        role="progressbar"',
    "        // Omitted entirely when indeterminate — that absence is the signal.",
    "        aria-valuenow={indeterminate ? undefined : clampedValue}",
    "        aria-valuemin={min}",
    "        aria-valuemax={max}",
    "        aria-valuetext={indeterminate ? undefined : display}",
  ]),
];

export const SIZE_EXCERPTS = [
  excerpt("Progress.tsx", [
    "const HEIGHTS: Record<ProgressSize, string> = {",
    '  xs: "h-1",',
    '  sm: "h-1.5",',
    '  md: "h-2",',
    '  lg: "h-3",',
    '  xl: "h-4",',
    "};",
    "    const trackHeight = HEIGHTS[size] ?? HEIGHTS.md;",
  ]),
];

export const MOTION_EXCERPTS = [
  excerpt("Progress.tsx", [
    "    // Custom properties rather than an inline `animation` shorthand: a",
    "    // `prefers-reduced-motion` media query cannot override an inline style, so",
    "    // the old version animated regardless of the user's setting.",
    "    const motionVars = {",
    '      "--progress-duration": indeterminate',
    "        ? INDETERMINATE_SPEEDS[motionSpeed] ?? INDETERMINATE_SPEEDS.normal",
    "        : SPEEDS[motionSpeed] ?? SPEEDS.normal,",
    '      "--progress-direction":',
    '        motionDirection === "reverse" ? "reverse" : "normal",',
    "    } as React.CSSProperties;",
  ]),
  excerpt("react/src/styles.css", [
    "@media (prefers-reduced-motion: reduce) {",
    "  .timeline-row-enter,",
    "  .timeline-rail-draw,",
    "  .timeline-current-pulse,",
    "  .progress-shimmer,",
    "  .progress-stripes,",
    "  .progress-indeterminate,",
    "  .progress-spinner-rotate,",
    "  .progress-spinner-dash,",
    "  .animate-shimmer,",
    "  .shimmer-band,",
    "  .ambient-pulse {",
    "    animation: none !important;",
    "  }",
    "}",
  ]),
];

export const COLOUR_EXCERPTS = [
  excerpt("MetricBar.tsx", [
    '    color={tone ?? color ?? "blue"}',
    '    className={classNames("w-full", className)}',
  ]),
  excerpt("Progress.tsx", [
    '    const effectiveColor = color ?? tone ?? "blue";',
    "    const palette = getLoaderProgressColors(effectiveColor);",
    "          palette.track,",
    "            palette.bar,",
  ]),
];

export const HEADLESS_EXCERPTS = [
  excerpt("Progress.tsx", [
    "    if (!hasHeader) return track;",
    "        className={classNames(",
    '          "relative w-full overflow-hidden shadow-inner",',
    "          trackHeight,",
    "          cornerClass,",
    "          palette.track,",
    "          hasHeader ? undefined : className,",
    "        )}",
    "        {...(hasHeader ? {} : rest)}",
  ]),
];

export const CATALOG_EXCERPTS = [
  excerpt("MetricBar.tsx and Progress.tsx", [
    "// Neither file imports useKitT, translate or a message catalog.",
    "// The only two strings either of them prints are the ellipsis and the",
    "// percent sign, and both come from Progress.",
  ]),
];

/* --------------------------------------------------------------- the report */

/** The report’s row labels. The preview test addresses rows by these. */
export const FACT_LABELS = {
  header: "Header row",
  named: "Named by",
  readout: "Reading",
  announced: "Announced as",
  figure: "Published figure",
  range: "Range",
  fill: "Fill width",
  track: "Track",
  corner: "Corners",
  overlays: "Overlays drawn",
  pace: "Sweep pace",
  direction: "Sweep direction",
  tint: "Colour",
} as const;

export interface FactRow {
  label: string;
  read: string;
}

const OVERLAY_NONE = "None — the bar is a flat fill";

/**
 * What the stage is showing, in the reader’s words, from the facts the DOM gave
 * us. A row that has nothing to say says so rather than going missing.
 */
export function factRowsOf(facts: BarFacts, tint: string): FactRow[] {
  const overlays = [
    facts.shimmer && "shimmer",
    facts.stripes && "stripes",
    facts.pulse && "pulse",
    facts.sweep && "the indeterminate sweep",
  ]
    .filter(Boolean)
    .join(" + ");
  return [
    { label: FACT_LABELS.header, read: facts.header ? "Drawn — caption and reading" : "Not drawn — nothing above the bar" },
    { label: FACT_LABELS.named, read: facts.namedFrom ? `“${facts.namedFrom}” via aria-labelledby` : "Nothing — announced as just a progress bar" },
    { label: FACT_LABELS.readout, read: facts.readout === "" ? "No value cell" : `“${facts.readout}”` },
    { label: FACT_LABELS.announced, read: facts.valueText === "" ? "No aria-valuetext — the figure is read instead" : `“${facts.valueText}”` },
    {
      label: FACT_LABELS.figure,
      read: facts.valueNow === "" ? "None published — that is how indeterminate is signalled" : `aria-valuenow ${facts.valueNow}`,
    },
    { label: FACT_LABELS.range, read: `${facts.valueMin || "—"} to ${facts.valueMax || "—"}` },
    { label: FACT_LABELS.fill, read: facts.fill === "" ? "The sweep owns the width" : facts.fill },
    { label: FACT_LABELS.track, read: facts.thickness === "" ? "—" : `track class ${facts.thickness}` },
    { label: FACT_LABELS.corner, read: facts.corner === "" ? "square" : `track class ${facts.corner}` },
    { label: FACT_LABELS.overlays, read: overlays === "" ? OVERLAY_NONE : overlays },
    { label: FACT_LABELS.pace, read: facts.duration === "" ? "no --progress-duration set" : facts.duration },
    { label: FACT_LABELS.direction, read: facts.direction === "" ? "no --progress-direction set" : facts.direction },
    {
      label: FACT_LABELS.tint,
      read:
        tint.length === 0
          ? "Neither prop supplied — the wrapper’s blue fallback"
          : facts.tinted
            ? `${tint} reached the bar’s own classes`
            : `${tint} did not reach the bar`,
    },
  ];
}
