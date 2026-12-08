import React, {
  createContext,
  useCallback,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import classNames from "classnames";
import { warnIfMissingName } from "../../../common/a11y/warn";

import { useSurfaceText } from "../contexts/SurfaceContext";
import type { ControlSize, InputVariant, TrueColor } from "../theme/Theme";
import type { RadioSize, RadioVariant } from "./Radio";
import type { RadioValidationStatus } from "./Radio";

export const RADIO_DIRECTIONS = ["vertical", "horizontal"] as const;
export type RadioDirection = (typeof RADIO_DIRECTIONS)[number];

/**
 * What a `Radio` reads when it is rendered inside a `RadioGroup`. The group
 * owns the parts a single radio cannot own by itself — the shared `name`, the
 * selected value and the defaults every option should agree on — while the
 * radio keeps drawing its own box.
 */
export interface RadioGroupContextValue {
  /** Shared native `name`; one activation per name is the browser's rule. */
  name: string;
  /** The group's current value, compared against each option's `value`. */
  value: string | undefined;
  /** Called with the option's `value` when one is activated. */
  select: (value: string) => void;
  /** Defaults for the whole option row; a `Radio`'s own prop still wins. */
  size?: RadioSize;
  variant?: RadioVariant;
  tone?: TrueColor;
  activeColor?: TrueColor;
  hoverColor?: TrueColor;
  disabled?: boolean;
  required?: boolean;
  fullWidth?: boolean;
}

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(
  null,
);

/** The same shared scales `Radio` exposes, re-exported for the group's API. */
export type RadioGroupSize = ControlSize;
export type RadioGroupVariant = InputVariant;

export interface RadioGroupProps {
  /**
   * The native `name` shared by every option. Auto-generated when omitted —
   * an unshared name splits the group into singletons the arrow keys refuse
   * to cross.
   */
  name?: string;
  id?: string;
  /** Selected option's `value`. Pass with `onValueChange` to control it. */
  value?: string;
  /** Initial selection for the uncontrolled form. @default undefined */
  defaultValue?: string;
  /** Fires with the newly selected `value` after any activation. */
  onValueChange?: (value: string) => void;
  /** Group heading, wired as the radiogroup's accessible name. */
  label?: ReactNode;
  /** Secondary copy under the heading, wired through `aria-describedby`. */
  description?: ReactNode;
  /** The `Radio` options. */
  children?: ReactNode;
  /** Stack the options, or run them in a wrapping row. @default "vertical" */
  direction?: RadioDirection;
  /** Default `size` for options that do not set their own. */
  size?: RadioGroupSize;
  /** Default `variant` for options that do not set their own. */
  variant?: RadioGroupVariant;
  /** Default `tone` for options that do not set their own. @default "blue" */
  tone?: TrueColor;
  /** Alias for `tone`. */
  color?: TrueColor;
  /**
   * Default `activeColor` — the hue the checked ring, dot and focus ring
   * wear. Options resolve it as own prop, then this, then their accent.
   */
  activeColor?: TrueColor;
  /**
   * Default `hoverColor` — the hue the unchecked circle's hover rim wears.
   * Options resolve it as own prop, then this, then their accent.
   */
  hoverColor?: TrueColor;
  /** Disables every option; individual `Radio`s can still disable themselves. */
  disabled?: boolean;
  /**
   * Marks every option `required`, which on same-named radios the browser
   * reads as "pick one of these", and mirrors `aria-required` on the group.
   */
  required?: boolean;
  /** Stretch the group and let each row own its width. */
  fullWidth?: boolean;
  /**
   * Group-level validation, matching `Input`'s. `error` tints the message and
   * sets `aria-invalid` on the group — the options themselves stay clean.
   * @default "none"
   */
  validationStatus?: RadioValidationStatus;
  /** Message shown under the options, tinted by `validationStatus`. */
  validationMessage?: ReactNode;
  className?: string;
  "aria-label"?: string;
}

/**
 * `Radio` + `RadioGroup` is the pair the platform cannot give you as one
 * element: a radio only *means* something inside a group — one shared `name`,
 * one selected `value`, and arrow keys that move the selection between the
 * options. The group supplies all three and renders the heading, the
 * description and the validation message around them; the browser does the
 * keyboarding, because every option is a real `type="radio"` input under
 * `Radio`'s drawn circle.
 */
const RadioGroup: React.FC<RadioGroupProps> = ({
  id,
  name,
  value,
  defaultValue,
  onValueChange,
  label,
  description,
  children,
  direction = "vertical",
  size,
  variant,
  tone,
  color,
  activeColor,
  hoverColor,
  disabled,
  required,
  fullWidth = false,
  validationStatus = "none",
  validationMessage,
  className,
  "aria-label": ariaLabel,
}) => {
  warnIfMissingName("RadioGroup", ariaLabel, label ?? description);
  const generatedId = useId();
  const groupId = id ?? generatedId;
  const labelId = label ? `${groupId}-label` : undefined;
  const descriptionId = description ? `${groupId}-description` : undefined;
  const messageId = validationMessage ? `${groupId}-message` : undefined;
  const surfaceText = useSurfaceText();

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string | undefined>(
    defaultValue,
  );
  const currentValue = isControlled ? value : internalValue;

  // The group's own identity seeds the shared name: a generated id that never
  // changes keeps every option in the same native radio group.
  const sharedName = useMemo(() => name ?? `radiogroup-${generatedId}`, [name, generatedId]);

  const select = useCallback(
    (next: string) => {
      if (!isControlled) setInternalValue(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const context = useMemo<RadioGroupContextValue>(
    () => ({
      name: sharedName,
      value: currentValue,
      select,
      size,
      variant,
      tone: tone ?? color,
      activeColor,
      hoverColor,
      disabled,
      required,
      fullWidth,
    }),
    [
      sharedName,
      currentValue,
      select,
      size,
      variant,
      tone,
      color,
      activeColor,
      hoverColor,
      disabled,
      required,
      fullWidth,
    ],
  );

  const hasError = validationStatus === "error";
  const describedBy =
    [descriptionId, messageId].filter(Boolean).join(" ") || undefined;

  return (
    <div
      id={id}
      role="radiogroup"
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
      aria-required={required || undefined}
      aria-label={ariaLabel}
      className={classNames(
        "inline-flex flex-col gap-2",
        fullWidth && "w-full",
        className,
      )}
    >
      {(label || description) && (
        <span className="flex flex-col gap-0.5">
          {label && (
            <span
              id={labelId}
              className={classNames(
                "text-sm font-medium",
                surfaceText.heading,
              )}
            >
              {label}
              {required && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 text-rose-500 dark:text-rose-400"
                >
                  *
                </span>
              )}
            </span>
          )}
          {description && (
            <span
              id={descriptionId}
              className={classNames("text-sm", surfaceText.muted)}
            >
              {description}
            </span>
          )}
        </span>
      )}

      <RadioGroupContext.Provider value={context}>
        <span
          className={classNames(
            direction === "horizontal"
              ? "flex flex-row flex-wrap items-start gap-4"
              : "flex flex-col gap-2",
            fullWidth && "w-full",
          )}
        >
          {children}
        </span>
      </RadioGroupContext.Provider>

      {validationMessage && (
        <span
          id={messageId}
          className={classNames(
            "mt-1 block text-sm",
            hasError && "text-rose-500 dark:text-rose-400",
            validationStatus === "success" &&
              "text-emerald-600 dark:text-emerald-400",
            validationStatus === "none" && surfaceText.muted,
          )}
        >
          {validationMessage}
        </span>
      )}
    </div>
  );
};

RadioGroup.displayName = "RadioGroup";

export default RadioGroup;
