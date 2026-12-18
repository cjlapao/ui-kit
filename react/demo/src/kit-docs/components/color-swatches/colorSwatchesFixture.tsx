/**
 * Facts the Color Swatches page states about itself, in one place.
 *
 * Everything here is either read out of the kit source — the twenty-one tones
 * of `TRUE_COLORS`, the shared size scale, the cascade rhythm — or measured off
 * the rendered strip. The stage's caption and the page's tables both come from
 * these values, and the tests read the same constants, so a number that stops
 * matching the component stops the build instead of quietly becoming fiction.
 */
import { TRUE_COLORS, type TrueColor } from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";

/* ── the stage's own DOM contract ─────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-color-swatches-stage";
/** Marks the demo's root, so a test drives this strip and not the page around it. */
export const ROOT_ATTR = "data-color-swatches-demo-root";
/** The framed page the strip sits in — the scenario the stage arrived with. */
export const FRAME_ATTR = "data-color-swatches-frame";
/** The chrome strip above it. */
export const CHROME_ATTR = "data-color-swatches-chrome";
/** The one-line description under the strip, written from the measured facts. */
export const CAPTION_ATTR = "data-stage-caption";
/** The list that records what the strip just did. */
export const LOG_ATTR = "data-color-swatches-event-log";
/** The spans holding the numbers the caption was written from. */
export const REPORT_ATTR = "data-report";
export const TONES_REPORT = "data-tones";
export const LINE_REPORT = "data-on-line";
export const BEHIND_REPORT = "data-behind";
export const CHIP_REPORT = "data-chip";
export const FOLD_REPORT = "data-fold";
export const CHOSEN_REPORT = "data-chosen";
export const STOPS_REPORT = "data-tab-stops";
export const LAST_REPORT = "data-last-event";

/* ── what the component really renders, by attribute ───────────────────────── */

export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  /** The palette's own group — the strip's only labelled landmark. */
  group: '[role="group"][aria-label="Colour swatches"]',
  /** One colour: the kit puts the tone name in a `title` on the wrapper. */
  dot: "span[title]",
  /** A dot the strip is hiding: scaled to nothing, width zeroed, untabbable. */
  hiddenDot: "span[title][style*='scale(0)']",
  /** A dot the reader can reach with Tab. */
  dotButton: "button[aria-pressed]",
  /** The chosen tone, while `selectable`. */
  pressedButton: 'button[aria-pressed="true"]',
  /** The `+N` chip: the only button in the group with an aria-controls. */
  chip: "button[aria-controls]",
  /** The fold marker the component writes on its own root. */
  open: '[data-expanded=""]',
} as const;

/* ── the palettes the playground can hand the strip ───────────────────────── */

export type SwatchPresetId = "palette" | "designer" | "neutrals";

export const PRESET_LABEL: Record<SwatchPresetId, string> = {
  palette: "All tones",
  designer: "Designer set",
  neutrals: "Neutrals",
};

/**
 * The three colour lists the stage offers. Only `palette` is the component's
 * own default, so only that one prints no `colors` prop at all.
 */
export const PRESET_COLORS: Record<SwatchPresetId, readonly TrueColor[]> = {
  palette: TRUE_COLORS,
  designer: [
    "indigo",
    "violet",
    "fuchsia",
    "rose",
    "amber",
    "emerald",
    "teal",
    "sky",
  ],
  neutrals: ["slate", "gray", "zinc", "neutral", "stone"],
};

export const sampleOf = (preset: SwatchPresetId): readonly TrueColor[] =>
  PRESET_COLORS[preset];

/** The tone the picker starts on, and the one the `value` knob defaults to. */
export const START_TONE: TrueColor = "blue";

/** The tones the `value` control offers: the ones a reader can see in the stage. */
export const VALUE_OPTIONS = ["red", "amber", "green", "blue", "violet", "slate"];

/* ── the chrome the stage arrived with ────────────────────────────────────── */

/** Kept from the page's first playground: the mono caption over the strip. */
export const STRIP_CAPTION = "TrueColors";

export const HEADLINE = "The whole palette, on one line until you ask";

export const LOG_EMPTY_TEXT = "Nothing chosen yet — click a dot or the +N chip.";

