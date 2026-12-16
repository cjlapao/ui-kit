import { useEffect, useState } from "react";
import { DatePicker } from "@cjlapao/ui-kit";
import type { DatePickerValue } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import { datePickerCode, datePickerConfig } from "./datePickerPlayground";
import { datePickerCaption } from "./datePickerStage";
import {
  CONSTRAINT_REPORT,
  FIELD_CLASS,
  INPUT_CLASS,
  PANEL_CLASS,
  STAGE_CLASS,
  VALUE_REPORT,
  appendToOf,
  ariaLabelOf,
  disabledOf,
  fillToneOf,
  dateFormatOf,
  glowOf,
  inlineOf,
  isoOf,
  maxDateOf,
  minDateOf,
  modeOf,
  otherMonthsOf,
  panelCornerOf,
  panelToneOf,
  panelVariantOf,
  placeholderOf,
  raisedOf,
  readonlyOf,
  rungOf,
  selectOtherOf,
  showBarOf,
  showClearOf,
  showOnFocusOf,
  hideOnSelectOf,
  hideOnRangeOf,
  sizeOf,
  statusOf,
  toneOf,
  valueOf,
  variantOf,
  weekStartsOnOf,
  windowOf,
} from "./datePickerFixture";

/* -------------------------------------------------------------------------- *
 * The specimen is one `DatePicker` wearing whatever the controls describe, on
 * a stage wide enough for the calendar to fall out of. It is deliberately the
 * component and nothing else: the field, the two icons, the overlay and the
 * grid are all the kit's own, so what the reader moves is what the snippet
 * prints and what the tests read.
 * -------------------------------------------------------------------------- */

const held = (value: DatePickerValue): string => {
  if (value === null || value === undefined) return "no value";
  if (Array.isArray(value)) {
    const [from, to] = value;
    if (!from && !to) return "no value";
    return `${from ? isoOf(from) : "open"} → ${to ? isoOf(to) : "open"}`;
  }
  return isoOf(value);
};

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const [value, setValue] = useState<DatePickerValue>(valueOf(state));
  const mode = modeOf(state);
  const dateFormat = dateFormatOf(state);

  // The specimen holds a June 2026 day, or the June window, because the
  // calendar needs a value to open on. Crossing modes swaps the shape.
  useEffect(() => {
    setValue(valueOf(state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <div data-stage={STAGE_CLASS} className="w-full max-w-lg">
      <div className="flex min-h-56 items-start justify-center pt-2">
        <DatePicker
          value={value}
          onChange={setValue}
          selectionMode={mode}
          dateFormat={dateFormat}
          format={rungOf(state)}
          placeholder={placeholderOf(state)}
          ariaLabel={ariaLabelOf(state)}
          size={sizeOf(state)}
          variant={variantOf(state)}
          tone={toneOf(state)}
          inputFillTone={fillToneOf(state)}
          glowIntensity={glowOf(state)}
          validationStatus={statusOf(state)}
          readonly={readonlyOf(state)}
          disabled={disabledOf(state)}
          inline={inlineOf(state)}
          appendTo={appendToOf(state)}
          showOnFocus={showOnFocusOf(state)}
          hideOnSelect={hideOnSelectOf(state)}
          hideOnRangeSelection={hideOnRangeOf(state)}
          showOtherMonths={otherMonthsOf(state)}
          selectOtherMonths={selectOtherOf(state)}
          weekStartsOn={weekStartsOnOf(state)}
          showClear={showClearOf(state)}
          showButtonBar={showBarOf(state)}
          minDate={minDateOf(state)}
          maxDate={maxDateOf(state)}
          panelVariant={panelVariantOf(state)}
          panelTone={panelToneOf(state)}
          panelCorner={panelCornerOf(state)}
          raisedSurface={raisedOf(state)}
          className={FIELD_CLASS}
          inputClassName={INPUT_CLASS}
          panelClassName={PANEL_CLASS}
        />
      </div>
      <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={VALUE_REPORT} className="font-medium">
          {held(value)}
        </span>
        {", written as "}
        <code className="font-mono text-xs">{dateFormat}</code>
        {" · "}
        <span data-report={CONSTRAINT_REPORT}>
          {windowOf(state) === null
            ? "the grid is open at both ends"
            : `the window runs ${windowOf(state)}`}
        </span>
      </p>
      <p
        data-stage-caption
        className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {datePickerCaption(state)}
      </p>
    </div>
  );
};

export function DatePickerPlayground() {
  const playground = usePlayground(datePickerConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={datePickerCode}
      filename="Departure.tsx"
      hint={
        <p>
          The value is held by the page, so a pick commits through{" "}
          <C>onChange</C> like any other control; the calendar only ever
          suggests a date. Open it with the icon button or, since{" "}
          <C>showOnFocus</C> is on by default, with a click in the text. Take{" "}
          <C>inline</C> on to see the same grid with no field and no overlay
          under it.
          {" "}Take{" "}
          <C>format</C> down to <C>mobile</C> and the calendar stops hanging off
          the field at all: it lies along the bottom edge as a sheet, on the
          thumb’s 44px floor, with <C>tablet</C> in between — the same card, the
          pointer’s 40px. The field dresses itself with the rung too: the glyphs
          inside its buttons grow a step as the boxes grow, the margin in front of
          them lets go, and the field’s own vertical padding steps out so the height
          is the floor and not the floor plus padding — which is the difference
          between a thumb-sized field and a padded one.
        </p>
      }
    />
  );
}

export default DatePickerPlayground;
