import classNames from "classnames";
import { useFieldRow } from "../contexts/FieldRowContext";
import {
  type ForwardedRef,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAutoGrow } from "../hooks/useAutoGrow";
import { useFieldScrollbar } from "../hooks/useFieldScrollbar";
import {
  BAR_BASE,
  HIDE_NATIVE,
  THUMB_BASE,
  useThumbDrag,
} from "./scrollbarKit";
import {
  DEFAULT_GLOW_INTENSITY,
  FIELD_STATUS_CLASSES,
  TRUE_COLORS,
  VALIDATION_STATUSES,
  type ValidationStatus,
  getGlowTokens,
  getInputVariantTokens,
  resolveGlowGradient,
} from "../theme";
import type {
  ControlSize,
  GlowIntensity,
  InputVariant,
  TrueColor,
} from "../theme/Theme";

export type TextareaSize = ControlSize;
/** The shared input variant set, including `glass` and `gradient`. */
export type TextareaVariant = InputVariant;
/** The shared field-status scale. Was a bare union with no runtime list, so
 *  a demo could not enumerate it. */
export const TEXTAREA_VALIDATION_STATUSES = VALIDATION_STATUSES;
export type TextareaValidationStatus = ValidationStatus;
export type TextareaResize = "none" | "vertical" | "horizontal" | "both";

/** Padding, type scale and starting height, on the shared control scale. */
const sizeTokens: Record<
  TextareaSize,
  { padding: string; text: string; minHeight: string }
> = {
  xs: { padding: "px-2.5 py-1.5", text: "text-xs", minHeight: "min-h-20" },
  sm: { padding: "px-3 py-2", text: "text-sm", minHeight: "min-h-24" },
  md: { padding: "px-3.5 py-2.5", text: "text-sm", minHeight: "min-h-28" },
  lg: { padding: "px-4 py-3", text: "text-base", minHeight: "min-h-32" },
  xl: { padding: "px-5 py-3.5", text: "text-base", minHeight: "min-h-40" },
};

/** `autoGrow` without a `maxRows` stops here; `maxRows={0}` overrides it to
 *  uncapped, the `KeyValueArrayField` idiom. */
const AUTO_GROW_DEFAULT_MAX_ROWS = 8;
/** Even the most input-like field is one line tall, never zero. */
const MINIMUM_MIN_ROWS = 1;

/** A caller-supplied row count, floored, with the kit's answer for a `NaN`
 *  or an absent prop — playground steppers do hand `Number("abc")` over. */
const rowCount = (value: number | undefined, fallback: number): number =>
  Number.isFinite(value) ? Math.floor(value as number) : fallback;

/**
 * Focus indicator per tone, generated from the shared colour list.
 *
 * The previous map was hand-written and covered 7 of the 21 TrueColors — every
 * other tone silently fell back to neutral. It also repeated identical border
 * and background strings in every entry, which is what the variant styles above
 * are for.
 *
 * The ring is **inset**: an outer ring paints outside the border box, so any
 * ancestor with `overflow: auto | hidden` (a `Panel` body, by default) shears
 * it off and leaves hard square corners.
 */
const buildFocusRing = (tone: TrueColor) =>
  `focus:border-${tone}-400 focus:ring-2 focus:ring-inset focus:ring-${tone}-400/60`;

const focusRings: Record<TrueColor, string> = Object.fromEntries(
  TRUE_COLORS.map((tone) => [tone, buildFocusRing(tone)]),
) as Record<TrueColor, string>;

/** Border-only focus, for the underline variant which has no box to ring. */
const buildFocusBorder = (tone: TrueColor) => `focus:border-${tone}-400`;

const focusBorders: Record<TrueColor, string> = Object.fromEntries(
  TRUE_COLORS.map((tone) => [tone, buildFocusBorder(tone)]),
) as Record<TrueColor, string>;

/**
 * The shared field-status surface — same bytes as Input, Select and Picker.
 * This used to be a local copy of the error/success tints, which is exactly
 * how a field ends up ring-less in focus while its sibling is ringed.
 */
const statusClasses = FIELD_STATUS_CLASSES;

/** Help text colour follows the validation state. */
const helpToneClasses: Record<TextareaValidationStatus, string> = {
  none: "text-neutral-500 dark:text-neutral-400",
  error: "text-rose-600 dark:text-rose-400",
  success: "text-emerald-600 dark:text-emerald-400",
};

const disabledClasses =
  "disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400 dark:disabled:border-neutral-700 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-500";

const resizeClasses: Record<TextareaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  horizontal: "resize-x",
  both: "resize",
};

