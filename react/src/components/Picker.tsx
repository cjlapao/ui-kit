import type { DropdownWidth } from "../../../common/utils/dropdownWidth";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import { ScrollArea } from "./ScrollArea";
import { useFieldRow } from "../contexts/FieldRowContext";
import { useMenuPopupZIndex } from "../contexts/MenuPopupContext";
import { useAnchoredPopupPosition } from "../hooks/useAnchoredPopupPosition";
import { useSheetScrollLock } from "../hooks/useSheetScrollLock";
import { useKitT } from "../i18n";
import Pill from "./Pill";
import Panel from "./Panel";
import Spinner from "./Spinner";
import CustomIcon from "./CustomIcon";
import {
  type OptionRowTone,
  type ControlSize,
  COMPONENT_FORMATS,
  type ComponentFormat,
  DEFAULT_GLOW_INTENSITY,
  FIELD_STATUS_CLASSES,
  type GlowIntensity,
  type InputVariant,
  TRUE_COLORS,
  type TrueColor,
  VALIDATION_STATUSES,
  type ValidationStatus,
  PANEL_TONE_FOR_FIELD,
  SURFACE_VARIANT_FOR_FIELD,
  type SurfaceCorner,
  type SurfaceTone,
  type SurfaceVariant,
  getFieldMinHeightClass,
  getFieldSizeTokens,
  getFieldToneTokens,
  getGlowTokens,
  getInputVariantTokens,
  getSurfaceTextTokens,
  resolveGlowGradient,
  resolveOptionRowWash,
  stripBorderColor,
} from "../theme";
import { pickPickerRung, pickTriggerFloorClass } from "./pickerFormat";
import {
  SHEET_GRABBER_CLASS,
  SHEET_GRABBER_ROW_CLASS,
  SHEET_SCRIM_CLASS,
} from "./thumbRung";
import type { TreeTone } from "./TreeView/types";

/** The shared control scale. Was a local `"sm" | "md"`, which left three sizes unreachable. */
export type PickerSize = ControlSize;
export type PickerValidationStatus = ValidationStatus;

/**
 * The views `Picker` draws — the theme's ladder itself, not a private list:
 * these are `COMPONENT_FORMATS`, so a layout component can hand its own rung
 * straight to the field it contains.
 *
 * `desktop` is today's field with the anchored card; `tablet` is the same
 * card dressed tighter and pills capped at two; `mobile` gives the trigger a
 * thumb-height floor and opens the card as a **bottom sheet** — full-bleed,
 * 44px rows, `text-base` search, one pill, and a `Clear · N selected · Done`
 * footer in multi mode. Nothing is hidden on that rung: search, the filter
 * chip, group headers, `groupSelectable`, the create row and the loading and
 * empty states all ride into the sheet. What it ignores is geometry only —
 * `dropdownWidth` (the sheet is full-bleed) and `panelCorner` (its radius is
 * top-only and belongs to the wrapper).
 */
export const PICKER_FORMATS = COMPONENT_FORMATS;
export type PickerFormat = ComponentFormat;
export { VALIDATION_STATUSES as PICKER_VALIDATION_STATUSES };

/**
 * Generated from `TRUE_COLORS`, not hand-written.
 *
 * The 21-entry literal this replaces had drifted: `red` spelled every class
 * with **rose** and `green` spelled every class with **emerald**, so those two
 * tones rendered as their neighbours. Worse, the literal strings were also
 * what Tailwind scanned — so the *correct* `ring-red-500/20` and
 * `bg-green-900/20` had never been emitted at all. The shapes below are
 * declared in `scripts/generate-safelist.mjs`.
 */
const toneTokens: Record<
  TrueColor,
  {
    triggerOpen: string;
    /** Open state for the `underline` variant: the tint without the box. */
    triggerOpenBorder: string;
    filterActive: string;
    /** The ＋ of the `allowCreate` row, and the value it offers. */
    createRowIcon: string;
    createRowLabel: string;
  }
> = Object.fromEntries(
  TRUE_COLORS.map((c) => [
    c,
    {
      // Open reads exactly like focus does on Input/Select/SearchBar: the
      // tone's -400 border with an *inset* ring. It was `-500` with a
      // non-inset `ring-{c}-500/20`, which was both a different colour from
      // its siblings and clipped by any `overflow` ancestor.
      triggerOpen: `border-${c}-400 ring-2 ring-inset ring-${c}-400/60 dark:border-${c}-400`,
      triggerOpenBorder: `border-${c}-400 dark:border-${c}-400`,
      filterActive: `bg-${c}-100 text-${c}-600 dark:bg-${c}-900/40 dark:text-${c}-400`,
      // The two shapes TagPicker's create row wears: the ＋ in the tone's
      // -500, the offered value in its -700, both lifted a step in dark mode.
      createRowIcon: `text-${c}-500 dark:text-${c}-400`,
      createRowLabel: `text-${c}-700 dark:text-${c}-300`,
    },
  ]),
) as Record<
  TrueColor,
  {
    triggerOpen: string;
    triggerOpenBorder: string;
    filterActive: string;
    createRowIcon: string;
    createRowLabel: string;
  }
>;

// The popup's viewport clamp and z-ladder live in `useAnchoredPopupPosition`
// - the shared hook that grew from this file's own copy of that math, and
// which `Combobox`/`Table` already ride. The boundary is the viewport, full
// stop: this dropdown is a PORTALED popup, a <body> child, so nothing in the
// field's clipping chain (a scrollable Panel, a modal's overflow container)
// can clip it, and clamping against that chain only pretends the popup had
// to stay inside - inside a panel host it parks the popup over the field
// instead of below it.

const PORTAL_ROOT = typeof document !== "undefined" ? document.body : null;

/**
 * The emerald a value wears once the user typed it rather than picked it —
 * the same rung `TagPicker`'s new rows use, so an ad-hoc value looks the same
 * whichever control produced it. Literal classes, so Tailwind scans them
 * without a safelist entry, unlike the tone map above.
 */
const NEW_ROW_FILL = "bg-emerald-50 dark:bg-emerald-900/20";
const NEW_ROW_INK = "text-emerald-500 dark:text-emerald-400";
const NEW_ROW_TEXT = "text-emerald-700 dark:text-emerald-300";
const NEW_PILL =
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400";
const NEW_BADGE =
  "shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400";

// ── Public types ──────────────────────────────────────────────────────────────

export interface PickerTag {
  label: string;
  tone?: TreeTone;
}

export interface PickerItem {
  id: string;
  /** Optional leading icon element */
  icon?: React.ReactNode;
  /** Visible title in standard mode; optional plain-text label in body mode. */
  title?: string;
  subtitle?: string;
  description?: string;
  /** Custom non-interactive JSX/React content, replacing title/subtitle/description
   * in the dropdown and single-selection trigger. Tags and icon remain. */
  body?: React.ReactNode;
  /** Search/accessibility text and multi-select pill label for a custom body.
   * Falls back to title, then id. HTML strings are rendered as text, not parsed. */
  textValue?: string;
  /** Tags rendered as Pills at the trailing edge of each row */
  tags?: PickerTag[];
  /** Group label. Items sharing a label render under one header, in order of
   * first appearance. With `groupSelectable` (multi), the header toggles every
   * visible item in the group. */
  group?: string;
}

export interface PickerFilter {
  /** Label shown on the filter toggle when active (e.g. "Stopped") */
  label: string;
  /** Predicate that returns true for items included in the filtered view */
  predicate: (item: PickerItem) => boolean;
}

