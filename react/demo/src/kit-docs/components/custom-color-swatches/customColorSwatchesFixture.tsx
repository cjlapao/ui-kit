/**
 * The Custom Color Swatches stage's own vocabulary: the attributes the stage
 * writes, the selectors it measures with, the copy it prints, and the facts it
 * reads back out of the rendered row.
 *
 * Everything here is a claim about `react/src/components/CustomColorSwatches.tsx`
 * and nothing else — the snippet and page tests read that file to check each of
 * them, so a claim that stops being true stops being writable here.
 */
import type { TrueColor } from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";

/* ── the stage's own hooks into the DOM ───────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-custom-color-swatches-stage";
export const ROOT_ATTR = "data-custom-swatches-demo-root";
export const FRAME_ATTR = "data-custom-swatches-frame";
export const CHROME_ATTR = "data-custom-swatches-chrome";
export const CAPTION_ATTR = "data-stage-caption";
export const LOG_ATTR = "data-custom-swatches-event-log";

export const REPORT_ATTR = "data-report";
export const SWATCHES_REPORT = "data-swatches";
export const HIDDEN_REPORT = "data-hidden";
export const CHIP_REPORT = "data-chip";
export const FOLD_REPORT = "data-fold";
export const CHOSEN_REPORT = "data-chosen";
export const CUSTOMS_REPORT = "data-custom-pills";
export const STOPS_REPORT = "data-tab-stops";
export const INPUTS_REPORT = "data-native-inputs";
export const LAST_REPORT = "data-last-event";

/**
 * What the row really is, as the component builds it: a named group of wrapper
 * spans, a button per swatch, a `+N` chip when it condenses, and a hidden
 * `<input type="color">` behind every door to a custom colour.
 */
export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  group: '[role="group"][aria-label]',
  /** The row's own group; the text-colour popover is a portal, never inside. */
  row: '[role="group"][aria-label="Colour swatches"]',
  rowDual: '[role="group"][aria-label="Border colour"]',
  wrapper: "span[inert]",
  swatch: 'button[aria-pressed]',
  chosen: 'button[aria-pressed="true"]',
  saved: 'button[aria-label^="Custom "]',
  chip: "button[aria-controls]",
  open: "[data-expanded]",
  nativeInput: 'input[type="color"]',
  remove: 'button[aria-label^="Remove "]',
} as const;

/* ── the data the stage offers ────────────────────────────────────────────── */

export type SwatchPaletteId = "theme" | "warm" | "cool";
export type ArrivesId = "nothing" | "tone" | "custom";

export const PALETTE_LABEL: Record<SwatchPaletteId, string> = {
  theme: "All tones",
  warm: "Warm set",
  cool: "Cool set",
};

export const PALETTE_COLORS: Record<Exclude<SwatchPaletteId, "theme">, readonly TrueColor[]> = {
  warm: ["red", "orange", "amber", "yellow", "lime", "rose"],
  cool: ["teal", "cyan", "sky", "blue", "indigo", "violet"],
};

/** What `extraColors` loads in the stage: brand colours the page owns. */
export const EXTRAS: readonly string[] = ["#4b2e83", "#d84f76", "#1e7a5c"];

/** The colour the native picker starts from when nothing custom exists. */
export const SEED_HEX = "#6366f1";

/**
 * What `Arrives chosen` hands the row, in each mode's own shape. A palette
 * colour is identified by its tone — the hex on it is a display hint the
 * component re-derives — so the printed hex is the 500 step of that tone.
 */
export const ARRIVES_TONE: TrueColor = "amber";
export const ARRIVES_TONE_HEX = "#f59e0b";
export const ARRIVES_CUSTOM_HEX = "#7c3aed";

export const START_PHRASE = "Nothing selected — pick a swatch.";

export const STRIP_CAPTION = "CustomColorSwatches";
export const HEADLINE = "A palette you can leave, and take a colour from";
export const LOG_EMPTY_TEXT = "Nothing picked yet — a swatch, a saved pill or the + door.";

export const STAGE_HINT =
  "The row is one group of buttons: click a swatch to pick it, click it again to call the pick off. The + door opens the browser's own colour picker, and whatever you commit there pins as its own saved pill beside the door.";

