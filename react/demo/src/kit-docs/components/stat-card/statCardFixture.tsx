/**
 * Everything the Stat Card playground needs to say about `<StatCard />` without
 * paraphrasing it: the stage's own frame and copy, the facts a test reads back
 * out of the rendered document, the API tables, the keyboard, and the lines this
 * page quotes verbatim from the card, its pager, its drilldown and its overlay.
 *
 * The rules the fixture encodes are the ones a reader would otherwise have to
 * trust: the card is a `div` that only becomes a `role="button"` once something
 * can happen to it, so `Enter` and `Space` exist exactly when `onClick` or
 * `drilldown` does; the card never asks the dictionary for a single word — its
 * English is a prop default, while the pager's arrows and the drilldown's retry
 * are words the kit *does* translate for other components; and the drilldown is
 * the card wearing `aria-haspopup="dialog"` through the overlay, not a second
 * widget bolted on.
 */
import type { TrueColor } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { HueSwatches } from "../../shared/HueControl";
import type { PlaygroundControlContext } from "../../shared/playground";
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";

/* ---------------------------------------------------------------- the stage */

export const ROOT_ATTR = "data-sc-root";
export const STAGE_ATTR = "data-sc-stage";
export const CARD_ATTR = "data-sc-card";
export const CAPTION_ATTR = "data-sc-caption";
export const REPORT_ATTR = "data-sc-report";
export const FACT_ATTR = "data-sc-fact";
export const STAGE_CLASS = "kit-docs-stat-card-stage";

/** The document the card itself writes, read back rather than re-derived. */
export const SELECTORS = {
  /**
   * The card's own element. Not `> *`: with a drilldown attached the overlay
   * wraps the trigger in its own span, and the ARIA it writes lands on the
   * panel underneath. `data-variant` is that panel's own attribute.
   */
  card: `[${CARD_ATTR}] [data-variant]`,
  /** A fetched row, and the button inside it when the app can act on it. */
  status: '[role="status"]',
  progressbar: '[role="progressbar"]',
  prev: 'button[aria-label="Previous page"]',
  next: 'button[aria-label="Next page"]',
  rows: ".stat-drilldown-row",
  rowButton: ".stat-drilldown-row button",
  dialog: '[role="dialog"]',
  skeleton: '[aria-hidden="true"] .animate-pulse',
  pulse: ".animate-pulse",
  button: "button",
};

/** One line saying what the reader is looking at, from the facts alone. */
export const STAGE_CAPTION = "Quota used, on the surface you picked";
export const STAGE_HINT =
  "The card is a div until something can happen to it: with Clickable or the " +
  "list behind it on, it becomes a real button in the tab order and answers " +
  "Enter and Space. The counter under the pager is a polite live region, so " +
  "paging announces the new position, and the loader placeholders the card " +
  "draws are hidden from the tree — only the counter and the progress bar speak.";

/* -------------------------------------------------- the playground's own copy */

/**
 * Playground-side content. None of it comes from the kit: it is what an app
 * would type, and the Code view prints the same strings the stage renders.
 */
export const APP_COPY = {
  label: "Quota used",
  value: 72,
  subtitle: "across 3 regions",
  trendValue: "+12%",
  trendCaption: "vs. last week",
  metaText: "3 regions",
  footer: "Updated just now",
  errorMessage: "Registry unreachable",
  drilldownTitle: "Everything behind this number",
  drilldownFooter: "Keep scrolling — the next page loads itself.",
  region: ["us-east", "eu-west", "ap-south"],
  regionValues: [128, 86, 41],
} as const;

/* ------------------------------------------- what the component says itself */

/**
 * The English the card and its parts ship with. Every one of these is a prop
 * default or a literal in the component's own file, which is why an app has to
 * pass them back to change them: `StatCard` never calls the dictionary.
 */
