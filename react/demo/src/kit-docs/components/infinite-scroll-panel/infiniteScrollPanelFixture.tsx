/**
 * The stage, the data and the documented truth behind the Infinite Scroll Panel
 * playground.
 *
 * Everything the preview test asserts is read out of the rendered card, and every
 * sentence the stage prints is built from those readings rather than from the
 * knobs — a panel that was told to show sixty tiles and drew twelve says twelve.
 * The uncomfortable findings live in the two hooks this component leans on: the
 * end marker answers a measurement that cannot be taken in a zero-height box and
 * therefore guesses "overflowing"; the request lifecycle is an IntersectionObserver
 * that silently declines to run when the platform has none; and the sentence a
 * failed page leaves on screen — "Could not load more items." with a Try again
 * button — is the only state in the component with no prop to reword or replace
 * it.
 */
import type { ReactNode } from "react";
import type { SurfaceTone } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import type { PlaygroundControlContext } from "../../shared/playground";
import { C } from "../../shared/A11ySections";
import type { PropDoc } from "../../shared/A11ySections";

/* ── the stage's own handles ───────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-infinite-scroll-stage";
export const ROOT_ATTR = "data-isp-root";
export const FRAME_ATTR = "data-isp-frame";
export const CHROME_ATTR = "data-isp-chrome";
export const CAPTION_ATTR = "data-stage-caption";
export const LOAD_ATTR = "data-stage-load";
export const TILE_ATTR = "data-tile";

export const REPORT_ATTR = "data-report";
export const TILES_REPORT = "data-tiles";
export const LOADED_REPORT = "data-loaded";
export const COLUMNS_REPORT = "data-columns";
export const SPAN_REPORT = "data-span";
export const MARKER_REPORT = "data-marker";
export const ERROR_REPORT = "data-error";
export const BUSY_REPORT = "data-busy";
export const SENTINEL_REPORT = "data-sentinel";
export const STOPS_REPORT = "data-tab-stops";
export const LIVE_REPORT = "data-live-regions";

/** Hooks, not guesses: every one of these is written by the component or ScrollArea. */
export const SELECTORS = {
  scrollarea: '[data-slot="scrollarea"]',
  viewport: '[data-slot="scrollarea-viewport"]',
  content: '[data-slot="scrollarea-content"]',
  scrollbar: '[data-slot="scrollarea-scrollbar"]',
  tile: `[${TILE_ATTR}]`,
  tileTitle: `[${TILE_ATTR}] [data-tile-title]`,
  status: '[role="status"]',
  retry: "button",
};

/* ── the collections the stage can be pointed at ───────────────────────────── */

export type CollectionId = "library" | "short" | "empty";

export const COLLECTION_ORDER: CollectionId[] = ["library", "short", "empty"];

export interface Collection {
  id: CollectionId;
  /** What the chrome's headline calls it. */
  label: string;
  /** One honest sentence about what this collection demonstrates. */
  note: string;
  /** Tiles already loaded when the stage mounts. */
  start: number;
  /** How many the stage's endpoint returns per page. */
  pageSize: number;
  /** How many the endpoint has in total — what `hasMore` is measured against. */
  ceiling: number;
}

export const COLLECTIONS: Record<CollectionId, Collection> = {
  library: {
    id: "library",
    label: "Brand library",
    note: "Sixty assets, twelve a page: the case the component was written for.",
    start: 12,
    pageSize: 12,
    ceiling: 60,
  },
  short: {
    id: "short",
    label: "Team presets",
    note: "Seven tiles and no more — a list that never has to be scrolled.",
    start: 7,
    pageSize: 7,
    ceiling: 7,
  },
  empty: {
    id: "empty",
    label: "Fresh workspace",
    note: "Nothing loaded and the endpoint still has twenty-four — the empty state with a page to fetch.",
    start: 0,
    pageSize: 8,
    ceiling: 24,
  },
};

/** What `hasMore` means for a collection once `loaded` tiles are in place. */
export function hasMoreOf(collection: Collection, loaded: number): boolean {
  return loaded < collection.ceiling;
}

export const TILE_KINDS: readonly string[] = [
  "Diagram",
  "Palette",
  "Screenshot",
  "Snippet",
];

