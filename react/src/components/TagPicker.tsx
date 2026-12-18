import type { DropdownWidth } from "../../../common/utils/dropdownWidth";
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import { useKitT } from "../i18n";
import { useFieldRow } from "../contexts/FieldRowContext";
import { useAnchoredPopupPosition } from "../hooks/useAnchoredPopupPosition";
import { useSheetScrollLock } from "../hooks/useSheetScrollLock";
import Panel from "./Panel";
import Pill from "./Pill";
import { ScrollArea } from "./ScrollArea";
import Spinner from "./Spinner";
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
  getFieldSizeTokens,
  getFieldMinHeightClass,
  getFieldToneTokens,
  getGlowTokens,
  getInputVariantTokens,
  getSurfaceTextTokens,
  resolveGlowGradient,
  stripBorderColor,
  resolveOptionRowWash,
} from "../theme";
import type { PickerTag } from "./Picker";
import { pickPickerRung, pickTriggerFloorClass } from "./pickerFormat";
import {
  SHEET_GRABBER_CLASS,
  SHEET_GRABBER_ROW_CLASS,
  SHEET_SCRIM_CLASS,
} from "./thumbRung";

/** The shared control scale. The trigger had no size prop at all before. */
export type TagPickerSize = ControlSize;

/**
 * The views `TagPicker` draws — `COMPONENT_FORMATS` itself, not a private
 * list, so a layout component hands its rung straight down.
 *
 * `desktop` is today's field and anchored card; `tablet` is the same card
 * dressed tighter with the trigger showing two tag pills before "+N";
 * `mobile` gives the field a thumb-height floor and opens the card as a
 * bottom sheet — full-bleed, 44px rows, `text-base` search, one pill, and a
 * `Done` footer in multi mode. Nothing is dropped: search, the create row and
 * the loading and empty states ride into the sheet. What `mobile` ignores is
 * geometry only — `dropdownWidth` and `panelCorner`.
 */
export const TAG_PICKER_FORMATS = COMPONENT_FORMATS;
export type TagPickerFormat = ComponentFormat;
export type TagPickerValidationStatus = ValidationStatus;
export { VALIDATION_STATUSES as TAG_PICKER_VALIDATION_STATUSES };

// ── Tone tokens (mirrors Picker) ──────────────────────────────────────────────

/**
 * Generated from `TRUE_COLORS`, not hand-written — same drift as `Picker`:
 * `red` spelled every class with **rose** and `green` with **emerald**. The
 * literal strings were also what Tailwind scanned, so the correct classes for
 * those tones had never been emitted. See `scripts/generate-safelist.mjs`.
 */
const toneTokens: Record<
  TrueColor,
  {
    triggerOpen: string;
    focusedBg: string;
    triggerOpenBorder: string;
    createRowIcon: string;
    createRowLabel: string;
  }
> = Object.fromEntries(
  TRUE_COLORS.map((c) => [
    c,
    {
      // The field system's focus treatment: the tone's -400 border with an
      // *inset* ring. It was `-500` with a non-inset `ring-{c}-500/20`, which
      // was a different colour from every sibling field and was clipped by any
      // `overflow` ancestor — `Panel`'s body is `overflow-auto` by default.
      triggerOpen: `border-${c}-400 ring-2 ring-inset ring-${c}-400/60 dark:border-${c}-400`,
      focusedBg: `bg-${c}-50/60 dark:bg-${c}-900/10`,
      triggerOpenBorder: `border-${c}-400 dark:border-${c}-400`,
      createRowIcon: `text-${c}-500 dark:text-${c}-400`,
      createRowLabel: `text-${c}-700 dark:text-${c}-300`,
    },
  ]),
) as Record<
  TrueColor,
  {
    triggerOpen: string;
    focusedBg: string;
    triggerOpenBorder: string;
    createRowIcon: string;
    createRowLabel: string;
  }
>;

// The popup's viewport clamp and z-ladder live in `useAnchoredPopupPosition`
// — the shared hook that grew from this file's and `Picker`'s copies of that
// math, already ridden by `Combobox`/`Table`. The boundary is the viewport,
// full stop: the dropdown is a PORTALED popup, a <body> child, so nothing in
// the field's clipping chain (a scrollable Panel, a modal) can clip it.