/** The sentence under the controls; the stage may replace it per setting. */
export const STAGE_HINT =
  "Twenty-one tones in one row would shout; condensed, they overlap behind a +N and expand on demand. Resize the container — a strip too narrow for its dots condenses on its own.";

/* ── what the caption says, written from the measured strip ───────────────── */

export interface StageFacts {
  /** Dots in the group, whole or folded — every tone is always in the DOM. */
  tones: number;
  /** Dots actually on the line. */
  onLine: number;
  /** Dots parked behind the chip. */
  behind: number;
  /** The chip's accessible name, or null when there is no chip at all. */
  chip: string | null;
  /** Whether the strip is unfolded right now. */
  open: boolean;
  /** The tone carrying the ring, when the strip is a picker. */
  chosen: string | null;
  /** Buttons a Tab key can reach. */
  stops: number;
  /** Tone names printed under the dots. */
  names: number;
}

export const EMPTY_FACTS: StageFacts = {
  tones: 0,
  onLine: 0,
  behind: 0,
  chip: null,
  open: false,
  chosen: null,
  stops: 0,
  names: 0,
};

/**
 * Read the strip as a reader's browser left it. `scale(0)` is how the component
 * hides a dot, so hidden-ness is taken from the transform it wrote rather than
 * from a class a Tailwind rename could move.
 */
export function stageFactsOf(root: Element | null): StageFacts {
  const group = root?.querySelector(SELECTORS.group);
  if (!group) return EMPTY_FACTS;
  const dots = Array.from(group.querySelectorAll<HTMLElement>(SELECTORS.dot));
  const hidden = dots.filter(
    (dot) => (dot.getAttribute("style") ?? "").includes("scale(0)"),
  );
  const chip = group.querySelector<HTMLButtonElement>(SELECTORS.chip);
  const pressed = group.querySelector<HTMLButtonElement>(SELECTORS.pressedButton);
  const stops = Array.from(
    group.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
  ).filter((button) => button.getAttribute("tabindex") === "0");
  const names = dots.filter((dot) =>
    Array.from(dot.querySelectorAll("span")).some(
      (span) =>
        span.children.length === 0 &&
        (span.textContent ?? "").trim() === dot.getAttribute("title"),
    ),
  ).length;
  return {
    tones: dots.length,
    onLine: dots.length - hidden.length,
    behind: hidden.length,
    chip: chip?.getAttribute("aria-label") ?? null,
    open: !!root?.querySelector(SELECTORS.open),
    chosen: pressed?.getAttribute("aria-label") ?? null,
    stops: stops.length,
    names,
  };
}

/** One honest line under the strip, written from the facts and nothing else. */
export function captionOf(facts: StageFacts, preset: SwatchPresetId): string {
  if (facts.tones === 0) return "Nothing on the strip.";
  const set = PRESET_LABEL[preset];
  const folded = facts.open ? "unfolded" : "folded";
  const behind =
    facts.behind > 0 ? `${facts.behind} held back by the chip` : "nothing held back";
  const picker = facts.chosen ? ` · ${facts.chosen} chosen` : "";
  const names = facts.names > 0 ? ` · ${facts.names} names shown` : "";
  return `${set} · ${facts.tones} dots · ${facts.onLine} on the line · ${behind} · ${folded}${names}${picker}`;
}

/* ── the API tables ───────────────────────────────────────────────────────── */