export const CARD_COPY = {
  errorMessage: "Failed to load data",
  retryLabel: "Try Again",
  progressLabel: "Progress",
  spinnerAriaLabel: "Progress",
  previousPage: "Previous page",
  nextPage: "Next page",
  drilldownError: "Couldn't load the items.",
  drilldownRetry: "Try again",
} as const;

/** The namespace this component would use — and does not: it is absent. */
export const ABSENT_CATALOG_NAMESPACE = "kit.statcard";

/**
 * Copy the kit *does* translate elsewhere, word for word, under another
 * component's namespace. `StatCard`'s pager and drilldown hardcode the same
 * English instead, which is the difference a reader needs to know about.
 */
export const TRANSLATED_ELSEWHERE = [
  { text: "Previous page", owner: "kit.pagedpanel.previousPage" },
  { text: "Next page", owner: "kit.pagedpanel.nextPage" },
  { text: "Try again", owner: "kit.knowledge.retry" },
  { text: "Loading", owner: "kit.progressspinner.loading" },
] as const;

/** The catalogue entry the spinner would have used, had the card not named it. */
export const SPINNER_CATALOG_KEY = "kit.progressspinner.loading";

/* ------------------------------------------------------------- the drilldown */

/** Deterministic: index in, row out. No clock, no randomness. */
export const DRILLDOWN_POOL = Array.from(
  { length: 60 },
  (_, index) => ({
    id: `e${index}`,
    title: `Capsule ${String(index + 1).padStart(3, "0")}`,
    subtitle: (["running", "queued", "retrying"] as const)[index % 3],
    icon: (["Check", "Send", "Target"] as const)[index % 3],
    tone: (["emerald", "blue", "amber"] as const)[index % 3],
    count: ((index * 5) % 19) + 1,
  }),
);

/** How long one fake page pretends to take, in ms. */
export const DRILLDOWN_LATENCY = 260;

/**
 * The armable failure. A latch rather than a live read of the control, so one
 * armed request fails once and the retry after it succeeds — which is the only
 * way the panel's own retry path is reachable from the playground.
 */
let outageArmed = false;
export const setOutageArmed = (armed: boolean): void => {
  outageArmed = armed;
};
export const consumeOutage = (): boolean => {
  if (!outageArmed) return false;
  outageArmed = false;
  return true;
};

/** The contract an app supplies: page in, items out, `hasMore` and `total` back. */
export const drilldownPageOf = (page: number, pageSize: number) => {
  const start = page * pageSize;
  return {
    items: DRILLDOWN_POOL.slice(start, start + pageSize),
    hasMore: start + pageSize < DRILLDOWN_POOL.length,
    total: DRILLDOWN_POOL.length,
  };
};

/**
 * A fake endpoint with one armable failure, so the retry path is reachable
 * without leaving the playground. `arm` is read at request time and cleared by
 * the request that consumes it.
 */
export const createDrilldownFetcher = (
  arm: () => boolean,
  latency = DRILLDOWN_LATENCY,
) =>
  async ({
    page,
    pageSize,
    signal,
  }: {
    page: number;
    pageSize: number;
    signal: AbortSignal;
  }) => {
    await new Promise((resolve) => setTimeout(resolve, latency));
    if (signal.aborted) throw new Error("aborted");
    if (arm()) throw new Error("simulated outage");
    return drilldownPageOf(page, pageSize);
  };

/**
 * The value the Code view prints for the app's endpoint. `h.const` supplies the
 * `const fetchItems = ` prefix and the closing semicolon, so these lines are the
 * right-hand side only — a second declaration in here would print twice.
 */
export const DRILLDOWN_FETCHER_SOURCE = [
  "async ({ page, pageSize, signal }) => {",
  "  await new Promise((resolve) => setTimeout(resolve, 260));",
  "  if (signal.aborted) throw new Error(\"aborted\");",
  "  const start = page * pageSize;",
  "  const items = ITEMS.slice(start, start + pageSize);",
  "  return { items, hasMore: start + pageSize < ITEMS.length, total: ITEMS.length };",
"}",
].join("\n");

