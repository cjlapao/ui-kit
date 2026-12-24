import type { PlaygroundState } from "../../shared/playground/schema";
import { TASK_COUNT } from "./panelListFixture";

/**
 * One place for what the component's defaults are and for the questions the
 * config, the preview and the Code view all have to answer the same way.
 *
 * The surface ladder has two floors and six steers. The LIST resolves its
 * own container at the container's address — `variant ?? "none"`,
 * `padding ?? "none"`, `corner ?? "none"` (PanelList.tsx:848-856): a flat,
 * inset-less, SQUARE floor.
 * Every row is steered by its own props — `itemVariant`, `itemTone`,
 * `itemPadding`, `itemCorner`, `itemTransparency`, `itemAccentBar`
 * (:180-198) — and per field the ladder reads: the item's own value, then
 * the list's `item*` value, then the list's own value where the caller set
 * it, then the item default — `tonal`/`neutral` for variant/tone
 * (:917-918). Padding AND corner are the honest exceptions: an unset row falls to the
 * caller-set list padding only, and with nothing set it reaches `Panel`'s
 * own token default — `DEFAULT_SURFACE_PADDING` `"sm"` (Panel.tsx:676,
 * Theme.ts:1910) and `DEFAULT_SURFACE_CORNER` `"rounded-md"`, which maps to
 * `rounded-2xl` (Theme.ts:1556-1557, :1724). The rows are NOT dragged by the
 * container's `padding ?? "none"` / `corner ?? "none"` (:850,:852 vs
 * :919-920): the flat floor has no inset and no radius to hand out. The
 * drop ghost rides the DRAGGED ROW, not the list:
 * `ghostItem?.tone ?? itemTone ?? tone ?? "neutral"` and
 * `ghostItem?.corner ?? itemCorner ?? corner ?? DEFAULT_SURFACE_CORNER`
 * (:767-773) — the tone ladder is the exact ladder the item Panel uses, the
 * `"neutral"` terminal included (:768 shares it with :918), so an unset row
 * drags a neutral ghost, its own colour; a silhouette of the row being
 * moved, never the list's decoration. Only the row that EXPLICITLY resolves
 * its tone to `none` falls to the blue edit affordance — an invisible ghost
 * is a broken affordance (:762-766). The wash the rows are
 * offered by default (`raisedSurface` :199-204,:264,:923) sits on the
 * rows' own paintable resolution — tinted `tonal` — so rows pop off the
 * floor with zero configuration; the wash's documented no-op
 * (common/theme/nestedPanel.ts:40,:43) only bites a surface that paints
 * nothing. The accent bar is a row decoration: the container never wears
 * one (:848-856 has no accent bar; Panel.tsx:1379-1387 renders it). The
 * constants below are what the snippet suppresses against — the playground
 * prints what the caller typed, nothing else.
 */

/**
 * The knob value meaning *do not send this prop at all* — the component
 * distinguishes `undefined` from an explicit `"none"`, and the ladder makes
 * the difference observable (unset list variant keeps rows `tonal`;
 * explicit `"none"` still lets `itemVariant` rescue them). The sentinel is
 * `"follow"`, never `"default"`: `SURFACE_VARIANTS` carries a variant
 * literally named `default` (Theme.ts:1087), so a `"default"` sentinel would
 * collide with a real choice the reader can make.
 */
export const FOLLOW_LADDER = "follow";

/** The container's floor (:151-157,:849). Rows fall to `tonal` — below. */
export const VARIANT_DEFAULT = "none";
/** What an item wears when nothing steers its variant (:917). */
export const ITEM_VARIANT_DEFAULT = "tonal";
/** What an item wears when nothing steers its tone (:918). */
export const ITEM_TONE_DEFAULT = "neutral";
/** The list has no tone default: unset it is transparent; items go `neutral`. */
export const TONE_DEFAULT = "none";
/** The container's own inset default (:850) — a flat floor has no inset. */
export const PADDING_DEFAULT = "none";
/** Rows with nothing set reach Panel's own padding, not the container's (:919, Panel.tsx:676). */
export const ITEM_PADDING_TERMINAL = "sm";
/** The container's own radius default (:852) — the flat floor is square. */
export const CORNER_DEFAULT = "none";
/** Rows with nothing set reach Panel's own corner, not the container's (:920, Panel.tsx:676). */
export const ITEM_CORNER_TERMINAL = "rounded-md";
export const GAP_DEFAULT = "md";
export const SCROLLBAR_DEFAULT = "auto";

