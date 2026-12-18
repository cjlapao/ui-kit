import type { DropdownWidth } from "../../../common/utils/dropdownWidth";
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import IconButton from "./IconButton";
import CustomIcon from "./CustomIcon";
import Spinner from "./Spinner";
import { VariableMenu, filterGroupVariables } from "./VariableMenu";
import { SmartVariableBadge } from "./SmartVariableParts";
import { useFieldRow } from "../contexts/FieldRowContext";
import { useMenuPopupZIndex } from "../contexts/MenuPopupContext";
import { useAnchoredPopupPosition } from "../hooks/useAnchoredPopupPosition";
import { useSheetScrollLock } from "../hooks/useSheetScrollLock";
import { useKitT } from "../i18n";
import {
  DEFAULT_GLOW_INTENSITY,
  FIELD_STATUS_CLASSES,
  type GlowIntensity,
  type InputVariant,
  TRUE_COLORS,
  type TrueColor,
  VALIDATION_STATUSES,
  type ValidationStatus,
  SURFACE_VARIANT_FOR_FIELD,
  type SurfaceCorner,
  type SurfaceTone,
  type SurfaceVariant,
  type ControlSize,
  COMPONENT_FORMATS,
  type ComponentFormat,
  type OptionRowTone,
  getFieldMinHeightClass,
  getFieldSizeTokens,
  getFieldToneTokens,
  getGlowTokens,
  getInputVariantTokens,
  resolveGlowGradient,
  stripBorderColor,
} from "../theme";
import {
  pickPickerRung,
  pickTriggerFloorClass,
  pickerSheetListMaxHeightPx,
} from "./pickerFormat";
import { SHEET_SCRIM_CLASS } from "./thumbRung";
import {
  findDefinition,
  parseSmartVariable,
} from "../utils/smartVariables";
import type {
  SmartVariable,
  SmartVariableGroup,
  SmartVariableResolver,
} from "../types/Variables";

export type VariablePickerValidationStatus = ValidationStatus;
export { VALIDATION_STATUSES as VARIABLE_PICKER_VALIDATION_STATUSES };

/**
 * The open-state accent, generated from `TRUE_COLORS` — the same map shape
 * `Picker`/`TagPicker` carry, for the same reason (hand-written tone maps
 * drifted, and Tailwind only emits what it can see). Shapes are declared in
 * `scripts/generate-safelist.mjs`.
 */
const toneTokens: Record<
  TrueColor,
  { triggerOpen: string; triggerOpenBorder: string }
> = Object.fromEntries(
  TRUE_COLORS.map((c) => [
    c,
    {
      // Open reads exactly like focus: the tone's -400 border with an
      // *inset* ring, never an outset ring an `overflow` ancestor can clip.
      triggerOpen: `border-${c}-400 ring-2 ring-inset ring-${c}-400/60 dark:border-${c}-400`,
      triggerOpenBorder: `border-${c}-400 dark:border-${c}-400`,
    },
  ]),
) as Record<
  TrueColor,
  { triggerOpen: string; triggerOpenBorder: string }
>;

export interface VariablePickerProps {
  /** Dropdown width relative to the field (e.g. "120%" is 20% wider). @default "100%" */
  dropdownWidth?: DropdownWidth;
  /**
   * The whole truth of the field: literal text, **or** one full variable
   * token (`{{ var::source::name }}` / `env::`). When the trimmed value
   * *fully* parses as a token it is a ref — rendered as a chip with its
   * resolved value; anything else is a literal, rendered as plain text.
   * A token *inside* a longer string stays literal text: prose-with-tokens
   * is `SmartInput`'s job, not this field's.
   */
  value?: string;
  /**
   * Commit-based — Enter, Tab, blur/outside-click, picking a row and `✕`
   * call it; typing does not. The text mid-edit is the field's own business,
   * exactly like `TagPicker`'s.
   */
  onChange?: (value: string) => void;
  /** Called on a value change with a variable token's delimiters removed; literals pass through unchanged. */
  onPlainValueChange?: (value: string) => void;
  /** Fires additionally whenever a commit's text parsed as a ref. */
  onSelectVariable?: (variable: SmartVariable) => void;
  /** The groups the menu offers, one tab each. */
  groups: SmartVariableGroup[];
  /** Shows each variable's resolved value — in the rows and after the chip. */
  resolve?: SmartVariableResolver;
  /**
   * The card is still fetching groups: a spinner row replaces the list and
   * the caret dims. The **field stays editable** — unlike `Picker`'s
   * disabled trigger, this box holds the value, it is not just a button.
   * @default false
   */
  loading?: boolean;
  /**
   * @default t("kit.variablepicker.placeholder") ("Enter a value or pick a
   * variable…")
   */
  placeholder?: string;
  /** Header text of the attached card. @default t("kit.variablepicker.title") */
  title?: string;