const AUTHORS: readonly string[] = [
  "Ada",
  "Grace",
  "Linus",
  "Radia",
  "Alan",
  "Barbara",
  "Ken",
  "Dorothy",
];

export interface Tile {
  id: string;
  title: string;
  kind: string;
  author: string;
  /** The tile's own height, which is what makes masonry a masonry. */
  height: number;
}

/** Deterministic, so a re-render never reshuffles the grid under a test. */
export function tileAt(index: number): Tile {
  const kind = TILE_KINDS[index % TILE_KINDS.length];
  return {
    id: `asset-${index + 1}`,
    title: `${kind} ${index + 1}`,
    kind,
    author: AUTHORS[index % AUTHORS.length],
    height: 90 + (index % 5) * 36,
  };
}

export function tilesOf(count: number): Tile[] {
  return Array.from({ length: count }, (_, index) => tileAt(index));
}

/* ── the words the stage writes around the component ──────────────────────── */

export const STRIP_CAPTION = "Asset library";
export const HEADLINE = "Shared files";
export const SUBHEAD = "The card is the app's; the scrolling, the paging and the states are the component's";
export const LOAD_MORE_TEXT = "Ask for the next page";
export const STAGE_HINT =
  "Scroll the panel, or ask for a page yourself — the sentinel fires on its own only where IntersectionObserver exists.";

export const DEFAULT_HEIGHT = 480;
export const FAILURE_MESSAGE = "Simulated network failure";

/* ── what the rendered panel is really doing ──────────────────────────────── */

export interface StageFacts {
  mounted: boolean;
  tiles: number;
  firstTitle: string;
  /** The grid's own inline template, verbatim — the only honest column readout. */
  template: string;
  columns: number;
  /** The first cell's `grid-row-end`, only when it is a span the browser would honour. */
  span: string;
  /**
   * The same attribute exactly as the component wrote it. A span is the quotient
   * of a measured tile height and the grid's `row-gap`, so where nothing measures
   * anything the component writes `span NaN` and the browser drops the
   * declaration — a fact worth printing rather than hiding behind `span 1`.
   */
  spanWritten: string;
  busy: string;
  sentinel: number;
  statusRegions: number;
  liveRegions: number;
  stops: number;
  viewportTabIndex: string;
  /** Whatever the footer says, in its own words. */
  footer: string;
  /** The end marker's words, which is the footer minus the two transient states. */
  marker: string;
  /** The footer is spinning — which it does whenever `hasMore` is true, request or not. */
  spinning: boolean;
  failed: boolean;
  emptyText: string;
}

export const EMPTY_FACTS: StageFacts = {
  mounted: false,
  tiles: 0,
  firstTitle: "",
  template: "",
  columns: 0,
  span: "",
  spanWritten: "",
  busy: "",
  sentinel: 0,
  statusRegions: 0,
  liveRegions: 0,
  stops: 0,
  viewportTabIndex: "",
  footer: "",
  marker: "",
  spinning: false,
  failed: false,
  emptyText: "",
};

const FOCUSABLE = "button, textarea, select, a[href], input, [tabindex]";

function focusable(root: Element): number {
  let count = 0;
  for (const element of Array.from(root.querySelectorAll(FOCUSABLE))) {
    const node = element as HTMLElement;
    if (node.hasAttribute("disabled")) continue;
    if (node.getAttribute("aria-hidden") === "true") continue;
    if (node.getAttribute("tabindex") === "-1") continue;
    if (node.closest("[inert]")) continue;
    count += 1;
  }
  return count;
}

/** The content wrapper holds the body, then the sentinel, then the footer. */
function childrenOf(root: Element): Element[] {
  const content = root.querySelector(SELECTORS.content);
  return content ? Array.from(content.children) : [];
}

function gridAmong(kids: Element[]): Element | null {
  for (const child of kids) {
    const className = child.getAttribute("class") ?? "";
    if (className.includes("grid") || className.includes("flex-col")) return child;
  }
  return null;
}

function isSentinel(child: Element): boolean {
  return child.getAttribute("aria-hidden") === "true";
}

