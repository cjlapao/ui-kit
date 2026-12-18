import React from "react";
import type { KeyboardBinding } from "../../shared/A11ySections";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { DatePickerPlayground } from "./DatePickerPlayground";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import SingleAndRange from "./examples/SingleAndRange";
import singleAndRangeCode from "./examples/SingleAndRange.tsx?raw";
import Constraints from "./examples/Constraints";
import constraintsCode from "./examples/Constraints.tsx?raw";
import Inline from "./examples/Inline";
import inlineCode from "./examples/Inline.tsx?raw";
import Validation from "./examples/Validation";
import validationCode from "./examples/Validation.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import FormFieldExample from "./examples/FormField";
import formFieldCode from "./examples/FormField.tsx?raw";

export const VALUE_PROPS = [
  {
    name: "selectionMode",
    type: '"single" | "range"',
    default: '"single"',
    description:
      "Range picks a window; a second pick before the start restarts the range instead of dead-ending. `multiple` and time picking are deliberately not in v1 — the value type already leaves room for a `Date[]`.",
  },
  {
    name: "value",
    type: "Date | [Date, Date | null] | null",
    description:
      "Real `Date` objects, never strings. It replaces the native input `value`, which is `Omit`ted from the prop type rather than shadowed.",
  },
  {
    name: "defaultValue",
    type: "Date | [Date, Date | null] | null",
    description: "The opening value of an uncontrolled field.",
  },
  {
    name: "onChange",
    type: "(value: DatePickerValue) => void",
    description:
      "Every commit: a calendar pick, a typed date that parsed, Today, Clear. A date that does not parse is not a commit — it goes to `onInvalidInputChange` instead.",
  },
  {
    name: "dateFormat",
    type: "string",
    default: '"MMM d, yyyy"',
    description:
      "date-fns tokens for the text in the field, and the pattern typed text is parsed against. Month and weekday names for that parsing come from the active locale; the names the field prints do not — see Internationalization. Until the view ladder needed the name this was `format`: passing a token through `format` still works and always will, and `dateFormat` is the one that wins when a half-migrated caller passes both.",
  },
  {
    name: "minDate / maxDate",
    type: "Date | string",
    description:
      "The edges of the selectable window. Days outside it stay in the grid and are refused, not removed — a calendar that loses rows is a calendar you cannot read.",
  },
  {
    name: "disabledDays",
    type: "number[]",
    description: "Never-selectable weekdays, in `getDay()` numbering (0 = Sunday).",
  },
  {
    name: "disabledDates",
    type: "Date[] | ((date: Date) => boolean)",
    description: "Never-selectable dates, or the predicate that decides.",
  },
  {
    name: "weekStartsOn",
    type: "0 | 1",
    default: "1 (Monday)",
    description: "Which column the week opens on — headers and cells both move.",
  },
  {
    name: "showOtherMonths",
    type: "boolean",
    default: "true",
    description:
      "Whether the leading and trailing days of the neighbouring months are printed. Off, the cells stay and their contents are blank.",
  },
  {
    name: "selectOtherMonths",
    type: "boolean",
    default: "false",
    description:
      "Whether those days answer to a click — a separate switch, because showing them and accepting them are different promises.",
  },
  {
    name: "showClear",
    type: "boolean",
    default: "false",
    description:
      "The clear icon in the field. It is drawn only while a value is set, never when the field is disabled, and never in `inline` mode.",
  },
  {
    name: "showButtonBar",
    type: "boolean",
    default: "false",
    description:
      "Today and Clear under the grid. They follow the field’s surface, tone and size — with a glass panel taking precedence over the field’s variant — rather than the card’s.",
  },
  {
    name: "inline",
    type: "boolean",
    default: "false",
    description:
      "The calendar in the page: no input, no icons, no overlay, and no dialog role on the card, because nothing is floating.",
  },
  {
    name: "showOnFocus",
    type: "boolean",
    default: "true",
    description:
      "Focus opens the overlay. `readonly` and `disabled` both refuse the opening, so a field that cannot be typed in does not jump out at the reader either.",
  },
  {
    name: "appendTo",
    type: '"body" | "self"',
    default: '"body"',
    description:
      "`body` portals the overlay to `document.body` and positions it with the same hook `Picker` uses; `self` keeps it a positioned child of the field, for callers who own the stacking themselves.",
  },
  {
    name: "hideOnSelect",
    type: "boolean",
    default: "true",
    description: "Close the overlay after one day is picked.",
  },
  {
    name: "hideOnRangeSelection",
    type: "boolean",
    default: "false",
    description:
      "Close it when a range is complete instead — the reader usually wants to nudge an edge afterwards.",
  },
  {
    name: "minDate",
    type: "Date | string",
    description:
      "The earliest day the grid hands back. A day outside the window is still drawn — an empty month would make the month look wrong — but it is greyed, refuses the click and is stepped over by the arrows. A string is read as the component reads it, so a typed `2026-06-04` works.",
  },
  {
    name: "maxDate",
    type: "Date | string",
    description:
      "The latest day the grid hands back, with the same manners as the lower edge. Both edges together decide which days the calendar will accept, and which it will only show.",
  },
] as const;