export interface PickerProps {
  /** Dropdown width relative to the field (e.g. "120%" is 20% wider). @default "100%" */
  dropdownWidth?: DropdownWidth;
  /** Trigger corner radius on the shared field scale, matching Select. @default "auto" */
  corner?: SurfaceCorner;
  /** Fixed trigger icon (registry name or element). Overrides the selected item's
   * icon in the trigger; item icons in the dropdown remain independent. */
  leadingIcon?: string | React.ReactElement;
  /** Hide the decorative caret without changing trigger behavior. @default false */
  hideCaret?: boolean;
  items: PickerItem[];
  loading?: boolean;
  /** Single-select: the currently selected item id */
  selectedId?: string;
  /** Called when an item is clicked (single mode: closes dropdown; multi mode: toggles) */
  onSelect?: (item: PickerItem) => void;
  /** Placeholder shown on the trigger button when nothing is selected */
  placeholder?: string;
  /** Placeholder text inside the search input */
  searchPlaceholder?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  // ── Create ────────────────────────────────────────────────────────────
  /**
   * Let the user confirm a value that is not in `items`. A `＋ Add “query”` row
   * joins the listbox while the trimmed query has no exact match, and it is a
   * real option in the arrow ring — with nothing else matching, the cursor
   * parks on it, so typing and pressing Enter commits the value.
   *
   * The picker commits it itself: `onSelect` / `onMultiChange` receive a
   * synthesized `{ id, title }` item. It is then remembered for this session,
   * so the value keeps rendering as a row — untickable, and wearing the `new`
   * cue — even after the user ticks it off. Append it to `items` (see
   * `onCreateItem`) and the caller's entry takes the row over.
   * @default false
   */
  allowCreate?: boolean;
  /**
   * Called after the user confirms a new value, with the item the picker
   * committed. Notification only — the selection has already gone through
   * `onSelect` / `onMultiChange` — so it is the place to append the value to
   * the catalogue. Unlike `TagPicker`, where this hook takes over persistence,
   * omitting it changes nothing the user sees.
   */
  onCreateItem?: (item: PickerItem) => void;
  /**
   * Transform the typed label before it becomes the created item's `id`, and
   * before the exact-match test that hides the Add row. Trimming is already
   * implied; this is for case folding and the like. Applied to `id` only —
   * `title` keeps what the user typed.
   */
  normalizeValue?: (label: string) => string;
  /**
   * The Add row's verb. `TagPicker` says "Create" because its hook persists a
   * tag; a picker merely adopts a value, so the kit's word here is "Add".
   * @default t("kit.picker.create")
   */
  createLabel?: string;
  /**
   * When provided, a filter toggle is shown that restricts the list to items
   * matching the predicate. The user can toggle it off to see all items.
   */
  defaultFilter?: PickerFilter;
  /**
   * @deprecated The dropdown is portaled to the document root, so it always
   * positions itself against the viewport and no clipping ancestor can
   * contain it - inside a panel or a modal the popup lands below the field
   * either way, the way the DatePicker's overlay has since been fixed. The
   * flag is accepted and ignored.
   */
  escapeBoundary?: boolean;
  /** Classes for the trigger box, which carries the border, fill and radius. */
  className?: string;
  /** Accent for the focus border, ring and the selected rows. */
  tone?: TrueColor;
  /**
   * Alias for `tone`, matching `Input`, `Select` and `SearchBar`.
   * @deprecated Use `tone`, which is what every control calls it.
   */
  color?: TrueColor;
  /**
   * The hue the selected option rows wear — fill, copy and checkmark ink.
   * Default: the field's `tone`. Focus border, ring and glow stay `tone`'s
   * either way — this prop moves only what happens inside the popup.
   */
  optionSelectedTone?: TrueColor;
  /**
   * The hue the unselected option rows wear under the pointer — and under the
   * keyboard cursor, which by definition wears the same whisper as hover.
   * Unset keeps the neutral `POPUP_ROW_WASH` blend; `"selected"` follows the
   * effective selected hue (`optionSelectedTone ?? tone`).
   * @default undefined
   */
  optionHoverTone?: OptionRowTone;
  /** Visual surface style, from the shared field system. @default "flat" */
  variant?: InputVariant;
  /**
   * The hue the field's *fill* wears, when it should disagree with `tone`.
   *
   * State colours stay with `tone` — focus border, ring, icons and the glow all
   * follow it — while the fill follows this hue through the variant's own
   * recipe: `glass` keeps its sheerness, `gradient` its blur, `flat` and
   * `elevated` their border, and `underline` has no box to paint. `neutral`
   * means the variant's own resting fill.
   * It is the field's own surface: the card this control opens is `panelTone`'s
   * and `panelVariant`'s, and the option rows' hover and selected states are
   * `tone`'s — a rose trigger still opens a neutral menu.
   * In `ghost`, only the washes follow this hue — the hover rim is an
   * affordance the pointer asks for, so it stays in `tone`.
   * @default "none" — whatever the variant paints today
   */
  inputFillTone?: TrueColor;
  /** Start colour of the gradient glow. Defaults to the tone's 600 shade. */
  gradientFrom?: string;
  /** End colour of the gradient glow. Defaults to the tone's 400 shade. */
  gradientTo?: string;
  /** How prominent the gradient glow is. @default `"subtle"` (`DEFAULT_GLOW_INTENSITY`). */
  glowIntensity?: GlowIntensity;
  /** @default "none" */
  validationStatus?: PickerValidationStatus;
  /**
   * The dropdown card's surface. `"auto"` follows the field's own
   * variant through `SURFACE_VARIANT_FOR_FIELD` - a glass field gets a
   * glass popup - so the list reads as the field's own furniture
   * instead of a hardcoded white box.
   * @default "auto"
   */
  panelVariant?: "auto" | SurfaceVariant;
  /**
   * The dropdown card's tone. `"auto"` keeps the field default (neutral);
   * an explicit tone tints the card.
   * @default "auto"
   */
  panelTone?: "auto" | SurfaceTone;
  /**
   * The dropdown card's radius. `"auto"` resolves to the theme's
   * container corner — the same ladder SmartInput's card holds: the
   * card stays one step tighter than the field poking out of it. An
   * explicit token overrules.
   * @default "auto"
   */
  panelCorner?: SurfaceCorner;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Disables the trigger. */
  disabled?: boolean;

  // ── Multi-select ────────────────────────────────────────────────────────
  /** Enable multi-select mode. Use selectedIds + onMultiChange instead of selectedId + onSelect. */
  multi?: boolean;
  /** Multi-select: the currently selected item ids */
  selectedIds?: string[];
  /** Called with the new selection array whenever the user toggles an item */
  onMultiChange?: (ids: string[]) => void;
  /** Multi-select: make group headers clickable, selecting or clearing every
   * visible item in the group. Tri-state checkbox (all / some / none). */
  groupSelectable?: boolean;
  /** Max individual pills shown in the trigger before collapsing to "N selected". Default: 3 */
  maxPillsShown?: number;

  // ── Size ────────────────────────────────────────────────────────────────
  /** The shared control scale, `xs` through `xl`. @default "md" */
  size?: PickerSize;

  /** When true, the picker fills all available horizontal space. Default: true */
  fullWidth?: boolean;
  /** When true, the picker fills all available vertical space. Default: false */
  fullHeight?: boolean;
  /**
   * Trigger line reservation. `2` keeps the trigger tall enough for title +
   * subtitle in every state (placeholder, loading, selected) so the row it
   * sits in never jumps; `1` opts out. Unset auto-detects: any item with a
   * `subtitle` or `body` reserves the second line.
   */
  lines?: 1 | 2;