export function stageFactsOf(root: Element | null): StageFacts {
  if (!root) return EMPTY_FACTS;
  const tiles = Array.from(root.querySelectorAll(SELECTORS.tile));
  const kids = childrenOf(root);
  const grid = gridAmong(kids);
  const template = grid instanceof HTMLElement ? (grid.style.gridTemplateColumns ?? "") : "";
  const repeated = /repeat\((\d+)/.exec(template);
  const firstCell = (grid?.firstElementChild ?? null) as HTMLElement | null;
  const spanWritten = firstCell?.style?.gridRowEnd ?? "";
  const scrollarea = root.querySelector(SELECTORS.scrollarea);
  const viewport = root.querySelector(SELECTORS.viewport);
  const footer =
    [...kids].reverse().find((child) => child !== grid && !isSentinel(child)) ?? null;
  const footerText = (footer?.textContent ?? "").trim();
  const buttons = Array.from(root.querySelectorAll("button"));
  const failed = buttons.some((button) =>
    (button.textContent ?? "").trim().startsWith("Try again"),
  );
  const spinning = footerText.includes("Loading more");
  const emptyBox = tiles.length === 0 ? kids.find((child) => child !== footer && !isSentinel(child)) : null;

  return {
    mounted: true,
    tiles: tiles.length,
    firstTitle: tiles[0]?.querySelector("[data-tile-title]")?.textContent?.trim() ?? "",
    template,
    columns: repeated ? Number(repeated[1]) : template !== "" ? -1 : 1,
    span: /^span [1-9]\d*$/.test(spanWritten) ? spanWritten : "",
    spanWritten,
    busy: scrollarea?.getAttribute("aria-busy") ?? "",
    sentinel: kids.filter(isSentinel).length,
    statusRegions: root.querySelectorAll(SELECTORS.status).length,
    liveRegions: root.querySelectorAll('[aria-live], [role="status"], [role="log"], [aria-relevant]')
      .length,
    stops: focusable(root),
    viewportTabIndex: viewport?.getAttribute("tabindex") ?? "",
    footer: footerText,
    marker: spinning || failed || footerText.includes("Loading") ? "" : footerText,
    spinning,
    failed,
    emptyText: (emptyBox?.textContent ?? "").trim().slice(0, 80),
  };
}

/**
 * One sentence about what is on screen. Built only from readings of the DOM, plus
 * the collection's own numbers — never from what the knobs were set to.
 */
export function captionOf(
  facts: StageFacts,
  collection: Collection,
  loaded: number,
  failing = false,
): string {
  if (!facts.mounted) return "the panel has not mounted yet";
  if (facts.tiles === 0) {
    const said = facts.emptyText === "" ? "and the body is blank" : `reading “${facts.emptyText}”`;
    if (facts.busy === "true") return `no tiles, aria-busy=true, the empty box ${said}`;
    return hasMoreOf(collection, loaded)
      ? `no tiles ${said} while the footer spins for a page nobody has asked for`
      : `no tiles ${said}`;
  }
  const parts = [`${facts.tiles} tiles (${loaded} of ${collection.ceiling} served)`];
  if (facts.failed) {
    parts.push("a page failed, so the footer keeps its one sentence and its one button");
  } else if (facts.spinning) {
    parts.push(
      facts.busy === "true"
        ? "the footer spins and aria-busy agrees"
        : "the footer spins because hasMore is true, not because anything is in the air",
    );
  } else if (facts.marker !== "") {
    parts.push(`the end marker reads “${facts.marker}”`);
  } else if (facts.footer === "") {
    parts.push("the list ends without a word");
  }
  if (failing && !facts.failed) parts.push("the next page is set to fail");
  if (facts.columns > 1) parts.push(`${facts.columns} columns`);
  else if (facts.columns === -1) parts.push("a hand-written column template");
  else parts.push("one column — nothing measured room for more");
  if (facts.span !== "") parts.push(`masonry spans each cell at ${facts.span}`);
  if (facts.sentinel === 0) parts.push("no sentinel, so the observer has nothing to watch");
  parts.push(`${facts.stops} tab stops`);
  parts.push(`${facts.liveRegions} live region(s)`);
  return parts.join(", ");
}

/* ── the props, as the file writes them ───────────────────────────────────── */

export const ISP_FEED_PROPS: PropDoc[] = [
  {
    name: "items",
    type: "T[]",
    description:
      "What is on screen right now. The component never mutates it and never asks for more than it is given — paging is your state to keep.",
  },
  {
    name: "isLoading",
    type: "boolean",
    default: "false",
    description:
      "True while the first page is on its way. It drives the empty-state spinner and the panel's aria-busy; a page fetched later is tracked separately, by the request itself.",
  },
  {
    name: "hasMore",
    type: "boolean",
    description:
      "Whether the endpoint has anything left. It gates the sentinel, the end marker — and the footer's spinner, which is drawn whenever this is true whether or not a request is in flight. A wrong true here is an endless spinner and a wrong false is a list that stops early.",
  },
  {
    name: "onLoadMore",
    type: "() => Promise<void>",
    description:
      "Awaited when another page is needed. A rejection is not swallowed: it becomes the retry state in the footer and is handed to onError as well. It is never called while a request is in flight, while hasMore is false, or while a failure is being held — the retry button is the only way out of that.",
  },
  {
    name: "renderItem",
    type: "(item: T, index: number) => ReactNode",
    description:
      "The tile. The component wraps it in a plain div — the wrapper is the grid cell it measures for masonry — and asks nothing of what you put inside.",
  },
  {
    name: "getItemKey",
    type: "(item: T, index: number) => React.Key",
    default: "the index",
    description:
      "Stable key per tile. Falling back to the index is safe only for an append-only list; once pages can be replaced or reordered, keys become the difference between a scroll that holds position and one that jumps.",
  },
  {
    name: "rootMargin",
    type: "number",
    default: "320",
    description:
      "How far below the viewport the sentinel is watched, in pixels, as the IntersectionObserver's own rootMargin. It replaced a prop named threshold that was multiplied by 50 and also read as an item count.",
  },
  {
    name: "minItems",
    type: "number",
    default: "0",
    description:
      "Keep fetching until at least this many tiles are loaded, so a first page of two in a tall panel still fills it. The loop stops on failure as well as on success — a rejecting endpoint is not retried into a spin.",
  },
  {
    name: "onError",
    type: "(error: unknown) => void",
    description:
      "Called with whatever onLoadMore rejected with, in addition to the retry state. It is the only way to learn what actually went wrong: the footer's sentence is fixed and the error object never reaches it.",
  },
  {
    name: "loadingComponent",
    type: "ReactNode",
    description:
      "Replaces the built-in spinner in both places it appears — the empty panel waiting for a first page, and the footer while another is being fetched.",
  },
  {
    name: "emptyComponent",
    type: "ReactNode",
    description:
      "Replaces the built-in empty state wholesale, including its min-h-40 box. Only consulted when there are no tiles and no first page in flight.",
  },
  {
    name: "endComponent",
    type: "ReactNode",
    description:
      "Replaces the built-in end marker, but not the decision to show it: that stays gated on the content actually overflowing the scroll area.",
  },
  {
    name: "endMessage",
    type: "ReactNode",
    default: '"You have reached the end"',
    description:
      "The words of the built-in marker. Overwritable, unlike the words of a failed page.",
  },
  {
    name: "showEndMarker",
    type: "boolean",
    default: "true",
    description:
      "Render the end-of-list marker at all. It only ever appears once the content overflows, so a one-page list ends without ceremony even with this on; false switches the marker off in the case where it would have shown.",
  },
  {
    name: "emptyMessage",
    type: "ReactNode",
    default: '"No items found"',
    description:
      "The built-in empty state's only content, in the component's muted surface text colour.",
  },
];

export const ISP_LAYOUT_PROPS: PropDoc[] = [
  {
    name: "layout",
    type: '"list" | "grid" | "masonry" | "columns"',
    default: '"masonry"',
    description:
      "How tiles are arranged. list is one column; grid keeps reading order left to right; masonry spans each cell to its measured height; columns fills balanced columns top to bottom, so reading order runs down each column rather than across the row. It replaced a masonry/useFixedColumns boolean pair whose fourth combination meant nothing.",
  },
  {
    name: "minColumnWidth",
    type: "number",
    default: "300",
    description:
      "The narrowest a column may get before the count drops. The count comes from the panel's measured clientWidth divided by this plus a fixed 16px gap, recomputed by a ResizeObserver on the panel itself rather than a window listener.",
  },
  {
    name: "maxColumns",
    type: "number",
    description:
      "A ceiling on the computed count. Left alone there is none. Because the count is measured, a panel whose width cannot be measured — display:none, a zero-width parent — gets one column, not a wrong one.",
  },
  {
    name: "columnTemplate",
    type: "string",
    description:
      "An explicit grid-template-columns that overrides the computed one for grid, masonry and columns alike, so an asymmetric layout is possible without a second component. Set it and minColumnWidth and maxColumns stop mattering — and on a list, where nothing is gridded, it does nothing at all.",
  },
  {
    name: "gap",
    type: "ControlSize",
    default: '"md"',
    description:
      "Space between tiles, from the shared control-size scale: xs, sm, md, lg, xl. It is applied twice — as the grid gap and as the gap inside each balanced column — and the column maths always assumes 16px regardless.",
  },
];

export const ISP_SURFACE_PROPS: PropDoc[] = [
  {
    name: "variant",
    type: "PlainSurfaceVariant",
    default: '"plain"',
    description:
      "Every container surface the kit has, plus plain — which is the default precisely because this component is usually dropped into a card the app already owns. Plain renders a bare div; anything else renders a Panel and hands it your corner, glass and specular settings.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "The surface tint, and the accent the spinner, the retry button and the loading text inherit. A tinted panel on a background of the same tint needs raisedSurface before its frame is visible at all.",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "The container radius, forwarded to Panel and ignored by a plain panel. The viewport takes rounded-[inherit] from it, so the scrollbar's lane follows the card's corner.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"none"',
    description:
      "The inset, applied to the scrolling element rather than to the card around it — which is what lets the scrollbar run to the card's edge. Panel is always given none so the two insets cannot stack.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    description:
      "Forwarded to Panel; a no-op on a plain panel and on solid surfaces.",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description:
      "Forwarded to Panel, for surfaces you are meant to see through.",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description: "Forwarded to Panel; glass only.",
  },
  {
    name: "specularMode",
    type: '"none" | "classic" | "halo"',
    description:
      "The highlight Panel draws along its top edge. Forwarded untouched; a plain panel has no edge to highlight.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces at least the first nested-panels depth step so a tinted panel stays visible on a matching background. Meaningless on a plain panel, which has no surface to separate.",
  },
  {
    name: "height",
    type: "number | string",
    description:
      "A fixed height for the scroll area. Without it and without minHeight the component writes no inline height at all and fills whatever the parent gives it — which is the difference between a panel that scrolls and a page that grows.",
  },
  {
    name: "minHeight",
    type: "number | string",
    description:
      "A floor for the scroll area, so an empty or one-page panel keeps its presence instead of collapsing to nothing.",
  },
  {
    name: "className",
    type: "string",
    description:
      "On the outer box — the Panel when there is one, the wrapping div when the variant is plain.",
  },
  {
    name: "bodyClassName",
    type: "string",
    description:
      "On the scrolling element itself, which is where padding, the mask and the kit's own scrollbar suppression classes already live.",
  },
];

/* ── what a screen reader is actually handed ──────────────────────────────── */

export interface LabelRow {
  node: string;
  said: string;
  when: string;
}

export const ISP_LABELS: LabelRow[] = [
  {
    node: "div",
    said: 'aria-busy="true"',
    when: "on the scroll area while any page is in the air — the one signal the component does broadcast",
  },
  {
    node: "div",
    said: "no role and no name",
    when: "the scrolling viewport: ScrollArea accepts a viewportRole and the panel never passes one, so the region a keyboard has to reach is anonymous",
  },
  {
    node: "div",
    said: 'tabindex="-1"',
    when: "the viewport until its content actually overflows, at which point it becomes 0 and the arrow and page keys work",
  },
  {
    node: "div",
    said: 'role="scrollbar" with aria-hidden="true"',
    when: "the overlay bar: named Vertical scroll and then hidden from assistive technology, which is the honest thing to do with a bar that scrolls nothing by itself",
  },
  {
    node: "div",
    said: 'aria-hidden="true"',
    when: "the sentinel — correctly invisible, and only rendered while more may arrive or a page has failed",
  },
  {
    node: "span",
    said: '"Loading more..."',
    when: "visible text in the footer, outside the status region: the Spinner beside it owns role=status and says its own word for loading",
  },
  {
    node: "span",
    said: '"Could not load more items."',
    when: "the footer after a rejection, in rose — text a reader can reach, in a block that announces nothing when it appears",
  },
  {
    node: "button",
    said: '"Try again"',
    when: "the only control the component ever renders, with a Refresh icon and the panel's tone as its colour",
  },
  {
    node: "div",
    said: '"You have reached the end" with no role at all',
    when: "the end marker: not a status, not a live region — a reader finds it by scrolling into it, and it is the only thing that ever says there is no more",
  },
  {
    node: "div",
    said: "nothing",
    when: "each tile: the grid cells are plain divs with no list semantics, so the count of tiles is never spoken",
  },
];

export interface KeyRow {
  keys: string[];
  action: ReactNode;
}

/** Only what this component and its hooks really install — which is nothing. */
export const ISP_KEYS: KeyRow[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the Try again button after a failed page. The scroll viewport is a stop too, but only once its content overflows — a one-page list has no focusable region at all, and no key was ever needed to read it.",
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Activates Try again, which calls the same request the sentinel would have
        triggered. The component installs no key handler of its own: this is the
        browser's <C>button</C> behaviour, and it is the only Enter the panel has.
      </>
    ),
  },
  {
    keys: ["ArrowUp", "ArrowDown", "PageUp", "PageDown"],
    action:
      "Scroll the region — but only while it is a tab stop, which means only while it overflows. Nothing here intercepts them, so the panel never fights the page around it.",
  },
];