export const DRILLDOWN_ITEMS_SOURCE = [
  "Array.from({ length: 60 }, (_, i) => ({",
  "  id: `e${i}`,",
  '  title: `Capsule ${String(i + 1).padStart(3, "0")}`,',
  '  subtitle: ["running", "queued", "retrying"][i % 3],',
  '  icon: ["Check", "Send", "Target"][i % 3],',
  '  tone: ["emerald", "blue", "amber"][i % 3],',
  "  count: ((i * 5) % 19) + 1,",
"}))",
].join("\n");

/* ------------------------------------------------------------ the facts read */

export interface StatFacts {
  role: string | null;
  tabIndex: string | null;
  hasPopup: string | null;
  expanded: string | null;
  active: boolean;
  gradient: boolean;
  skeleton: boolean;
  live: string;
  progressValues: string[];
  progressNames: string[];
  prevDisabled: string | null;
  nextDisabled: string | null;
  rows: number;
  buttons: number;
}

/** Read the document the card rendered. Everything here is observable. */
export function statFactsOf(scope: HTMLElement | null): StatFacts {
  const card = scope?.querySelector<HTMLElement>(SELECTORS.card) ?? null;
  const bars = card ? Array.from(card.querySelectorAll(SELECTORS.progressbar)) : [];
  const prev = card?.querySelector<HTMLButtonElement>(SELECTORS.prev) ?? null;
  const next = card?.querySelector<HTMLButtonElement>(SELECTORS.next) ?? null;
  const live = card?.querySelector(SELECTORS.status);
  return {
    role: card?.getAttribute("role") ?? null,
    tabIndex: card?.getAttribute("tabindex") ?? null,
    hasPopup: card?.getAttribute("aria-haspopup") ?? null,
    expanded: card?.getAttribute("aria-expanded") ?? null,
    active: card?.hasAttribute("data-active") ?? false,
    gradient: card?.hasAttribute("data-gradient") ?? false,
    skeleton: (card?.querySelectorAll(SELECTORS.pulse).length ?? 0) > 0,
    live: (live?.textContent ?? "").trim(),
    progressValues: bars.map((bar) => bar.getAttribute("aria-valuenow") ?? ""),
    progressNames: bars.map((bar) => {
      const direct = bar.getAttribute("aria-label");
      if (direct) return direct;
      const id = bar.getAttribute("aria-labelledby");
      if (!id) return "";
      return card?.querySelector(`#${id}`)?.textContent?.trim() ?? "";
    }),
    prevDisabled: prev?.getAttribute("aria-disabled") ?? (prev?.disabled ? "true" : null),
    nextDisabled: next?.getAttribute("aria-disabled") ?? (next?.disabled ? "true" : null),
    rows:
      (
        document.querySelectorAll(SELECTORS.dialog).length > 0
          ? document.querySelector(SELECTORS.dialog)?.querySelectorAll(SELECTORS.rows).length
          : card?.querySelectorAll(SELECTORS.rows).length
      ) ?? 0,
    buttons: card?.querySelectorAll(SELECTORS.button).length ?? 0,
  };
}

/** Are two readings of the document the same reading? React needs to be told. */
export function sameFacts(current: StatFacts, next: StatFacts): boolean {
  return (
    current.role === next.role &&
    current.tabIndex === next.tabIndex &&
    current.hasPopup === next.hasPopup &&
    current.expanded === next.expanded &&
    current.active === next.active &&
    current.gradient === next.gradient &&
    current.skeleton === next.skeleton &&
    current.live === next.live &&
    current.prevDisabled === next.prevDisabled &&
    current.nextDisabled === next.nextDisabled &&
    current.rows === next.rows &&
    current.buttons === next.buttons &&
    current.progressValues.length === next.progressValues.length &&
    current.progressValues.every((value, index) => value === next.progressValues[index]) &&
    current.progressNames.length === next.progressNames.length &&
    current.progressNames.every((name, index) => name === next.progressNames[index])
  );
}

