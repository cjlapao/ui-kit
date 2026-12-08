import {
  ColorSwatches,
  type OptionRowTone,
  type TrueColor,
} from "@cjlapao/ui-kit";
import { Control } from "./PlaygroundPanel";

/**
 * A hue picker with an `Auto` exit.
 *
 * `activeTone`, `pulseTone` and `checkboxTone` all default to whatever the card
 * already wears, and a swatch row alone cannot say that: `undefined` is a
 * decision here, not the absence of one, so it gets a control of its own
 * (the same shape `SurfaceToneSwatches` gives `none`).
 */
export function HueSwatches({
  value,
  onSelect,
  autoLabel = "Auto — the card's own hue",
  autoSelected,
}: {
  value?: TrueColor;
  onSelect: (value?: TrueColor) => void;
  /** Names what auto means for this prop, since it differs between them. */
  autoLabel?: string;
  autoSelected?: boolean;
}) {
  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-pressed={autoSelected ?? value === undefined}
        onClick={() => onSelect(undefined)}
        className={`rounded-md border px-3 py-1 text-xs ${
          (autoSelected ?? value === undefined)
            ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
            : "border-neutral-300 dark:border-neutral-700"
        }`}
      >
        {autoLabel}
      </button>
      <ColorSwatches
        selectable
        size="sm"
        value={value}
        onSelect={onSelect}
        defaultExpanded
      />
    </div>
  );
}

export function HueControl({
  label,
  value,
  onChange,
  autoLabel,
}: {
  label: string;
  value?: TrueColor;
  onChange: (value?: TrueColor) => void;
  autoLabel?: string;
}) {
  return (
    <Control label={label}>
      <HueSwatches value={value} onSelect={onChange} autoLabel={autoLabel} />
    </Control>
  );
}

/**
 * The `optionHoverTone` control the popup-family playgrounds share.
 *
 * Hover has three decisions a swatch row cannot express on its own: unset
 * (the neutral `POPUP_ROW_WASH` blend), the literal `"selected"` (follow the
 * selected hue), or a hue of its own. Same shape as `HueSwatches`, with the
 * follow-the-selection option wearing its own button next to Auto.
 */
export function HoverHueControl({
  label,
  value,
  onChange,
  autoLabel = "Auto — the neutral blend",
  followLabel = '"Selected" — follow the selected hue',
}: {
  label: string;
  value?: OptionRowTone;
  onChange: (value?: OptionRowTone) => void;
  /** Names what auto means for this prop, since it differs between them. */
  autoLabel?: string;
  /** Names what following the selection means for this component. */
  followLabel?: string;
}) {
  return (
    <Control label={label}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={value === undefined}
            onClick={() => onChange(undefined)}
            className={`rounded-md border px-3 py-1 text-xs ${
              value === undefined
                ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                : "border-neutral-300 dark:border-neutral-700"
            }`}
          >
            {autoLabel}
          </button>
          <button
            type="button"
            aria-pressed={value === "selected"}
            onClick={() => onChange("selected")}
            className={`rounded-md border px-3 py-1 text-xs ${
              value === "selected"
                ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                : "border-neutral-300 dark:border-neutral-700"
            }`}
          >
            {followLabel}
          </button>
        </div>
        <ColorSwatches
          selectable
          size="sm"
          value={value === "selected" ? undefined : value}
          onSelect={(hue) => onChange(hue)}
          defaultExpanded
        />
      </div>
    </Control>
  );
}