const PORTAL_ROOT = typeof document !== "undefined" ? document.body : null;
const MAX_DROPDOWN_HEIGHT = 280;

// ── Public types ──────────────────────────────────────────────────────────────

/** A known option in the dropdown list */
export interface TagPickerItem {
  id: string;
  label: string;
  /** Optional leading icon */
  icon?: React.ReactNode;
  /** Optional Pills rendered at the trailing edge of each row */
  tags?: PickerTag[];
}

export interface TagPickerProps {
  /** Dropdown width relative to the field (e.g. "120%" is 20% wider). @default "100%" */
  dropdownWidth?: DropdownWidth;
  /** Known options shown in the dropdown */
  items: TagPickerItem[];
  /**
   * Controlled array of selected values.
   * For known items this is the item's `id`.
   * For free-text entries created via `allowCreate`, this is the raw text itself.
   */
  value: string[];
  onChange: (values: string[]) => void;
  /**
   * Show a "Create '…'" row when the search query doesn't match any existing item.
   * Default: false
   */
  allowCreate?: boolean;
  /**
   * Called when the user confirms a new free-text value.
   * If omitted, the raw text is added to value[] directly via onChange.
   */
  onCreateItem?: (label: string) => void;
  /**
   * When false, behaves as single-select: picking a new item replaces the current value.
   * Default: true (multi-select with tag pills)
   */
  multi?: boolean;
  /**
   * Placeholder shown in the trigger when nothing is selected.
   * @default t("kit.tagpicker.placeholder") ("Select…")
   */
  placeholder?: string;
  /**
   * Placeholder inside the search input.
   * @default t("kit.tagpicker.search") ("Search…")
   */
  searchPlaceholder?: string;
  /**
   * @default t("kit.tagpicker.empty") ("No items found.")
   */
  emptyMessage?: string;
  loading?: boolean;
  /**
   * @default t("kit.tagpicker.loading") ("Loading…")
   */
  loadingMessage?: string;
  /** Accent for the focus border, ring and the selected rows. */
  tone?: TrueColor;
  /**
   * @deprecated Use `tone`.
   * Alias for `tone`, matching `Input`, `Select`, `SearchBar` and `Picker`.
   */
  color?: TrueColor;
  /**
   * The hue the selected tag rows wear — fill, copy and checkmark ink.
   * Default: the field's `tone`. Focus border, ring and glow stay `tone`'s
   * either way — this prop moves only what happens inside the popup.
   */
  optionSelectedTone?: TrueColor;
  /**
   * The hue the unchecked tag rows wear under the pointer — and under the
   * keyboard cursor, which by definition wears the same whisper as hover.
   * Unset keeps the neutral `POPUP_ROW_WASH` blend; `"selected"` follows the
   * effective selected hue (`optionSelectedTone ?? tone`).
   * @default undefined
   */
  optionHoverTone?: OptionRowTone;
  /** Tone of the tag pills. Falls back to `tone`. */
  itemColor?: TrueColor;
  /** The shared control scale, `xs` through `xl`. @default "md" */
  size?: TagPickerSize;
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
   * `tone`'s — a rose trigger still opens a neutral menu. The tag pills answer
   * `itemColor`, falling back to `tone`: a rose trigger does not make rose
   * pills.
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
  validationStatus?: TagPickerValidationStatus;
  /**
   * @deprecated The dropdown is portaled to the document root, so it always
   * positions itself against the viewport and no clipping ancestor can
   * contain it. The flag is accepted and ignored.
   */
  escapeBoundary?: boolean;
  /**
   * The dropdown card's surface. `"auto"` follows the field's own variant
   * through `SURFACE_VARIANT_FOR_FIELD` - a glass field gets a glass popup,
   * a filled field a subtle card - the mapping SmartInput's suggestion card
   * uses. The popup used to be a hardcoded white box.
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
   * The dropdown card's radius on the shared corner scale. `"auto"` resolves
   * through the theme - the card stays one step tighter than the field.
   * @default "auto"
   */
  panelCorner?: SurfaceCorner;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /**
   * Maximum number of tag pills shown before a "+N" overflow pill appears.
   * Set to 0 or undefined to show all tags. Default: 3
   */
  tagLimit?: number;
  /**
   * When true, items added during this session (not present in the initial value)
   * are highlighted with an emerald color cue — both in the trigger pills and in
   * the dropdown list. Default: true
   */
  highlightNew?: boolean;
  className?: string;
  disabled?: boolean;
  /** When true, hides the remove (×) button on tag pills and prevents adding/removing items via the dropdown. @default false */
  readOnly?: boolean;
  /**
   * Optional function to normalize a value before it is added.
   * Applied to both free-text creations and known-item selections.
   * The return value is what gets stored in `value[]`.
   * Example: `(v) => v.toUpperCase()`
   */
  normalizeValue?: (value: string) => string;