/** What no key does, said in the same table so nobody has to discover it. */
export const ISP_KEYLESS: KeyRow[] = [
  {
    keys: ["—"],
    action: (
      <>
        No key loads a page, dismisses the end marker or reaches the tiles themselves.
        The list is not a <C>list</C>, the tiles are not focusable and the empty state
        has no control in it: when the endpoint is exhausted and the marker is showing,
        a keyboard user is reading a wall of divs with a caption at the bottom that no
        one told them had appeared.
      </>
    ),
  },
];

/* ── the strings the component says in its own voice ──────────────────────── */

export interface CopyRow {
  text: string;
  where: string;
  note: string;
}

export const HARD_CODED_COPY: CopyRow[] = [
  {
    text: "Could not load more items.",
    where: "the footer after a rejected page",
    note:
      "the one state with no prop to reword or replace it — onError is where the real error goes, " +
      "and the words themselves already sit in every catalog under kit.table.loadMoreError, " +
      "which this file never asks",
  },
  {
    text: "Try again",
    where: "the footer button beside that sentence",
    note:
      "the component's only control, and the only label it gives it — kit.table.retryLoadMore " +
      "already has it in five languages, unused here",
  },
  {
    text: "Loading more...",
    where: "the footer while a page is being fetched",
    note:
      "visible text beside a Spinner that carries the status; replaceable through loadingComponent, " +
      "and already in the catalogs as kit.table.loadingMore",
  },
  {
    text: "You have reached the end",
    where: "the built-in end marker",
    note:
      "a prop default rather than a literal, so this one you can reword — kit.table.endOfResults " +
      "has the same sentence for the Table",
  },
  {
    text: "No items found",
    where: "the built-in empty state",
    note:
      "also a prop default, and the only thing the empty box contains — the one sentence of the " +
      "five that no catalog has ever held",
  },
];