/** The prop's own default is `true` (:199-204,:264) — flat rows are the deviation. */
export const RAISED_DEFAULT = true;

/** Not a component default — this page's word for *send nothing*. */
export const MAX_HEIGHT_DEFAULT = "all";

/** Opens on the first five tasks: long enough to scroll at 240, short at 160. */
export const ROWS_DEFAULT = "5";

export const rowCount = (state: PlaygroundState): number => {
  const raw = Number(state.rows ?? ROWS_DEFAULT);
  return Number.isFinite(raw)
    ? Math.max(1, Math.min(Math.round(raw), TASK_COUNT))
    : Number(ROWS_DEFAULT);
};

export const isLocked = (state: PlaygroundState): boolean =>
  state.locked === true;

/** The prop's own default is `true` (:232-233) — off is the deviation. */
export const isSortable = (state: PlaygroundState): boolean =>
  state.sortable !== false;

/** The prop's own default is `true` (:226-227,:268) — off is the deviation. */
export const isMasked = (state: PlaygroundState): boolean =>
  state.mask !== false;

/** The prop's own default is `true` (:199-204,:264) — off is the deviation. */
export const isRaised = (state: PlaygroundState): boolean =>
  state.raisedSurface !== false;

/**
 * A surface knob read as the prop it would print: `undefined` for the
 * follow-the-ladder sentinel — the same gate the snippet's emit applies.
 */
export const steer = (
  state: PlaygroundState,
  id: string,
): string | undefined => {
  const raw = state[id];
  if (raw === undefined || raw === null || raw === FOLLOW_LADDER) return undefined;
  return String(raw);
};

export const variantOf = (state: PlaygroundState): string | undefined =>
  steer(state, "variant");

export const toneOf = (state: PlaygroundState): string | undefined =>
  steer(state, "tone");

export const paddingOf = (state: PlaygroundState): string | undefined =>
  steer(state, "padding");

export const cornerOf = (state: PlaygroundState): string | undefined =>
  steer(state, "corner");

export const itemVariantOf = (state: PlaygroundState): string | undefined =>
  steer(state, "itemVariant");

export const itemToneOf = (state: PlaygroundState): string | undefined =>
  steer(state, "itemTone");

export const itemPaddingOf = (state: PlaygroundState): string | undefined =>
  steer(state, "itemPadding");

export const itemCornerOf = (state: PlaygroundState): string | undefined =>
  steer(state, "itemCorner");

export const itemAccentBarOf = (state: PlaygroundState): string | undefined =>
  steer(state, "itemAccentBar");

/** The one container knob that still has a printed default: gap "md" (:228-229,:269). */
export const gapOf = (state: PlaygroundState): string =>
  String(state.gap ?? GAP_DEFAULT);

export const scrollbarOf = (state: PlaygroundState): string =>
  String(state.scrollbarVariant ?? SCROLLBAR_DEFAULT);

/* ── Paging ─────────────────────────────────────────────────────────────────
 * `infiniteScroll` is the one prop whose value the host has to *earn*: the page
 * owns the pages, appends them through `onLoadMore`, and says when they run
 * out. These are the host's paging constants, in the one file both the controls
 * and the preview read, so the object the snippet prints and the object the
 * preview hands the component are the same numbers (:209-223,:313-328).
 *
 * The three-way `paging` knob exists because the feature has two honest
 * demonstrations and one deliberate mistake. `capped` is the one a reader came
 * for: a viewport, a scrollbar, and pages that arrive as the bottom nears.
 * `uncapped` is the mistake kept on purpose — no cap, so the sentinel never
 * leaves view, every page lands at once, and dev says so on the console
 * (:345-353). A toggle could only ever be one of the two.
 */

/** Rows the host appends per page. */
export const PAGING_ROWS = 3;

/**
 * Pages the host hands out in all — the rows the reader opens on are page 1, so
 * two more arrive and `hasMore` goes false. That is the caller saying there is
 * no more, which is the only thing that lets the tail reach its end marker
 * (PanelList.tsx:836-845).
 */
export const PAGING_PAGES = 3;

/** The fake network's latency — a page you can see arriving (:827-835). */
export const PAGING_LATENCY = 220;

