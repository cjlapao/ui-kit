import classNames from "classnames";
import React, { type ReactNode, useId } from "react";
import { VALIDATION_STATUSES, type ValidationStatus } from "../theme/Theme";
import type { ControlSize } from "../theme/Theme";
import { useSurfaceText } from "../contexts/SurfaceContext";
import { useFieldRow } from "../contexts/FieldRowContext";

export type FormFieldLayout = "stacked" | "inline";
/** The shared field-status scale. Was a bare union with no runtime list, so
 *  a demo could not enumerate it. */
export const FORM_FIELD_VALIDATION_STATUSES = VALIDATION_STATUSES;
export type FormFieldValidationStatus = ValidationStatus;
export type FormFieldWidth = "auto" | "full";

export interface FormFieldProps {
  label?: ReactNode;
  /** Explicit id of the control. Otherwise taken from the child, or generated. */
  labelFor?: string;
  /** Longer copy under the label. */
  description?: ReactNode;
  /** Muted note under the control. Replaced by `error` when one is present. */
  hint?: ReactNode;
  /** Muted note under the control, always shown — even alongside an `error`. */
  helpText?: ReactNode;
  error?: ReactNode;
  /** Defaults to `"error"` when `error` is set, otherwise `"none"`. */
  validationStatus?: FormFieldValidationStatus;
  required?: boolean;
  optionalLabel?: ReactNode;
  labelAction?: ReactNode;
  layout?: FormFieldLayout;
  /** Type scale for the label and the notes. @default "md" */
  size?: ControlSize;
  children: ReactNode;
  className?: string;
  width?: FormFieldWidth;
}

// Error and success stay put: a saturated rose or emerald reads on any
// surface. The neutral copy is the part that disappears on glass, so it comes
// from the surface instead.
const errorColor = "text-rose-600 dark:text-rose-400";
const successColor = "text-emerald-600 dark:text-emerald-400";

/** Label and note sizes, on the shared control scale. */
const sizeTokens: Record<ControlSize, { label: string; note: string }> = {
  xs: { label: "text-xs", note: "text-xs" },
  sm: { label: "text-sm", note: "text-xs" },
  md: { label: "text-sm", note: "text-sm" },
  lg: { label: "text-base", note: "text-sm" },
  xl: { label: "text-lg", note: "text-base" },
};

/**
 * The note half of the scale, exported so field-level notes that live outside
 * `FormField` (a `SlugInput` slug line, say) sit on the same type scale and
 * the two cannot drift apart one edit at a time.
 */
export const FORM_FIELD_NOTE_TOKENS = sizeTokens;

type ChildElementProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean;
};