/** Verbatim lines from the component; the snippet test checks each against it. */
export const LITERALS_EXCERPTS: string[] = [
  'layout = "masonry",',
  "minColumnWidth = 300,",
  "rootMargin = 320,",
  'endMessage = "You have reached the end",',
  'emptyMessage = "No items found",',
  "showEndMarker = true,",
  "Could not load more items.",
  "Loading more...",
  "aria-busy={busy}",
  '{(hasMore || Boolean(error)) && <div ref={sentinelRef} aria-hidden="true" />}',
  "const gapPx = 16;",
  "const MASONRY_ROW_PX = 8;",
  "const observer = new ResizeObserver(measure);",
  'variant = "plain",',
  'tone: surfaceTone = "none",',
];

/** Verbatim lines from the two hooks the panel leans on. */
export const HOOK_EXCERPTS: string[] = [
  'setError(caught || new Error("Failed to load more items"));',
  'typeof IntersectionObserver === "undefined"',
  "if (!mounted.current || locked.current || current.isLoading || !current.hasMore) return;",
  "if (!root || !sentinel || !hasMore || busy || error",
];

/** Verbatim lines from useScrollOverflow, which decides when the marker is worth showing. */
export const OVERFLOW_EXCERPTS: string[] = [
  "const [overflow, setOverflow] = useState(true);",
  "if (el.clientHeight === 0 && el.scrollHeight === 0) {",
  "setOverflow(el.scrollHeight - own > el.clientHeight + 1);",
];

