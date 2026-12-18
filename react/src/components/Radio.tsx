import {
  forwardRef,
  useContext,
  useId,
  type ChangeEventHandler,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import classNames from "classnames";
import { warnIfMissingName } from "../../../common/a11y/warn";

import { useSurfaceText } from "../contexts/SurfaceContext";
import {
  getRadioControlTokens,
  getRadioGlassDotTokens,
  getRadioVariantTokens,
  getRadioHoverTokens,
  getRadioRestTintTokens,
  type ControlSize,
  type InputVariant,
  type TrueColor,
} from "../theme/Theme";
import { RadioGroupContext } from "./RadioGroup";

export const RADIO_DESCRIPTION_PLACEMENTS = ["bottom", "inline"] as const;
export type RadioDescriptionPlacement =
  (typeof RADIO_DESCRIPTION_PLACEMENTS)[number];

export const RADIO_ALIGNS = ["left", "right"] as const;
export type RadioAlign = (typeof RADIO_ALIGNS)[number];

export const RADIO_VALIDATION_STATUSES = [
  "none",
  "error",
  "success",
] as const;
export type RadioValidationStatus =
  (typeof RADIO_VALIDATION_STATUSES)[number];

/** Aliased so a change to the shared control scale reaches Radio. */
export type RadioSize = ControlSize;

/**
 * The same surface scale `Input` and `SearchBar` use, so a radio in a form
 * matches the fields beside it.
 */
export type RadioVariant = InputVariant;

export interface RadioProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "color" | "children" | "value"
> {
  /**
   * The value this option reports to its `RadioGroup`. Required in practice:
   * an option without one can never be the selected one.
   */
  value?: string;
  /** Label rendered next to the control. */
  label?: ReactNode;
  /** Secondary copy, under the label or beside it. */
  description?: ReactNode;
  /** @default "bottom" */
  descriptionPlacement?: RadioDescriptionPlacement;
  /**
   * @default "md" — or the enclosing `RadioGroup`'s `size` when this option
   * leaves it unset.
   */
  size?: RadioSize;
  /**
   * Surface treatment of the circle, on the shared input scale. @default "flat"
   */
  variant?: RadioVariant;
  /**
   * Accent colour — ring border, dot and focus ring. Named `tone` with
   * `color` as the alias, like every other control in the kit.
   * @default "blue" — or the enclosing `RadioGroup`'s `tone`.
   */
  tone?: TrueColor;
  /** Alias for `tone`. */
  color?: TrueColor;
  /**
   * Hue of the checked state — ring border, dot and focus ring. Defaults to
   * the accent; set it to check in a colour different from the rest surface
   * (a violet-tinted glass option can check in emerald).
   */
  activeColor?: TrueColor;
  /**
   * Hue of the hover rim on the unchecked circle. Defaults to the accent.
   */
  hoverColor?: TrueColor;
  /** Stretch the row to the available width. */
  fullWidth?: boolean;
  /** Which side the circle sits on. @default "left" */
  controlAlign?: RadioAlign;
  /**
   * Validation state, matching `Input`'s. `error` also sets `aria-invalid`.
   * Inside a group the message usually belongs to the `RadioGroup`, not the
   * option; the option-level state is for per-choice errors.
   * @default "none"
   */
  validationStatus?: RadioValidationStatus;
  /** Message shown under the row, tinted by `validationStatus`. */
  validationMessage?: ReactNode;
  /** Marks the label with an asterisk and sets `required` on the input. */
  required?: boolean;
  className?: string;
  /** Applied to the visible circle, not the (visually hidden) input. */
  inputClassName?: string;
}

type RadioSizeTokens = {
  gap: string;
  control: string;
  /** Centre dot, inset inside the circle. */
  dot: string;
  label: string;
  description: string;
  /** Nudges the circle onto the label's cap height. */
  controlOffset: string;
};

/**
 * The Checkbox scale with the box squared off into a circle: same steps, same
 * type sizes, same cap-height offsets — the two controls have to line up when
 * they sit in the same form, and only the radius and the glyph differ.
 */
const SIZE_STYLES: Record<RadioSize, RadioSizeTokens> = {
  xs: {
    gap: "gap-1.5",
    control: "h-3.5 w-3.5 rounded-full",
    dot: "h-1.5 w-1.5",
    label: "text-xs",
    description: "text-xs",
    controlOffset: "mt-px",
  },
  sm: {
    gap: "gap-2",
    control: "h-4 w-4 rounded-full",
    dot: "h-2 w-2",
    label: "text-sm",
    description: "text-xs",
    controlOffset: "mt-0.5",
  },
  md: {
    gap: "gap-2.5",
    control: "h-5 w-5 rounded-full",
    dot: "h-2.5 w-2.5",
    // `text-md` is not a Tailwind class — this row silently had no type size.
    label: "text-base",
    description: "text-sm",
    controlOffset: "mt-0.5",
  },
  lg: {
    gap: "gap-3",
    control: "h-6 w-6 rounded-full",
    dot: "h-3 w-3",
    label: "text-lg",
    description: "text-base",
    controlOffset: "mt-0.5",
  },
  xl: {
    gap: "gap-3.5",
    control: "h-7 w-7 rounded-full",
    dot: "h-3.5 w-3.5",
    label: "text-xl",
    description: "text-lg",
    controlOffset: "mt-1",
  },
};

/**
 * Drawn rather than native, for exactly the reason `Checkbox` documents: a
 * native radio keeps `appearance: auto` and ignores every border, radius and
 * background layered on top of it. The only class that ever did anything was
 * `accent-color` — which also meant dark mode rendered the browser's light
 * widget, because the page never sets `color-scheme`.
 */
const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      id,
      value,
      label,
      description,
      descriptionPlacement = "bottom",
      size,
      variant,
      tone,
      color,
      activeColor,
      hoverColor,
      fullWidth,
      controlAlign = "left",
      validationStatus = "none",
      validationMessage,
      required,
      className,
      inputClassName,
      disabled,
      name,
      onChange,
      checked,
      defaultChecked,
      ...inputProps
    },
    forwardedRef,
  ) => {
    // a11y (P1-2): an unlabeled radio has no accessible name — but a
    // `description` reaches the accessible-name computation through
    // `aria-describedby`, so this row is named even without a `label`. Same
    // rule `Checkbox` follows after its description-only false-alarm fix.
    warnIfMissingName(
      "Radio",
      (inputProps as { "aria-label"?: string })["aria-label"],
      label ?? description,
    );
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const descriptionId = description ? `${controlId}-description` : undefined;
    const messageId = validationMessage ? `${controlId}-message` : undefined;
    const surfaceText = useSurfaceText();
    const group = useContext(RadioGroupContext);

    // Group first, own prop second, kit default last: an option row should
    // agree on size, surface and accent without repeating them twelve times.
    const sizeStyles =
      SIZE_STYLES[size ?? group?.size ?? "md"] ?? SIZE_STYLES.md;
    const accent = tone ?? color ?? group?.tone ?? "blue";
    // The checked family moves as one hue (`activeColor`), the pointer's rim
    // moves alone (`hoverColor`); both default to the accent, and the group
    // answers before the kit default does.
    const active = activeColor ?? group?.activeColor ?? accent;
    const hover = hoverColor ?? group?.hoverColor ?? accent;
    const tokens = getRadioControlTokens(active);
    const hoverRim = getRadioHoverTokens(hover);
    const effectiveVariant = variant ?? group?.variant ?? "flat";
    const surface = getRadioVariantTokens(effectiveVariant);
    // On glass/ghost the accent enters the resting fill — identity, so it
    // stays the *accent's* hue even when `activeColor` pins the states
    // elsewhere. Empty string on the other four variants, where the variant
    // fill stands.
    const restTint = getRadioRestTintTokens(effectiveVariant, accent);
    // `glass` replaces the opaque ring border in the checked state with the
    // frost edge — the dot alone carries the tone, opaque so it survives
    // being seen *through* the blur (the same rule Toggle's glass track and
    // Checkbox's glass fill follow).
    const isGlassVariant = effectiveVariant === "glass";
    const dotTokens = isGlassVariant
      ? getRadioGlassDotTokens(active)
      : tokens.dot;
    const checkedRing = isGlassVariant ? "" : tokens.checked;
    const hasError = validationStatus === "error";

    const isDisabled = disabled ?? group?.disabled;
    const isRequired = required ?? group?.required;
    const isFullWidth = fullWidth ?? group?.fullWidth ?? false;
    // Inside a group the value is *the* state: comparing against the group's
    // current selection is the only truth, and a stray `checked`/
    // `defaultChecked` on one option would fork it from the rest. Standalone,
    // the caller's own `checked`/`defaultChecked` pass through and React
    // decides controlled vs. uncontrolled, exactly as for Checkbox.
    const checkedInGroup = group
      ? group.value === value
      : checked;
    // The group's `name` is not negotiable — a stray `name` prop on one
    // option splits the native radio group and the arrow keys stop at it.
    const inputName = group ? group.name : name;

    const handleChange: ChangeEventHandler<HTMLInputElement> = (event) => {
      // Only a real activation reaches `select`; React also routes label
      // clicks here, and an option without a `value` cannot be selected.
      if (group && event.target.checked && value !== undefined) {
        group.select(value);
      }
      onChange?.(event);
    };

    const describedBy =
      [descriptionId, messageId].filter(Boolean).join(" ") || undefined;

    const control = (
      <span
        className={classNames(
          "relative inline-block shrink-0",
          sizeStyles.control,
          sizeStyles.controlOffset,
        )}
      >
        {/* jsx-a11y's per-role table does not list `aria-invalid` under
            `radio`, but ARIA defines it as a *global* property — every role
            supports it, and a reader has to be able to tell an invalid option
            from a merely unchecked one. `Checkbox` never trips this rule only
            because its role table happens to include the property; the rule
            reports the whole element, so the waiver sits on the tag. */}
        {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props */}
        <input
          id={controlId}
          ref={forwardedRef}
          type="radio"
          // Visually hidden but still the real control: it keeps focus, keyboard
          // behaviour, form participation and the `:checked` state the circle
          // beside it is drawn from — including the native arrow-key roving
          // between same-named radios, which is the entire keyboard story.
          //
          // It also carries no `pointer-events-none`, on purpose: the hover
          // rim is the input's `:hover` seen from a sibling, and muting the
          // overlay would silently deaden it.
          className="peer absolute inset-0 h-full w-full cursor-[inherit] appearance-none rounded-[inherit] opacity-0"
          name={inputName}
          value={value}
          checked={checkedInGroup}
          defaultChecked={group ? undefined : defaultChecked}
          aria-describedby={describedBy}
          // `aria-invalid` is a global ARIA property — the waiver and its
          // reasoning sit on the `<input>` tag above, where the rule reports.
          aria-invalid={hasError || undefined}
          disabled={isDisabled}
          required={isRequired}
          onChange={handleChange}
          {...inputProps}
        />
        {/* Every one of these is a *sibling* of the input. `peer-*` compiles
            to a general-sibling selector (`.peer:checked ~ …`), so a dot
            nested inside the circle would never have matched. */}
        <span
          aria-hidden="true"
          className={classNames(
            "pointer-events-none absolute inset-0 rounded-[inherit] border-2 transition-colors duration-150",
            restTint || surface.fill,
            // The error border replaces the variant's outright rather than
            // layering over it — two plain `border-{c}` classes are the same
            // specificity, so the winner would be emission order. The hover
            // rim drops out with it too: an invalid option hovers rose, not
            // tone. And the rim is the state's own hue, not the variant's
            // grey — the `:not(:checked):not(:disabled)` guard inside it is
            // what keeps a checked circle's `-700` ring and a disabled
            // circle's grey from being hovered away. See
            // `getRadioHoverTokens`.
            hasError
              ? "border-rose-400 dark:border-rose-500"
              : classNames(surface.border, hoverRim),
            checkedRing,
            tokens.ring,
            "peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-neutral-900",
            // Border only — the lesson Checkbox learned the hard way: a
            // `peer-disabled:bg-neutral-100` here is a same-specificity fight
            // with the checked tokens and wins, so a disabled *selected*
            // option would lose its ring colour while the row's `opacity-60`
            // already says "disabled".
            "peer-disabled:border-neutral-200 dark:peer-disabled:border-neutral-700",
            inputClassName,
          )}
        />
        <span
          aria-hidden="true"
          className={classNames(
            // `inset-0` + `m-auto` centres a fixed-size disc without a
            // wrapper — a wrapper would demote the dot below sibling range and
            // the `peer-checked:` rules would stop matching it.
            "pointer-events-none absolute inset-0 m-auto scale-50 rounded-full opacity-0 transition-[opacity,transform] duration-150 peer-checked:scale-100 peer-checked:opacity-100",
            sizeStyles.dot,
            dotTokens,
          )}
        />
      </span>
    );

    const descriptionNode = description ? (
      <span
        id={descriptionId}
        className={classNames(
          sizeStyles.description,
          descriptionPlacement === "bottom" && "block",
          surfaceText.muted,
        )}
      >
        {description}
      </span>
    ) : null;

    const text =
      label || descriptionNode ? (
        <span
          className={classNames(
            "min-w-0",
            /* Same reasoning as `Checkbox`: `fullWidth` must grow the label
               column, not just the wrapper, or a label that lays itself out
               has no free space to spend. */
            isFullWidth && "grow",
            descriptionPlacement === "inline"
              ? "flex flex-wrap items-center gap-x-1.5"
              : "flex flex-col gap-0.5",
          )}
        >
          {label && (
            <span
              className={classNames(
                sizeStyles.label,
                "font-medium",
                surfaceText.heading,
              )}
            >
              {label}
              {isRequired && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 text-rose-500 dark:text-rose-400"
                >
                  *
                </span>
              )}
            </span>
          )}
          {descriptionNode}
        </span>
      ) : null;

    return (
      <span
        className={classNames(
          "inline-flex flex-col",
          isFullWidth && "flex w-full",
          className,
        )}
      >
        <label
          className={classNames(
            "group flex items-start",
            controlAlign === "right" && "flex-row-reverse justify-between",
            sizeStyles.gap,
            isFullWidth && "w-full",
            isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
          )}
        >
          {control}
          {text}
        </label>

        {validationMessage && (
          <span
            id={messageId}
            className={classNames(
              "mt-1 block",
              sizeStyles.description,
              hasError && "text-rose-500 dark:text-rose-400",
              validationStatus === "success" &&
                "text-emerald-600 dark:text-emerald-400",
              validationStatus === "none" && surfaceText.muted,
            )}
          >
            {validationMessage}
          </span>
        )}
      </span>
    );
  },
);

Radio.displayName = "Radio";

export default Radio;