/* ── the facts, read off the rendered row ─────────────────────────────────── */

export interface StageFacts {
  /** Swatch buttons in the row — palette, extras, saved pills and the door. */
  swatches: number;
  /** Wrappers the row has folded away: `inert`, and `aria-hidden` with them. */
  hidden: number;
  /** The `+N` chip's accessible name, or null when the row is not condensed. */
  chip: string | null;
  /** Whether the row is showing its whole self (`data-expanded` = layoutOpen). */
  open: boolean;
  /** The chosen swatch's accessible name. */
  chosen: string | null;
  /** Custom pills: extras, saved colours and the transient chosen one. */
  customs: number;
  /** Swatch buttons a Tab key can actually reach right now. */
  stops: number;
  /** Hidden native colour inputs standing behind the doors. */
  inputs: number;
}

export const EMPTY_FACTS: StageFacts = {
  swatches: 0,
  hidden: 0,
  chip: null,
  open: false,
  chosen: null,
  customs: 0,
  stops: 0,
  inputs: 0,
};

const focusable = (button: HTMLElement): boolean =>
  button.getAttribute("tabindex") !== "-1" &&
  button.getAttribute("aria-hidden") !== "true" &&
  !button.hasAttribute("disabled") &&
  // The fold marks whole wrappers inert, which takes their buttons out of the
  // tab order in a browser; jsdom does not implement `inert`, so the count has
  // to read the mark the component itself left.
  !button.closest("[inert]");

export function stageFactsOf(root: Element | null): StageFacts {
  const row = root?.querySelector(SELECTORS.row) ?? root?.querySelector(SELECTORS.rowDual);
  if (!row) return EMPTY_FACTS;
  const swatches = Array.from(row.querySelectorAll<HTMLElement>(SELECTORS.swatch));
  const chip = row.querySelector<HTMLElement>(SELECTORS.chip);
  return {
    swatches: swatches.length,
    hidden: row.querySelectorAll<HTMLElement>(SELECTORS.wrapper).length,
    chip: chip?.getAttribute("aria-label") ?? null,
    open: !!root?.querySelector(SELECTORS.open),
    chosen: row.querySelector<HTMLElement>(SELECTORS.chosen)?.getAttribute("aria-label") ?? null,
    customs: swatches.filter((button) =>
      /^Custom (border )?colour #/.test(button.getAttribute("aria-label") ?? ""),
    ).length,
    stops: swatches.filter(focusable).length,
    inputs: root?.querySelectorAll<HTMLElement>(SELECTORS.nativeInput).length ?? 0,
  };
}

/** The sentence under the row, assembled from what the row is actually doing. */
export function captionOf(facts: StageFacts, palette: SwatchPaletteId): string {
  if (facts.swatches === 0) return "Nothing in the row.";
  const parts = [`${facts.swatches} swatches in the row`];
  parts.push(
    facts.hidden > 0
      ? `${facts.hidden} folded behind a chip reading \u201c${facts.chip ?? "\u2026"}\u201d`
      : facts.chip
        ? `the whole row showing, the chip reading \u201c${facts.chip}\u201d`
        : "the whole row showing, no chip",
  );
  parts.push(facts.chosen ? `${facts.chosen} chosen` : "nothing chosen");
  if (facts.customs > 0)
    parts.push(`${facts.customs} custom pill${facts.customs === 1 ? "" : "s"}`);
  parts.push(`${facts.stops} tab stops`);
  parts.push(
    `${facts.inputs} native picker${facts.inputs === 1 ? "" : "s"} behind the doors`,
  );
  return `${PALETTE_LABEL[palette]} \u2014 ${parts.join("; ")}.`;
}

/* ── the component's surface, as its own file declares it ─────────────────── */

