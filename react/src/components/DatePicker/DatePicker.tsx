import type { SurfaceTone } from "../../theme/Theme";
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import { useIconRenderer } from "../../contexts/IconContext";
import { useFieldRow } from "../../contexts/FieldRowContext";
import {
  DEFAULT_GLOW_INTENSITY,
  FIELD_STATUS_CLASSES,
  getFieldSizeTokens,
  getFieldToneTokens,
  getGlowTokens,
  getInputVariantTokens,
  resolveGlowGradient,
  stripBorderColor,
  stripTextColor,
  type TrueColor,
  PANEL_TONE_FOR_FIELD,
  type SurfaceVariant,
  SURFACE_VARIANT_FOR_FIELD,
} from "../../theme";
import CalendarPanel, { type CalendarView } from "./CalendarPanel";
import { useKitEngine } from "../../i18n";
import { useOverlayPosition } from "./useOverlayPosition";
import type { DatePickerProps } from "./types";
import { SHEET_SCRIM_CLASS, SHEET_WRAPPER_CLASS } from "../thumbRung";
import { useSheetScrollLock } from "../../hooks/useSheetScrollLock";
import {
  isDateTokenFormat,
  pickDatePickerRung,
  pickLadderFormat,
} from "./datePickerFormat";
import {
  DEFAULT_DATE_FORMAT,
  addMonthsToDate,
  addYearsToDate,
  buildMonthGrid,
  formatValue,
  getViewDate,
  isBeforeDay,
  isDateSelectable,
  isValueEmpty,
  normalizeDate,
  parseValueText,
  type DateConstraints,
  type DatePickerValue,
} from "../../../../common/utils/dates";

/** PrimeVue closes ~150 ms after a pick so the selection crossfade lands first. */
const CLOSE_DELAY_MS = 150;
const OVERLAY_ENTER_ANIMATION = "date-picker-overlay-enter";
const OVERLAY_LEAVE_ANIMATION = "date-picker-overlay-leave";

type OverlayPhase = "closed" | "entering" | "open" | "leaving";

/**
 * The date field with a calendar overlay (or an inline calendar).
 *
 * The input box is the exact `Input` field system — `InputVariant` surface,
 * `ControlSize` padding, `TrueColor` focus tokens, shared validation surfaces —
 * and the calendar panel is a real `Panel`, so the surface family (glass,
 * liquid-glass, tone, corner) rides in for free. Selection behaviour follows
 * PrimeVue 4.5.5; the deliberate deviations are listed in the design spec.
 */