/** Every prop `ColorSwatchesProps` declares, in the order the source does. */
export const COLORSWATCHES_PROPS: PropDoc[] = [
  {
    name: "colors",
    type: "readonly TrueColor[]",
    default: "TRUE_COLORS",
    description:
      "The tones to display. Omit it and the strip is the kit&rsquo;s whole palette — twenty-one tones, the order the theme declares them in, no sorting and no de-duping: a repeated tone renders twice, with the same key suffix so React stays quiet.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "Dot diameter on the shared control scale: xs 12, sm 16, md 20, lg 28, xl 36 pixels. The same number drives the row gap and the overlap, so a bigger dot means a wider fold, not just a bigger circle.",
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: '"none"',
    description:
      "Inset around the group on the shared container scale — none, xs, sm, md, lg, xl. The component adds its own quarter-dot of inner room on top of it so a hovered dot&rsquo;s halo stays inside the clip.",
  },
  {
    name: "maxVisible",
    type: "number",
    default: "5",
    description:
      "Dots shown before the +N chip while condensed, and the cap on non-overlapping dots once a container too narrow for the whole row condenses on its own. A measured overflow may cut the count below it; an unmeasured root — first paint, or jsdom — condenses on this number alone.",
  },
  {
    name: "expandOn",
    type: '"click" | "hover"',
    default: '"click"',
    description:
      "What opens the expansion. With hover the strip also folds when the pointer leaves it; the chip works either way, which is what keeps the strip usable from a keyboard and from a touchscreen.",
  },
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description:
      "Whether the strip arrives unfolded. It is a starting value only — the component keeps the open state itself, so changing this prop later does nothing to a strip already on screen.",
  },
  {
    name: "shape",
    type: '"circle" | "square"',
    default: '"circle"',
    description:
      "rounded-full or rounded-md on both the dot and its hover halo. There is no third shape and no radius prop.",
  },
  {
    name: "showNames",
    type: "boolean",
    default: "false",
    description:
      "The tone names under the dots, faded in with the expansion so the condensed row stays a pure colour strip. Asking for them is also what makes a short strip expandable: a strip with room for every dot and no names has nothing to open.",
  },
  {
    name: "selectable",
    type: "boolean",
    default: "false",
    description:
      "Turns the strip into a picker: each dot becomes a button carrying aria-label and aria-pressed. The display-only default is untouched — without this prop the dots are spans with a title and nothing is focusable.",
  },
  {
    name: "value",
    type: "TrueColor",
    description:
      "The chosen tone while selectable: that dot gets ring-2 plus an offset, neutral-900 on light and white in the dark scheme. No default; nothing is chosen until something is.",
  },
  {
    name: "onSelect",
    type: "(color: TrueColor) => void",
    description:
      "Called with the tone of the dot the reader chose, and only while selectable. The name is the kit&rsquo;s own: it is not the DOM select event, which is why the interface drops the div&rsquo;s onSelect before spreading the rest.",
  },
  {
    name: "className",
    type: "string",
    default: '""',
    description:
      "Appended to the root&rsquo;s classes next to relative and the padding class. The clip and the group inside it are not open to a class.",
  },
];

/**
 * What the spread leaves on the root. Documented as its own row because a
 * reader needs to know where a stray prop lands — and where it does not.
 */
export const COLORSWATCHES_PASSTHROUGH: PropDoc[] = [
  {
    name: "…HTMLAttributes<HTMLDivElement>",
    type: "React.HTMLAttributes<HTMLDivElement>",
    description:
      "Everything else lands on the outer div: id, dir, data-*, role, tabIndex, style, the pointer and focus handlers. It does not reach the clip, the group or a single dot, so the strip cannot be labelled from outside — the group&rsquo;s name is the literal &ldquo;Colour swatches&rdquo;.",
  },
];

/** The dots&rsquo; own DOM, which the component builds and no prop rewrites. */
export const COLORSWATCHES_DOT_DOM: PropDoc[] = [
  {
    name: "title",
    type: "string",
    description:
      "Every dot wrapper carries the tone name, selected or not — the tooltip is the only naming a display-only strip has.",
  },
  {
    name: "aria-label / aria-pressed",
    type: "string / boolean",
    description:
      "Only while selectable, on the dot&rsquo;s button: the tone as its name, true on the chosen one.",
  },
  {
    name: "tabIndex",
    type: "0 | -1",
    description:
      "0 on a visible dot, -1 on one parked behind the chip, so Tab never walks into the fold.",
  },
  {
    name: "aria-expanded / aria-controls",
    type: "boolean / string",
    description:
      "On the +N chip, pointing at the group by its useId. The chip is the strip&rsquo;s only control when the dots are not buttons.",
  },
];

/* ── keyboard: the truth is that there is no keyboard code ────────────────── */

export interface SwatchKeyRow {
  keys: string[];
  action: string;
}

/**
 * What the keyboard can do here is what a button does, because the component
 * installs no key handler at all — no onKeyDown exists in its source. These
 * rows are the native behaviours a reader actually gets, and the last one is
 * the honest limit of them.
 */