export const CUSTOM_COLOR_SWATCHES_PROPS: PropDoc[] = [
  {
    name: "mode",
    type: '"single" | "dual"',
    default: '"single"',
    description:
      "single reports one colour; dual reports a border and a text ink, each swatch painted as a filled pill carrying its own hex.",
  },
  {
    name: "colors",
    type: "readonly TrueColor[]",
    default: "TRUE_COLORS",
    description:
      "The palette offered. Dual mode paints each tone at its fill hex, single at its 500 (400 in the dark scheme), so the same list reads differently in the two modes.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "Dot and pill size on the shared control scale; the hex glyphs, the × and the +N chip all size themselves from it.",
  },
  {
    name: "value",
    type: "SwatchColor | SwatchDualValue | null",
    description:
      "The controlled pick. A value of a shape the mode cannot draw is rendered unselected and warned about once in development.",
  },
  {
    name: "defaultValue",
    type: "SwatchColor | SwatchDualValue | null",
    description:
      "The pick to start with, uncontrolled. In dual mode the text ink starts &#123; mode: &ldquo;auto&rdquo; &#125; unless you hand one over.",
  },
  {
    name: "onChange",
    type: "(value: SwatchColor | SwatchDualValue | null) => void",
    description:
      "Fires on every accepted pick, and with null when a pick is called off — clicking the chosen swatch again, or a press outside the row.",
  },
  {
    name: "defaultCustomHex",
    type: "string",
    default: '"#6366f1"',
    description:
      "The seed the native picker opens with while nothing custom exists. Not a hex, and the component falls back to #6366f1 and warns once in development.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Every swatch stops answering, the group is aria-disabled, and the row still reads its value — nothing is hidden, nothing is dimmed away.",
  },
  {
    name: "storageKey",
    type: "string",
    description:
      "Opts into persisting the saved custom colours: read once on mount, written on every save, edit and removal. Without it the saved list lives for the session only.",
  },
  {
    name: "storage",
    type: "KitStorageAdapter",
    default: "safe localStorage",
    description:
      "The backend to persist with — sessionStorage, a test double, anything with getItem/setItem. Hostile storage degrades the same way the rest of the kit does.",
  },
  {
    name: "storagePrefix",
    type: "string",
    default: '"ui-kit:swatches"',
    description: "The namespace a storageKey is written into.",
  },
  {
    name: "extraColors",
    type: "ReadonlyArray<string | SwatchColor>",
    description:
      "Colours merged after the palette and before the saved pills: hex strings become user colours, objects are validated like any value. Deduped against the palette by the hex each actually paints, and never persisted.",
  },
  {
    name: "onCustomColorsChange",
    type: "(hexes: string[]) => void",
    description:
      "The saved list after every save, edit and removal — the observer for a row whose colours outlive the page.",
  },
  {
    name: "maxVisible",
    type: "number",
    description:
      "Condense the row to its first N swatches behind a +N chip, the ColorSwatches idiom, by count alone. Unset, the whole row shows; set, the chosen swatch always keeps a visible slot.",
  },
  {
    name: "expandOn",
    type: '"click" | "hover"',
    default: '"click"',
    description:
      "What opens a condensed row. Hover folds it back one second after the pointer leaves — re-entering within the beat cancels it, and an open popover or a live picker drag holds the row open until it closes on its own terms.",
  },
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description: "Start a condensed row unfolded.",
  },
];

export const CUSTOM_COLOR_SWATCHES_PASSTHROUGH: PropDoc[] = [
  {
    name: "…HTMLAttributes<HTMLDivElement>",
    type: "Omit<…, \"onChange\" | \"defaultValue\">",
    description:
      "Spread onto the outer wrapper div, which is also where data-expanded lands. The named group is inside it, so an aria-label you pass names the wrapper, not the row.",
  },
];

/** What a rendered swatch carries, from the component's own JSX. */
export const CUSTOM_COLOR_SWATCHES_SWATCH_DOM: PropDoc[] = [
  {
    name: "button[aria-pressed]",
    type: "each swatch",
    description:
      "Every palette tone, extra and saved pill is a button whose accessible name is its tone — or &ldquo;Custom border colour #rrggbb&rdquo; for a custom one — with the hex as a title.",
  },
  {
    name: "span[inert]",
    type: "each folded swatch",
    description:
      "A condensed swatch is not merely invisible: its wrapper is aria-hidden and inert, with width zeroed and transform scaled to nothing, so it leaves both the aural and the tabbable row.",
  },
  {
    name: "input[type=color]",
    type: "behind each door",
    description:
      "The door to the OS picker is a real colour input, visually folded into the swatch it decorates: &ldquo;Custom colour&rdquo;, &ldquo;Custom border colour&rdquo;, &ldquo;Edit saved colour #rrggbb&rdquo; or &ldquo;Custom text colour&rdquo;.",
  },
  {
    name: "button[aria-controls]",
    type: "the +N chip",
    description:
      "Only rendered when maxVisible condenses the row. aria-expanded, and aria-controls pointing at the row&rsquo;s own id.",
  },
];