  /**
   * The view the control draws — see `PICKER_FORMATS` for what each rung
   * renders and what `mobile` ignores.
   * @default "desktop"
   */
  format?: PickerFormat;
}

// ── Picker ────────────────────────────────────────────────────────────────────

const Picker: React.FC<PickerProps> = ({
  dropdownWidth = "100%",
  corner = "auto",
  leadingIcon,
  hideCaret = false,
  items,
  loading = false,
  selectedId,
  onSelect,
  // The visible defaults are catalogue strings, resolved below — a default
  // left in the destructuring would be English in every locale.
  placeholder,
  searchPlaceholder,
  emptyMessage,
  loadingMessage,
  allowCreate = false,
  onCreateItem,
  normalizeValue,
  createLabel,
  defaultFilter,
  className,
  tone,
  color,
  optionSelectedTone,
  optionHoverTone,
  variant = "flat",
  inputFillTone,
  gradientFrom,
  gradientTo,
  glowIntensity = DEFAULT_GLOW_INTENSITY,
  validationStatus = "none",
  panelVariant = "auto",
  panelTone = "auto",
  panelCorner = "auto",
  raisedSurface = false,
  disabled = false,
  multi = false,
  selectedIds: selectedIdsProp,
  onMultiChange,
  // No default here, deliberately: resolution is `maxPillsShown ?? rung.pillCap
  // ?? 3` below, and a destructuring default would make "the caller said 3"
  // and "nobody spoke" the same value — the rung could never tell them apart.
  maxPillsShown,
  groupSelectable = false,
  size = "md",
  fullWidth = true,
  fullHeight = false,
  lines,
  format = "desktop",
}) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filterActive, setFilterActive] = useState(true);
  // Highlighted option for keyboard navigation (ArrowUp/Down, Home/End,
  // Enter) — -1 = none. Announced through the search input's
  // aria-activedescendant (combobox pattern).
  const [activeIndex, setActiveIndex] = useState(-1);
  // Whether the cursor's last move came from the keyboard. A mouse click
  // already answers itself (the check toggles); leaving the position wash
  // on the clicked row read as a highlight stuck on - a deselect in
  // particular kept showing a grey "selected" band. The wash is the
  // keyboard's focus-visible marker, nothing else.
  const [cursorByKeyboard, setCursorByKeyboard] = useState(false);
  // Values the user confirmed through `allowCreate` during this mount. They join
  // `items` for the list, the arrow ring and the trigger labels, so a value the
  // caller's catalogue never took back stays visible, untickable and readable.
  // `items` always win an id collision — see `catalog`.
  const [created, setCreated] = useState<PickerItem[]>([]);

  const t = useKitT();
  const optionId = (index: number) => `${listboxId}-option-${index}`;
  const effectiveTone = tone ?? color ?? "blue";
  const colorTokens = toneTokens[effectiveTone] ?? toneTokens.blue;
  // The popup's row washes, resolved once: the selected hue is
  // `optionSelectedTone ?? tone`, the pointer wash the neutral blend unless
  // `optionHoverTone` names a hue or asks for the selected one.
  const rowWash = resolveOptionRowWash({
    optionHoverTone,
    optionSelectedTone,
    tone: effectiveTone,
  });
  // The field system, shared with Input, Select and SearchBar — so a Picker
  // stacked beside any of them lines up and focuses identically.
  const sizeToken = getFieldSizeTokens(size);
  // Height resolution. `lines` wins outright; otherwise any item with a
  // subtitle/body keeps the trigger tall in *every* state — placeholder and
  // loading included — so a row built around the picker never jumps.
  // `inRow` opts the trigger into the FieldRow's shared control band.
  const { inRow } = useFieldRow();
  // Popups anchored inside a SideMenu ride the menu's popup layer: the chain
  // walk cannot see the page's content column, so without the tier a picker
  // in the (z-less) docked aside opens at the default 21 and the content
  // paints over it the moment it leaves the sidebar.
  const menuPopupZ = useMenuPopupZIndex();
  const growsFull = fullHeight || inRow;
  const reservedLines =
    lines ?? (items.some((i) => i.subtitle != null || i.body != null) ? 2 : 1);
  const triggerMinHeight =
    reservedLines === 2 ? getFieldMinHeightClass(size, 2) : "";

  // The format ladder (see PICKER_FORMATS). Every rung moves a *default*; an
  // explicit prop still wins, which is why `pillCap` and the trigger floor are
  // resolved here rather than inside the table.
  const rung = pickPickerRung(format);
  // The popup is a bottom sheet rather than an anchored card.
  const isSheet = !!rung.sheet;
  const pillCap = maxPillsShown ?? rung.pillCap ?? 3;
  // An explicit `lines` already asks for a taller trigger and keeps it.
  const triggerFloor =
    triggerMinHeight || pickTriggerFloorClass(format, size);
  // A swipe that begins on the scrim must not scroll the page under the sheet.
  useSheetScrollLock(open && isSheet);

  const fieldTokens = getFieldToneTokens(effectiveTone);
  const variantTokens = getInputVariantTokens(variant, effectiveTone, corner, {
    explicitTone: tone ?? color,
    fillTone: inputFillTone,
  });
  const hasStatus = validationStatus !== "none";
  // The dropdown is a surface from the container family, following the
  // field's variant the way SmartInput's suggestion card does. It used to
  // be a hardcoded white box - an opaque slab hanging off a glass field.
  const resolvedPanelVariant =
    panelVariant === "auto" ? SURFACE_VARIANT_FOR_FIELD[variant] : panelVariant;
  // Copy colour comes from that surface, so a translucent popup keeps its
  // contrast instead of painting `text-neutral-800` onto a blurred card.
  const popupText = getSurfaceTextTokens(resolvedPanelVariant);
  const isUnderline = variant === "underline";
  const glow = getGlowTokens(glowIntensity);
  const [glowFrom, glowTo] = resolveGlowGradient(
    effectiveTone,
    gradientFrom,
    gradientTo,
  );

  // Normalised selection for both modes
  const effectiveSelectedIds = useMemo<string[]>(
    () => (multi ? (selectedIdsProp ?? []) : selectedId ? [selectedId] : []),
    [multi, selectedIdsProp, selectedId],
  );

  const knownIds = useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const createdIds = useMemo(
    () => new Set(created.map((c) => c.id)),
    [created],
  );
  /** True for a value the user typed that has no twin in the caller's catalogue. */
  const isCreatedRow = (id: string) => createdIds.has(id) && !knownIds.has(id);

  const createdExtras = useMemo(() => {
    if (!allowCreate || created.length === 0) return [] as PickerItem[];
    return created.filter((c) => !knownIds.has(c.id));
  }, [allowCreate, created, knownIds]);

  /**
   * What the field knows about: the caller's `items`, plus this session's
   * creations that `items` does not already claim. Every label lookup and every
   * "does this text already exist" test reads this, never `items`, so the
   * caller's entry always wins the id and the `new` cue drops the moment it
   * arrives.
   */
  const catalog = useMemo<PickerItem[]>(
    () => (createdExtras.length === 0 ? items : [...items, ...createdExtras]),
    [items, createdExtras],
  );

  const baseItems = useMemo(() => {
    const known =
      filterActive && defaultFilter
        ? items.filter(defaultFilter.predicate)
        : items;
    // Created rows bypass the predicate on purpose: a filter like
    // `i => i.status === "stopped"` cannot match a row that has no `status`,
    // and a value the user just typed being invisible would be a dead end. They
    // carry no `group`, so the grouping pass below leaves them after the last
    // group and `groupSelectable` never sweeps them up.
    return createdExtras.length === 0 ? known : [...known, ...createdExtras];
  }, [items, filterActive, defaultFilter, createdExtras]);

  const selectedItem = useMemo(
    () => catalog.find((o) => o.id === selectedId),
    [catalog, selectedId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = !q ? baseItems : baseItems.filter(
      (item) =>
        (item.textValue ?? item.title ?? item.id).toLowerCase().includes(q) ||
        (item.subtitle ?? "").toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        (item.tags ?? []).some((t) => t.label.toLowerCase().includes(q)),
    );
    if (!matched.some((item) => item.group)) return matched;
    // Make each group contiguous (first-appearance order) so headers and
    // keyboard order agree; ungrouped items keep their place.
    const order: string[] = [];
    const buckets = new Map<string, PickerItem[]>();
    for (const item of matched) {
      const key = item.group ?? "";
      if (!buckets.has(key)) {
        buckets.set(key, []);
        order.push(key);
      }
      buckets.get(key)!.push(item);
    }
    return order.flatMap((key) => buckets.get(key)!);
  }, [baseItems, query]);

  // ── Create ────────────────────────────────────────────────────────────────

  const trimmedQuery = query.trim();

  /**
   * Whether the `＋ Add “query”` row belongs in the list. Anything already
   * present is enough to hide it: the same text under any row of the catalogue
   * (the searchable field is the one `filtered` above searches), the same
   * `id`, or the value already being selected — in which case its own row is
   * right there, checked, and a second affordance is noise. `loading` hides it
   * too: that popup is already saying "not ready", not "nothing found", and an
   * offer to invent a value while the real ones are in flight invites a
   * duplicate of whatever is about to arrive.
   */
  const showCreate = useMemo(() => {
    if (!allowCreate || loading || !trimmedQuery) return false;
    const id = normalizeValue ? normalizeValue(trimmedQuery) : trimmedQuery;
    if (!id.trim()) return false;
    const needle = trimmedQuery.toLowerCase();
    const idNeedle = id.toLowerCase();
    if (
      catalog.some(
        (item) =>
          (item.textValue ?? item.title ?? item.id).toLowerCase() === needle ||
          item.id.toLowerCase() === idNeedle,
      )
    ) {
      return false;
    }
    return !effectiveSelectedIds.some(
      (selected) => selected.toLowerCase() === idNeedle,
    );
  }, [
    allowCreate,
    loading,
    trimmedQuery,
    normalizeValue,
    catalog,
    effectiveSelectedIds,
  ]);

  // The keyboard ring: the filtered rows, plus the create row as one more index.
  // `activeIndex` already means "index into this", so the row needs no separate
  // cursor state, no extra Home/End math and no key handling of its own.
  const createIndex = filtered.length;
  const rowCount = filtered.length + (showCreate ? 1 : 0);
  const lastIndex = rowCount - 1;
  const createOptionId = `${listboxId}-option-create`;
  // It does, however, need translating on the way out: `optionId` indexes the
  // rows, so at the ring's last stop the announcement would otherwise name a row
  // that is not in the DOM. (A test caught exactly that — the caret was reported
  // on `-option-0` while it sat on the create row.)
  const activeOptionId =
    activeIndex < 0
      ? undefined
      : showCreate && activeIndex === createIndex
        ? createOptionId
        : optionId(activeIndex);

  // ── Portal positioning ────────────────────────────────────────────────────

  // The kit's shared viewport clamp — the math this file used to carry as a
  // local copy, now extracted and shared with `Combobox`/`Table`. The "stack"
  // z-ladder and the SideMenu popup floor are exactly what that local math
  // computed; the migration moved the code, not the behaviour.
  const { style, maxHeight: computedMaxHeight } = useAnchoredPopupPosition({
    open,
    anchorRef: triggerRef,
    popupRef: dropdownRef,
    dropdownWidth,
    zIndexLadder: "stack",
    zIndexFloor: menuPopupZ ?? 0,
  });

  // ── Click-outside & Escape ────────────────────────────────────────────────

  useEffect(() => {
    if (!open) return;
    const handlePointer = (e: MouseEvent) => {
      if (
        dropdownRef.current?.contains(e.target as Node) ||
        triggerRef.current?.contains(e.target as Node)
      )
        return;
      setOpen(false);
      setQuery("");
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      // If focus is still inside the (now-removed) list — selection or
      // Escape — return it to the trigger so keyboard flow continues.
      // An outside click leaves focus on the clicked element instead, so
      // this never steals focus.
      if (
        document.activeElement instanceof HTMLElement &&
        dropdownRef.current?.contains(document.activeElement)
      ) {
        triggerRef.current?.focus();
      }
      return;
    }
    requestAnimationFrame(() => searchRef.current?.focus());
    // Highlight the current selection if present, else the first option —
    // the search input's aria-activedescendant then announces it. In multi
    // mode with nothing checked, highlight nothing: a lone row lit up on a
    // list of unchecked boxes reads as "already picked", however softly it
    // is painted - the first arrow key moves the cursor onto a row, and only
    // then is one marked active.
    // (filtered/effectiveSelectedIds are memoized; [open] is intentional so
    // typing a query re-highlights via the key handler below.)
    const idx = filtered.findIndex((item) =>
      effectiveSelectedIds.includes(item.id),
    );
    setActiveIndex(idx >= 0 ? idx : multi || filtered.length === 0 ? -1 : 0);
    setCursorByKeyboard(true);
  }, [open]);

  // Keep the highlighted option in view during arrow navigation.
  useEffect(() => {
    if (activeIndex < 0) return;
    // (scrollIntoView is absent in jsdom — optional call keeps tests happy.)
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex]);

  // The cursor indexes the ring, so it has to follow the list's length. Typing
  // away every match used to leave `activeIndex` pointing at a row no longer in
  // the DOM — a dangling `aria-activedescendant`, and an Enter that read
  // `filtered[activeIndex]` as undefined. Clamping fixes that; parking the
  // cursor on the create row when nothing else is left is what makes
  // type-then-Enter a commit. Multi mode's deliberate "nothing lit" (-1)
  // survives while real rows are available — a lone highlighted checkbox still
  // reads as "already picked". ([filtered, showCreate] track `query`; the
  // [open] dependency is what re-clamps after a selection collapses the list.)
  useEffect(() => {
    if (!open) return;
    setActiveIndex((prev) => {
      if (showCreate && filtered.length === 0) return filtered.length;
      if (rowCount === 0) return -1;
      if (prev < 0) return prev;
      return Math.min(prev, lastIndex);
    });
  }, [open, query]);

  /**
   * Confirm a typed value. The picker commits it — `onSelect` / `onMultiChange`
   * see a synthesized item, exactly as if a row had been clicked — and only then
   * reports it through `onCreateItem`, so the caller's hook is a notification
   * rather than a gate: nothing it throws can cost the user what they typed.
   */
  const handleCreate = () => {
    const label = trimmedQuery;
    if (!label) return;
    const id = normalizeValue ? normalizeValue(label) : label;
    if (!id.trim()) return;
    const item: PickerItem = { id, title: label };
    // Remembered before the commit: a created value with no row is a value the
    // user cannot tick off later, and single mode has no clear action to fall
    // back on. A value the user abandons stays listed as an ordinary row — cheap
    // session recents, and unselected rows carry no cue in either mode.
    setCreated((prev) =>
      prev.some((c) => c.id === id) ? prev : [...prev, item],
    );
    if (multi) {
      if (!effectiveSelectedIds.includes(id)) {
        onMultiChange?.([...effectiveSelectedIds, id]);
      }
      // The query stays, so the list collapses to the row just created: proof
      // the value now exists. Keeping the popup open is multi's contract.
    } else {
      onSelect?.(item);
      setOpen(false);
      setQuery("");
    }
    onCreateItem?.(item);
  };

  const handleSelect = (item: PickerItem, fromKeyboard = false) => {
    // Selection moves the cursor with it; the WASH follows the input
    // device - a mouse click must not park a highlight on the row it just
    // toggled (deselecting kept showing a grey "selected" band); keyboard
    // Enter keeps the cursor visible where it landed.
    setActiveIndex(filtered.findIndex((candidate) => candidate.id === item.id));
    setCursorByKeyboard(fromKeyboard);
    if (multi) {
      const next = effectiveSelectedIds.includes(item.id)
        ? effectiveSelectedIds.filter((id) => id !== item.id)
        : [...effectiveSelectedIds, item.id];
      onMultiChange?.(next);
      // Keep dropdown open in multi mode
    } else {
      onSelect?.(item);
      setOpen(false);
      setQuery("");
    }
  };

  const handleToggleGroup = (group: string) => {
    const ids = filtered.filter((i) => i.group === group).map((i) => i.id);
    const allOn = ids.every((id) => effectiveSelectedIds.includes(id));
    onMultiChange?.(
      allOn
        ? effectiveSelectedIds.filter((id) => !ids.includes(id))
        : [...effectiveSelectedIds, ...ids.filter((id) => !effectiveSelectedIds.includes(id))],
    );
  };

  const handleClearMulti = () => {
    onMultiChange?.([]);
  };

  // ── Derived search placeholder ────────────────────────────────────────────

  const resolvedSearchPlaceholder =
    searchPlaceholder ??
    (defaultFilter
      ? filterActive
        ? t("kit.picker.searchIn", {
            group: defaultFilter.label.toLowerCase(),
          })
        : t("kit.picker.searchAll")
      : t("kit.picker.search"));
  const resolvedPlaceholder = placeholder ?? t("kit.picker.placeholder");
  const resolvedEmptyMessage = emptyMessage ?? t("kit.picker.empty");
  const resolvedLoadingMessage = loadingMessage ?? t("kit.picker.loading");
  const resolvedCreateLabel = createLabel ?? t("kit.picker.create");

  // A selected id that neither the catalogue nor this session's creations know
  // — loaded from storage, or deleted upstream between loads — still reads as
  // its own label. It used to fall through to the placeholder, which told the
  // user their saved value had vanished.
  const triggerItem: PickerItem | null =
    selectedItem ?? (selectedId ? { id: selectedId, title: selectedId } : null);

  // ── Dropdown portal ───────────────────────────────────────────────────────

  const dropdown =
    open && PORTAL_ROOT
      ? createPortal(
          <>
            {/* The scrim is a SIBLING of the popup root, not its parent: the
              click-outside handler below dismisses anything outside
              `dropdownRef`, so the backdrop closes the sheet through the
              listener that already exists — no second handler, and no backdrop
              able to swallow a click that was meant for the field. It mounts
              with the popup on the same frame the anchor is measured, so the
              page never dims behind an invisible card. */}
            {isSheet && style && (
              <div
                aria-hidden="true"
                data-slot="picker-scrim"
                className={SHEET_SCRIM_CLASS}
                style={{ zIndex: style.zIndex }}
              />
            )}
            <div
              ref={dropdownRef}
              // On the sheet the anchor hook is still called and still gates
              // first paint, but only one thing is read out of its style:
              // `zIndex`. Position and width come from the sheet classes — and
              // keeping the hook's z is what stops the sheet disagreeing with
              // the rest of the kit's stack, the SideMenu popup floor included.
              style={
                isSheet
                  ? { zIndex: style?.zIndex, visibility: style ? undefined : "hidden" }
                  : style ?? { visibility: "hidden" }
              }
              data-slot="picker-popup"
              className={classNames(
                isSheet ? rung.sheet?.wrapperClass : "fixed",
                !style && "invisible opacity-0",
              )}
              role={isSheet ? "dialog" : undefined}
              aria-modal={isSheet ? true : undefined}
              aria-label={isSheet ? t("kit.picker.sheet") : undefined}
            >
            {/* The card is a Panel from the container family — the same move
                SmartInput's suggestion card makes — so `glass` fields get a
                glass popup instead of an opaque slab. */}
            <Panel
              variant={resolvedPanelVariant}
              raisedSurface={raisedSurface}
              tone={panelTone === "auto" ? PANEL_TONE_FOR_FIELD : panelTone}
              // "auto" resolves through the same corner scale the field
              // uses - a hardcoded `rounded-lg` here could not follow the
              // theme, and a field sitting in a tight panel would still
              // open a balloon.
              // On the sheet the card goes square and the wrapper's clip owns
              // the radius: a sheet pinned to the bottom edge cannot have
              // rounded bottom corners, it only shows a gap there.
              corner={isSheet ? "none" : panelCorner}
              padding="none"
              scrollable={false}
            >
              {isSheet && (
                // The drag affordance, and deliberately not a control: this
                // cut does not drag-to-dismiss, and a grabber that promises a
                // gesture it does not perform is worse than none. `aria-hidden`
                // so a reader is never told about a thing they cannot use.
                <div aria-hidden="true" className={SHEET_GRABBER_ROW_CLASS}>
                  <span className={SHEET_GRABBER_CLASS} />
                </div>
              )}
              {/* Search + filter row */}
              <div
                className={classNames(
                  "flex items-center gap-2 border-b border-black/5 dark:border-white/10",
                  rung.searchRowClass,
                )}
              >
                <svg
                  className={classNames("h-4 w-4 shrink-0", popupText.muted)}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <circle cx="11" cy="11" r="8" />
                  <path strokeLinecap="round" d="m21 21-4.35-4.35" />
                </svg>
                <input
                  ref={searchRef}
                  type="text"
                  // Combobox-with-list pattern: this input drives the listbox
                  // below (type to filter, arrows to move the highlight, Enter
                  // to select), announced via aria-activedescendant.
                  role="combobox"
                  aria-label={t("kit.picker.searchOptions")}
                  aria-expanded
                  aria-controls={listboxId}
                  aria-activedescendant={activeOptionId}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setOpen(false);
                      setQuery("");
                      return;
                    }
                    if (rowCount === 0) return;
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      setCursorByKeyboard(true);
                      const delta = e.key === "ArrowDown" ? 1 : -1;
                      setActiveIndex((i) =>
                        i < 0
                          ? delta > 0
                            ? 0
                            : lastIndex
                          : Math.min(
                              Math.max(i + delta, 0),
                              lastIndex,
                            ),
                      );
                    } else if (e.key === "Home" || e.key === "End") {
                      e.preventDefault();
                      setCursorByKeyboard(true);
                      setActiveIndex(e.key === "Home" ? 0 : lastIndex);
                    } else if (
                      e.key === "Enter" &&
                      activeIndex >= 0 &&
                      activeIndex <= lastIndex
                    ) {
                      e.preventDefault();
                      // The cursor indexes the ring, and the ring's last stop is
                      // the create row: below it Enter picks a row exactly as it
                      // always did, on it Enter adopts the typed value.
                      if (activeIndex < filtered.length) {
                        handleSelect(filtered[activeIndex], true);
                      } else {
                        handleCreate();
                      }
                    }
                  }}
                  placeholder={resolvedSearchPlaceholder}
                  className={classNames(
                    "min-w-0 flex-1 bg-transparent",
                    rung.searchInputClass,
                    "placeholder:text-neutral-400 focus:outline-none dark:placeholder:text-neutral-500",
                    popupText.body,
                  )}
                />
                {query && (
                  <button
                    type="button"
                    aria-label={t("kit.picker.clearSearch")}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setQuery("")}
                    className={classNames("shrink-0", popupText.muted)}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
                {defaultFilter && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setFilterActive((v) => !v)}
                    className={classNames(
                      "shrink-0 rounded px-1.5 py-0.5",
                      rung.filterChipClass,
                      "font-medium transition-colors",
                      filterActive
                        ? colorTokens.filterActive
                        : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400",
                    )}
                  >
                    {filterActive ? defaultFilter.label : "All"}
                  </button>
                )}
              </div>

              {/* Option list */}
              {/* Multi-select clear action — a button, kept out of the
                listbox so the listbox contains only options. */}
              {multi && !isSheet && (
                <button
                  type="button"
                  disabled={effectiveSelectedIds.length === 0}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleClearMulti}
                  className={classNames(
                    // Always rendered: mounting it on the first pick pushed the
                    // list down and resized the popup (flicker). Hidden, not
                    // removed, while nothing is selected.
                    "flex w-full select-none items-center justify-between border-b border-black/5 px-4 py-1.5 text-xs dark:border-white/10",
                    effectiveSelectedIds.length > 0
                      ? `cursor-pointer ${rowWash.hover}`
                      : "invisible",
                    popupText.muted,
                  )}
                >
                  <span>
                    {t("kit.picker.selectedCount", {
                      count: effectiveSelectedIds.length,
                    })}
                  </span>
                  <span className="text-rose-500 hover:underline dark:text-rose-400">
                    {t("kit.picker.clear")}
                  </span>
                </button>
              )}

              {/* With the create row available it IS the list — a message about
                  finding nothing, next to the one thing the user can do about
                  it, is the dead end this whole feature exists to close. */}
              {filtered.length === 0 && !showCreate ? (
                <div
                  className={classNames(
                    "px-4 py-5 text-center text-sm",
                    popupText.muted,
                  )}
                >
                  {baseItems.length === 0
                    ? resolvedEmptyMessage
                    : t("kit.picker.emptyFiltered")}
                </div>
              ) : (
                /* Option list — a real listbox: the search input above is the
                 combobox driving it (arrow keys, Enter, aria-activedescendant).
                 APG "combobox with list" — a native <select> cannot host the
                 rich option content (tags, descriptions, multi-select) this
                 widget renders, so the ARIA listbox pattern is deliberate. */
                /* The kit's own ScrollArea does the scrolling - the same
                 overlay bars every other kit list gets, instead of a bare
                 `overflow-y-auto` with the browser's native scrollbar. The
                 frame carries the computed cap; the viewport inherits it. */
                <ScrollArea
                  // The sheet caps its own list; the anchored card is capped by
                  // the viewport clamp the anchor hook computed.
                  style={{ maxHeight: isSheet ? rung.sheet?.listMaxHeight : computedMaxHeight }}
                  variant="hover"
                  tabIndex={-1}
                >
                  <ul
                    ref={listRef}
                    id={listboxId}
                    role="listbox"
                    className="m-0 w-full list-none p-0"
                    aria-label={t("kit.picker.options")}
                    aria-multiselectable={multi || undefined}
                  >
                    {filtered.map((item, index) => {
                      const isSelected = effectiveSelectedIds.includes(item.id);
                      const isNew = isCreatedRow(item.id);
                      // A value the user typed rather than picked answers in
                      // emerald instead of the tone — the cue TagPicker gives a
                      // new tag — so an ad-hoc value is recognisable before
                      // anything is submitted. Only a CHOSEN one wears it: an
                      // unchecked created row (single mode's session recents)
                      // stays an ordinary row.
                      const selectedFill = isNew ? NEW_ROW_FILL : rowWash.selected.bg;
                      const selectedInk = isNew ? NEW_ROW_INK : rowWash.selected.icon;
                      const selectedText = isNew ? NEW_ROW_TEXT : rowWash.selected.text;
                      const showHeader =
                        !!item.group &&
                        item.group !== filtered[index - 1]?.group;
                      let header: React.ReactNode = null;
                      if (showHeader) {
                        const g = item.group as string;
                        const members = filtered.filter((i) => i.group === g);
                        const on = members.filter((i) =>
                          effectiveSelectedIds.includes(i.id),
                        ).length;
                        const state =
                          on === 0 ? "none" : on === members.length ? "all" : "some";
                        const selectable = multi && groupSelectable;
                        const label = (
                          <>
                            {selectable && (
                              <span
                                className={classNames(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                                  state === "none"
                                    ? "border-neutral-300 dark:border-neutral-600"
                                    : classNames(
                                        rowWash.selected.bg,
                                        "border-current",
                                        rowWash.selected.icon,
                                      ),
                                )}
                              >
                                {state !== "none" && (
                                  <svg
                                    className="h-3.5 w-3.5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.5}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d={state === "all" ? "m5 13 4 4L19 7" : "M6 12h12"}
                                    />
                                  </svg>
                                )}
                              </span>
                            )}
                            <span className="flex-1 truncate text-left">{g}</span>
                            {selectable && (
                              <span className="shrink-0 tabular-nums">
                                {on}/{members.length}
                              </span>
                            )}
                          </>
                        );
                        const headerClass = classNames(
                          "flex w-full items-center gap-3 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide",
                          rung.rowClass,
                          popupText.muted,
                        );
                        header = (
                          <li role="presentation" className="m-0 list-none p-0">
                            {selectable ? (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={state === "all" ? true : state === "some" ? "mixed" : false}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleToggleGroup(g)}
                                className={classNames(
                                  headerClass,
                                  `cursor-pointer border-0 bg-transparent ${rowWash.hover}`,
                                )}
                              >
                                {label}
                              </button>
                            ) : (
                              <div className={headerClass}>{label}</div>
                            )}
                          </li>
                        );
                      }
                      return (
                        <React.Fragment key={item.id}>
                          {header}
                          {/* Keyboard lives on the combobox input (arrow keys +
                              Enter move/confirm the aria-activedescendant), so
                              the option row needs no listener of its own. */}
                          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- APG combobox-with-list */}
                        <li
                          id={optionId(index)}
                          role="option"
                          aria-label={item.body != null ? item.textValue ?? item.title : undefined}
                          aria-selected={isSelected || undefined}
                          data-active={index === activeIndex || undefined}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelect(item)}
                          className={classNames(
                            "m-0 flex w-full cursor-pointer select-none items-center gap-3 border-0 px-4 py-2.5 outline-none transition-colors",
                            rung.rowClass,
                            isSelected
                              ? selectedFill
                              : rowWash.hover,
                            // The highlight is where the KEYBOARD is, never
                            // a claim of selection - in multi mode an
                            // unchecked row can carry it, and a solid grey
                            // fill here read as "selected" while the
                            // checkbox said otherwise. Same wash as hover
                            // when unselected; a selected row keeps its
                            // tone wash and underlines its title. No row
                            // border/ring: the enclosing Panel clips the last
                            // background to the popup's bottom corner radius.
                            index === activeIndex &&
                              cursorByKeyboard &&
                              (isSelected
                                ? "[&_p:first-child]:underline [&_p:first-child]:underline-offset-2"
                                : rowWash.cursor),
                          )}
                        >
                          {/* Multi: always show checkbox. Single: only show checkmark for selected item. */}
                          {multi ? (
                            <span
                              className={classNames(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                                isSelected
                                  ? classNames(
                                      selectedFill,
                                      "border-current",
                                      selectedInk,
                                    )
                                  : "border-neutral-300 dark:border-neutral-600",
                              )}
                            >
                              {isSelected && (
                                <svg
                                  className={classNames(
                                    "h-3.5 w-3.5",
                                    selectedInk,
                                  )}
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={2.5}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m5 13 4 4L19 7"
                                  />
                                </svg>
                              )}
                            </span>
                          ) : isSelected ? (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                              <svg
                                className={classNames(
                                  "h-3.5 w-3.5",
                                  selectedInk,
                                )}
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.5}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="m5 13 4 4L19 7"
                                />
                              </svg>
                            </span>
                          ) : null}

                          {/* Icon */}
                          {item.icon && (
                            <span
                              className={classNames(
                                "shrink-0",
                                isSelected
                                  ? rowWash.selected.icon
                                  : popupText.muted,
                              )}
                            >
                              {item.icon}
                            </span>
                          )}

                          {/* Title + subtitle + description */}
                          <div className="min-w-0 flex-1">
                            {item.body != null ? item.body : <>
                            <p
                              className={classNames(
                                "truncate text-sm font-medium",
                                isSelected
                                  ? selectedText
                                  : popupText.heading,
                              )}
                            >
                              {item.title ?? item.id}
                            </p>
                            {item.subtitle && (
                              <p
                                className={classNames(
                                  "truncate text-xs",
                                  popupText.description,
                                )}
                              >
                                {item.subtitle}
                              </p>
                            )}
                            {item.description && (
                              <p
                                className={classNames(
                                  "truncate text-xs mt-0.5",
                                  popupText.description,
                                )}
                              >
                                {item.description}
                              </p>
                            )}
                            </>}
                          </div>

                          {/* The session cue, not the tone: this row is the
                            user's, not the catalogue's. */}
                          {isSelected && isNew && (
                            <span className={NEW_BADGE}>
                              {t("kit.picker.newBadge")}
                            </span>
                          )}

                          {/* Tags */}
                          {item.tags && item.tags.length > 0 && (
                            <div className="flex shrink-0 flex-wrap gap-1">
                              {item.tags.map((tag, ti) => (
                                <Pill
                                  key={ti}
                                  size="sm"
                                  tone={tag.tone ?? "neutral"}
                                  variant="soft"
                                >
                                  {tag.label}
                                </Pill>
                              ))}
                            </div>
                          )}
                        </li>
                        </React.Fragment>
                      );
                    })}

                    {/* The create row. A real option inside the listbox rather
                      than a footer below it: that is what puts it in the
                      arrow ring, what makes aria-activedescendant announce it,
                      and what keeps it scrolling with the list it belongs to.
                      Markup and washes are TagPicker's create row, so the two
                      controls read as one family. */}
                    {showCreate && (
                      // Keyboard lives on the combobox input (arrows + Enter),
                      // so the row needs no listener of its own.
                      // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- APG combobox-with-list
                      <li
                        id={createOptionId}
                        role="option"
                        // No `aria-selected`, not even a `false`: the rows state it
                        // the same way (`isSelected || undefined`), and an offer that
                        // claims `false` has a reader hear a verdict about a value no
                        // one has picked. `undefined` is what drops the attribute.
                        aria-selected={undefined}
                        aria-label={t("kit.picker.createAria", {
                          label: trimmedQuery,
                        })}
                        data-active={activeIndex === createIndex || undefined}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={handleCreate}
                        className={classNames(
                          "m-0 flex w-full cursor-pointer select-none items-center gap-3 border-t border-black/5 px-4 py-2.5 text-sm outline-none transition-colors dark:border-white/10",
                          rung.rowClass,
                          rowWash.hover,
                          activeIndex === createIndex &&
                            cursorByKeyboard &&
                            rowWash.cursor,
                        )}
                      >
                        <svg
                          className={classNames(
                            "h-3.5 w-3.5 shrink-0",
                            colorTokens.createRowIcon,
                          )}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 5v14M5 12h14"
                          />
                        </svg>
                        <span className={classNames("min-w-0 truncate", popupText.muted)}>
                          {resolvedCreateLabel}{" "}
                          <span
                            className={classNames(
                              "font-medium",
                              colorTokens.createRowLabel,
                            )}
                            title={trimmedQuery}
                          >
                            &ldquo;{trimmedQuery}&rdquo;
                          </span>
                        </span>
                      </li>
                    )}
                  </ul>
                </ScrollArea>
              )}

              {/* The sheet's footer — multi only. In single mode a tap already
                commits and closes, so a Done would be a lie. Done DISMISSES,
                it does not commit: the selection has been live and controlled
                since the first tap, and staging it here would fork this
                component's contract for the sake of a button.
                SKETCH: the anchored rungs keep their own clear row above the
                list; folding the two into one row that changes furniture per
                rung is polish work, not sketch work. */}
              {multi && isSheet && (
                <div
                  data-slot="picker-sheet-footer"
                  className={classNames(
                    "flex items-center justify-between gap-3 border-t border-black/5 px-4 dark:border-white/10",
                    popupText.muted,
                  )}
                  style={{
                    // The home indicator must not eat the button.
                    paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom))",
                    paddingTop: "0.625rem",
                  }}
                >
                  <button
                    type="button"
                    disabled={effectiveSelectedIds.length === 0}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleClearMulti}
                    className={classNames(
                      "inline-flex min-h-11 items-center px-1 text-sm",
                      effectiveSelectedIds.length === 0 && "invisible",
                    )}
                  >
                    <span className="text-rose-500 hover:underline dark:text-rose-400">
                      {t("kit.picker.clear")}
                    </span>
                  </button>
                  <span className="min-w-0 truncate text-sm">
                    {t("kit.picker.selectedCount", {
                      count: effectiveSelectedIds.length,
                    })}
                  </span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setOpen(false)}
                    className={classNames(
                      "inline-flex min-h-11 items-center px-2 text-sm font-semibold",
                      rowWash.selected.text,
                    )}
                  >
                    {t("kit.picker.done")}
                  </button>
                </div>
              )}
            </Panel>
            </div>
          </>,
          PORTAL_ROOT,
        )
      : null;

  // ── Size tokens ───────────────────────────────────────────────────────────

  const triggerText = sizeToken.text;
  const triggerGap = size === "xs" || size === "sm" ? "gap-1.5" : "gap-2";
  const chevronSize = size === "xs" || size === "sm" ? "h-3 w-3" : "h-4 w-4";
  /** Pills inside the trigger track the field's own type scale. */
  const pillText = size === "xs" || size === "sm" ? "text-[10px]" : "text-xs";

  // ── Multi trigger content ─────────────────────────────────────────────────

  const multiTriggerContent = multi
    ? (() => {
        if (effectiveSelectedIds.length === 0) {
          return (
            <span
              className={classNames(
                "flex-1",
                triggerText,
                "text-neutral-400 dark:text-neutral-500",
              )}
            >
              {resolvedPlaceholder}
            </span>
          );
        }
        const visibleIds = effectiveSelectedIds.slice(0, pillCap);
        const overflow = effectiveSelectedIds.length - visibleIds.length;
        return (
          <div className="flex flex-1 min-w-0 flex-wrap gap-1">
            {visibleIds.map((id) => {
              const it = catalog.find((o) => o.id === id);
              const isNew = isCreatedRow(id);
              // An id the caller holds that neither the catalogue nor this
              // session knows still shows its own text. Dropping the pill used
              // to lose the value from the field without a trace.
              return (
                <span
                  key={id}
                  className={classNames(
                    "inline-flex items-center rounded px-1.5 py-0.5 font-medium leading-none",
                    pillText,
                    // Emerald for what the user typed, the tone for what the
                    // list supplied — what the row wears open, in the field.
                    isNew ? NEW_PILL : colorTokens.filterActive,
                  )}
                >
                  {it?.textValue ?? it?.title ?? id}
                </span>
              );
            })}
            {overflow > 0 && (
              <span
                className={classNames(
                  "inline-flex items-center rounded px-1.5 py-0.5 font-medium leading-none",
                  pillText,
                  "bg-neutral-100 text-neutral-500 dark:bg-neutral-700/50 dark:text-neutral-400",
                )}
              >
                +{overflow}
              </span>
            )}
          </div>
        );
      })()
    : null;

  // ── Trigger button ────────────────────────────────────────────────────────

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      // Loading disables the trigger too: there is nothing to pick yet, and
      // opening onto an empty list reads as "no results" rather than "not
      // ready". The dim is kept for a genuine `disabled` — while loading the
      // spinner already says why the control is inert, and fading it would
      // only make that harder to read.
      disabled={disabled || loading}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? listboxId : undefined}
      aria-invalid={validationStatus === "error" ? true : undefined}
      aria-busy={loading || undefined}
      onClick={() => setOpen((prev) => !prev)}
      className={classNames(
        // `group`, so the tone's `group-focus-within:` icon accent reaches the
        // chevron the same way it reaches an Input's leading icon.
        "group relative flex w-full items-center text-left transition",
        growsFull && "h-full",
        triggerFloor,
        // Underline drops the horizontal padding - there is no box to inset
        // from - exactly as Input lays it out.
        isUnderline
          ? sizeToken.underlinePy
          : classNames(sizeToken.px, sizeToken.py),
        triggerText,
        triggerGap,
        // The surface comes from the variant now. It was a hardcoded
        // `bg-white dark:bg-neutral-900` with a `border-neutral-300`, so a
        // Picker could not be glass, underlined, elevated or gradient — every
        // other field could.
        hasStatus
          ? stripBorderColor(variantTokens.surface)
          : variantTokens.surface,
        !hasStatus && fieldTokens.focusBorder,
        // A ring around a borderless underline reads as a stray box.
        !isUnderline && !hasStatus && fieldTokens.focusRing,
        hasStatus && FIELD_STATUS_CLASSES[validationStatus],
        // Open reads like focus, because it is: the same border and inset
        // ring the field system uses everywhere else. This used to be a
        // non-inset `ring-2 ring-{tone}-500/20`, which any `overflow` ancestor
        // clipped into square corners.
        open &&
          !hasStatus &&
          (isUnderline
            ? colorTokens.triggerOpenBorder
            : colorTokens.triggerOpen),
        // Opacity, not a neutral fill: a `bg-neutral-100` here would be a
        // same-specificity fight with the variant's own surface and would turn
        // a glass or underline trigger into an opaque grey slab.
        disabled && "cursor-not-allowed opacity-60",
        loading && !disabled && "cursor-wait",
        className,
      )}
    >
      {!loading &&
        (leadingIcon ?? (!multi ? triggerItem?.icon : undefined)) && (
        <span aria-hidden="true" className={classNames("shrink-0 transition-colors", variantTokens.icon, fieldTokens.icon)}>
          {leadingIcon != null
            ? typeof leadingIcon === "string"
              ? <CustomIcon icon={leadingIcon} size={sizeToken.icon} />
              : leadingIcon
            : triggerItem?.icon}
        </span>
      )}
      {loading ? (
        // `flex-1` on the copy. Without it neither the spinner nor the text
        // grew, so the chevron sat immediately after "Loading…" instead of at
        // the trailing edge where it sits in every other state.
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <Spinner
            size={sizeToken.icon}
            color={effectiveTone}
            thickness="thin"
            aria-hidden="true"
          />
          <span
            className={classNames(
              "truncate",
              triggerText,
              variantTokens.text,
              "opacity-60",
            )}
          >
            {resolvedLoadingMessage}
          </span>
        </span>
      ) : multi ? (
        multiTriggerContent
      ) : triggerItem ? (
        <>
          <div className="min-w-0 flex-1">
            {triggerItem.body != null ? triggerItem.body : <>
            <span
              className={classNames(
                "block truncate font-medium",
                variantTokens.text,
                triggerText,
              )}
            >
              {triggerItem.title ?? triggerItem.id}
            </span>
            {triggerItem.subtitle && (
              <span
                className={classNames(
                  "block truncate text-xs",
                  variantTokens.icon,
                )}
              >
                {triggerItem.subtitle}
              </span>
            )}
            </>}
          </div>
          {triggerItem.tags && triggerItem.tags.length > 0 && (
            <div className="flex shrink-0 flex-wrap gap-1">
              {triggerItem.tags.map((tag, ti) => (
                <Pill
                  key={ti}
                  size="sm"
                  tone={tag.tone ?? "neutral"}
                  variant="soft"
                >
                  {tag.label}
                </Pill>
              ))}
            </div>
          )}
        </>
      ) : (
        <span
          className={classNames(
            "flex-1 truncate",
            triggerText,
            variantTokens.icon,
          )}
        >
          {resolvedPlaceholder}
        </span>
      )}

      {/* Chevron */}
      {!hideCaret && <svg
        data-picker-caret
        aria-hidden="true"
        className={classNames(
          chevronSize,
          "shrink-0 transition-transform",
          variantTokens.icon,
          !hasStatus && fieldTokens.icon,
          open && "rotate-180",
        )}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
      </svg>}
    </button>
  );

  // The gradient variant is the same trigger with a coloured glow behind it,
  // matching Input, Textarea and SearchBar. `glow.pad` keeps the halo inside
  // the component's own box, so a clipping ancestor cannot shear it off.
  const framed =
    variant === "gradient" ? (
      <span
        className={classNames(
          "relative flex w-full",
          glow.pad,
          growsFull && "h-full",
        )}
      >
        <span
          className={classNames(
            "absolute rounded-2xl transition-opacity duration-500",
            glow.inset,
          )}
          style={{
            boxShadow: `-${glow.offset}px 0 ${glow.blur}px ${glow.spread}px ${glowFrom}, ${glow.offset}px 0 ${glow.blur}px ${glow.spread}px ${glowTo}`,
            opacity: open ? glow.focusOpacity : glow.idleOpacity,
          }}
          aria-hidden
        />
        {trigger}
      </span>
    ) : (
      trigger
    );

  return (
    <div
      className={classNames(
        fullWidth ? "w-full" : "w-fit",
        growsFull && "h-full",
      )}
    >
      {framed}
      {dropdown}
    </div>
  );
};

Picker.displayName = "Picker";

export { Picker };
export default Picker;