const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  function DatePicker(
    {
      selectionMode = "single",
      value: valueProp,
      defaultValue,
      onChange,
      dateFormat,
      format,
      minDate,
      maxDate,
      disabledDays,
      disabledDates,
      weekStartsOn = 1,
      showOtherMonths = true,
      selectOtherMonths = false,
      showClear = false,
      showButtonBar = false,
      inline = false,
      showOnFocus = true,
      appendTo = "body",
      hideOnSelect = true,
      hideOnRangeSelection = false,
      size = "md",
      tone,
      color,
      variant = "flat",
      inputFillTone,
      glowIntensity = DEFAULT_GLOW_INTENSITY,
      gradientFrom,
      gradientTo,
      validationStatus = "none",
      leadingIcon,
      className,
      inputClassName,
      unstyled = false,
      readonly = false,
      disabled = false,
      panelVariant = "auto",
      panelTone = "auto",
      panelCorner = "auto",
      panelClassName,
      raisedSurface = false,
      onShow,
      onHide,
      onInvalidInputChange,
      ariaLabel,
      panelAriaLabel,
      todayButtonLabel,
      clearButtonLabel,
      onFocus,
      onBlur,
      onKeyDown: restOnKeyDown,
      placeholder,
      ...rest
    },
    ref,
  ) {
    const i18n = useKitEngine();
    const renderIcon = useIconRenderer();

    // `format` is the kit's shared view prop — the ladder — and it still accepts
    // the date-fns token string it used to be the only spelling of, so the
    // component has to read which of the two it is being handed. A rung name is
    // never a legal token (date-fns throws on an unrecognised word), so the two
    // readings cannot disagree, and the canonical `dateFormat` always wins the
    // token: a half-migrated caller passing both gets the date they asked for on
    // the ladder's terms.
    const ladderFormat = pickLadderFormat(format);
    const dateToken =
      dateFormat ??
      (isDateTokenFormat(format) ? format : undefined) ??
      DEFAULT_DATE_FORMAT;
    // The format ladder (see DATEPICKER_FORMATS in ./types). Resolved once here
    // and handed down, so the field and the calendar cannot drift onto different
    // rungs; every desktop entry is `undefined`, which is how the desktop render
    // stays today's render.
    const rung = pickDatePickerRung(ladderFormat);
    // The mobile rung's one structural change. A card anchored under a field
    // near the bottom of a phone has nowhere to open into, so the calendar lives
    // at the bottom of the viewport instead: full width, its own scrim, and the
    // page behind it held still. `inline` keeps its own surface and
    // `appendTo="self"` stays in flow — both render exactly as they do today.
    const isSheet = rung.isMobile && !inline && appendTo === "body";

    // ── Value (controlled / uncontrolled) ───────────────────────────────────

    const isControlled = valueProp !== undefined;
    const initialValue: DatePickerValue = valueProp ?? defaultValue ?? null;
    const [internalValue, setInternalValue] =
      useState<DatePickerValue>(initialValue);
    const currentValue = isControlled
      ? (valueProp as DatePickerValue)
      : internalValue;

    const constraints: DateConstraints = useMemo(
      () => ({
        minDate: normalizeDate(minDate),
        maxDate: normalizeDate(maxDate),
        disabledDays,
        disabledDates,
      }),
      [minDate, maxDate, disabledDays, disabledDates],
    );

    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const commit = useCallback(
      (next: DatePickerValue) => {
        if (!isControlled) setInternalValue(next);
        onChangeRef.current?.(next);
      },
      [isControlled],
    );

    /**
     * Mirror a calendar-driven commit into the input text. The value-sync
     * effect skips a focused input (the user's keystrokes win there), but a
     * pick/Today/clear should repaint the text even then — PrimeVue does the
     * same via its `inputFieldValue` watcher.
     */
    const syncText = useCallback(
      (next: DatePickerValue) => {
        setText(formatValue(next, dateToken));
        setTextInvalid(false);
      },
      [dateToken],
    );

    // ── Calendar view ───────────────────────────────────────────────────────

    const [viewDate, setViewDate] = useState<Date>(() =>
      getViewDate(initialValue, constraints),
    );
    const viewMonth = viewDate.getMonth();
    const viewYear = viewDate.getFullYear();
    const [currentView, setCurrentView] = useState<CalendarView>("date");
    const [today, setToday] = useState<Date>(() => new Date());

    const cells = useMemo(
      () =>
        buildMonthGrid(viewYear, viewMonth, {
          weekStartsOn,
          constraints,
          today,
          selectOtherMonths,
        }),
      [
        viewYear,
        viewMonth,
        weekStartsOn,
        constraints,
        today,
        selectOtherMonths,
      ],
    );

    // An externally changed value (controlled update, Today button in another
    // place, …) re-anchors the visible month — PrimeVue's rawValue watcher.
    const phaseRef = useRef<OverlayPhase>("closed");
    useEffect(() => {
      if (phaseRef.current === "closed") {
        setViewDate(getViewDate(currentValue, constraints));
      }
    }, [currentValue, constraints]);

    // ── Input text ──────────────────────────────────────────────────────────

    const [text, setText] = useState(() => formatValue(initialValue, dateToken));
    const [textInvalid, setTextInvalid] = useState(false);
    const [focused, setFocused] = useState(false);
    const focusedRef = useRef(false);
    const currentValueRef = useRef(currentValue);
    currentValueRef.current = currentValue;
    const onInvalidRef = useRef(onInvalidInputChange);
    onInvalidRef.current = onInvalidInputChange;

    // While the input is not focused, the text always mirrors the value —
    // exactly what PrimeVue's `inputFieldValue` watcher does.
    useEffect(() => {
      if (!focusedRef.current) {
        setText(formatValue(currentValue, dateToken));
        setTextInvalid(false);
      }
    }, [currentValue, dateToken]);

    const isParseValid = useCallback(
      (parsed: DatePickerValue): boolean => {
        if (Array.isArray(parsed)) {
          if (parsed[0] && !isDateSelectable(parsed[0], constraints))
            return false;
          if (parsed[1] && !isDateSelectable(parsed[1], constraints))
            return false;
          return true;
        }
        return parsed !== null && isDateSelectable(parsed, constraints);
      },
      [constraints],
    );

    const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setText(next);
      if (!next.trim()) {
        setTextInvalid(false);
        return;
      }
      // Locale-aware parsing: normalize localized month/weekday spellings
      // (e.g. "août") before date-fns sees them.
      const parsed = parseValueText(
        next,
        selectionMode,
        dateToken,
        new Date(),
        i18n.parseNames(i18n.locale),
      );
      if (parsed !== null && isParseValid(parsed)) {
        setTextInvalid(false);
        commit(parsed);
        setViewDate(getViewDate(parsed, constraints));
      } else {
        // PrimeVue swallows the failure silently; the kit flags it — a muted
        // rose cue on the text plus a hook for apps that lift it to a FormField.
        setTextInvalid(true);
        onInvalidRef.current?.(next);
      }
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      focusedRef.current = false;
      setFocused(false);
      // PrimeVue parity: blur force-resets the text to the formatted value —
      // an unparseable partial date is discarded.
      setText(formatValue(currentValueRef.current, dateToken));
      setTextInvalid(false);
      onBlur?.(event);
    };

    // ── Overlay state machine ───────────────────────────────────────────────

    const panelId = useId();
    const [phase, setPhase] = useState<OverlayPhase>("closed");
    phaseRef.current = phase;
    const overlayVisible = phase !== "closed";

    const onShowRef = useRef(onShow);
    onShowRef.current = onShow;
    const onHideRef = useRef(onHide);
    onHideRef.current = onHide;

    const showFiredRef = useRef(false);
    const focusGridOnOpen = useRef(false);
    useEffect(() => {
      if (phase === "entering") {
        setToday(new Date());
        if (!showFiredRef.current) {
          showFiredRef.current = true;
          onShowRef.current?.();
        }
        // ArrowDown opened the overlay — land focus on the active cell now
        // that the grid is in the DOM. The sheet does it on every open: it is
        // modal, and a modal with focus still out on the page behind its scrim
        // is not one. The card keeps its old behaviour — it never claims focus,
        // so a click that opened it keeps working.
        if (focusGridOnOpen.current || isSheet) {
          focusGridOnOpen.current = false;
          document
            .getElementById(panelId)
            ?.querySelector<HTMLElement>("[data-dpk-active]")
            ?.focus();
        }
      }
      if (phase === "closed") showFiredRef.current = false;
    }, [phase, panelId, isSheet]);

    const requestOpen = useCallback(() => {
      if (disabled || readonly) return;
      setPhase((p) => (p === "closed" ? "entering" : p));
    }, [disabled, readonly]);

    const requestClose = useCallback(() => {
      setPhase((p) => (p === "entering" || p === "open" ? "leaving" : p));
    }, []);

    const closeTimerRef = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);

    const handleOverlayAnimationEnd = (
      event: React.AnimationEvent<HTMLDivElement>,
    ) => {
      // Guard per Learnings: transition/animation events bubble from every
      // descendant — only the wrapper's own overlay animation ends the phase.
      if (event.target !== event.currentTarget) return;
      if (
        event.animationName !== OVERLAY_ENTER_ANIMATION &&
        event.animationName !== OVERLAY_LEAVE_ANIMATION
      ) {
        return;
      }
      if (phaseRef.current === "entering") {
        setPhase("open");
      } else if (phaseRef.current === "leaving") {
        setPhase("closed");
        setCurrentView("date");
        onHideRef.current?.();
        // The sheet is modal, so its dismissal returns focus to the field that
        // opened it — a tap on the scrim or a pick in the grid leaves focus on a
        // node that is about to leave the DOM, and the page would be left with
        // focus nowhere. The anchored card does not need this: it never took
        // focus in the first place.
        if (isSheet && overlayRef.current?.contains(document.activeElement)) {
          returningFocusRef.current = true;
          focusInput();
        }
      }
    };

    // ── Refs for the portal machinery ───────────────────────────────────────

    const fieldRef = useRef<HTMLSpanElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    // The sheet hands focus back to the field when it closes, and the field
    // opens the sheet when it takes focus. Without this flag the two are a
    // loop — the close focuses the input, the input's focus opens the overlay
    // again, and the sheet never goes away. One-shot: the focus handler below
    // consumes it, and `focus()` is synchronous, so it is spent before the next
    // event.
    const returningFocusRef = useRef(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Hooks unconditionally, before any early return below.
    const overlayStyle = useOverlayPosition(
      fieldRef,
      overlayRef,
      overlayVisible && appendTo === "body",
    );
    // The same lock the pickers' sheets use, so a drag inside the calendar never
    // scrolls the page under it.
    useSheetScrollLock(overlayVisible && isSheet);

    const setInputRef = useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const focusInput = useCallback(() => inputRef.current?.focus(), []);

    // Close on outside pointer-down. The field (trigger, clear and toggle
    // buttons) and the overlay itself are exempt.
    useEffect(() => {
      if (phase === "closed" || phase === "leaving") return;
      const handlePointer = (event: MouseEvent) => {
        const target = event.target as Node;
        if (overlayRef.current?.contains(target)) return;
        if (fieldRef.current?.contains(target)) return;
        requestClose();
      };
      document.addEventListener("pointerdown", handlePointer);
      return () => document.removeEventListener("pointerdown", handlePointer);
    }, [phase, requestClose]);

    const handlePanelEscape = useCallback(() => {
      requestClose();
      focusInput();
    }, [requestClose, focusInput]);

    // ── Input keyboard ──────────────────────────────────────────────────────

    const handleInputKeyDown = (
      event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (phaseRef.current === "closed") {
          // The overlay renders after this handler; the enter effect below
          // moves focus into the grid once the cells exist.
          focusGridOnOpen.current = true;
          requestOpen();
        } else {
          document
            .getElementById(panelId)
            ?.querySelector<HTMLElement>("[data-dpk-active]")
            ?.focus();
        }
        return;
      }
      if (phaseRef.current === "closed") return;
      if (event.key === "Escape") {
        requestClose();
        return;
      }
      if (event.key === "Tab") {
        // Tab out of the input closes the overlay and lets native tabbing go.
        requestClose();
        return;
      }
      if (event.key === "Enter") {
        const parsed = parseValueText(
          text,
          selectionMode,
          dateToken,
          new Date(),
          i18n.parseNames(i18n.locale),
        );
        if (parsed !== null && isParseValid(parsed)) {
          event.preventDefault();
          requestClose();
        }
      }
      restOnKeyDown?.(event);
    };

    // ── Selection ───────────────────────────────────────────────────────────

    const scheduleClose = useCallback(() => {
      closeTimerRef.current = window.setTimeout(() => {
        requestClose();
      }, CLOSE_DELAY_MS);
    }, [requestClose]);

    const handlePickDate = (date: Date) => {
      if (selectionMode === "single") {
        commit(date);
        syncText(date);
        if (hideOnSelect) {
          focusInput();
          scheduleClose();
        }
      } else {
        const previous = Array.isArray(currentValueRef.current)
          ? currentValueRef.current
          : null;
        const start = previous?.[0] ?? null;
        const end = previous?.[1] ?? null;
        let next: DatePickerValue;
        if (!start) {
          next = [date, null];
        } else if (!end) {
          // A second pick before the start restarts the range (PrimeVue).
          next = isBeforeDay(date, start) ? [date, null] : [start, date];
          if (!isBeforeDay(date, start) && hideOnRangeSelection) {
            focusInput();
            scheduleClose();
          }
        } else {
          // Completed range — a further pick starts a new one.
          next = [date, null];
        }
        commit(next);
        syncText(next);
      }
      // Other-month picks (selectOtherMonths) move the visible month with them.
      if (date.getMonth() !== viewMonth || date.getFullYear() !== viewYear) {
        setViewDate(date);
      }
    };

    const handleMonthNav = (delta: number) =>
      setViewDate((d) => addMonthsToDate(d, delta));
    const handleYearNav = (delta: number) =>
      setViewDate((d) => addYearsToDate(d, delta));

    const handleToday = () => {
      const now = new Date();
      if (!isDateSelectable(now, constraints)) return;
      const atMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      commit(atMidnight);
      syncText(atMidnight);
    };

    const handleClear = () => {
      commit(null);
      // The input keeps focus after a clear, so the value-sync effect (which
      // skips a focused input) would not clear the text — do it directly.
      setText("");
      setTextInvalid(false);
      focusInput();
    };

    // ── Field tokens — the same box `Input` draws ───────────────────────────

    const effectiveTone: TrueColor = tone ?? color ?? "blue";

    // `"auto"` surfaces follow the field; an explicit choice wins.
    const resolvedPanelVariant: SurfaceVariant =
      panelVariant === "auto"
        ? SURFACE_VARIANT_FOR_FIELD[variant]
        : panelVariant;
    const resolvedPanelTone: SurfaceTone =
      panelTone === "auto" ? PANEL_TONE_FOR_FIELD : panelTone;
    const sizeToken = getFieldSizeTokens(size);
    // In a `FieldRow` the shared control band owns the height.
    const { inRow } = useFieldRow();
    const tokens = getFieldToneTokens(effectiveTone);
    const variantTokens = getInputVariantTokens(
      variant,
      effectiveTone,
      "auto",
      {
        explicitTone: tone ?? color,
        fillTone: inputFillTone,
      },
    );
    const isUnderline = variant === "underline";
    const hasStatus = validationStatus !== "none";
    const glow = getGlowTokens(glowIntensity);
    const [glowFrom, glowTo] = resolveGlowGradient(
      effectiveTone,
      gradientFrom,
      gradientTo,
    );

    const hasValue = !isValueEmpty(currentValue);
    const showClearIcon = showClear && hasValue && !disabled && !inline;

    const toggleLabel =
      selectionMode === "range"
        ? i18n.t("kit.datepicker.panelAriaLabelRange")
        : i18n.t("kit.datepicker.panelAriaLabel");

    const trailingButtonClass = classNames(
      // The margin separates two 20px boxes. A floored box carries its own air, so
      // at the rungs it collapses — otherwise the gap stacks on top of the box's
      // padding and the field reads as having more padding inside it than desktop.
      rung.fieldGapClass ?? "ml-2",
      "inline-flex shrink-0 items-center justify-center rounded transition-colors",
      "focus-visible:outline-none focus-visible:ring-2",
      sizeToken.button,
      // Clear and toggle are the field's two smallest targets — `h-5 w-5`, 20px
      // square, at the default size. The rung floors both dimensions and grows the
      // glyph inside them one step, because a floored box with a 20px glyph in it
      // reads as a padded box rather than a thumb-sized one.
      rung.fieldButtonClass,
      tokens.buttonFocusRing,
      variantTokens.icon,
      !hasStatus && "hover:text-neutral-700 dark:hover:text-neutral-200",
      "disabled:cursor-not-allowed",
    );

    const renderLeading = (
      visual: string | React.ReactElement,
    ): React.ReactNode => {
      if (typeof visual === "string") {
        return renderIcon(visual, rung.fieldGlyph ?? sizeToken.icon);
      }
      return visual;
    };

    const inputAccessibleName =
      ariaLabel ??
      (typeof placeholder === "string" && placeholder !== ""
        ? placeholder
        : i18n.t("kit.datepicker.accessibleNameFallback"));
    const hasExplicitName =
      rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;

    const calendarPanel = (
      <CalendarPanel
        id={panelId}
        rung={rung}
        panelVariant={resolvedPanelVariant}
        panelTone={resolvedPanelTone}
        panelCorner={panelCorner}
        panelClassName={panelClassName}
        raisedSurface={raisedSurface}
        isSheet={isSheet}
        tone={effectiveTone}
        fieldVariant={variant}
        fieldSize={size}
        view={currentView}
        viewMonth={viewMonth}
        viewYear={viewYear}
        weekStartsOn={weekStartsOn}
        showOtherMonths={showOtherMonths}
        cells={cells}
        constraints={constraints}
        value={currentValue}
        selectionMode={selectionMode}
        today={today}
        disabled={disabled}
        inline={inline}
        showButtonBar={showButtonBar}
        ariaLabel={panelAriaLabel ?? toggleLabel}
        todayButtonLabel={todayButtonLabel}
        clearButtonLabel={clearButtonLabel}
        onMonthNav={handleMonthNav}
        onYearNav={handleYearNav}
        onSwitchView={setCurrentView}
        onPickMonth={(month) => {
          setViewDate((d) => new Date(d.getFullYear(), month, 1));
          setCurrentView("date");
        }}
        onPickYear={(year) => {
          setViewDate((d) => new Date(year, d.getMonth(), 1));
          setCurrentView("month");
        }}
        onPickDate={handlePickDate}
        onToday={handleToday}
        onClear={handleClear}
        onEscape={handlePanelEscape}
      />
    );

    // ── Inline mode: the panel is the component ─────────────────────────────

    if (inline) {
      return <div className="relative w-full">{calendarPanel}</div>;
    }

    // ── Overlay ─────────────────────────────────────────────────────────────

    const overlayClasses = classNames(
      "dp-date-picker-overlay",
      // Lifts the card's 320px ceiling; see styles.css. Nothing at any other
      // rung, which is what keeps the card's class list today's.
      isSheet && "dp-date-picker-overlay--sheet",
      phase === "entering" && "dp-date-picker-overlay--enter",
      phase === "leaving" && "dp-date-picker-overlay--leave",
    );

    const overlay = overlayVisible ? (
      appendTo === "body" && typeof document !== "undefined" ? (
        createPortal(
          isSheet ? (
            // A sheet, not a card: the scrim is a *sibling* of the wrapper
            // rather than its first child, which is what lets the existing
            // outside-pointer-down handler close it — a tap on the scrim is
            // outside `overlayRef`, exactly as a tap on the page is. The
            // positioning hook is still called (hooks), but its `top`/`left`
            // are the card's answer and this view has a different one, so only
            // the measured `zIndex` and the not-yet-measured gate are read.
            <>
              <div
                aria-hidden="true"
                data-slot="datepicker-scrim"
                className={SHEET_SCRIM_CLASS}
                style={{ zIndex: overlayStyle?.zIndex }}
              />
              <div
                ref={overlayRef}
                className={classNames(
                  overlayClasses,
                  SHEET_WRAPPER_CLASS,
                  !overlayStyle && "invisible opacity-0",
                )}
                style={
                  overlayStyle
                    ? { zIndex: overlayStyle.zIndex }
                    : { position: "fixed", visibility: "hidden" }
                }
                onAnimationEnd={handleOverlayAnimationEnd}
              >
                {calendarPanel}
              </div>
            </>
          ) : (
            <div
              ref={overlayRef}
              className={overlayClasses}
              style={
                overlayStyle ?? { position: "fixed", visibility: "hidden" }
              }
              onAnimationEnd={handleOverlayAnimationEnd}
            >
              {calendarPanel}
            </div>
          ),
          document.body,
        )
      ) : (
        // appendTo="self": below the field, in flow position — for callers
        // that manage stacking themselves (PrimeVue's relativePosition mode).
        <div
          ref={overlayRef}
          className={classNames(
            overlayClasses,
            "absolute left-0 top-full z-50 mt-1",
          )}
          onAnimationEnd={handleOverlayAnimationEnd}
        >
          {calendarPanel}
        </div>
      )
    ) : null;

    // ── Field ───────────────────────────────────────────────────────────────

    const field = (
      <span
        ref={fieldRef}
        className={classNames(
          "group relative flex w-full items-center transition",
          !unstyled &&
            (hasStatus
              ? stripBorderColor(variantTokens.surface)
              : variantTokens.surface),
          isUnderline
            ? // The same arithmetic as the boxed field: the floored button lives
              // inside this padding, so at the rungs the floor carries the height
              // and the padding goes — otherwise the field is the button's 44px plus
              // 8px above and below it. The rule still sits on the box's bottom edge.
              rung.fieldPadClass ?? sizeToken.underlinePy
            : classNames(sizeToken.px, rung.fieldPadClass ?? sizeToken.py),
          // The field's own box takes the rung's floor only when it owns its
          // height: in a `FieldRow` the shared control band above owns it, and a
          // `min-h` beats a `h-full` in CSS rather than deferring to it.
          !inRow && rung.fieldFloorClass,
          !unstyled && !hasStatus && tokens.focusBorder,
          !unstyled && !isUnderline && !hasStatus && tokens.focusRing,
          !unstyled && hasStatus && FIELD_STATUS_CLASSES[validationStatus],
          disabled && "cursor-not-allowed opacity-60",
          inRow && "h-full",
          className,
        )}
      >
        {leadingIcon && (
          <span
            className={classNames(
              "mr-2 inline-flex shrink-0 items-center transition-colors",
              variantTokens.icon,
              !hasStatus && tokens.icon,
            )}
          >
            {renderLeading(leadingIcon)}
          </span>
        )}
        <input
          ref={setInputRef}
          type="text"
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readonly}
          inputMode="none"
          autoComplete="off"
          value={text}
          onChange={handleTextChange}
          onFocus={(event) => {
            focusedRef.current = true;
            setFocused(true);
            if (returningFocusRef.current) {
              // Focus arriving from a closing sheet is not the user asking for
              // the calendar again.
              returningFocusRef.current = false;
            } else if (showOnFocus && !disabled && !readonly) {
              requestOpen();
            }
            onFocus?.(event);
          }}
          onBlur={handleBlur}
          onKeyDown={handleInputKeyDown}
          className={classNames(
            "min-w-0 flex-1 border-none bg-transparent p-0 outline-none",
            // Replaces, never appended: two `text-*` classes are a
            // same-specificity fight the stylesheet's order decides. `text-base`
            // at `mobile` is what keeps iOS from zooming the page when this field
            // takes focus — see DatePickerRung.inputTextClass.
            rung.inputTextClass ?? sizeToken.text,
            // One text-colour set at a time: an invalid cue next to the
            // variant's own `text-*` is a same-specificity fight (§5.1).
            textInvalid
              ? classNames(
                  stripTextColor(variantTokens.text),
                  "text-rose-500 dark:text-rose-400",
                )
              : variantTokens.text,
            "disabled:cursor-not-allowed",
            inputClassName,
          )}
          {...rest}
          // The input is the dialog trigger (focus opens the calendar), so
          // aria-haspopup + aria-controls belong here — but aria-expanded is
          // not supported by the textbox role; the toggle button below carries
          // the expanded state.
          aria-haspopup="dialog"
          aria-controls={overlayVisible ? panelId : undefined}
          aria-label={hasExplicitName ? undefined : inputAccessibleName}
          aria-invalid={
            validationStatus === "error" ? true : rest["aria-invalid"]
          }
        />
        {showClearIcon && (
          <button
            type="button"
            className={trailingButtonClass}
            aria-label={
              selectionMode === "range" ? "Clear date range" : "Clear date"
            }
            disabled={disabled}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            {renderIcon("Close", rung.fieldGlyph ?? sizeToken.icon)}
          </button>
        )}
        <button
          type="button"
          className={trailingButtonClass}
          aria-label={toggleLabel}
          aria-haspopup="dialog"
          aria-expanded={overlayVisible}
          aria-controls={overlayVisible ? panelId : undefined}
          disabled={disabled}
          onClick={() => {
            if (phaseRef.current === "closed") requestOpen();
            else requestClose();
          }}
          onMouseDown={(event) => event.preventDefault()}
        >
          {renderIcon("Calendar", rung.fieldGlyph ?? sizeToken.icon)}
        </button>
        {overlay}
      </span>
    );

    // The gradient variant is the same field with a coloured glow behind it.
    if (variant === "gradient" && !unstyled) {
      return (
        <span className={classNames("relative flex w-full", glow.pad, inRow && "h-full")}>
          <span
            className={classNames(
              "absolute rounded-2xl leading-none transition-opacity duration-500",
              glow.inset,
              glow.blur,
            )}
            style={{
              background: `linear-gradient(to right, ${glowFrom}, ${glowTo})`,
              opacity: focused ? glow.focusOpacity : glow.idleOpacity,
            }}
            aria-hidden
          />
          {field}
        </span>
      );
    }

    return field;
  },
);

DatePicker.displayName = "DatePicker";

export default DatePicker;