export const FIELD_PROPS = [
  {
    name: "format",
    type: "ComponentFormat",
    default: '"desktop"',
    description:
      "The theme engine&rsquo;s shared ladder (`COMPONENT_FORMATS`), not a DatePicker-private list. Nothing is dropped at any rung — `tablet` and `mobile` draw the same grid, the same weekday header, the same month and year views and the same Today/Clear bar; what changes is where the calendar lives and how big its targets are. `desktop` is the component as it has always been: the card hung under the field at the ceiling the card has, every part sized by `size`. `tablet` leaves the card where it is and floors the targets — day cells, month and year tiles, the month navigation, the two title buttons and the field&rsquo;s own icons all stand on the pointer&rsquo;s 40px — and each glyph grows a step inside the box it sits in (20px to 24px at the default `size`), with the 8px margin in front of the trailing buttons let go, because a floored box holding a small glyph and still carrying the margin that once separated two small boxes is exactly what makes a thumb-sized field look like it has more padding inside it than the desktop one. The field&rsquo;s own vertical padding steps out at both rungs too, because the floored button lives inside it: leave it on and the field is 44px of button plus 8px above and below — a third taller than desktop, and reading as padded rather than thumb-sized. The horizontal inset never moves: `px-3`, 12px, on every rung, which is why the text&rsquo;s left edge lines up across all three. `mobile` takes the calendar off the anchor and lays it on the bottom edge of the viewport: full-bleed, capped at 72% of the height, a grabber above the header, a scrim of its own and the page held still behind it, with the day cells as wide as the phone&rsquo;s seven columns allow and the input at 16px so iOS will not zoom on focus. `inline` and `appendTo=\"self\"` keep their own surfaces at every rung — a calendar that is part of the page has no bottom edge to move to. The prop is also still the date token it used to be, so its declared type is `ComponentFormat | string`: a rung name selects the ladder, anything else is the token whose canonical home is now `dateFormat`.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "The shared xs–xl scale. The box, the icons and the footer buttons all read it.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The accent for the focus border and ring, the icons, the gradient glow and the selected days.",
  },
  {
    name: "color",
    type: "TrueColor",
    description: "An alias for `tone`, so the field takes the same name as `Input`.",
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"flat"',
    description:
      "The surface the field wears, drawn from the same token tables `Input` uses.",
  },
  {
    name: "inputFillTone",
    type: "TrueColor",
    default: 'the variant’s own fill',
    description:
      "The hue the fill alone wears when it should disagree with `tone`. Focus, icons and the glow stay on `tone`, and the calendar keeps following `panelTone`, so a rose-filled field still focuses blue and still marks the grid in blue.",
  },
  {
    name: "glowIntensity",
    type: "GlowIntensity",
    default: '"subtle"',
    description:
      "How loud the `gradient` variant’s halo is; unset, it follows `--surface-glow-intensity`.",
  },
  {
    name: "gradientFrom / gradientTo",
    type: "string",
    default: "the tone’s 600 and 400",
    description: "The two ends of that halo’s gradient.",
  },
  {
    name: "validationStatus",
    type: "ValidationStatus",
    default: '"none"',
    description:
      "The shared cue. It paints the border, the text and — for `error` only — `aria-invalid` on the input.",
  },
  {
    name: "leadingIcon",
    type: "string | ReactElement",
    description: "An icon name or your own element, before the text.",
  },
  {
    name: "unstyled",
    type: "boolean",
    default: "false",
    description: "Drop the surface, the focus ring and the status classes — what `InputGroup` uses.",
  },
  {
    name: "className / inputClassName",
    type: "string / string",
    description:
      "Classes for the field box — the element carrying border, fill and radius — and for the inner `input` itself.",
  },
  {
    name: "readonly / disabled",
    type: "boolean",
    default: "false",
    description:
      "There is no `loading` on purpose: a date is chosen, not fetched, so an async value arrives through `value` like any other and the calendar has no state worth waiting into.",
  },
  {
    name: "panelVariant",
    type: '"auto" | SurfaceVariant',
    default: '"auto"',
    description:
      "The card’s own surface. `auto` follows the field’s variant through the shared map: `flat` gets an outlined card, `elevated` and `gradient` an elevated one, `ghost` and `underline` a subtle card, `glass` a glass one.",
  },
  {
    name: "panelTone",
    type: '"auto" | SurfaceTone',
    default: '"auto"',
    description:
      "The card’s own tint. `auto` resolves to no tint at all — the field’s accent already lives in the selected days, and a card that followed the hue would stack a second one on top.",
  },
  {
    name: "panelCorner",
    type: "SurfaceCorner",
    default: '"auto"',
    description: "The card’s corner; `auto` reads the theme’s container corner rather than pinning a radius.",
  },
  {
    name: "panelClassName",
    type: "string",
    description: "Classes added to the card.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Force the card’s first nested-panels depth step — the tinted-card-on-matching-background fix.",
  },
  {
    name: "ariaLabel",
    type: "string",
    default: 'the `placeholder`, or "Date"',
    description: "The field’s accessible name.",
  },
  {
    name: "panelAriaLabel",
    type: "string",
    default: "derived from the mode",
    description: "The card’s name, otherwise the catalog’s “Choose a date” or “Choose a date range”.",
  },
  {
    name: "todayButtonLabel / clearButtonLabel",
    type: "ReactNode / ReactNode",
    default: '"Today" / "Clear"',
    description: "The footer copy, from the catalog by default.",
  },
  {
    name: "onShow / onHide",
    type: "() => void",
    description:
      "Fired when the overlay’s enter and leave animations end, so they mean ‘shown’ and ‘gone’ rather than ‘asked’.",
  },
  {
    name: "onInvalidInputChange",
    type: "(text: string) => void",
    description:
      "The raw text while it cannot be parsed — the field flags it in muted rose and resets on blur; this is the hook for lifting it into a `FormField`.",
  },
  {
    name: "placeholder",
    type: "string",
    description:
      "What the field says while it is empty. It is also the name the input carries for a screen reader unless <C>ariaLabel</C> is given, so a prompt written for the eye is doing a second job.",
  },
  {
    name: "readonly",
    type: "boolean",
    default: "false",
    description:
      "Keystrokes are refused and focus no longer opens the calendar. The field is not inert: the calendar button still opens it, because a read-only value is a value the reader may well want to change by picking it.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "The field, both icon buttons and the whole grid are taken out of the tab order, and the field dims. With it on, the clear icon is not drawn at all — there is nothing to clear from a field that cannot answer.",
  },
] as const;