/* ── keyboard: one real binding, and the rest is the browser's ────────────── */

export interface SwatchKeyRow {
  keys: string[];
  action: string;
}

/**
 * The component installs exactly one key handler — the document-level Escape
 * that closes the text-colour popover. Everything else a keyboard can do here
 * is native button and native colour-input behaviour, and the tests refuse a
 * row that claims more.
 */
export const CUSTOM_SWATCH_KEYS: SwatchKeyRow[] = [
  {
    keys: ["Tab"],
    action:
      "Walks the row in its painted order — swatches, then the chip — and stops on each saved pill's pen and × once the pill is open. Swatches folded behind the chip are in wrappers the component marks inert, so Tab never walks into the fold.",
  },
  {
    keys: ["Space"],
    action:
      "Activates the focused swatch: picks it, calls the pick off when it was already chosen, or — for the chosen pill in dual mode — opens the text-colour popover. Native button behaviour; the component adds nothing.",
  },
  {
    keys: ["Enter"],
    action:
      "The same as Space, and on the hidden native colour input it opens the operating system's picker, which is the only way to reach a colour that is not in the palette from the keyboard.",
  },
  {
    keys: ["Escape"],
    action:
      "The component's one key binding, and the only one: while the text-colour popover is open it closes the popover and returns focus to the pill that opened it.",
  },
];

export const CUSTOM_SWATCH_POINTER_KEYS: SwatchKeyRow[] = [
  {
    keys: ["—"],
    action:
      "Long-press of 500ms, or a right-click, removes a saved pill — both are pointer routes, not keyboard ones, and neither has a key equivalent. There are no arrow keys to walk the palette, no Home or End, no type-ahead to jump to a tone by name; expandOn=\"hover\" is a pointer route too, and a keyboard focus does not fire pointerenter.",
  },
];

/* ── the copy the component writes itself ─────────────────────────────────── */

export interface HardCodedRow {
  text: string;
  where: string;
  note: string;
}

/**
 * Every string the row speaks that never passes through the dictionary. The
 * page quotes these verbatim and the tests read them out of the component and
 * out of all five catalogs.
 */
export const HARD_CODED_COPY: HardCodedRow[] = [
  {
    text: "Colour swatches",
    where: "the row's aria-label in single mode",
    note: "one literal; a single-mode row cannot be renamed from outside",
  },
  {
    text: "Border colour",
    where: "the row's aria-label in dual mode",
    note: "the same group, named for what a pick means in that mode",
  },
  {
    text: "Text colour",
    where: "the popover's group name, and its visible heading",
    note: "the name is said twice, once as a landmark and once as text",
  },
  {
    text: "Collapse colours",
    where: "the chip's aria-label while unfolded",
    note: "shared word for word with ColorSwatches, and shared in being untranslatable",
  },
  {
    text: "Expand colours",
    where: "the chip's aria-label when nothing is hidden",
    note: "the label a condensed row gets when everything fits but it is still folded",
  },
  {
    text: "Show {hiddenCount} more colours",
    where: "the chip's aria-label while folded",
    note: "a template string, so the number sits inside an English sentence with no plural rules",
  },
  {
    text: "Add a custom colour",
    where: "the + door's title in single mode",
    note: "the only hint a sighted reader gets that the rainbow opens the OS picker",
  },
  {
    text: "Custom colour",
    where: "that door's native input, as its aria-label",
    note: "the accessible name of an input nobody can see",
  },
  {
    text: "Custom border colour",
    where: "the same input in dual mode",
    note: "one control, two names, chosen by mode",
  },
  {
    text: "Custom text colour",
    where: "the popover's own rainbow door",
    note: "and its title besides",
  },
  {
    text: "Automatic text colour",
    where: "the popover's first button",
    note: "with a title that explains the algorithm: \u201cAutomatic \u2014 same hue, opposite end\u201d",
  },
  {
    text: "{tone} text colour",
    where: "each tone button in the popover",
    note: "the tone interpolated into an English phrase",
  },
  {
    text: "Text colour options for {hex}",
    where: "the pen on a chosen dual pill",
    note: "the affordance that opens the popover, named by the colour it edits",
  },
  {
    text: "Remove {hex} from saved colours",
    where: "a saved pill's ×",
    note: "aria-hidden until the pill is open, so the name is there before the button is",
  },
  {
    text: "Edit saved colour {hex}",
    where: "a saved pill's own native input",
    note: "opened imperatively by clicking an already-chosen pill",
  },
];