export interface TextareaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "size" | "color"
> {
  size?: TextareaSize;
  /** Surface treatment, matching `Input`. @default "elevated" */
  variant?: TextareaVariant;
  /**
   * The hue the field's *fill* wears, when it should disagree with `tone`.
   *
   * State colours stay with `tone` — focus border, ring, icons and the glow all
   * follow it — while the fill follows this hue through the variant's own
   * recipe: `glass` keeps its sheerness, `gradient` its blur, `flat` and
   * `elevated` their border, and `underline` has no box to paint. `neutral`
   * means the variant's own resting fill.
   * In `ghost`, only the washes follow this hue — the hover rim is an
   * affordance the pointer asks for, so it stays in `tone`.
   * @default "none" — whatever the variant paints today
   */
  fillTone?: TrueColor;
  /** Accent tone for the focus indicator. @default "blue" */
  tone?: TrueColor;
  validationStatus?: TextareaValidationStatus;
  resize?: TextareaResize;
  /** Field label rendered above the control and wired up with `htmlFor`. */
  label?: ReactNode;
  /**
   * Hint rendered under the control. Colour follows `validationStatus`, and it
   * is linked to the textarea with `aria-describedby`.
   */
  helpText?: ReactNode;
  /** Show a `used / maxLength` counter under the control. Needs `maxLength`. */
  showCount?: boolean;
  /** Stretch the wrapper to the full width of its container. @default true */
  fullWidth?: boolean;
  /** Start colour of the gradient glow. Defaults to the tone's 600 shade. */
  gradientFrom?: string;
  /** End colour of the gradient glow. Defaults to the tone's 400 shade. */
  gradientTo?: string;
  /** How prominent the gradient glow is. @default `"subtle"` (`DEFAULT_GLOW_INTENSITY`). */
  glowIntensity?: GlowIntensity;
  /**
   * Grow with the content instead of wearing the size token's `min-h-*`
   * floor: the field starts at the `minRows` line and the kit writes the
   * measured height onto it, re-measuring on every value change, keystroke
   * (uncontrolled fields included) and width reflow. The `resize` prop is
   * ignored — a drag grip and a measured height disagree — and `rows`, if
   * given, becomes the floor instead of a fixed height.
   * @default false
   */
  autoGrow?: boolean;
  /**
   * Row floor while `autoGrow`. Falls back to the native `rows` attribute,
   * then to 1 — `rows={1}` alone starts input-sized. The element gets
   * `rows={floor}` so the no-JS paint agrees with the measured floor.
   */
  minRows?: number;
  /**
   * Row ceiling while `autoGrow`; past it the field scrolls.
   * @default 8 — `0` leaves it uncapped
   */
  maxRows?: number;
  /**
   * Enter sends: a plain Enter (no Shift/Ctrl/Alt/Meta) on a non-blank
   * field calls `onSend` with the raw current text and swallows the
   * newline; a blank Enter does *nothing* — not even the newline a bare
   * textarea would insert. Shift+Enter (and any modified Enter) is a
   * native newline; Enter during IME composition belongs to the IME;
   * `readOnly` is inert. The page's own `onKeyDown` runs first and can
   * veto the send by preventing default. The kit never clears the field
   * — clearing after a send is the page's job, same contract as the
   * counter.
   * @default undefined — Enter behaves natively
   */
  onSend?: (text: string) => void;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      size = "md",
      variant = "elevated",
      fillTone,
      tone: toneProp,
      validationStatus = "none",
      className,
      resize = "vertical",
      disabled,
      label,
      helpText,
      showCount = false,
      fullWidth = true,
      gradientFrom,
      gradientTo,
      glowIntensity = DEFAULT_GLOW_INTENSITY,
      onFocus,
      onBlur,
      onKeyDown,
      onSend,
      id,
      value,
      defaultValue,
      maxLength,
      autoGrow = false,
      minRows,
      maxRows,
      rows,
      ...rest
    },
    ref: ForwardedRef<HTMLTextAreaElement>,
  ) {
    // The fallback, kept out of the parameter list so `explicitTone` below
    // can tell a caller who chose blue from a caller who said nothing.
    const tone = toneProp ?? "blue";
    const [focused, setFocused] = useState(false);
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const helpId = `${textareaId}-help`;

    // Row maths for `autoGrow`. The floor answers `minRows`, then the native
    // `rows` — the same word, one meaning — then 1; a `NaN` from either
    // falls back rather than poisoning the arithmetic.
    const minRowFloor = Math.max(
      MINIMUM_MIN_ROWS,
      rowCount(minRows ?? rows, MINIMUM_MIN_ROWS),
    );
    const maxRowCap = Math.max(
      0,
      rowCount(maxRows, AUTO_GROW_DEFAULT_MAX_ROWS),
    );

    // The hook measures the real element, so it shares it with the caller's
    // ref instead of stealing it.
    const growRef = useRef<HTMLTextAreaElement | null>(null);
    // The overflow bar measures the same element the grow hook measures and
    // the caller's ref sees — one field, three readers, nobody stealing it.
    const fieldRef = useRef<HTMLTextAreaElement | null>(null);
    const setRefs = useCallback(
      (el: HTMLTextAreaElement | null) => {
        growRef.current = el;
        fieldRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      },
      [ref],
    );

    const sizeToken = sizeTokens[size] ?? sizeTokens.md;
    // In a `FieldRow` the shared control band owns the height.
    const { inRow } = useFieldRow();
    const variantTokens = getInputVariantTokens(variant, tone, "auto", {
      explicitTone: toneProp,
      fillTone,
    });
    // A drag grip and a measured height disagree; the measurement wins.
    const resizeClass = autoGrow
      ? resizeClasses.none
      : (resizeClasses[resize] ?? resizeClasses.vertical);
    const glow = getGlowTokens(glowIntensity);
    const [glowFrom, glowTo] = resolveGlowGradient(
      tone,
      gradientFrom,
      gradientTo,
    );
    const focusClass =
      variant === "underline"
        ? (focusBorders[tone] ?? focusBorders.blue)
        : (focusRings[tone] ?? focusRings.blue);

    // Counter reads the controlled value when there is one, otherwise the
    // initial value — it does not force the field to become controlled.
    const currentLength = useMemo(() => {
      const source = value ?? defaultValue;
      return typeof source === "string" ? source.length : 0;
    }, [value, defaultValue]);

    useAutoGrow(growRef, {
      active: autoGrow,
      minRows: minRowFloor,
      maxRows: maxRowCap,
      deps: [value, defaultValue, minRowFloor, maxRowCap, size, variant],
    });

    // Once the text outgrows the box — the clamped ceiling under `autoGrow`
    // included — the field's overflow gets the kit's own bar: the
    // `ScrollArea` format, steady while it is scrollable, dragging it writes
    // the textarea's own `scrollTop`. While the text fits, nothing here
    // renders and nothing here styles: today's field, byte for byte.
    const { scrollable, thumb, trackRef } = useFieldScrollbar(
      fieldRef,
      value ?? defaultValue,
    );
    const { startDrag, moveDrag, endDrag } = useThumbDrag(fieldRef, trackRef, "y");

    // The send chord: plain Enter is the page's send button, keyboard
    // edition. The page's own handler speaks first and a prevented event
    // vetoes the kit (the FilterBar idiom); Enter during composition
    // belongs to the IME (the InputMask guard); `readOnly` and blankness
    // are read from the element, so both native attributes stay exactly
    // where they were — in the rest spread. The wrapper is installed
    // only when a send exists, so a field without either callback keeps
    // today's exact attribute set.
    const handleKeyDown =
      onSend || onKeyDown
        ? (event: KeyboardEvent<HTMLTextAreaElement>) => {
            onKeyDown?.(event);
            if (!onSend || event.defaultPrevented) return;
            if (event.nativeEvent.isComposing) return;
            if (
              event.key !== "Enter" ||
              event.shiftKey ||
              event.ctrlKey ||
              event.altKey ||
              event.metaKey
            )
              return;
            if (event.currentTarget.readOnly) return;
            const text = event.currentTarget.value;
            if (text.trim() === "") {
              // Blank Enter does nothing *at all* — mirroring the kit's
              // own Chat send button, disabled on `!draft.trim()`. The
              // newline a bare textarea would insert is swallowed too;
              // an empty composer grows a row for nothing without that.
              event.preventDefault();
              return;
            }
            event.preventDefault();
            onSend(text);
          }
        : onKeyDown;

    const classes = useMemo(
      () =>
        classNames(
          "block w-full focus:outline-none",
          variantTokens.surface,
          variantTokens.text,
          variant === "underline" ? "px-0" : sizeToken.padding,
          sizeToken.text,
          // Under `autoGrow` the floor is `minRows`, measured, not the size
          // word painted blind — suppression happens here, in the table that
          // owns it, not as a `!min-h-0` restatement at the mount.
          autoGrow ? null : sizeToken.minHeight,
          inRow && "flex-1 min-h-0",
          focusClass,
          disabledClasses,
          resizeClass,
          validationStatus !== "none" ? statusClasses[validationStatus] : null,
          className,
        ),
      // The deps are the *inputs* of `variantTokens`, not just `variant`:
      // the memo reads `variantTokens.surface`/`.text`, and a ghost field's
      // wash follows `fillTone` while its rim follows `tone`. Omitting the
      // fill inputs left a field whose classes went stale whenever only
      // `fillTone` changed — the playground symptom was a ghost +
      // `fillTone="neutral"` + `tone="blue"` field keeping its old wash and
      // hover rim until the tone was touched again (which moves `focusClass`,
      // the only dep any of those props can reach).
        [
          className,
          inRow,
          focusClass,
          resizeClass,
          autoGrow,
          sizeToken.minHeight,
          sizeToken.padding,
          sizeToken.text,
        validationStatus,
        variant,
        tone,
        toneProp,
        fillTone,
      ],
    );

    const showFooter = Boolean(helpText) || (showCount && maxLength != null);

    return (
      <div
        className={classNames("flex flex-col gap-1.5", fullWidth && "w-full", inRow && "h-full")}
      >
        {label && (
          <label
            htmlFor={textareaId}
            className="text-sm font-medium text-neutral-700 dark:text-neutral-200"
          >
            {label}
          </label>
        )}
        {/* The gradient variant is the same control with a coloured glow behind
            it, so the glow lives in its own layer rather than in the surface. */}
        <div
          className={
            // The bar's positioning context — and only while the bar exists:
            // a field that fits keeps its original, attribute-free wrapper.
            (variant === "gradient"
              ? classNames("relative overflow-hidden rounded-[28px]", glow.pad)
              : "") + (scrollable ? " relative" : "") || undefined
          }
        >
          {variant === "gradient" && (
            <div
              className={classNames(
                "absolute rounded-2xl transition-opacity duration-500",
                glow.inset,
              )}
              style={{
                boxShadow: `-${glow.offset}px 0 ${glow.blur}px ${glow.spread}px ${glowFrom}, ${glow.offset}px 0 ${glow.blur}px ${glow.spread}px ${glowTo}`,
                opacity: focused ? glow.focusOpacity : glow.idleOpacity,
              }}
              aria-hidden
            />
          )}
          <textarea
            ref={setRefs}
            id={textareaId}
            className={classNames(
              classes,
              variant === "gradient" && "relative",
              // The native bar steps aside only while the kit bar stands in
              // its lane — scrolling itself was never the bar's business.
              scrollable && HIDE_NATIVE,
            )}
            disabled={disabled}
            rows={autoGrow ? minRowFloor : rows}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onKeyDown={handleKeyDown}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            aria-invalid={validationStatus === "error" || undefined}
            aria-describedby={helpText ? helpId : undefined}
            {...rest}
          />
          {/* The same bar `ScrollArea` draws — lane, grip, pill — mounted
              only while the content actually overflows, which is its
              `always` rung: steady while scrollable, not gesture-faded.
              Hidden from assistive tech like `ScrollArea`'s: the textarea
              itself is the focusable control and the browser scrolls it
              with the keyboard; this is the pointer affordance. */}
          {scrollable && (
            <div
              data-slot="textarea-scrollbar"
              data-state="visible"
              aria-hidden="true"
              role="scrollbar"
              aria-orientation="vertical"
              aria-controls={textareaId}
              aria-label="Vertical scroll"
              aria-valuenow={Math.round(thumb.ratio * 100)}
              className={classNames(
                BAR_BASE,
                "right-0 top-0 h-full w-2.5 flex-col border-x border-transparent p-[3px]",
              )}
            >
              <div ref={trackRef} className="relative h-full w-full">
                <div
                  data-slot="textarea-handle"
                  style={{
                    height: thumb.size,
                    transform: `translateY(${thumb.offset}px)`,
                  }}
                  onPointerDown={startDrag}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  className={classNames(THUMB_BASE, "w-full")}
                />
              </div>
            </div>
          )}
        </div>
        {showFooter && (
          <div className="flex items-start justify-between gap-3 text-xs">
            {helpText ? (
              <span id={helpId} className={helpToneClasses[validationStatus]}>
                {helpText}
              </span>
            ) : (
              <span />
            )}
            {showCount && maxLength != null && (
              <span
                className={classNames(
                  "shrink-0 tabular-nums",
                  currentLength >= maxLength
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-neutral-400 dark:text-neutral-500",
                )}
              >
                {currentLength}/{maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";

(Textarea as unknown as { __UI_INPUT?: boolean }).__UI_INPUT = true;

export default Textarea;