export const LITERALS_CODE = [
  "// react/src/components/InfiniteScrollPanel.tsx — in the component's own voice",
  '"Could not load more items."',
  "Try again",
  "Loading more...",
  'endMessage = "You have reached the end",',
  'emptyMessage = "No items found",',
  "// and the maths it does without asking anyone:",
  "const gapPx = 16;",
  "const MASONRY_ROW_PX = 8;",
  "const observer = new ResizeObserver(measure);",
].join("\n");

/* ── numbers the page quotes, kept where the tests can check them ────────── */

export const DEFAULT_LAYOUT = "masonry";
export const DEFAULT_MIN_COLUMN_WIDTH = 300;
export const DEFAULT_GAP = "md";
export const DEFAULT_ROOT_MARGIN = 320;
export const DEFAULT_MIN_ITEMS = 0;
export const GAP_PX = 16;
export const MASONRY_ROW_PX = 8;
export const END_MESSAGE = "You have reached the end";
export const EMPTY_MESSAGE = "No items found";
export const FAILURE_SENTENCE = "Could not load more items.";
export const RETRY_LABEL = "Try again";
export const LOADING_MORE_TEXT = "Loading more...";
export const ISP_VARIANTS: readonly string[] = [
  "plain",
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
];

/* ── the three slots, written once and used by both the stage and the snippet ─ */