/** The label strings, with the conditions that produce them. */
export interface SwatchLabelRow {
  node: string;
  said: string;
  when: string;
}

export const CUSTOM_SWATCH_LABELS: SwatchLabelRow[] = [
  {
    node: "role=group",
    said: "Colour swatches",
    when: "single mode — the row's landmark, and the only one in it",
  },
  {
    node: "role=group",
    said: "Border colour",
    when: "dual mode, where the row picks the border of a pill",
  },
  {
    node: "role=group (portal)",
    said: "Text colour",
    when: "while the popover is open; the heading above it says the same words",
  },
  { node: "swatch (button)", said: "{tone}", when: "single mode, palette tones" },
  { node: "swatch (button)", said: "{tone} border", when: "dual mode, palette tones" },
  {
    node: "swatch (button)",
    said: "Custom colour #rrggbb",
    when: "an extra or saved colour in single mode",
  },
  {
    node: "swatch (button)",
    said: "Custom border colour #rrggbb",
    when: "an extra or saved colour in dual mode",
  },
  {
    node: "swatch (button)",
    said: "aria-pressed=true",
    when: "on the chosen swatch only — a row with no pick has no pressed button",
  },
  {
    node: "folded wrapper",
    said: "aria-hidden + inert",
    when: "while condensed, for every swatch behind the chip",
  },
  {
    node: "chip",
    said: "Show {n} more colours",
    when: "folded with swatches behind it; Collapse colours unfolded, Expand colours with nothing hidden",
  },
  {
    node: "native colour input",
    said: "Custom colour / Custom border colour / Edit saved colour {hex}",
    when: "one behind each door, which is how a keyboard reaches the OS picker",
  },
];

/* ── the numbers the component keeps to itself ────────────────────────────── */

export const DOT_PX: Record<string, number> = { xs: 12, sm: 16, md: 20, lg: 28, xl: 36 };
export const GAP_PX: Record<string, number> = { xs: 4, sm: 6, md: 8, lg: 12, xl: 16 };
export const PILL_BORDER_PX = 2;
export const OVERLAP_RATIO = 0.3;
export const PAD_RATIO = 0.35;
export const LEAVE_COLLAPSE_MS = 1000;
/** The delete long-press and its cancel radius, which the component inlines as
 *  literals rather than naming — the snippet test reads them out of the file. */
export const LONG_PRESS_MS = 500;
export const PRESS_TRAVEL_PX = 8;
export const FALLBACK_CUSTOM_HEX = "#6366f1";
export const STORAGE_PREFIX = "ui-kit:swatches";
export const CASCADE_MS = { stepMs: 20, retractStepMs: 8, holdMs: 300, growMs: 400 };

/* ── the label expressions, quoted from the file ───────────────────────────── */

/**
 * The lines that decide what the row says. Each one is checked against the
 * component source by the snippet test, whitespace normalised — so this is the
 * copy the page displays, and the copy that has to stay true.
 */
export const LITERALS_EXCERPTS: string[] = [
  `aria-label={isDual ? "Border colour" : "Colour swatches"}`,
  `aria-label={ expanded ? "Collapse colours"
  : hiddenCount > 0 ? \`Show \${hiddenCount} more colours\`
  : "Expand colours" }`,
  `const swatchLabel = (c: SwatchColor, role: "border" | "plain"): string =>
  c.tone === "custom"
    ? \`Custom \${role === "border" ? "border " : ""}colour \${c.hex}\`
    : \`\${c.tone}\${role === "border" ? " border" : ""}\`;`,
];

export const LITERALS_CODE = LITERALS_EXCERPTS.join("\n\n");