  // ── Field family ──────────────────────────────────────────────────────────
  /** Accent colour. @default "blue" */
  tone?: TrueColor;
  /** @deprecated Use `tone`. */
  color?: TrueColor;
  /**
   * The hue the field's *fill* wears, when it should disagree with `tone`.
   * Same semantics as `Picker.inputFillTone`: the card's surface is
   * `panelTone`'s and `panelVariant`'s; the rows answer `optionHoverTone`.
   * @default "none" — whatever the variant paints today
   */
  inputFillTone?: TrueColor;
  /** Visual surface style, from the shared field system. @default "flat" */
  variant?: InputVariant;
  /** The field's own radius on the shared corner scale. @default "auto" */
  corner?: SurfaceCorner;
  /** The shared control scale, `xs` through `xl`. @default "md" */
  size?: ControlSize;
  /** @default "none" */
  validationStatus?: VariablePickerValidationStatus;
  /** Start colour of the gradient glow. Defaults to the tone's 600 shade. */
  gradientFrom?: string;
  /** End colour of the gradient glow. Defaults to the tone's 400 shade. */
  gradientTo?: string;
  /** How prominent the gradient glow is. @default `"subtle"`. */
  glowIntensity?: GlowIntensity;
  /** Disables the whole control — typing, caret and menu alike. */
  disabled?: boolean;
  /** @default true */
  fullWidth?: boolean;
  /** Icon at the field's leading edge, like `Picker`'s. */
  leadingIcon?: string | React.ReactElement;
  className?: string;

  // ── Attached card ─────────────────────────────────────────────────────────
  /**
   * The dropdown card's surface. `"auto"` follows the field's own variant
   * through `SURFACE_VARIANT_FOR_FIELD` — a glass field gets a glass card.
   * @default "auto"
   */
  panelVariant?: "auto" | SurfaceVariant;
  /** @default "auto" */
  panelTone?: "auto" | SurfaceTone;
  /** @default "auto" */
  panelCorner?: SurfaceCorner;
  /** Forwarded to the card's Panel. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /**
   * The hue the variable rows wear under the pointer (and under the keyboard
   * cursor). Unset keeps the neutral list wash — see `VariableMenu`.
   * @default undefined
   */
  optionHoverTone?: OptionRowTone;

  /**
   * The view the control draws. `desktop` is today's field with the 26rem
   * variable card docked under it; `tablet` is the same card dressed tighter;
   * `mobile` gives the field a thumb-height floor, sets its text to 16px so
   * iOS does not zoom the viewport on focus, and opens the card as a
   * **bottom sheet** — full-bleed, thumb-tall rows, the card title as the
   * sheet header and the source tabs as the segmented row under it. Nothing
   * is dropped on that rung; what it ignores is geometry only — the 26rem
   * width, the `calc(100vw-2rem)` cap and `panelCorner`.
   * @default "desktop"
   */
  format?: VariablePickerFormat;
}