/**
 * The cap the `capped` option brings when the Scrolling knob is left at full
 * height (:207-208). 240 is a member of that knob's own ladder, so a reader who
 * wants to see the number can set it there and get the identical list. It is
 * also what makes the sentinel a question at all: five rows overflow 240px, so
 * the list scrolls and the bottom is somewhere a reader can arrive at.
 */
export const PAGING_VIEWPORT = 240;

/**
 * How far below the viewport the sentinel starts asking. The kit's own default
 * is 320 (hook :17) — generous for a real feed, fatal for a 240px demo: five
 * rows overflow the cap by roughly one row, so a 320px margin has the sentinel
 * "in view" before anything moves and every page lands without anyone
 * scrolling. 24px keeps the ask honest — scroll toward the bottom and the
 * spinner is yours — and the knob below lets a reader feel the difference.
 */
export const PAGING_MARGIN = 24;

/**
 * The under-fill floor's default, which is the hook's own (hook :17): off.
 * Left at zero the sentinel is the only door a page comes through, which is the
 * behaviour the feature is named for; raise it and the list pulls pages in to
 * fill the cap before anyone scrolls (common/types/InfiniteScroll.ts:28-35). In
 * a jsdom preview — no IntersectionObserver at all — it is the only door there
 * is, which is what the preview tests turn it into.
 */
export const PAGING_MIN_DEFAULT = 0;

/** The three states of the paging knob; `off` is its sentinel (:209-223). */
export const PAGING_OFF = "off";
export const PAGING_CAPPED = "capped";
export const PAGING_UNCAPPED = "uncapped";

/**
 * The end-of-results line, off — because the component asks for it, unlike the
 * table which shows it by default (:836-845, common/types/InfiniteScroll.ts).
 * The knob exists so the reader can see the line the list will not volunteer.
 */
export const END_MARKER_DEFAULT = false;

export const pagingMode = (state: PlaygroundState): string =>
  String(state.paging ?? PAGING_OFF);

/** The prop's own default is *absent* (:209-223) — either live option is the deviation. */
export const isPaged = (state: PlaygroundState): boolean =>
  pagingMode(state) !== PAGING_OFF;

/** The demo the reader came for: a capped viewport, the sentinel doing the asking. */
export const isPagedCapped = (state: PlaygroundState): boolean =>
  pagingMode(state) === PAGING_CAPPED;

/** The mistake, kept on purpose: no cap, so the sentinel never leaves view. */
export const isPagedUncapped = (state: PlaygroundState): boolean =>
  pagingMode(state) === PAGING_UNCAPPED;

/** The floor the preview hands and the snippet prints — one read (:320-326). */
export const minItemsOf = (state: PlaygroundState): number => {
  const n = Math.round(Number(state.minItems ?? PAGING_MIN_DEFAULT));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** How early the sentinel asks, from the same knob the snippet prints (:324, hook :75). */
export const rootMarginOf = (state: PlaygroundState): number => {
  const n = Math.round(Number(state.rootMargin ?? PAGING_MARGIN));
  return Number.isFinite(n) && n >= 0 ? n : PAGING_MARGIN;
};

/**
 * Whether the host asks for the end-of-results line. `false` is not sent at all
 * — an un-asked-for marker is the common case, and the snippet prints nothing
 * for it, which is what lets the preview and the snippet hand over the *same*
 * object rather than two similar ones.
 */
export const showsEndMarker = (state: PlaygroundState): boolean =>
  state.endMarker === true;

/** `null` is the un-set prop — no constraint, the list never scrolls (:207-208). */
export const maxHeightOf = (state: PlaygroundState): number | null => {
  const raw = String(state.maxHeight ?? MAX_HEIGHT_DEFAULT);
  if (raw === MAX_HEIGHT_DEFAULT) return null;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * The cap the list actually gets, decided in the one place both the preview and
 * the `maxHeight` knob's own emit read: an explicit cap always wins, and the
 * `capped` option brings `PAGING_VIEWPORT` when the Scrolling knob is still at
 * full height. Printing it from the cap knob rather than from the paging knob is
 * what keeps one `maxHeight={…}` in the snippet instead of two arguing ones.
 */
export const viewportOf = (state: PlaygroundState): number | null =>
  maxHeightOf(state) ?? (isPagedCapped(state) ? PAGING_VIEWPORT : null);
