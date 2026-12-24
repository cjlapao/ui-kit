import {
  panelCornerOptions,
  panelPaddingOptions,
  scrollAreaVariantOptions,
  surfaceVariantOptions,
  trueColorOptions,
} from "../../shared/options";
import type {
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundOption,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { TASK_COUNT, taskItems, taskItemsSource } from "./panelListFixture";
import {
  FOLLOW_LADDER,
  GAP_DEFAULT,
  MAX_HEIGHT_DEFAULT,
  ROWS_DEFAULT,
  SCROLLBAR_DEFAULT,
  PAGING_CAPPED,
  PAGING_MARGIN,
  PAGING_MIN_DEFAULT,
  PAGING_OFF,
  PAGING_UNCAPPED,
  END_MARKER_DEFAULT,
  isLocked,
  isPaged,
  isSortable,
  minItemsOf,
  rootMarginOf,
  rowCount,
  showsEndMarker,
  viewportOf,
} from "./panelListStage";

/**
 * The knobs of a reorderable list, in the order a reader meets them: what is
 * in it, what the FLOOR wears, what the ROWS wear, how the viewport caps and
 * scrolls. The surface knobs are split on purpose — the component can define
 * the container and the items independently (itemVariant…itemAccentBar,
 * PanelList.tsx:180-198), and the playground mirrors that split instead of
 * collapsing both floors into one language.
 *
 * Container knobs and item knobs carry a genuine "unset (default)" option
 * distinct from an explicit "none": the component distinguishes `undefined`
 * from `"none"`, and the ladder makes it observable — an unset list variant
 * keeps the rows `tonal`, an explicit `"none"` still lets `itemVariant` steer
 * them (PanelList.tsx:917-918, corner :919, ghost :767-773). The item knobs' sentinel default is
 * `FOLLOW_LADDER`: a row of knobs at rest prints nothing, the bare setup
 * stays `items`/`onReorder` alone.
 *
 * Two props are deliberately absent. `itemTransparency` needs the reader to
 * already know which variants ship alpha, and the table carries the
 * resolution rule; `onDragStateChange` reports a drag the playground cannot
 * host: `items` is controlled, so the page owns the array, and a knob that
 * printed the live drag indices would print state it cannot keep
 * (:234-235,:551-553). The Examples and the table carry both instead of a
 * control pretending to.
 *
 * `infiniteScroll` is the opposite case: one toggle, because the object it
 * prints is not a menu of choices but a contract the *host* has to keep — the
 * preview really does append three pages and really does run out
 * (`panelListStage.ts`'s paging constants). The knob's own sentinel is `false`,
 * so at rest the tag stays `items`/`onReorder` alone, which is the common case
 * the prop's JSDoc calls out: no sentinel, no observer, no tail (:209-223).
 */

export const ITEMS_CONST = "ITEMS";

/** The knob choice that means *send nothing* — the component's ladder decides. */
const FOLLOW: PlaygroundOption = {
  label: "unset — follows the ladder",
  value: FOLLOW_LADDER,
};

const ROWS_OPTIONS: PlaygroundOption[] = [
  { label: "3", value: "3" },
  // Five is what opens on screen: enough to need a ghost, few enough to read.
  { label: "5", value: ROWS_DEFAULT },
  { label: `all ${TASK_COUNT}`, value: String(TASK_COUNT) },
];

/** The whole `TRUE_COLORS` union is 21 members; these are what a list wears. */
const TONE_OPTIONS: PlaygroundOption[] = [
  { label: "none", value: "none" },
  { label: "slate", value: "slate" },
  { label: "blue", value: "blue" },
  { label: "emerald", value: "emerald" },
  { label: "amber", value: "amber" },
  { label: "rose", value: "rose" },
  { label: "violet", value: "violet" },
  { label: "sky", value: "sky" },
];

const GAP_OPTIONS: PlaygroundOption[] = [
  { label: "sm", value: "sm" },
  { label: "md", value: "md" },
  { label: "lg", value: "lg" },
];

/** `all` is this page's word for *send nothing* — the prop stays unset. */
const MAX_HEIGHT_OPTIONS: PlaygroundOption[] = [
  { label: "full height", value: MAX_HEIGHT_DEFAULT },
  { label: "160", value: "160" },
  { label: "240", value: "240" },
  { label: "360", value: "360" },
];

/**
 * The two honest demonstrations and the one mistake, as choices. `capped` is
 * what a reader came to see — a viewport that scrolls and pages that arrive as
 * the bottom nears; `uncapped` is the misuse the console warns about, kept
 * reachable rather than hidden, because it is the difference between the
 * sentinel asking a question and never having to (PanelList.tsx:345-353).
 */
const PAGING_OPTIONS: PlaygroundOption[] = [
  { label: "no — a plain stack", value: PAGING_OFF },
  { label: "yes — capped, scroll to load", value: PAGING_CAPPED },
  { label: "yes — uncapped, the misuse", value: PAGING_UNCAPPED },
];

/** A knob whose every deviation prints `prop="value"` and whose sentinel prints nothing. */
const steerField =
  (name: string) =>
  (value: PlaygroundValue): string | null =>
    value === FOLLOW_LADDER || value === undefined || value === null
      ? null
      : `${name}="${String(value)}"`;

/** The catalogue: what exists, printed from the records the preview mounts. */
export const panelListData: PlaygroundDataSource = {
  id: "items",
  label: "Task rows",
  note: "the eight tasks this page ships — the playground opens on the first five",
  // `null`, not "items": the printed tag binds `items` to the host's own
  // state variable, so the auto-printer must not bind it to the const.
  prop: null,
  constName: ITEMS_CONST,
  emit: "source",
  value: (state) => taskItems(rowCount(state), isLocked(state)),
  source: (state) => taskItemsSource(rowCount(state), isLocked(state)),
};

export const panelListConfig: PlaygroundConfig = {
  groups: [
    { id: "list", title: "List", defaultOpen: true },
    { id: "container", title: "Container", defaultOpen: true },
    { id: "items", title: "Items", defaultOpen: true },
    { id: "scrolling", title: "Scrolling", defaultOpen: false },
    { id: "paging", title: "Paging", defaultOpen: false },
  ],

  fields: [
    /* ── List: what is in it, and whether the reader may move it ─────────── */
    {
      id: "rows",
      label: "Rows",
      group: "list",
      kind: "choice",
      prop: null,
      default: ROWS_DEFAULT,
      options: ROWS_OPTIONS,
    },
    {
      id: "locked",
      label: "Lock the deploy row",
      group: "list",
      kind: "toggle",
      prop: null,
      default: false,
      when: isSortable,
    },
    {
      id: "sortable",
      label: "Sortable",
      group: "list",
      kind: "toggle",
      prop: "sortable",
      default: true,
    },

    /* ── Container: what the FLOOR wears (:848-856) ───────────────────────── */
    {
      id: "variant",
      label: "Variant",
      group: "container",
      kind: "choice",
      prop: "variant",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...surfaceVariantOptions],
      emit: steerField("variant"),
    },
    {
      id: "tone",
      label: "Tone",
      group: "container",
      kind: "choice",
      prop: "tone",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...TONE_OPTIONS],
      emit: steerField("tone"),
    },
    // Padding and corner share the same honest-exception shape: the container
    // pads and rounds itself to `none` (:167-170,:850,:852) — a flat floor
    // has neither inset nor radius — but the rows do NOT inherit that
    // default. Unset rows fall past the container to Panel's own token
    // ("sm" padding, the `"rounded-md"`→rounded-2xl corner —
    // Theme.ts:1540,:1910); an explicit `none` on the list hands `none` down
    // the row chain. Unset and explicit `none` are different props, and the
    // ladder makes the difference visible (:919-920).
    {
      id: "padding",
      label: "Padding",
      group: "container",
      kind: "choice",
      prop: "padding",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...panelPaddingOptions],
      emit: steerField("padding"),
    },
    // The square floor — `corner ?? "none"` (:171-177,:852) — but rows do
    // not inherit it, and neither does the drop ghost: the ghost rides the
    // DRAGGED ROW's resolved corner (:767-773), so this knob sets the floor
    // and nothing else.
    {
      id: "corner",
      label: "Corner",
      group: "container",
      kind: "choice",
      prop: "corner",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...panelCornerOptions],
      emit: steerField("corner"),
    },
    {
      id: "gap",
      label: "Gap",
      group: "container",
      kind: "choice",
      prop: "gap",
      default: GAP_DEFAULT,
      docDefault: GAP_DEFAULT,
      options: GAP_OPTIONS,
    },

    /* ── Items: what the ROWS wear (:916-923), steered at once from the list ─ */
    {
      id: "itemVariant",
      label: "Item variant",
      group: "items",
      kind: "choice",
      prop: "itemVariant",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...surfaceVariantOptions],
      emit: steerField("itemVariant"),
    },
    // The tone every row wears AND the hue the drop ghost borrows: the
    // ghost rides the dragged row's resolved tone, so steering the rows
    // steers the ghost — while the list's own `tone` still tints the grips
    // (:767-772 for the ghost; :955-960 for the grips).
    {
      id: "itemTone",
      label: "Item tone",
      group: "items",
      kind: "choice",
      prop: "itemTone",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...TONE_OPTIONS],
      emit: steerField("itemTone"),
    },
    {
      id: "itemPadding",
      label: "Item padding",
      group: "items",
      kind: "choice",
      prop: "itemPadding",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...panelPaddingOptions],
      emit: steerField("itemPadding"),
    },
    // The radius every row wears AND the shape the drop ghost borrows —
    // the ghost rides the dragged row's resolved corner, falling all the
    // way to Panel's own token, never the container's square floor
    // (:772-773, Theme.ts:1556-1557).
    {
      id: "itemCorner",
      label: "Item corner",
      group: "items",
      kind: "choice",
      prop: "itemCorner",
      default: FOLLOW_LADDER,
      options: [FOLLOW, ...panelCornerOptions],
      emit: steerField("itemCorner"),
    },
    {
      id: "itemAccentBar",
      label: "Accent bar",
      group: "items",
      kind: "choice",
      prop: "itemAccentBar",
      default: FOLLOW_LADDER,
      options: [{ label: "no bar (default)", value: FOLLOW_LADDER }, ...trueColorOptions],
      emit: steerField("itemAccentBar"),
    },
    // Default `true` === the doc default (:199-204,:264), so at rest the
    // snippet prints no `raisedSurface` at all; the deviation the reader can
    // actually see is `raisedSurface={false}` — rows flush with the floor.
    {
      id: "raisedSurface",
      label: "Raised rows",
      group: "items",
      kind: "toggle",
      prop: "raisedSurface",
      default: true,
    },

    /* ── Scrolling: the cap that turns the list into a viewport ───────────── */
    {
      id: "maxHeight",
      label: "Max height",
      group: "scrolling",
      kind: "choice",
      prop: "maxHeight",
      default: MAX_HEIGHT_DEFAULT,
      options: MAX_HEIGHT_OPTIONS,
      // The cap the list is actually given, read through `viewportOf` — which is
      // also what the preview hands. Left at full height while the paging knob
      // asks for the capped demo, the cap is `PAGING_VIEWPORT`, and this knob is
      // the one that prints it: one printer, so the snippet can never grow two
      // `maxHeight`s disagreeing with each other.
      emit: (_value, state) => {
        const cap = viewportOf(state);
        return cap === null ? null : `maxHeight={${String(cap)}}`;
      },
    },
    {
      id: "scrollbarVariant",
      label: "Scrollbar",
      group: "scrolling",
      kind: "choice",
      prop: "scrollbarVariant",
      default: SCROLLBAR_DEFAULT,
      docDefault: SCROLLBAR_DEFAULT,
      options: scrollAreaVariantOptions,
    },
    {
      id: "mask",
      label: "Edge mask",
      group: "scrolling",
      kind: "toggle",
      prop: "mask",
      default: true,
    },

    /* ── Paging: the list grows instead of starting complete (:209-223) ────── */
    // One knob prints the whole `infiniteScroll` object, so the contract has one
    // printer and the two numbers inside it come from the two knobs under it —
    // read from `state` here and from the same helpers in the preview, which is
    // what keeps the printed object and the mounted one the same object.
    // `hasMore` and `loadMore` are the host's own, printed beside them: a
    // contract the reader cannot see the host keeping is a contract the snippet
    // is lying about.
    {
      id: "paging",
      label: "Append pages as the bottom nears",
      group: "paging",
      kind: "choice",
      prop: "infiniteScroll",
      default: PAGING_OFF,
      options: PAGING_OPTIONS,
      emit: (value, state) => {
        if (
          value === PAGING_OFF ||
          value === null ||
          value === undefined
        ) {
          return null;
        }
        const fields = [
          "hasMore",
          "onLoadMore: loadMore",
          `rootMargin: ${String(rootMarginOf(state))}`,
          `minItems: ${String(minItemsOf(state))}`,
          // Asked for or not mentioned at all — the same conditional the
          // preview's own object uses, so the snippet and the pixels are never
          // two different objects. The table's marker is on unless refused;
          // this one is off until asked (:836-845).
          ...(showsEndMarker(state) ? ["showEndMarker: true"] : []),
        ];
        return `infiniteScroll={{ ${fields.join(", ")} }}`;
      },
    },
    // The two numbers live in their own knobs because they are the two things a
    // reader has to be able to *feel*: how early the ask starts, and how many
    // rows count as "not enough yet". Both are `prop: null` — they are fields of
    // the object above, not props of their own, so they print nothing here and
    // the object prints them. Hidden while paging is off, because a knob that
    // changes nothing on screen is a knob that lies.
    {
      id: "rootMargin",
      label: "Fetch this early",
      group: "paging",
      kind: "number",
      prop: null,
      default: PAGING_MARGIN,
      min: 0,
      max: 480,
      step: 24,
      when: isPaged,
    },
    {
      id: "minItems",
      label: "Keep loading until",
      group: "paging",
      kind: "number",
      prop: null,
      default: PAGING_MIN_DEFAULT,
      min: 0,
      max: 24,
      step: 1,
      when: isPaged,
    },
    // Off, because the component is off: a list you are arranging does not need
    // telling it has a bottom. The knob is here so the line is still *seeable* —
    // and so the difference from the table is something a reader can feel rather
    // than read about.
    {
      id: "endMarker",
      label: "End-of-results line",
      group: "paging",
      kind: "toggle",
      prop: null,
      default: END_MARKER_DEFAULT,
      when: isPaged,
    },
  ],

  data: [panelListData],
};