/**
 * A value-or-variable field: type anything, or open the complex variable
 * card and pick a ref — both are valid, in the same box.
 *
 * The two states read apart on purpose: a picked variable renders as a token
 * chip with its resolved value after it (secrets masked `••••••`, unknown
 * tokens flagged `!` but never blocked); typed text renders as plain field
 * text. Typed text that *is* a full token parses as a ref too — the token
 * shape can never be a literal.
 *
 * One query, one box: typing in the field filters the card's rows live
 * (true combobox), so the card hangs under the field without its own
 * SearchBar. The caret opens the card **unfiltered** — browsing from a
 * committed value never dead-ends. Commits (Enter, blur, pick, `✕`) call
 * `onChange`; the text mid-edit belongs only to the field.
 *
 * The card itself is `VariableMenu` — the same complex card `SmartInput` and
 * `MarkdownEditor` dock beside their carets, with their own SearchBar.
 */
/**
 * The views `VariablePicker` draws — `COMPONENT_FORMATS` itself, not a private
 * list, so a layout component hands its rung straight down.
 */
export const VARIABLE_PICKER_FORMATS = COMPONENT_FORMATS;
export type VariablePickerFormat = ComponentFormat;

export const VariablePicker: React.FC<VariablePickerProps> = ({
  dropdownWidth = "100%",
  value,
  onChange,
  onPlainValueChange,
  onSelectVariable,
  groups,
  resolve,
  loading = false,
  placeholder,
  title,
  tone,
  color,
  inputFillTone,
  variant = "flat",
  corner = "auto",
  size = "md",
  validationStatus = "none",
  gradientFrom,
  gradientTo,
  glowIntensity = DEFAULT_GLOW_INTENSITY,
  disabled = false,
  fullWidth = true,
  leadingIcon,
  className,
  panelVariant = "auto",
  panelTone = "auto",
  panelCorner = "auto",
  raisedSurface = false,
  optionHoverTone,
  format = "desktop",
}) => {
  const t = useKitT();
  const effectiveTone = tone ?? color ?? "blue";
  const colorTokens = toneTokens[effectiveTone] ?? toneTokens.blue;

  // ── Field system (shared with Input, Select, SearchBar, Picker) ──────────
  const sizeToken = getFieldSizeTokens(size);
  const { inRow } = useFieldRow();
  const menuPopupZ = useMenuPopupZIndex();
  const fieldTokens = getFieldToneTokens(effectiveTone);
  const variantTokens = getInputVariantTokens(variant, effectiveTone, corner, {
    explicitTone: tone ?? color,
    fillTone: inputFillTone,
  });
  const hasStatus = validationStatus !== "none";
  const resolvedPanelVariant =
    panelVariant === "auto" ? SURFACE_VARIANT_FOR_FIELD[variant] : panelVariant;
  const isUnderline = variant === "underline";
  const triggerGap = size === "xs" || size === "sm" ? "gap-1.5" : "gap-2";
  const glow = getGlowTokens(glowIntensity);
  const [glowFrom, glowTo] = resolveGlowGradient(
    effectiveTone,
    gradientFrom,
    gradientTo,
  );

  // ── Field state ───────────────────────────────────────────────────────────
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = "vp-list";
  const optionId = (index: number) => `${listId}-option-${index}`;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);

  // The format ladder (see VARIABLE_PICKER_FORMATS). Every rung moves a
  // default; an explicit prop still wins.
  const rung = pickPickerRung(format);
  const isSheet = !!rung.sheet;
  // A swipe that begins on the scrim must not scroll the page under the sheet.
  useSheetScrollLock(open && isSheet);
  // The in-progress filter. The field's text owns it while typing; the caret
  // opens unfiltered (browsing is not a search for what is already written).
  const [query, setQuery] = useState("");
  // The keyboard cursor — armed only by the arrows, never by the mouse: the
  // wash is the keyboard's marker, not a record of where the pointer last
  // was (Picker's doctrine, enforced by construction here).
  const [activeIndex, setActiveIndex] = useState(-1);
  const [activeSource, setActiveSource] = useState<string | undefined>(
    undefined,
  );

  // ── Value semantics (the D contract) ──────────────────────────────────────
  // Controlled when the caller passes `value`; otherwise the field keeps its
  // own truth — a row press shows the chip at once, like a Picker that holds
  // its selection. `onChange` fires either way.
  const [internalValue, setInternalValue] = useState(value ?? "");
  const controlled = value !== undefined;
  const committed = value ?? internalValue;
  const refVariable = useMemo(() => {
    const trimmed = committed.trim();
    if (!trimmed) return null;
    // Full-token match only. `parseSmartVariable` anchors outright — unlike
    // `SMART_VAR_REGEX`, which is global and finds tokens *inside* text —
    // so text that merely *contains* a token stays a literal.
    return parseSmartVariable(trimmed);
  }, [committed]);

  const refDefinition = useMemo(
    () => (refVariable ? findDefinition(groups, refVariable) : undefined),
    [refVariable, groups],
  );
  const refResolution = useMemo(
    () => (refVariable ? resolve?.(refVariable) : undefined),
    [refVariable, resolve],
  );
  // "No such variable" needs groups to judge — with none, only `resolve`
  // can say, and it did not (SmartVariableBadge draws the same line).
  const refUnknown =
    refVariable != null && groups.length > 0 && refDefinition == null;
  const refSecret = Boolean(refVariable?.secret || refDefinition?.definition.secret);

  const chipResolvedText = (() => {
    if (refSecret) return "••••••";
    if (refUnknown) return t("kit.smartinput.notFound");
    if (refResolution?.state === "missing")
      return t("kit.smartinput.emptyValue");
    // A runtime-only variable shows nothing until it has a value — the chip
    // alone says it is a token; there is nothing honest to print after it.
    if (refResolution?.state === "runtime" && !refResolution.value) return "";
    return refResolution?.value || "";
  })();

  // ── Menu rows, counted the same way the card paints them ──────────────────
  // The card's tab is the host's, pinned to a definite id so host and card
  // always agree on which rows are on screen (`VariableMenu`'s controlled
  // `activeSource`; the card's own fallback chain, reproduced exactly).
  const cardTab = activeSource ?? groups[0]?.id;
  const activeGroup = useMemo(
    () =>
      groups.find((g) => g.id === cardTab) ?? groups[0],
    [groups, cardTab],
  );
  const visibleRows = useMemo(
    () => filterGroupVariables(activeGroup, query),
    [activeGroup, query],
  );

  // ── Commit machinery ──────────────────────────────────────────────────────
  const commitRef = (variable: SmartVariable) => {
    if (!controlled) setInternalValue(variable.fullToken);
    onChange?.(variable.fullToken);
    onPlainValueChange?.(`${variable.type}::${variable.source}::${variable.name}`);
    onSelectVariable?.(variable);
    setOpen(false);
    setEditing(false);
    setQuery("");
    setActiveIndex(-1);
  };

  const commitText = (text: string) => {
    const trimmed = text.trim();
    if (trimmed !== committed) {
      if (!controlled) setInternalValue(trimmed);
      onChange?.(trimmed);
      const parsed = parseSmartVariable(trimmed);
      onPlainValueChange?.(parsed ? `${parsed.type}::${parsed.source}::${parsed.name}` : trimmed);
    }
    setOpen(false);
    setEditing(false);
    setQuery("");
    setActiveIndex(-1);
    // The typed token-shape commits as a ref too — say so, once.
    if (trimmed) {
      const parsed = parseSmartVariable(trimmed);
      if (parsed) onSelectVariable?.(parsed);
    }
  };

  // ── Open/close ────────────────────────────────────────────────────────────
  const openBrowse = () => {
    // The caret path: unfiltered and cursor unlit. A mouse-opened list that
    // lights a row reads as keyboard-armed (and as picked); the wash is the
    // arrows' marker, so the first ArrowDown is what lights row zero.
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
  };

  const openFiltering = (nextDraft: string) => {
    setDraft(nextDraft);
    setQuery(nextDraft);
    const rows = filterGroupVariables(activeGroup, nextDraft);
    setActiveIndex(rows.length > 0 ? 0 : -1);
    setOpen(true);
    setEditing(true);
  };

  const closeAll = () => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  };

  // ── Positioning (shared hook, portal) ─────────────────────────────────────
  const { style, maxHeight } = useAnchoredPopupPosition({
    open,
    anchorRef: wrapRef,
    popupRef: menuRef,
    dropdownWidth,
    maxHeight: 320,
    zIndexLadder: "stack",
    zIndexFloor: menuPopupZ ?? 0,
  });

  // Keep the cursor's row in view while arrowing.
  useEffect(() => {
    if (activeIndex < 0) return;
    // (scrollIntoView is absent in jsdom — optional call keeps tests happy.)
    menuRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex]);

  // ── Keyboard ──────────────────────────────────────────────────────────────
  const onBoxKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      if (open) {
        // Revert, don't commit: Escape means "not that" — the text goes back
        // to the last committed value, like Picker's query discard.
        closeAll();
        setEditing(false);
      } else if (editing) {
        setEditing(false);
      } else {
        inputRef.current?.blur();
      }
      return;
    }
    if (e.key === "Tab") {
      if (editing) commitText(draft);
      else closeAll();
      return;
    }
    if (e.key === "Enter") {
      if (open && activeIndex >= 0 && visibleRows[activeIndex]) {
        e.preventDefault();
        commitRef(visibleRows[activeIndex]);
      } else if (editing) {
        e.preventDefault();
        commitText(draft);
      } else if (!open) {
        e.preventDefault();
        openBrowse();
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        openBrowse();
        if (visibleRows.length > 0) {
          setActiveIndex(e.key === "ArrowDown" ? 0 : visibleRows.length - 1);
        }
        return;
      }
      if (visibleRows.length === 0) return;
      setActiveIndex((prev) => {
        const next =
          e.key === "ArrowDown"
            ? Math.min(visibleRows.length - 1, prev + 1)
            : Math.max(0, prev - 1);
        return next;
      });
      return;
    }
  };

  // ── Dismissal ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open && !editing) return;
    const handlePointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        wrapRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      )
        return;
      // Outside click commits like a blur (TagPicker), Escape reverts.
      if (editing) commitText(draft);
      else closeAll();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      // Escape closes and reverts — the draft returns to the committed text.
      closeAll();
      setEditing(false);
      if (document.activeElement === inputRef.current) inputRef.current?.blur();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
    // commitText/closeAll close over current state by construction.
  }, [open, editing, draft, committed]);

  // ── Field surface (the field system, painted like Picker's trigger) ───────
  const isEmpty = committed.length === 0 && !editing;
  const resolvedPlaceholder =
    placeholder ?? t("kit.variablepicker.placeholder");

  const box = (
    <div
      ref={wrapRef}
      className={classNames(
        // `group`, so the tone's `group-focus-within:` icon accent reaches
        // the trailing icons the way it reaches an Input's leading icon.
        "group relative flex w-full items-center text-left transition",
        inRow && "h-full",
        // The rung lifts a stubby field to thumb height; `lg`/`xl` already
        // clear it and keep their own scale.
        pickTriggerFloorClass(format, size) || getFieldMinHeightClass(size, 1),
        triggerGap,
        isUnderline
          ? sizeToken.underlinePy
          : classNames(sizeToken.px, sizeToken.py),
        sizeToken.text,
        // Status wins the border; open reads like focus — border + inset ring.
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
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      {leadingIcon && (
        <span
          aria-hidden="true"
          className={classNames(
            "shrink-0 transition-colors",
            variantTokens.icon,
            fieldTokens.icon,
          )}
        >
          {typeof leadingIcon === "string" ? (
            <CustomIcon icon={leadingIcon} size={sizeToken.icon} />
          ) : (
            leadingIcon
          )}
        </span>
      )}

      {editing ? (
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          aria-invalid={validationStatus === "error" ? true : undefined}
          aria-busy={loading || undefined}
          placeholder={resolvedPlaceholder}
          value={draft}
          // One keystroke is a replacement (the draft entered select-all) and
          // a filter at once — the single query the card reads.
          onChange={(e) => openFiltering(e.target.value)}
          onKeyDown={onBoxKeyDown}
          // The caret is where browsing lives; a committed ref is select-all
          // the moment the box takes the caret, so typing replaces it.
          onFocus={() => {
            if (disabled) return;
            setEditing(true);
            setDraft(committed);
            requestAnimationFrame(() => inputRef.current?.select());
          }}
          className={classNames(
            "min-w-0 flex-1 bg-transparent border-0 outline-none p-0",
            variantTokens.text,
            "placeholder:text-neutral-400 dark:placeholder:text-neutral-500",
          )}
        />
      ) : (
        <button
          type="button"
          disabled={disabled}
          // Pressing the display enters edit with the caret in the text —
          // the display *is* the text area, so it takes focus here. A
          // committed ref is the exception: one value is the contract
          // (prose-with-tokens is `SmartInput`'s job), so a chip is read
          // only — change it with the ✕ or replace it from the caret, and
          // never append a second token to it.
          onKeyDown={onBoxKeyDown}
          onClick={() => {
            if (refVariable) return;
            setEditing(true);
            setDraft(committed);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className={classNames(
            "flex min-w-0 flex-1 items-center gap-2 border-0 bg-transparent p-0 text-left outline-none",
            isEmpty && !loading && "cursor-text",
          )}
        >
          {loading && isEmpty ? (
            <span
              className={classNames(
                "flex min-w-0 flex-1 items-center gap-2",
                variantTokens.icon,
              )}
            >
              <Spinner
                size={sizeToken.icon}
                color={effectiveTone}
                thickness="thin"
                aria-hidden="true"
              />
              <span className="truncate opacity-60">
                {t("kit.variablepicker.loading")}
              </span>
            </span>
          ) : refVariable ? (
            <>
              <SmartVariableBadge
                variable={refVariable}
                groups={groups}
                resolve={resolve}
                mode="token"
                flagMissing
              />
              {chipResolvedText && (
                <span
                  className={classNames(
                    "truncate font-mono text-[10px]",
                    refUnknown || refResolution?.state === "missing"
                      ? "text-rose-500"
                      : variantTokens.icon,
                  )}
                >
                  = {chipResolvedText}
                </span>
              )}
            </>
          ) : (
            <span
              className={classNames(
                "min-w-0 flex-1 truncate",
                variantTokens.text,
                isEmpty && "opacity-60",
              )}
            >
              {committed || resolvedPlaceholder}
            </span>
          )}
        </button>
      )}

      {/* Trailing controls: clear, then the caret. Both keep focus off the
          document machine so neither commits prematurely on press. */}
      {!disabled && (editing || committed.length > 0) && (
        <IconButton
          icon="Close"
          size="xs"
          // Pinned to the text line: the button only exists while editing or
          // a value stands, and its default control box is taller than the
          // line — the field would jump taller the moment it appears.
          customSizeClass={size === "xs" || size === "sm" ? "h-4 w-4" : "h-5 w-5"}
          variant="ghost"
          color="neutral"
          srLabel={t("kit.variablepicker.clear")}
          tooltip={t("kit.variablepicker.clear")}
          onKeyDown={onBoxKeyDown}
          // stopPropagation keeps the display button from re-entering edit.
          onClick={(e) => {
            e.stopPropagation();
            commitText("");
          }}
        />
      )}
      {/* The caret is the browse door: it opens unfiltered and never touches
          the value. A raw chevron svg, not a registry glyph — `Picker` and
          `Select` paint theirs the same way, and while the box is not in
          edit mode it owns the combobox's open state. */}
      <button
        type="button"
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={
          !editing && open && activeIndex >= 0
            ? optionId(activeIndex)
            : undefined
        }
        aria-label={t("kit.variablepicker.browse")}
        // Keep focus where it is — pressing the caret must not commit the
        // draft through a blur.
        onMouseDown={(e) => e.preventDefault()}
        // While the box is not in edit mode the caret holds focus, so the
        // field's keyboard lives here too — arrows arm the browse cursor.
        onKeyDown={onBoxKeyDown}
        onClick={(e) => {
          e.stopPropagation();
          if (open) closeAll();
          else openBrowse();
        }}
        className={classNames(
          "shrink-0 cursor-pointer rounded p-0.5 outline-none transition disabled:cursor-not-allowed disabled:opacity-50",
          !disabled && !loading && "hover:bg-black/5 dark:hover:bg-white/10",
        )}
      >
        <svg
          aria-hidden="true"
          className={classNames(
            size === "xs" || size === "sm" ? "h-3 w-3" : "h-4 w-4",
            "block transition-transform",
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
        </svg>
      </button>
    </div>
  );

  const glowEnabled = variant === "gradient";
  const framed = glowEnabled ? (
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
      {box}
    </span>
  ) : (
    box
  );

  const dropdown =
    open && typeof document !== "undefined"
      ? createPortal(
          <>
            {/* A SIBLING of the popup root, not its parent: the existing
              document `pointerdown` handler dismisses anything outside
              `menuRef`, so the backdrop closes the sheet through the listener
              that is already there — and it commits, because tapping away from
              a sheet means what clicking away from a dropdown means. */}
            {isSheet && style && (
              <div
                aria-hidden="true"
                data-slot="variablepicker-scrim"
                className={SHEET_SCRIM_CLASS}
                style={{ zIndex: style.zIndex }}
              />
            )}
            <div
              ref={menuRef}
              // The sheet reads only `zIndex` from the anchor hook; position,
              // width and the 26rem card belong to the rung.
              style={
                isSheet
                  ? { zIndex: style?.zIndex, visibility: style ? undefined : "hidden" }
                  : style ?? { visibility: "hidden" }
              }
              data-slot="variablepicker-popup"
              // The card paints its own surface; the wrapper only positions it.
              className={classNames(
                "flex",
                isSheet ? rung.sheet?.wrapperClass : "w-[26rem]",
                !isSheet && "max-w-[calc(100vw-2rem)]",
              )}
              role={isSheet ? "dialog" : undefined}
              aria-modal={isSheet ? true : undefined}
              aria-label={isSheet ? t("kit.variablepicker.sheet") : undefined}
            >
            <VariableMenu
              className="!w-full !max-w-full"
              groups={groups}
              query={query}
              // The field owns the query; the card never shows a SearchBar,
              // so its query setter is not wired.
              onQueryChange={setQuery}
              searchBar={false}
              resolve={resolve}
              tone={effectiveTone}
              optionHoverTone={optionHoverTone}
              variant={resolvedPanelVariant}
              panelTone={panelTone}
              corner={panelCorner}
              raisedSurface={raisedSurface}
              title={title}
              loading={loading}
              activeSource={cardTab}
              onActiveSourceChange={setActiveSource}
              activeIndex={activeIndex}
              getOptionId={optionId}
              listId={listId}
              // The card's 16rem list cap, tightened when the popup opens
              // near the bottom edge — the rows scroll, the card never clips.
              listMaxHeight={
                isSheet
                  ? pickerSheetListMaxHeightPx()
                  : maxHeight
                    ? Math.min(maxHeight, 256)
                    : undefined
              }
              // The card knows how to be a sheet; only this rung asks it to.
              sheet={isSheet}
              onSelect={commitRef}
              onClose={closeAll}
            />
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <div className={classNames(fullWidth ? "w-full" : "w-fit", inRow && "h-full")}>
      {framed}
      {dropdown}
    </div>
  );
};

VariablePicker.displayName = "VariablePicker";

export default VariablePicker;