const FormField: React.FC<FormFieldProps> = ({
  label,
  labelFor,
  description,
  hint,
  error,
  validationStatus,
  required = false,
  optionalLabel,
  labelAction,
  layout = "stacked",
  size = "md",
  children,
  className,
  helpText,
  width = "auto",
}) => {
  const fieldId = useId();
  const sizeToken = sizeTokens[size] ?? sizeTokens.md;
  const surface = useSurfaceText();
  // Inside a FieldRow the three blocks (label, control, notes) are placed
  // directly on the row's shared bands; the flex-era spacer that faked this
  // alignment is dead weight there — the 1fr control band owns the slack.
  const { inRow } = useFieldRow();

  const childElement = React.isValidElement(children)
    ? (children as React.ReactElement<ChildElementProps>)
    : null;

  const controlId = labelFor ?? childElement?.props?.id ?? `field-${fieldId}`;

  // An `error` implies the invalid state; requiring both props to be set meant
  // a field could show an error message without ever being marked invalid.
  const status: FormFieldValidationStatus =
    validationStatus ?? (error ? "error" : "none");

  const descriptionId = description ? `${controlId}-description` : undefined;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const helpId = helpText ? `${controlId}-help` : undefined;

  const describedBy = [descriptionId, helpId, errorId, hintId]
    .filter(Boolean)
    .join(" ")
    .trim();

  // Always clone, not just when there is something to describe. The label's
  // `htmlFor` points at `controlId`, so skipping the clone left the label
  // pointing at an id that did not exist anywhere in the document — the field
  // had a visible label that was not associated with its control.
  const child = childElement
    ? React.cloneElement(childElement, {
        id: controlId,
        ...(describedBy
          ? {
              "aria-describedby": classNames(
                childElement.props["aria-describedby"],
                describedBy,
              ),
            }
          : {}),
        ...(status === "error" ? { "aria-invalid": "true" as const } : {}),
        // The asterisk is aria-hidden decoration — without this the required
        // state was visual only, invisible to exactly the users a form
        // notices most about.
        ...(required ? { "aria-required": true } : {}),
      })
    : children;

  const layoutClasses =
    layout === "inline"
      ? "sm:grid sm:grid-cols-3 sm:items-start sm:gap-6"
      : inRow
        // The FieldRow item and the subgrid in one element: the label,
        // control and notes children below auto-place onto the row's
        // shared `auto 1fr auto` bands.
        ? "grid [grid-row:span_3] [grid-template-rows:subgrid]"
        : "flex flex-col gap-2 justify-start h-full";

  const widthClasses = width === "full" ? "w-full" : "w-auto";

  // Always a column. Stacked used to be `flex items-center justify-between`,
  // which laid the label, the description and the action out as a *row* — so a
  // field with a description showed it beside the label instead of under it.
  const labelWrapperClasses =
    layout === "inline" ? "sm:col-span-1 flex min-w-0 flex-col" : "flex min-w-0 flex-col";

  const controlWrapperClasses =
    layout === "inline" ? "sm:col-span-2 mt-2 min-w-0 sm:mt-0" : "flex min-w-0 flex-col gap-2";

  // Stacked grows a spacer between the label block and the control. In a
  // multi-column FormLayout row every field stretches to the row's height, so
  // the field with less top matter (no description, say) gets a taller spacer
  // and its control still starts exactly where its row neighbour's does — the
  // Role-beside-Email misalignment was a content-height bug, not an
  // alignment-prop bug.
  const spacerClasses =
    layout === "inline" || inRow ? undefined : "grow min-h-0";

  const hintTone =
    status === "error"
      ? errorColor
      : status === "success"
        ? successColor
        : surface.muted;

  return (
    <div className={classNames("min-w-0", layoutClasses, widthClasses, className)}>
      <div className={labelWrapperClasses}>
        {(label || optionalLabel || (labelAction && layout === "stacked")) && (
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {label && (
                <label
                  htmlFor={controlId}
                  className={classNames(
                    "min-w-0 break-words font-medium",
                    surface.heading,
                    sizeToken.label,
                  )}
                >
                  {label}
                  {required && (
                    <span
                      className="ml-1 text-rose-500 dark:text-rose-400"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  )}
                </label>
              )}
              {!required && optionalLabel && (
                <span className={classNames(surface.muted, sizeToken.note)}>
                  {optionalLabel}
                </span>
              )}
            </div>
            {/* Stacked puts the action opposite the label; inline stacks it
                under the description, where there is room. */}
            {labelAction && layout === "stacked" && <div>{labelAction}</div>}
          </div>
        )}
        {description && (
          <p
            id={descriptionId}
            className={classNames("mt-1", sizeToken.note, surface.description)}
          >
            {description}
          </p>
        )}
        {labelAction && layout === "inline" && (
          <div className="mt-2 sm:mt-4">{labelAction}</div>
        )}
      </div>

      {layout === "stacked" && !inRow && (
        <div aria-hidden className={spacerClasses} />
      )}
      <div
        className={classNames(
          layout === "inline" && "h-full",
          controlWrapperClasses,
        )}
      >
        <div className="flex h-full min-w-0 grow flex-col gap-2">{child}</div>
      </div>
      {(helpText || error || hint) && (
        <div className="flex flex-col gap-1">
          {helpText && (
            <p
              id={helpId}
              className={classNames(sizeToken.note, surface.muted)}
            >
              {helpText}
            </p>
          )}
          {error ? (
            <p id={errorId} className={classNames(sizeToken.note, errorColor)}>
              {error}
            </p>
          ) : hint ? (
            <p id={hintId} className={classNames(sizeToken.note, hintTone)}>
              {hint}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
};

// FieldRow identifies its field children by this to place them on the
// shared bands (a wrapper div in the consumer's JSX is a bare control-band
// child, which would misalign the whole field).
FormField.displayName = "FormField";

export default FormField;