export const CATALOG_PROPS = [
  {
    name: "kit.datepicker.today",
    type: "string",
    default: '"Today"',
    description: "The footer button that commits today.",
  },
  {
    name: "kit.datepicker.clear",
    type: "string",
    default: '"Clear"',
    description: "The footer button that empties the field.",
  },
  {
    name: "kit.datepicker.chooseMonth",
    type: "string",
    default: '"Choose month"',
    description: "The name of the twelve-month group.",
  },
  {
    name: "kit.datepicker.chooseYear",
    type: "string",
    default: '"Choose year"',
    description: "The name of the ten-year group.",
  },
  {
    name: "kit.datepicker.chooseMonthNow",
    type: "string",
    default: '"Choose month, now {month} {year}"',
    description:
      "What the month switcher is named, so a reader hears which month it currently stands on.",
  },
  {
    name: "kit.datepicker.chooseYearNow",
    type: "string",
    default: '"Choose year, now {year}"',
    description: "The same, for the year switcher.",
  },
  {
    name: "kit.datepicker.panelAriaLabel",
    type: "string",
    default: '"Choose a date"',
    description: "The card’s name — and the toggle button’s, which is what makes it findable.",
  },
  {
    name: "kit.datepicker.panelAriaLabelRange",
    type: "string",
    default: '"Choose a date range"',
    description: "The same pair of names, in range mode.",
  },
  {
    name: "kit.datepicker.accessibleNameFallback",
    type: "string",
    default: '"Date"',
    description: "The field’s name when it has neither `ariaLabel` nor a `placeholder`.",
  },
  {
    name: "kit.date.weekdays / weekdaysShort",
    type: "string[]",
    default: "derived from the locale",
    description:
      "The seven column headers. A complete override only — otherwise the names are derived per locale, with English as the last resort.",
  },
  {
    name: "kit.date.months / monthsShort",
    type: "string[]",
    default: "derived from the locale",
    description:
      "The header’s month name and the twelve month cells, through the same rule.",
  },
] as const;