export const SWATCH_TAB_KEYS: SwatchKeyRow[] = [
  {
    keys: ["Tab"],
    action:
      "Walks the visible dots — one tab stop each, in palette order — and then the +N chip. Dots parked behind the chip carry tabIndex -1, so they are skipped rather than stumbled into.",
  },
  {
    keys: ["Space"],
    action:
      "Activates the focused button: a dot reports its tone through onSelect, the chip folds the strip back. Native button behaviour; the component adds no key handler of its own.",
  },
  {
    keys: ["Enter"],
    action:
      "The same as Space, for the same reason. focus-visible draws the outline on keyboard focus only, so a click does not leave a ring behind.",
  },
];

export const SWATCH_CHIP_KEYS: SwatchKeyRow[] = [
  {
    keys: ["Tab", "Enter"],
    action:
      "The route to a folded strip: focus the chip and open it, and the dots that were untabbable become tabbable — their tabIndex is written from the open state on every render.",
  },
];

export const SWATCH_NO_KEYS: SwatchKeyRow = {
  keys: ["—"],
  action:
    "Nothing else. There are no arrow keys, no Home or End, no type-ahead to jump to a tone, no Escape to fold the strip: the component has no onKeyDown anywhere, and the pointer is the only other way in. expandOn=\"hover\" is not a keyboard route either — it listens to pointer events.",
};

/* ── copy the component writes itself ─────────────────────────────────────── */

export interface HardCodedRow {
  text: string;
  where: string;
  note: string;
}

/**
 * Every string the strip prints that never passes through the dictionary. The
 * page quotes these verbatim; the tests read them out of the component source.
 */
export const HARD_CODED_COPY: HardCodedRow[] = [
  {
    text: "Colour swatches",
    where: "the group's aria-label",
    note: "one literal, and the strip cannot be renamed from outside",
  },
  {
    text: "Collapse colours",
    where: "the chip's aria-label while open",
    note: "no key, no catalog, no plural handling of its own",
  },
  {
    text: "Expand colours",
    where: "the chip's aria-label when nothing is hidden",
    note: "the label a strip with showNames and room for everything gets",
  },
  {
    text: "Show {hiddenCount} more colours",
    where: "the chip's aria-label while folded",
    note: "a template string, so the number is English-sentence shaped everywhere",
  },
  {
    text: "+",
    where: "the chip's visible glyph",
    note: "aria-hidden, rotated 45° once open — the count beside it is the only translated-position text, and it is not translated",
  },
];

/* ── the labels, as the source writes them ────────────────────────────────── */

/** The strings a screen reader hears, with the conditions that produce them. */
export interface SwatchLabelRow {
  node: string;
  said: string;
  when: string;
}

export const SWATCH_LABELS: SwatchLabelRow[] = [
  {
    node: "role=group",
    said: "Colour swatches",
    when: "always — the group's aria-label, and the strip's only landmark",
  },
  { node: "dot (span)", said: "the tone, as a title", when: "always, selected or not" },
  {
    node: "dot (button)",
    said: "the tone, as aria-label",
    when: "only while selectable; the halo inside it is aria-hidden",
  },
  {
    node: "dot (button)",
    said: "aria-pressed=true",
    when: "on the chosen tone while value matches it",
  },
  {
    node: "chip",
    said: "Collapse colours",
    when: "while the strip is unfolded",
  },
  {
    node: "chip",
    said: "Show {n} more colours",
    when: "while folded with dots behind it",
  },
  {
    node: "chip",
    said: "Expand colours",
    when: "while folded with nothing hidden — a showNames strip with room",
  },
  {
    node: "name under a dot",
    said: "the tone, as text",
    when: "while showNames, faded to opacity 0 while folded — still read",
  },
];

/* ── the numbers the component keeps to itself ────────────────────────────── */

/** Pixel footprints from the component's own maps, so the page can say them. */
export const DOT_PX: Record<string, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 28,
  xl: 36,
};

export const GAP_PX: Record<string, number> = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
};

export const OVERLAP_RATIO = 0.3;
export const CHIP_PX = 34;
export const PAD_RATIO = 0.25;
export const CASCADE_MS = { stepMs: 20, retractStepMs: 8, holdMs: 300, growMs: 400 };

/** The tones, for a test that wants the palette without importing the theme twice. */
export const PALETTE: readonly TrueColor[] = TRUE_COLORS;