/** One sentence naming what the card currently is, in ARIA terms. */
export function captionOf(facts: StatFacts, knobs: { loading: boolean; paged: boolean }): string {
  const identity =
    facts.role === "button"
      ? "one div, role of button, in the tab order"
      : "one div, no role";
  const state = facts.skeleton || knobs.loading ? "showing its loader" : "showing its figures";
  const paging = knobs.paged && facts.live ? `, announcing ${facts.live}` : "";
  const overlay = facts.hasPopup ? ", and the overlay says it can open a dialog" : "";
  return `${identity}, ${state}${paging}${overlay}.`;
}

/* ---------------------------------------------------------------- the tables */

const SURFACE = "elevated · outlined · subtle · tonal · default · glass · simple · liquid-glass";
const HUES = "any theme hue, or nothing";

export const STAT_TABLES: PropDoc[][] = [
  [
    { name: "label", type: "ReactNode", description: "The card's title. Sets `hasHeader` with `icon` and `actions`, so the header row only exists when one of the three is given." },
    { name: "value", type: "ReactNode", description: "The figure. `semibold tracking-tight`, sized by `valueSize`; a `body` replaces the whole value block." },
    { name: "subtitle", type: "ReactNode", description: "One line under the value, on the copy scale. Hidden when `body` is given, and when `error` is set." },
    { name: "icon", type: "IconName", description: "Renders bare by default, tinted by `iconTone` or the card's `tone`; on a `gradient` card the glyph is simply white." },
    { name: "iconTone", type: HUES, default: "the card's tone", description: "Tints the chip when `iconBackground` is on and the glyph when it is not." },
    { name: "iconBackground", type: "boolean", default: "false", description: "Paints the toned chip — background and border — behind the glyph." },
    { name: "iconPlacement", type: '"left" | "right"', default: '"left"', description: "`left` puts the icon before the title with the title centred on it; `right` pins it to the card's top-right, after `actions`." },
    { name: "trend", type: "StatCardTrend", description: "The pill, bottom-right. Its `direction` picks both the tone and the arrow glyph." },
    { name: "size", type: '"xs" | "sm" | "md" | "lg" | "xl"', default: '"md"', description: "Steps the value type, the chip, the icon and the trend pill together. `labelSize` and `valueSize` override it per block." },
    { name: "format", type: '"desktop" | "tablet" | "mobile"', default: '"desktop"', description: "The theme engine's shared ladder (`ComponentFormat`), not a card-private list. `desktop` is the stack: title row, large figure, subtitle, pill, strip. `tablet` wears that whole composition — nothing dropped — and only dresses tighter: `sm` padding, `rounded-md` corner. `mobile` draws the one line a phone header has room for — glyph, figure, word — and mounts none of the rest; a `tone` then fills the whole item, and `square` and `iconPlacement` have no meaning in a row." },
    { name: "labelLayout", type: '"inline" | "stacked"', default: '"inline"', description: "The row's second shape. `inline` keeps glyph, figure and word on one line, the word truncating against whatever the glyph and the figure leave; `stacked` gives the word the line below, flush with the glyph, so it reads against the full card width — one line of height for the label's whole word. The row's decision alone: the stack puts its title above the figure already, so it ignores this, as the row ignores `square` and `iconPlacement`." },
    { name: "tone", type: "SurfaceTone", default: '"none"', description: "The container tint. It also seeds the icon chip, the progress, the pager and the gradient." },
    { name: "variant", type: "PanelVariant", default: '"elevated" — Panel’s own', description: "The surface the card sits on. `StatCard` forwards it untouched, so the accepted values are Panel’s own: " + SURFACE + ". The type also admits `gradient`, which the card never forwards — the wash is its own prop below." },
    { name: "corner", type: "PanelCorner", default: '"rounded-lg" — `"rounded-md"` on tablet, `"rounded-sm"` on the mobile row', description: "`StatCard` pins `rounded-lg` for the stack; `Panel`'s own container default is `rounded-md`, one step tighter — which is what the tablet rung wears, the same composition dressed for a narrower shell. The mobile row pins `rounded-sm` — a phone header has no room to waste." },
    { name: "padding", type: "PanelPadding", default: '"md" — `"sm"` on tablet, `"xs"` on the mobile row', description: "Inner spacing from the shared surface scale. The tablet rung starts at `sm`; the mobile row starts at `xs`." },
    { name: "decoration", type: '"none" | "gradient" | "shapes" | "both"', default: '"none"', description: "`Panel`'s flourish. The card no longer paints its own quarter-circle wash." },
    { name: "raisedSurface", type: "boolean", default: "false", description: "Forces at least the first nested-panels depth step, so a tinted card stays visible on a matching background." },
    { name: "gradient", type: "boolean", default: "false", description: "A dark diagonal wash in the card's `tone` — 950 to 800 to 700 — with the copy switched to white. On a translucent variant the stops fall to 60% alpha so the blur survives." },
    { name: "active", type: "boolean", default: "false", description: "The selection rim and wash, exactly as `Panel` draws them. A `gradient` card keeps its own background, so there selection reads as rim and glow." },
    { name: "activeTone", type: HUES, default: "the card's tone", description: "The hue the card wears while chosen, separate from the hue it is painted in." },
    { name: "pulse", type: "boolean", default: "false", description: "The glow that swells inward from the rim. Reduced motion gets the static inner glow instead." },
    { name: "pulseTone", type: HUES, default: "the selection's hue", description: "Lets urgency and brand be different messages on one card." },
    { name: "hoverColor", type: HUES, default: "the selection's hue, else the card's tone", description: "The hue the hover, the pressed step and the hover rim take." },
    { name: "hoverable", type: "boolean", default: '"auto" — clickable cards only', description: "Makes the surface answer the pointer even when nothing is wired to it." },
    { name: "hoverEffect", type: "boolean", default: "false", description: "Lifts the card on hover instead of only adding a shadow. Needs `onClick` or `drilldown` to mean anything." },
    { name: "valueTone", type: HUES, description: "Tints the figure alone; it used to tint the label too, which is why `labelTone` exists." },
    { name: "valueSize", type: '"xs" … "xl"', default: "the card's size", description: "Type scale for the figure." },
    { name: "labelTone", type: HUES, description: "Tints the title." },
    { name: "labelSize", type: '"xs" … "xl"', default: "the card's size", description: "Indexes the title's own scale — one step above the copy scale the subtitle keeps." },
    { name: "actions", type: "ReactNode", description: "Pinned top-right, beside the icon or instead of it." },
    { name: "body", type: "ReactNode", description: "Replaces the value and trend block with anything — a chart, a gauge, a list." },
    { name: "children", type: "ReactNode", description: "Additive, unlike `body`: a flexible slot after the value, sharing its row with the spinner." },
    { name: "meta", type: "StatCardMeta[]", description: "The strip above the footer, with a hairline divider that changes with the surface." },
    { name: "footer", type: "ReactNode", description: "Free-form content below the meta strip." },
    { name: "progress", type: "boolean | number", default: "false", description: "The card's loader-looking indicator; `true` is indeterminate, a number is clamped." },
    { name: "progressType", type: '"spinner" | "bar"', default: '"spinner"', description: "The corner ring, or a full-width bar pinned to the bottom edge." },
    { name: "progressLabel", type: "ReactNode", default: '"Progress"', description: "The bar's caption, which is also the accessible name of its `role=\"progressbar\"`." },
    { name: "progressTone", type: HUES, default: "the card's tone", description: "Tints the ring, the bar and the pager arrows together." },
    { name: "syncValueToProgress", type: "boolean", default: "false", description: "Reads the percentage off the card's own `value`; a non-numeric figure falls back to `progress`." },
    { name: "progressBar", type: "StatCardProgressBar", default: "deprecated", description: "The old bar shape. Giving it implies `progressType=\"bar\"` and outranks `progress`, `progressLabel` and `progressTone`." },
    { name: "error", type: "StatCardError | null", description: "Replaces the body with a centred message, an optional rose icon and a link-styled retry. Suppresses progress, subtitle, meta and footer." },
    { name: "loading", type: "boolean", default: "false", description: "The loading treatment; `loaderType` says which." },
    { name: "loaderType", type: '"skeleton" | "spinner" | "progress"', default: '"skeleton"', description: "The skeleton is drawn by the card and keeps its height; the other two are handed to `Panel`, which covers the card instead." },
    { name: "spinnerVariant", type: '"solid" | "segments"', default: '"segments"', description: "Forwarded to the corner `ProgressSpinner`." },
    { name: "spinnerThickness", type: '"thin" | "normal" | "thick"', default: '"normal"', description: "Forwarded to the corner `ProgressSpinner`." },
    { name: "spinnerTone", type: HUES, default: "the card's tone", description: "The loader's hue when the card is covered rather than skeletoned." },
    { name: "pages", type: "StatCardPage[]", description: "Turns the card into a paged one. Each page overrides the card only for as long as it shows." },
    { name: "page", type: "number", default: "uncontrolled", description: "The controlled index. Out-of-range values clamp to the ends rather than crashing." },
    { name: "onPageChange", type: "(page: number) => void", description: "Fires on every visible change, controlled or not." },
    { name: "pagerPlacement", type: '"top" | "bottom"', default: '"top"', description: "Where the arrows sit relative to the content." },
    { name: "showPageIndicator", type: "boolean", default: "true", description: "The `2 / 5` counter, which is a polite live region." },
    { name: "loopPages", type: "boolean", default: "false", description: "Wrap past the ends instead of disabling the arrows." },
    { name: "onClick", type: "() => void", description: "Makes the whole card one button. Ignored while `drilldown` is set — one click, one action." },
    { name: "drilldown", type: "StatCardDrilldown", description: "The card becomes the trigger of an anchored overlay whose rows stream in page by page." },
    { name: "square", type: "boolean", default: "false", description: "Height follows width, so a capped tile stays a square." },
  ],
  [
    { name: "value", type: "string | number", description: "The text inside the pill." },
    { name: "direction", type: '"up" | "down" | "neutral"', description: "Picks the tone — emerald, rose, slate — and the glyph: an up arrow, a down arrow, an equals sign." },
    { name: "label", type: "ReactNode", description: "A right-aligned caption under the pill, `vs. last week` and the like." },
  ],
  [
    { name: "text", type: "ReactNode", description: "The item's copy." },
    { name: "icon", type: "IconName", description: "A small glyph before it, at 70% opacity." },
  ],
  [
    { name: "id", type: "string | number", default: "the index", description: "React key." },
    { name: "title", type: "ReactNode", default: "the card's label", description: "The caption between the arrows." },
    { name: "label", type: "ReactNode", description: "Overrides the title only when it is the only thing the page says." },
    { name: "value", type: "ReactNode", description: "Overrides the figure." },
    { name: "subtitle", type: "ReactNode", description: "Overrides the second line." },
    { name: "icon", type: "IconName", description: "Overrides the glyph." },
    { name: "trend", type: "StatCardTrend", description: "Overrides the pill." },
    { name: "body", type: "ReactNode", description: "Overrides the value block, as on the card." },
    { name: "progress", type: "boolean | number", description: "Overrides the card's own progress." },
    { name: "meta", type: "StatCardMeta[]", description: "Overrides the meta strip." },
    { name: "footer", type: "ReactNode", description: "Overrides the footer." },
  ],
  [
    { name: "message", type: "string", default: '"Failed to load data"', description: "The centred line. The card's own English — it is not looked up anywhere." },
    { name: "icon", type: "IconName", description: "Optional glyph above the message, always rose." },
    { name: "onRetry", type: "() => void", description: "Turns the message into a link-styled `Button`. Its click stops propagation so a clickable card does not also fire." },
    { name: "retryLabel", type: "string", default: '"Try Again"', description: "The retry's copy — a prop default, not a catalogue entry." },
  ],
  [
    { name: "fetchItems", type: "(page, pageSize, signal) => Promise", description: "The app's endpoint. Nothing is fetched until the card is first opened." },
    { name: "pageSize", type: "number", default: "20", description: "Rows per request." },
    { name: "title", type: "ReactNode", default: "the card's label", description: "The overlay's header." },
    { name: "footer", type: "ReactNode", description: "Fixed below the list." },
    { name: "onItemClick", type: "(item, index) => void", description: "Rows become real `button`s when it is given; without it they are divs." },
    { name: "renderItem", type: "(item, index) => ReactNode", description: "Replaces the built-in row; the pagination chrome stays the kit's." },
    { name: "placement", type: '"auto" | "top" | "bottom" | "left" | "right"', default: '"auto"', description: "The overlay's preferred side." },
    { name: "align", type: '"start" | "center" | "end"', default: '"start"', description: "Which edge a wider-than-card menu keeps aligned." },
    { name: "matchTileWidth", type: "boolean", default: "false", description: "Open at the card's full width instead of sizing to content." },
    { name: "width", type: "number", description: "An exact width in px, narrowed to the room the aligned side has left." },
    { name: "minWidth", type: "number", default: "320 — 0 while the menu is told to match the card", description: "The floor the content asks for." },
    { name: "maxWidth", type: "number", default: '"520"', description: "The cap the content asks for; the overlay still clamps it to the room the aligned side leaves." },
    { name: "minHeight", type: "number", default: "0", description: "The floor of the scroll area, so a short first page does not shrink the menu." },
    { name: "maxHeight", type: "number", default: "420", description: "The cap on the scroll area. It yields to 55% of the viewport minus 96 px, so a tall list never pushes the menu off screen." },
    { name: "arrow", type: "boolean", default: "true", description: "The pointer diamond." },
    { name: "variant", type: "SurfaceVariant", default: '"elevated"', description: "The overlay's own surface, chosen independently of the card's — a `tonal` card can open a plain menu." },
    { name: "corner", type: "SurfaceCorner", default: '"rounded-sm"', description: "The menu's corners, one step tighter than the card's own." },
    { name: "padding", type: "SurfacePadding", default: '"none"', description: "The menu's padding, off by default because the rows bring their own." },
    { name: "reloadKey", type: "string | number", description: "Changing it aborts, clears and refetches from page 0 while open." },
    { name: "emptyMessage", type: "ReactNode", default: '"Nothing to show"', description: "The line the list shows when the first page arrives with nothing. English, like the retry." },
    { name: "endMessage", type: "ReactNode", default: '"You’re all caught up"', description: "The line under the last page, so the reader knows there is no further scroll." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Every open or close intent: the click, the outside click, Escape, and the keyboard activation." },
  ],
];

/* ------------------------------------------------------------- the keyboard */

export const STAT_KEYS: KeyboardBinding[] = [
  { keys: ["Enter"], action: "Activates the card — opens the drilldown, or calls `onClick` — when it is a button. The handler is one comparison on `event.key`, and it calls `preventDefault` first." },
  { keys: ["Space"], action: "The same activation. Without it a `div` with a click handler could be focused and never fired." },
  { keys: ["Tab"], action: "Moves through the pager's two arrows and, in an open drilldown, through the rows the kit renders as real buttons. No handler: the elements are simply in the order." },
];

/** What the card deliberately does *not* do — the half a reader needs too. */
export const STAT_KEYLESS: KeyboardBinding[] = [
  { keys: ["Arrow"], action: "Nothing pages with the keyboard. The arrows are the only way, and they are buttons, not keys." },
  { keys: ["Escape"], action: "Not the card's. The overlay behind the drilldown closes on Escape through `Popover`, and returns focus to the card." },
  { keys: ["Enter", "Space"], action: "Do nothing on an ordinary card: no `onClick`, no `drilldown`, and there is no key handler at all to answer them." },
];

/* -------------------------------------------------- the lines this page quotes */

/** `StatCard.tsx` — the trigger, the identity and the two states it prints. */
export const COMPONENT_EXCERPTS = [
  'const activatable = !!onClick || hasDrilldown;',
  'role={activatable ? "button" : undefined}',
  'tabIndex={activatable ? 0 : undefined}',
  'if (event.key === "Enter" || event.key === " ") {',
  'onClick={hasDrilldown ? undefined : onClick}',
  '<div className="flex min-w-0 flex-1 flex-col gap-3" aria-hidden="true">',
  '{error!.message || "Failed to load data"}',
  '{error!.retryLabel ?? "Try Again"}',
  'ariaLabel="Progress"',
  'label={progressBar?.label ?? progressLabel ?? "Progress"}',
  'data-gradient={onGradient || undefined}',
];

/** `StatPager.tsx` — the arrows' names and the live counter. */
export const PAGER_EXCERPTS = [
  'srLabel="Previous page"',
  'srLabel="Next page"',
  'role="status"',
  'aria-live="polite"',
  '{pager.page + 1} / {pager.total}',
  "// A paged card is often `onClick`-able itself; without this the",
];

/** `StatTileDrilldownPanel.tsx` — rows are buttons, or they are not. */
export const DRILLDOWN_EXCERPTS = [
  "if (onItemClick) {",
  "<button",
  "focus-visible:ring-2 focus-visible:ring-blue-500",
  "Couldn't load the items.",
  "Try again",
];

/** `Popover.tsx` — what the overlay writes onto the card itself. */
export const OVERLAY_EXCERPTS = [
  '"aria-haspopup": "dialog",',
  '"aria-expanded": open,',
  'if (event.key === "Escape") setOpen(false);',
  'role="dialog"',
  'aria-modal="false"',
];

/** `usePager.ts` — the clamp that keeps a shrinking dataset from crashing. */
export const PAGER_HOOK_EXCERPTS = [
  "const current = total > 0 ? Math.min(Math.max(0, raw), total - 1) : 0;",
  "const wrapped = loop ? ((next % total) + total) % total : next;",
];

/** `Progress.tsx` and `ProgressSpinner.tsx` — what the two indicators publish. */
export const PROGRESS_EXCERPTS = [
  'role="progressbar"',
  "aria-valuenow={indeterminate ? undefined : clampedValue}",
  "aria-label={ariaLabel ?? t(\"kit.progressspinner.loading\")}",
];

/** `common/i18n/builtIn/en.ts` — the entries the card does not use. */
export const CATALOG_EXCERPTS = [
  'loading: "Loading",',
  'previousPage: "Previous page",',
  'nextPage: "Next page",',
  'retry: "Try again",',
];

/* --------------------------------------------------------------- the controls */

/** `tone`: the kit's swatch row, which already knows how to say "none". */
export const TONE_CONTROL = {
  render: ({ state, set }: PlaygroundControlContext) => (
    <SurfaceToneSwatches
      value={(state.tone as string | undefined ?? "none") as never}
      onSelect={(tone) => set("tone", tone as string)}
    />
  ),
};

/** A hue picker with the right exit label for the prop it edits. */
export const hueControl = (autoLabel: string, id: string) => ({
  render: ({ state, set }: PlaygroundControlContext) => (
    <HueSwatches
      value={(state[id] as TrueColor | undefined) ?? undefined}
      onSelect={(hue) => set(id, hue ?? "auto")}
      autoLabel={autoLabel}
    />
  ),
});