const DAY_NAME =
  'format(cell.date, "EEEE, MMMM d, yyyy") → "Friday, June 12, 2026"';

export const DatePickerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="DatePicker"
      description="A date field that parses formatted dates plus a real Panel calendar — single and range selection, month/year views, constraints and keyboard navigation."
    />
    <DatePickerPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Variants"
        description="The six field surfaces — the calendar panel is a real Panel with its own surface scale."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Single and range"
        description="Single picks a day; range picks a window. A second pick before the start restarts the range, PrimeVue-style."
        code={singleAndRangeCode}
        filename="SingleAndRange.tsx"
      >
        <SingleAndRange />
      </ExampleCard>
      <ExampleCard
        title="Constraints"
        description="min/max windows, disabled weekdays and predicate-disabled days. Out-of-constraint cells are disabled, not hidden."
        code={constraintsCode}
        filename="Constraints.tsx"
      >
        <Constraints />
      </ExampleCard>
      <ExampleCard
        title="Inline"
        description="The calendar rendered in place — no input, no overlay, no portal."
        code={inlineCode}
        filename="Inline.tsx"
      >
        <Inline />
      </ExampleCard>
      <ExampleCard
        title="Validation"
        description="The shared validation status paints the field and publishes aria-invalid; unparseable text is flagged and reset on blur."
        code={validationCode}
        filename="Validation.tsx"
      >
        <Validation />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared xs–xl scale — the field and its calendar line up with every other control."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours — the selected day takes the tone’s solid fill, in light and dark."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="FormField"
        description="Labels, descriptions and the field, wired the same way as every other form control."
        code={formFieldCode}
        filename="FormField.tsx"
      >
        <FormFieldExample />
      </ExampleCard>
    </section>

    <PropsTable title="The value" props={[...VALUE_PROPS]} />
    <PropsTable title="The field and the card" props={[...FIELD_PROPS]} />
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Everything else spreads onto the inner <C>&lt;input&gt;</C> — the same
      contract as <C>Input</C>, minus the native <C>value</C>, <C>defaultValue</C>{" "}
      and <C>onChange</C>, which the date-based ones replace rather than shadow,
      and minus <C>size</C>, <C>color</C> and <C>className</C>, which mean
      something else here.
    </p>

    <PropsTable title="The names the catalog supplies" props={[...CATALOG_PROPS]} />
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Six strings are English whatever the locale is: the nav buttons read{" "}
      <C>“Previous month”</C> and <C>“Next month”</C>, or the year and decade
      wording in those two views, the year grid’s title is a decade range joined
      by an en dash, the grid is named <C>“Calendar”</C>, and the field’s own
      clear icon reads <C>“Clear date”</C> or <C>“Clear date range”</C>. None of
      them has a key yet, so none of them can be overridden — pass{" "}
      <C>panelAriaLabel</C>, <C>todayButtonLabel</C> and{" "}
      <C>clearButtonLabel</C> for the copy that can be.
    </p>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The field is a native <C>&lt;input&gt;</C> with{" "}
          <C>aria-haspopup="dialog"</C> and, while the calendar is up,{" "}
          <C>aria-controls</C>. Its name is <C>ariaLabel</C>, then the{" "}
          <C>placeholder</C>, then the catalog’s <C>"Date"</C>. The component’s
          own attributes are written after the foreign-prop spread, so an{" "}
          <C>aria-label</C> or <C>aria-labelledby</C> you pass wins and the
          derived name is dropped rather than fighting it.{" "}
          <C>aria-invalid</C> appears only for <C>validationStatus="error"</C>.
        </p>
        <p>
          The input cannot carry <C>aria-expanded</C> — the textbox role does not
          support it — so the icon button beside it carries the expanded state,
          the same <C>aria-controls</C>, and the catalog name that makes it
          findable: “Choose a date”, or “Choose a date range”. The card itself is{" "}
          <C>role="dialog"</C> under that name; <C>inline</C> drops the role,
          because an inline calendar is not a dialog.
        </p>
        <p>
          The grid is a <C>&lt;table&gt;</C> given <C>role="grid"</C> and named{" "}
          <C>"Calendar"</C>. Each day is a <C>&lt;td&gt;</C> — an implicit
          gridcell — and <C>aria-selected</C> lives on that cell, because a{" "}
          <C>button</C> cannot carry it; inside sits the button the reader
          actually presses, named with the whole date. One cell at a time has a{" "}
          <C>tabIndex</C> of <C>0</C> and the rest <C>-1</C>, so the grid is a
          single stop in the tab order no matter how many days it shows. The
          month and year switchers are named buttons that say which month or year
          they currently stand on.
        </p>
        <A11yCode
          filename="What a reader hears"
          code={`input            aria-haspopup="dialog"  aria-controls="…"  name=«Departure»
button             name="Choose a date"  aria-expanded  aria-controls="…"
dialog             name="Choose a date"
  button           name="Previous month"
  button           name=«Choose month, now June 2026»
  button           name="Next month"
  table role="grid" name="Calendar"
    td aria-selected          ← the gridcell holds the selection
      button tabIndex=0        name=«Friday, June 12, 2026»
    td
      button tabIndex=-1       name=«Saturday, June 13, 2026»
  button           name="Today"   button name="Clear"   ← only with showButtonBar`}
        />
        <p>
          A day’s name is built by the same call that prints the day’s number, so
          it always says the whole date — but note where those names come from in
          Internationalization.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Two sets of keys, because there are two things to drive: the field,
          where the text is typed, and the grid, which is one roving tab stop.
          Stepping in the grid skips days it will not accept and keeps walking,
          and an arrow that runs off the edge of the month turns the month
          instead of dropping the reader in an empty cell.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["↓"],
              action: (
                <>
                  In the field: open the calendar and land on its active cell; if
                  it is already up, move focus to that cell.
                </>
              ),
            },
            {
              keys: ["enter"],
              action: (
                <>
                  In the field: parse the text and commit it, closing the
                  calendar. On a cell: pick that day.
                </>
              ),
            },
            {
              keys: ["esc"],
              action: <>Close the calendar; from the grid, focus returns to the field.</>,
            },
            {
              keys: ["tab"],
              action: (
                <>
                  In the field: close the calendar and let native tabbing carry
                  on. In the calendar: cycle its focusables — nav buttons,
                  switchers, cells, footer — without escaping to the page.
                </>
              ),
            },
            {
              keys: ["↑", "↓", "←", "→"],
              action: (
                <>
                  Walk days. Unselectable days are stepped over; at an edge the
                  month turns and focus lands on the new month’s active cell.
                </>
              ),
            },
            {
              keys: ["pgup", "pgdn"],
              action: <>Previous and next month from the grid.</>,
            },
            {
              keys: ["shift", "pgup", "pgdn"],
              action: <>Previous and next year, from the grid.</>,
            },
            {
              keys: ["home", "end"],
              action: (
                <>
                  Jump toward the near and far end of the current week. The step
                  counter starts one cell past the edge it is aiming at, so a
                  week whose edge day is selectable stops on the cell after it —
                  the second day, or the second-to-last — and unselectable days
                  in between are stepped over. The month and year views answer
                  to the arrows and the Page keys only.
                </>
              ),
            },
            {
              keys: ["↑", "↓", "←", "→", "pgup", "pgdn"],
              action: (
                <>
                  In the month view the arrows walk the twelve names three to a
                  row and cross the year at the edges, where PageUp and PageDown
                  step a year; in the year view they walk ten two to a row, and
                  Page keys and the edges move a decade.
                </>
              ),
            },
          ] satisfies KeyboardBinding[]}
        />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Four things follow the locale. The footer’s Today and Clear, both group
          names, the card’s name and the field’s fallback name are the catalog’s{" "}
          <C>kit.datepicker.*</C> keys, identical in shape across the built-in
          locales. The header’s month name and the twelve month cells read{" "}
          <C>kit.date.months</C>, falling back to names derived from the locale.
          The seven column headers do the same through <C>kit.date.weekdays</C>.
          And what a reader types is parsed against the locale’s month and weekday
          spellings first, so “24. Dezember 2026” commits against a pattern that
          can hold it.
        </p>
        <p>
          Two things do not follow it. The text the field prints is date-fns’
          <C>format</C> function with no locale passed, so <C>“MMM d, yyyy”</C>{" "}
          renders{" "}
          <C>"Jun 12, 2026"</C> in every language. Each day cell’s name is built
          the same way, from one pattern of its own:{" "}
        </p>
        <A11yCode filename="The day cells' names" code={DAY_NAME} />
        <p>
          That leaves a French reader hearing English day names, which is the
          honest state of the component: date-fns has a locale option, the kit
          does not pass one here. Until it does, a page that needs named days in
          its own language should say so in <C>panelAriaLabel</C>, and treat the
          cells as numbers.
        </p>
      </A11yTopic>

      <A11yTopic title="Typing a date">
        <p>
          The field takes keystrokes, which a calendar alone would not. Text is
          parsed as it is typed: a parse that works commits at once and moves the
          grid to that month, so the reader can type a date without opening
          anything. A parse that fails is not swallowed — the text turns muted
          rose, <C>onInvalidInputChange</C> gets the raw string, and blur resets
          the field to the formatted value it actually holds. Nothing half-typed
          reaches <C>onChange</C>.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default DatePickerPage;