export const SLOT_TEXT = {
  loading: "Fetching the next page…",
  empty: "Nothing here yet — ask for a page to start the library.",
  end: "That is the whole library.",
};

export const SLOT_CLASSES = {
  loading: "py-6 text-center text-xs text-muted-foreground",
  empty: "py-10 text-center text-sm text-muted-foreground",
  end: "py-4 text-center text-xs text-muted-foreground",
};

/** What the stage hands the component when the reader turns the slots on. */
export const SLOT_LOADING: ReactNode = (
  <div className={SLOT_CLASSES.loading}>{SLOT_TEXT.loading}</div>
);
export const SLOT_EMPTY: ReactNode = (
  <div className={SLOT_CLASSES.empty}>{SLOT_TEXT.empty}</div>
);
export const SLOT_END: ReactNode = (
  <div className={SLOT_CLASSES.end}>{SLOT_TEXT.end}</div>
);

/** The same three, as the attributes the Code view prints. */
export const SLOT_ATTRIBUTES: string[] = [
  `loadingComponent={<div className="${SLOT_CLASSES.loading}">${SLOT_TEXT.loading}</div>}`,
  `emptyComponent={<div className="${SLOT_CLASSES.empty}">${SLOT_TEXT.empty}</div>}`,
  `endComponent={<div className="${SLOT_CLASSES.end}">${SLOT_TEXT.end}</div>}`,
];

/** The tone picker, which the schema's union cannot type. */
export function TONE_CONTROL({ state, set }: PlaygroundControlContext) {
  const value = String(state.tone ?? "none") as SurfaceTone;
  return <SurfaceToneSwatches value={value} onSelect={(next) => set("tone", next)} />;
}