  /**
   * The view the control draws — see `TAG_PICKER_FORMATS` for what each rung
   * renders and what `mobile` ignores.
   * @default "desktop"
   */
  format?: TagPickerFormat;
}

// ── TagPicker ─────────────────────────────────────────────────────────────────

const TagPicker: React.FC<TagPickerProps> = ({
  dropdownWidth = "100%",
  items,
  value,
  onChange,
  allowCreate = false,
  onCreateItem,
  multi = true,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  loading = false,
  loadingMessage,
  tone,
  color,
  optionSelectedTone,
  optionHoverTone,
  itemColor = null,
  size = "md",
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
  // No destructuring default: `tagCap` below resolves caller ▸ rung ▸ today,
  // and a default here would make "the caller said 3" and "nobody spoke" the
  // same value, leaving the rung no way to lose to an explicit prop.
  tagLimit,
  highlightNew = true,
  className,
  disabled = false,
  readOnly = false,
  normalizeValue,
  format = "desktop",
}) => {
  const t = useKitT();
  const uid = useId();
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(-1);
  // Whether the cursor's last move came from the keyboard - the wash is
  // its focus-visible marker. A mouse click answers itself (the check
  // toggles); parking the wash on the clicked row read as a stuck "active"
  // background, loudest after a deselect.
  const [cursorByKeyboard, setCursorByKeyboard] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);

  // A default left in the destructuring would be English in every locale.
  const resolvedPlaceholder = placeholder ?? t("kit.tagpicker.placeholder");
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? t("kit.tagpicker.search");
  const resolvedEmptyMessage = emptyMessage ?? t("kit.tagpicker.empty");
  const resolvedLoadingMessage = loadingMessage ?? t("kit.tagpicker.loading");

  const effectiveTone = tone ?? color ?? "blue";
  const colorTokens = toneTokens[effectiveTone] ?? toneTokens.blue;
  // The popup's row washes, resolved once (see `Picker`): the selected hue is
  // `optionSelectedTone ?? tone`, the pointer wash the neutral blend unless
  // `optionHoverTone` names a hue or asks for the selected one.
  const rowWash = resolveOptionRowWash({
    optionHoverTone,
    optionSelectedTone,
    tone: effectiveTone,
  });
  // The field system, shared with Input, Select, SearchBar and Picker.
  const sizeToken = getFieldSizeTokens(size);

  // The format ladder (see TAG_PICKER_FORMATS). Every rung moves a *default*;
  // an explicit prop still wins, which is why the pill cap and the trigger
  // floor are resolved here rather than inside the table.
  const rung = pickPickerRung(format);
  const isSheet = !!rung.sheet;
  const tagCap = tagLimit ?? rung.pillCap ?? 3;
  // A swipe that begins on the scrim must not scroll the page under the sheet.
  useSheetScrollLock(open && isSheet);
  // In a `FieldRow` the shared control band owns the height.
  const { inRow } = useFieldRow();
  const fieldTokens = getFieldToneTokens(effectiveTone);
  const variantTokens = getInputVariantTokens(
    variant,
    tone ?? color ?? "blue",
    "auto",
    {
      explicitTone: tone ?? color,
      fillTone: inputFillTone,
    },
  );
  const hasStatus = validationStatus !== "none";
  const isUnderline = variant === "underline";
  const resolvedPanelVariant =
    panelVariant === "auto" ? SURFACE_VARIANT_FOR_FIELD[variant] : panelVariant;
  const popupText = getSurfaceTextTokens(resolvedPanelVariant);
  const glow = getGlowTokens(glowIntensity);
  const [glowFrom, glowTo] = resolveGlowGradient(
    effectiveTone,
    gradientFrom,
    gradientTo,
  );
  if (!itemColor) {
    itemColor = effectiveTone;
  }

  // ── Session-new tracking ───────────────────────────────────────────────────

  const initialValueRef = useRef<Set<string>>(new Set(value));

  const sessionAddedSet = useMemo(
    () =>
      highlightNew
        ? new Set(value.filter((v) => !initialValueRef.current.has(v)))
        : new Set<string>(),
    [value, highlightNew],
  );

  // ── Derived ────────────────────────────────────────────────────────────────

  const selectedSet = useMemo(() => new Set(value), [value]);

  const labelFor = useCallback(
    (v: string): string => items.find((i) => i.id === v)?.label ?? v,
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.tags ?? []).some((t) => t.label.toLowerCase().includes(q)),
    );
  }, [items, query]);

  const showCreate = useMemo(() => {
    if (!allowCreate || !query.trim()) return false;
    const q = query.trim().toLowerCase();
    return (
      !items.some((item) => item.label.toLowerCase() === q) &&
      !value.includes(query.trim())
    );
  }, [allowCreate, query, items, value]);

  const maxFocusIndex = filtered.length - 1 + (showCreate ? 1 : 0);

  // ── Portal positioning ─────────────────────────────────────────────────────

  // The kit's shared viewport clamp — this file's former local copy of that
  // math, now the same hook `Combobox`/`Table` ride. "stack" is the ladder
  // this component was written against; the unmeasured-height fallback
  // keeps the old conservative flip (an unrendered popup assumes the cap,
  // so a tight bottom edge prefers opening above).
  const { style, maxHeight: computedMaxHeight } = useAnchoredPopupPosition({
    open,
    anchorRef: triggerRef,
    popupRef: dropdownRef,
    dropdownWidth,
    maxHeight: MAX_DROPDOWN_HEIGHT,
    zIndexLadder: "stack",
    heightWhenUnmeasured: MAX_DROPDOWN_HEIGHT,
  });

  // ── Click-outside & Escape ─────────────────────────────────────────────────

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
    if (open) requestAnimationFrame(() => searchRef.current?.focus());
  }, [open]);

  useEffect(() => {
    setFocusedIndex(-1);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    // Start the keyboard cursor on the first checked row; with nothing
    // checked, multi mode opens unlit - a lone row lit up on a list of
    // unchecked rows reads as "already picked". Single mode lights the
    // selection (or the first row) so aria-activedescendant announces it.
    const idx = filtered.findIndex((item) => selectedSet.has(item.id));
    setFocusedIndex(idx >= 0 ? idx : multi || filtered.length === 0 ? -1 : 0);
  }, [open]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const normalize = useCallback(
    (v: string) => (normalizeValue ? normalizeValue(v) : v),
    [normalizeValue],
  );

  const handleToggle = useCallback(
    (item: TagPickerItem, fromKeyboard = false) => {
      // Selection moves the cursor with it; the WASH follows the input
      // device - a mouse click must not park a highlight on the row it
      // just toggled.
      setFocusedIndex(
        filtered.findIndex((candidate) => candidate.id === item.id),
      );
      setCursorByKeyboard(fromKeyboard);
      const id = normalize(item.id);
      if (!multi) {
        onChange([id]);
        setOpen(false);
        setQuery("");
        return;
      }
      if (selectedSet.has(item.id)) {
        onChange(value.filter((v) => v !== item.id));
      } else {
        onChange([...value, id]);
      }
    },
    [multi, normalize, onChange, selectedSet, value, filtered],
  );

  const handleRemove = useCallback(
    (v: string) => onChange(value.filter((x) => x !== v)),
    [onChange, value],
  );

  const handleCreate = useCallback(() => {
    const label = normalize(query.trim());
    if (!label) return;
    if (onCreateItem) {
      // Exclusive: onCreateItem takes over persistence - the component
      // only reports the confirmed label, so the owner must store it.
      onCreateItem(label);
    } else if (!multi) {
      onChange([label]);
    } else {
      onChange([...value, label]);
    }
    // Closing on a single-mode pick is UI, not data - it holds even
    // when the owner handles persistence.
    if (!multi) setOpen(false);
    setQuery("");
  }, [query, normalize, onCreateItem, multi, onChange, value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursorByKeyboard(true);
      setFocusedIndex((prev) => Math.min(prev + 1, maxFocusIndex));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursorByKeyboard(true);
      setFocusedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < filtered.length) {
        handleToggle(filtered[focusedIndex], true);
      } else if (showCreate && focusedIndex === filtered.length) {
        handleCreate();
      } else if (query.trim()) {
        if (filtered.length > 0) handleToggle(filtered[0], true);
        else if (showCreate) handleCreate();
      }
    } else if (e.key === "Backspace" && !query && value.length > 0 && multi) {
      onChange(value.slice(0, -1));
    }
  };

  // ── Dropdown portal ────────────────────────────────────────────────────────

  const dropdown =
    open && PORTAL_ROOT
      ? createPortal(
          <>
            {/* A SIBLING of the popup root, not its parent: the existing
              click-outside handler dismisses anything outside `dropdownRef`,
              so the backdrop closes the sheet through the listener that is
              already there. Same frame as the popup, so the page never dims
              behind a card that has not been measured yet. */}
            {isSheet && style && (
              <div
                aria-hidden="true"
                data-slot="tagpicker-scrim"
                className={SHEET_SCRIM_CLASS}
                style={{ zIndex: style.zIndex }}
              />
            )}
            <div
              ref={dropdownRef}
              // On the sheet only `zIndex` survives from the anchor hook —
              // position and width belong to the sheet classes — while the
              // hook still gates first paint.
              style={
                isSheet
                  ? { zIndex: style?.zIndex, visibility: style ? undefined : "hidden" }
                  : style ?? { visibility: "hidden" }
              }
              data-slot="tagpicker-popup"
              className={classNames(
                isSheet ? rung.sheet?.wrapperClass : "fixed",
                !style && "invisible opacity-0",
              )}
              role={isSheet ? "dialog" : undefined}
              aria-modal={isSheet ? true : undefined}
              aria-label={isSheet ? t("kit.tagpicker.sheet") : undefined}
            >
            {/* The card is a Panel from the container family - the same move
                SmartInput's suggestion card makes - so a `glass` field gets a
                glass popup instead of the opaque white slab this used to be. */}
            <Panel
              variant={resolvedPanelVariant}
              raisedSurface={raisedSurface}
              tone={panelTone === "auto" ? PANEL_TONE_FOR_FIELD : panelTone}
              // The sheet's radius is top-only and belongs to the wrapper's
              // clip; a card rounded at the bottom against the screen edge
              // only shows a gap.
              corner={isSheet ? "none" : panelCorner}
              padding="none"
              scrollable={false}
            >
              {isSheet && (
                <div aria-hidden="true" className={SHEET_GRABBER_ROW_CLASS}>
                  <span className={SHEET_GRABBER_CLASS} />
                </div>
              )}
              {/* Search row */}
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
                  id={`${uid}-search`}
                  role="combobox"
                  aria-label={t("kit.tagpicker.searchTags")}
                  aria-expanded={open}
                  aria-controls={`${uid}-listbox`}
                  aria-activedescendant={
                    focusedIndex >= 0
                      ? showCreate && focusedIndex === filtered.length
                        ? `${uid}-option-create`
                        : `${uid}-option-${focusedIndex}`
                      : undefined
                  }
                  aria-autocomplete="list"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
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
                    aria-label={t("kit.tagpicker.clearSearch")}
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
              </div>

              {/* Option list — APG combobox-with-list: a native select cannot
                carry the create-row + rich option content rendered here. */}
              {/* The kit's own ScrollArea does the scrolling - the same
                overlay bars every other kit list gets, not the browser's
                native bar. */}
              <ScrollArea
                style={{ maxHeight: isSheet ? rung.sheet?.listMaxHeight : computedMaxHeight }}
                variant="hover"
                tabIndex={-1}
              >
                <ul
                  id={`${uid}-listbox`}
                  role="listbox"
                  aria-label={t("kit.tagpicker.options")}
                  aria-multiselectable={multi}
                >
                  {loading ? (
                    <li
                      className={classNames(
                        "flex items-center justify-center gap-2 px-4 py-5 text-sm",
                        popupText.muted,
                      )}
                    >
                      <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      {resolvedLoadingMessage}
                    </li>
                  ) : filtered.length === 0 && !showCreate ? (
                    <li
                      className={classNames(
                        "px-4 py-5 text-center text-sm",
                        popupText.muted,
                      )}
                    >
                      {items.length === 0
                        ? resolvedEmptyMessage
                        : t("kit.tagpicker.emptyFiltered")}
                    </li>
                  ) : (
                    filtered.map((item, index) => {
                      const isSelected = selectedSet.has(item.id);
                      const isFocused = index === focusedIndex;
                      const isNew = sessionAddedSet.has(item.id);
                      return (
                        // Keyboard lives on the combobox input (arrows + Enter
                        // drive aria-activedescendant); a native <option> cannot
                        // carry this content.
                        // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- APG combobox-with-list
                        <li
                          key={item.id}
                          id={`${uid}-option-${index}`}
                          role="option"
                          aria-selected={isSelected}
                          data-active={isFocused || undefined}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            if (!readOnly) handleToggle(item);
                          }}
                          className={classNames(
                            "flex cursor-pointer select-none items-center gap-3 px-4 py-2.5 transition-colors",
                            rung.rowClass,
                            isSelected
                              ? isNew
                                ? "bg-emerald-50 dark:bg-emerald-900/20"
                                : rowWash.selected.bg
                              : rowWash.hover,
                            // The highlight is where the KEYBOARD is, never a
                            // claim of selection - a checked row's tone wash
                            // gains an inset ring, an unchecked one the same
                            // whisper as hover. The tone wash for focused rows
                            // used to make unchecked rows look picked.
                            isFocused &&
                              cursorByKeyboard &&
                              (isSelected
                                ? "ring-1 ring-inset ring-neutral-400/40 dark:ring-white/25"
                                : rowWash.cursor),
                          )}
                        >
                          {/* Checkmark slot */}
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                            {isSelected && (
                              <svg
                                className={classNames(
                                  "h-3.5 w-3.5",
                                  isNew
                                    ? "text-emerald-500 dark:text-emerald-400"
                                    : rowWash.selected.icon,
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

                          {/* Icon */}
                          {item.icon && (
                            <span
                              className={classNames(
                                "shrink-0",
                                isSelected
                                  ? isNew
                                    ? "text-emerald-500 dark:text-emerald-400"
                                    : rowWash.selected.icon
                                  : "text-neutral-400 dark:text-neutral-500",
                              )}
                            >
                              {item.icon}
                            </span>
                          )}

                          {/* Label */}
                          <span
                            className={classNames(
                              "min-w-0 flex-1 truncate text-sm font-medium",
                              isSelected
                                ? isNew
                                  ? "text-emerald-700 dark:text-emerald-300"
                                  : rowWash.selected.text
                                : popupText.heading,
                            )}
                          >
                            {item.label}
                          </span>

                          {/* New badge */}
                          {isNew && (
                            <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                              {t("kit.tagpicker.newBadge")}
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
                      );
                    })
                  )}

                  {/* Create row */}
                  {showCreate && (
                    // Same APG justification as the options above; Enter on the
                    // combobox input activates it.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- APG combobox-with-list
                    <li
                      id={`${uid}-option-create`}
                      role="option"
                      aria-selected={false}
                      data-active={
                        focusedIndex === filtered.length || undefined
                      }
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={handleCreate}
                      className={classNames(
                        "flex cursor-pointer select-none items-center gap-2 border-t border-black/5 px-4 py-2.5 text-sm transition-colors dark:border-white/10",
                        rung.rowClass,
                        rowWash.hover,
                        focusedIndex === filtered.length &&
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
                      <span className={popupText.muted}>
                        {t("kit.tagpicker.create")}{" "}
                        <span
                          className={classNames(
                            "font-medium",
                            colorTokens.createRowLabel,
                          )}
                          title={query.trim()}
                        >
                          &ldquo;{query.trim()}&rdquo;
                        </span>
                      </span>
                    </li>
                  )}
                </ul>
              </ScrollArea>

              {/* The sheet's footer — multi only, and `Done` only. In single
                mode a tap already commits and closes, so a Done would be a
                lie; and there is no Clear here because TagPicker has no
                bulk-clear affordance on any rung — a rung is dressing, not a
                feature the desktop card never had. `Done` dismisses; it does
                not commit — the selection has been live since the first tap. */}
              {multi && isSheet && (
                <div
                  className={classNames(
                    "flex items-center justify-end border-t border-black/5 px-4 dark:border-white/10",
                  )}
                  style={{
                    // The home indicator must not eat the button.
                    paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom))",
                    paddingTop: "0.625rem",
                  }}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setOpen(false)}
                    className={classNames(
                      "inline-flex min-h-11 items-center px-2 text-sm font-semibold",
                      rowWash.selected.text,
                    )}
                  >
                    {t("kit.tagpicker.done")}
                  </button>
                </div>
              )}
            </Panel>
            </div>
          </>,
          PORTAL_ROOT,
        )
      : null;

  // ── Trigger ────────────────────────────────────────────────────────────────

  // The trigger container is deliberately a plain (non-interactive) div:
  // with values present the chips render inside it and each carries its own
  // remove <button> — an interactive container around those would be nested
  // interactive controls (axe: nested-interactive, invalid HTML). The
  // keyboard path is the chevron button below; the container click is a
  // mouse-only convenience on top of it.
  const trigger = (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- mouse-only convenience; keyboard path is the chevron button (aria-haspopup)
    <div
      ref={triggerRef}
      onClick={() => {
        if (!disabled && !readOnly && !loading) setOpen((prev) => !prev);
      }}
      className={classNames(
        // `group`, so the tone's `group-focus-within:` accent reaches the
        // chevron the way it reaches an Input's leading icon.
        "group relative flex w-full flex-wrap items-start gap-1.5 text-left transition",
        // The trigger is a div (role=button), so pointer cursor is explicit.
        !disabled && !loading && "cursor-pointer",
        // The rung lifts a stubby field to thumb height; `lg`/`xl` keep their
        // own, which already clear it.
        pickTriggerFloorClass(format, size) || getFieldMinHeightClass(size, 1),
        // Underline is laid out like Input's: the underline padding scale,
        // no horizontal inset, and no box ring around a borderless rule.
        isUnderline
          ? sizeToken.underlinePy
          : classNames(sizeToken.px, sizeToken.py),
        sizeToken.text,
        // The surface comes from the variant. It was a hardcoded
        // `bg-white dark:bg-neutral-900` with a `border-neutral-300`, so a
        // TagPicker could not be glass, ghost, underlined or gradient while
        // every sibling field could.
        hasStatus
          ? stripBorderColor(variantTokens.surface)
          : variantTokens.surface,
        !hasStatus && fieldTokens.focusBorder,
        !isUnderline && !hasStatus && fieldTokens.focusRing,
        hasStatus && FIELD_STATUS_CLASSES[validationStatus],
        open &&
          !hasStatus &&
          (isUnderline
            ? colorTokens.triggerOpenBorder
            : colorTokens.triggerOpen),
        // Opacity, not a neutral repaint: a `bg-neutral-50` here is a
        // same-specificity fight with the variant's own fill and turns a
        // glass or underline trigger into an opaque grey slab. This is the
        // same call `Input` made for `disabled`.
        disabled && "cursor-not-allowed opacity-50",
        loading && !disabled && "cursor-wait",
        readOnly && "cursor-default opacity-75",
        inRow && "h-full",
        className,
      )}
    >
      {loading ? (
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
              sizeToken.text,
              variantTokens.text,
              "opacity-60",
            )}
          >
            {resolvedLoadingMessage}
          </span>
        </span>
      ) : value.length > 0 ? (
        <span className="flex flex-1 flex-wrap items-center gap-1.5">
          {(multi && tagCap > 0 && !showAllTags
            ? value.slice(0, tagCap)
            : value
          ).map((v) => (
            <span key={v} className="inline-flex items-center">
              <Pill
                size={size === "xs" || size === "sm" ? "xs" : "sm"}
                tone={
                  sessionAddedSet.has(v)
                    ? "emerald"
                    : (itemColor ?? effectiveTone)
                }
                variant="soft"
              >
                {labelFor(v)}
              </Pill>
              {multi && !readOnly && (
                <button
                  type="button"
                  aria-label={t("kit.tagpicker.remove", {
                    label: labelFor(v),
                  })}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(v);
                  }}
                  className="-ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-300"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    className="h-2.5 w-2.5"
                  >
                    <path strokeLinecap="round" d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </span>
          ))}
          {multi && tagCap > 0 && value.length > tagCap && !showAllTags && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.stopPropagation();
                setShowAllTags(true);
              }}
              className="inline-flex"
              aria-label={t("kit.tagpicker.showMore", {
                count: value.length - tagCap,
              })}
            >
              <Pill size={size === "xs" || size === "sm" ? "xs" : "sm"} tone="neutral" variant="soft">
                +{value.length - tagCap}
              </Pill>
            </button>
          )}
          {multi && tagCap > 0 && showAllTags && value.length > tagCap && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.stopPropagation();
                setShowAllTags(false);
              }}
              className="text-xs text-neutral-400 underline-offset-2 hover:underline dark:text-neutral-500"
              aria-label={t("kit.tagpicker.showLess")}
            >
              {t("kit.tagpicker.showLess")}
            </button>
          )}
        </span>
      ) : (
        <span
          className={classNames(
            "flex-1 truncate",
            sizeToken.text,
            variantTokens.icon,
          )}
        >
          {resolvedPlaceholder}
        </span>
      )}

      {/* Chevron — the interactive opener (aria listbox control). */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${uid}-listbox` : undefined}
        aria-label={t("kit.tagpicker.toggle")}
        aria-disabled={disabled || loading || undefined}
        aria-invalid={validationStatus === "error" ? true : undefined}
        aria-busy={loading || undefined}
        onClick={(event) => {
          event.stopPropagation();
          if (!disabled && !readOnly && !loading) setOpen((prev) => !prev);
        }}
        onKeyDown={(event) => {
          if (disabled || readOnly || loading) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={classNames(
          "ml-auto flex shrink-0 items-center justify-center rounded transition-colors",
          size === "xs" || size === "sm" ? "h-4 w-4" : "h-5 w-5",
          "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-current",
          disabled && "cursor-not-allowed",
          loading && !disabled && "cursor-wait",
          readOnly && "cursor-default",
        )}
      >
        <svg
          className={classNames(
            "h-4 w-4 transition-transform",
            variantTokens.icon,
            !hasStatus && fieldTokens.icon,
            open && "rotate-180",
          )}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );

  // The gradient variant is the same trigger with a coloured glow behind it,
  // matching Input, SearchBar and Picker. `glow.pad` keeps the halo inside the
  // component's own box, so a clipping ancestor cannot shear it off.
  return (
    <>
      {variant === "gradient" ? (
        <span
          className={classNames(
            "relative flex w-full overflow-hidden rounded-[28px]",
            glow.pad,
            inRow && "h-full",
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
      )}

      {dropdown}
    </>
  );
};

TagPicker.displayName = "TagPicker";

export { TagPicker };
export default TagPicker;
