import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { ComboboxPlayground } from "./ComboboxPlayground";
import Basics from "./examples/Basics";
import basicsCode from "./examples/Basics.tsx?raw";
import RichOptions from "./examples/RichOptions";
import richOptionsCode from "./examples/RichOptions.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import InRow from "./examples/InRow";
import inRowCode from "./examples/InRow.tsx?raw";

export const ComboboxPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Combobox"
      description="A text field that suggests without preventing: the list filters as you type, and whatever you leave in the field is the value. It renders `Input`, so the box, the sizes, the entry variants and the validation ring are the ones every other control in the kit uses — and it follows the ARIA combobox pattern, so the whole list is reachable from the keyboard."
    />
    <ComboboxPlayground />
    <PropsTable
      props={[
        {
          name: "options",
          type: "(string | ComboboxOption)[]",
          default: "[]",
          description:
            "The rows on offer. A bare string is shorthand for `{ value }` (Combobox.tsx:57-58); an object can carry a `label`, a `description` on a second line, an `icon` — a registry name or a node — and a `disabled` flag. A disabled row still shows, at half opacity with a not-allowed cursor and no pointer wash, and the keyboard cursor steps over it rather than landing on it (Combobox.tsx:328-336, 550-555).",
        },
        {
          name: "value",
          type: "string",
          default: '""',
          description:
            "The text in the box. It is free text, and that is the whole difference from a `Select`: whatever the reader leaves typed is the value, even when it matches no row. Choosing a row rewrites it with the row&rsquo;s `value` (Combobox.tsx:372-380).",
        },
        {
          name: "onChange",
          type: "(value: string) => void",
          description:
            "Required, and called on every keystroke (Combobox.tsx:663-669) and on a clear (Combobox.tsx:643-649) — not only on a commit. A page that only wants to hear about real choices wants `onSelect`.",
        },
        {
          name: "onSelect",
          type: "(option: ComboboxOption) => void",
          description:
            "Fired only when a row is actually chosen, by pointer or by Enter (Combobox.tsx:376, 425-430), and never for a disabled row (Combobox.tsx:373). The DOM&rsquo;s own `onSelect` is omitted from the props on purpose, so this callback is not silently widened to a synthetic event (Combobox.tsx:104-109).",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale, taken straight through to the `Input` underneath — and the option rows are padded from the same scale, so a row lines up with the field above it (Combobox.tsx:95-102, 452).",
        },
        {
          name: "variant",
          type: "InputVariant",
          default: '"flat"',
          description:
            "The entry style: `flat`, `elevated`, `ghost`, `underline`, `glass`, `gradient`. All six come for free because the field *is* an `Input` (Combobox.tsx:605-620) — the earlier version drew its own box and had no size at all.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "The accent for the focus ring, the check on the selected row and the cursor wash. Resolved as `tone ?? color ?? &quot;blue&quot;` (Combobox.tsx:282), and the same hue tints the `Spinner` in the trailing slot while `loading` (Combobox.tsx:511, 631).",
        },
        {
          name: "color",
          type: "TrueColor",
          description:
            "The alias `Input` and `Select` use, folded into `tone` (Combobox.tsx:282). Both at once is legal and `tone` wins, which is worth knowing when a theme layer sets one.",
        },
        {
          name: "optionSelectedTone",
          type: "TrueColor",
          description:
            "The hue the copy of the matching row wears. Combobox&rsquo;s selected state is copy-only — words, a `font-medium` weight and a check, never a fill — so this moves the words while the ring and glow stay `tone`&rsquo;s (Combobox.tsx:75-76, 298-300, 567-569). Default: the field&rsquo;s hue.",
        },
        {
          name: "optionHoverTone",
          type: "OptionRowTone",
          description:
            "The wash unselected rows wear under the pointer and under the keyboard cursor, which by definition gets the same whisper as hover (Combobox.tsx:291-297, 556-566). Unset keeps `POPUP_ROW_WASH` — a neutral blend, deliberately not a step, so it reads against a white card and a dark one alike (Theme.ts:1771-1775). `&quot;selected&quot;` asks for the effective selected hue instead.",
        },
        {
          name: "inputFillTone",
          type: "TrueColor",
          description:
            "The hue the field&rsquo;s *fill* wears when it should disagree with `tone` — focus border, ring, icons and glow keep following `tone`, so a rose-filled field still focuses blue. It is the field&rsquo;s fill only: the card is `panelTone`&rsquo;s and `panelVariant`&rsquo;s, and the rows keep `tone` (Combobox.tsx:140-155, 615).",
        },
        {
          name: "validationStatus",
          type: "ValidationStatus",
          default: '"none"',
          description:
            "The kit&rsquo;s one field-status scale, forwarded to `Input`, which is where `aria-invalid` comes from for `error` (Input.tsx:289-291). A free-text field should rarely set it — typing anything is legal here.",
        },
        {
          name: "error",
          type: "boolean",
          default: "false",
          description:
            "The old boolean flag, kept as an alias: an explicit `validationStatus` outranks it, so `error` alongside `validationStatus=&quot;success&quot;` still reads as a success (Combobox.tsx:305-307). Prefer the status.",
        },
        {
          name: "placeholder",
          type: "string",
          description:
            "The hint inside the box — and, unless `aria-label` is given, the accessible name of the listbox too (Combobox.tsx:497-502). A localised placeholder therefore localises what a screen reader calls the list.",
        },
        {
          name: "disabled / readOnly",
          type: "boolean",
          default: "false / false",
          description:
            "Both stop the key handler before it reads the key (Combobox.tsx:400), stop focus from opening the list (Combobox.tsx:676) and stop the popup from mounting at all (Combobox.tsx:682). The clear affordance hides itself while either is set (Combobox.tsx:449-450).",
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description:
            "Fetching options. The spinner rides the field&rsquo;s trailing slot, so it is visible with the list shut, and the list shows a spinner row instead of rows (Combobox.tsx:504-513, 627-635). While it is set there are no rows to land on and Enter cannot commit one (Combobox.tsx:328-336, 425-430) — the cursor cannot outrun the screen.",
        },
        {
          name: "loadingMessage / emptyMessage",
          type: "ReactNode",
          default: "localized",
          description:
            "The two states that are rows without the option role, so `aria-controls` never points at an empty listbox (Combobox.tsx:489-502, 514-522). Both fall back to the kit catalogs; either can be replaced per instance.",
        },
        {
          name: "clearable",
          type: "boolean",
          default: "true",
          description:
            "One contextual affordance in the trailing slot rather than two stacked glyphs: a clear button while there is something to clear, otherwise the caret that opens the list (Combobox.tsx:449-450, 627-653). It is `Input`&rsquo;s own button, so it keeps the kit&rsquo;s hit area and focus ring.",
        },
        {
          name: "leadingIcon",
          type: "string | ReactElement",
          description:
            "A registry icon name or a node, drawn by `Input` (Combobox.tsx:621). It sits outside the trailing slot, so it never competes with the clear or the caret.",
        },
        {
          name: "visibleRows",
          type: "number",
          default: "6",
          description:
            "Rows before the `ScrollArea` starts scrolling: the popup&rsquo;s `maxHeight` is `visibleRows × 40`, then capped further by the room left in the viewport (Combobox.tsx:456-462, 492-496).",
        },
        {
          name: "panelVariant",
          type: '"auto" | SurfaceVariant',
          default: '"auto"',
          description:
            "The card is a `Panel` from the container family, portaled to the body (Combobox.tsx:464-485). `auto` pairs it with the field through `SURFACE_VARIANT_FOR_FIELD` — `flat` opens an `outlined` card, `glass` a glass one, `ghost` and `underline` a `subtle` one — so the furniture reads as part of the field (Combobox.tsx:301-304, Theme.ts:1612-1619).",
        },
        {
          name: "panelTone",
          type: '"auto" | SurfaceTone',
          default: '"auto"',
          description:
            "`auto` resolves to `PANEL_TONE_FOR_FIELD`, which is neutral: the field keeps its accent as the row tint, so the card itself stays out of the way (Combobox.tsx:479, Theme.ts:1633). An explicit tone tints the card on purpose.",
        },
        {
          name: "panelCorner",
          type: "SurfaceCorner",
          default: '"auto"',
          description:
            "The card&rsquo;s corner scale, handed to `Panel` unchanged (Combobox.tsx:480). `auto` tracks the theme&rsquo;s container corner rather than pinning one radius.",
        },
        {
          name: "raisedSurface",
          type: "boolean",
          default: "false",
          description:
            "Forwarded to the card (Combobox.tsx:483). Its depth step belongs to a card nested inside another, so a tinted list on a matching background is where it pays off — the stage reports the shadow the card actually paints.",
        },
        {
          name: "className / listClassName",
          type: "string / string",
          description:
            "One set of classes for the field box (`Input`, Combobox.tsx:620) and one for the portaled card (Combobox.tsx:484). They are separate props because the two boxes live in different places in the document.",
        },
        {
          name: "lines",
          type: "1 | 2",
          description:
            "Reserves that many text lines of field height, forwarded to `Input` — the standalone counterpart of a `FieldRow`&rsquo;s shared control band (Combobox.tsx:193-197, 612).",
        },
        {
          name: "…rest",
          type: "React.InputHTMLAttributes<HTMLInputElement>",
          description:
            "Anything else lands on the `Input` (Combobox.tsx:245, 606) — which is why `aria-label` reaches the listbox&rsquo;s name and `id`, `name`, `autoComplete` overrides and the rest behave the way they do on a text field. `size`, `color`, `onChange`, `onSelect`, `value` and `className` are omitted from that spread because this component owns them.",
        },
      ]}
    />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basics"
        description="`onChange` fires on every keystroke — the field is free text. `onSelect` fires only when a row is actually chosen, which is usually the one to act on."
        code={basicsCode}
        filename="Basics.tsx"
      >
        <Basics />
      </ExampleCard>
      <ExampleCard
        title="Rich options"
        description="An option can be a bare string or an object with a label, a description, an icon and a disabled flag. The keyboard cursor steps over a disabled row rather than landing on it."
        code={richOptionsCode}
        filename="RichOptions.tsx"
      >
        <RichOptions />
      </ExampleCard>
      <ExampleCard
        title="Variants and sizes"
        description="Rendering `Input` rather than a second field implementation means every entry variant and every control size come for free, and the box lines up with the Button beside it."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="`validationStatus` is the kit&rsquo;s one field-status scale; `loading`, `disabled` and `readOnly` complete the set. `loading` empties the list and parks a spinner in the trailing slot instead."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="In a row"
        description="Beside a two-line Picker in a FieldRow: the taller control sets the control band, the combobox grows to match and its clear button and caret ride the vertical centre."
        code={inRowCode}
        filename="InRow.tsx"
      >
        <InRow />
      </ExampleCard>
    </section>
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A real <C>combobox</C> driving a <C>listbox</C>: the field carries{" "}
          <C>role=&quot;combobox&quot;</C>, <C>aria-haspopup=&quot;listbox&quot;</C>,{" "}
          <C>aria-autocomplete=&quot;list&quot;</C> and, while the list is open,{" "}
          <C>aria-expanded</C> plus the <C>aria-controls</C> and{" "}
          <C>aria-activedescendant</C> that name the row the cursor is on
          (Combobox.tsx:654-661). The listbox keeps <C>role=&quot;listbox&quot;</C> even
          when all it holds is the spinner or the nothing-matched line — those are rows
          without the option role, so the field never points at an empty list
          (Combobox.tsx:489-522). Its name is <C>aria-label</C>, falling back to the{" "}
          <C>placeholder</C> and then to &ldquo;Options&rdquo; (Combobox.tsx:497-502), and
          each row says <C>aria-selected</C> for the value it matches and{" "}
          <C>aria-disabled</C> for the ones nobody may choose (Combobox.tsx:533-534). The
          trailing button is named rather than guessed at — <C>{"Clear"}</C>,{" "}
          <C>{"Show options"}</C> or the loading line (Combobox.tsx:636-642). Nothing here
          relies on sight either: the row the cursor parks on is scrolled into view by the
          component itself, so a keyboard reader is never left outside the scroll
          (Combobox.tsx:362-370).
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Clicking into the field, or pressing <C>{"↓"}</C>, opens the list; typing opens it
          too (Combobox.tsx:663-677). Everything else the component handles itself — these
          are the bindings in its own <C>onKeyDown</C> (Combobox.tsx:398-447), and a host
          handler runs first and can cancel them by calling{" "}
          <C>preventDefault</C> (Combobox.tsx:399-400).
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowDown"],
              action:
                "Opens a shut list, then moves the cursor to the next selectable row, wrapping at the end. A row nobody may choose is stepped over rather than landed on.",
            },
            {
              keys: ["ArrowUp"],
              action:
                "Opens a shut list, then moves to the previous selectable row, wrapping around to the last one.",
            },
            {
              keys: ["Home", "End"],
              action:
                "Jump to the first or last row the cursor may land on — and only while the list is open, so the field's own text editing is left alone (Combobox.tsx:413-424).",
            },
            {
              keys: ["Enter"],
              action:
                "Chooses the row the cursor is on and closes the list. With the cursor nowhere, Enter does nothing: the text you typed stays the value and the page decides what to do with it.",
            },
            {
              keys: ["Escape"],
              action:
                "Closes the list and consumes the key, so a host with its own Escape ladder — a modal, a docked panel — is not closed by the rung that merely dismissed this list (Combobox.tsx:431-440).",
            },
            {
              keys: ["Tab"],
              action:
                "Closes the list without committing anything and leaves the caret in the field. The typed text stays the value, and focus moves on as the browser intends.",
            },
          ]}
        />
        <p>
          The mouse is deliberately not a substitute: hovering a row moves{" "}
          <C>aria-activedescendant</C> for the screen reader but paints no cursor wash,
          because the wash is keyboard-initiative — two same-specificity fills would resolve
          by emission order instead of intent (Combobox.tsx:273-275, 542-566). Committing
          through the pointer uses <C>onMouseDown</C> with <C>preventDefault</C>, since the
          input&rsquo;s blur would otherwise remove the list before the click lands
          (Combobox.tsx:535-541).
        </p>
      </A11yTopic>
      <A11yTopic title="Contrast">
        <p>
          The cursor wash is a blend, never a solid step:{" "}
          <C>bg-neutral-900/5</C> lightening to <C>bg-neutral-100/10</C> in dark mode, so
          there is no card colour it fails to stand out from (Theme.ts:1771-1776). The row
          that matches the value is told apart by copy rather than by fill — a darker hue, a{" "}
          <C>font-medium</C> weight and a check — which keeps it legible on a tinted card and
          stops a hover wash two rows down reading as a selection (Combobox.tsx:567-590). A
          row nobody may choose keeps its text at full contrast but drops to{" "}
          <C>opacity-50</C> with a not-allowed cursor, and the pointer wash is withheld from
          it (Combobox.tsx:550-555). A tinted card that disappears into its background is{" "}
          <C>raisedSurface</C>&rsquo;s job, and a <C>validationStatus</C> of{" "}
          <C>error</C> is carried by <C>aria-invalid</C> as well as by the ring, so the
          state survives greyscale and colour-blindness alike.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Four strings resolve through the kit catalogs: the nothing-matched line,{" "}
          <C>{"No matching options. Keep typing to use what you entered."}</C>, the loading
          line <C>{"Loading…"}</C>, and the two names the trailing button takes,{" "}
          <C>{"Clear"}</C> and <C>{"Show options"}</C> (en.ts:219-224). German says{" "}
          <C>{"Keine passenden Optionen. Weiter tippen, um den eingegebenen Wert zu verwenden."}</C>
          , <C>{"Wird geladen…"}</C>, <C>{"Löschen"}</C> and{" "}
          <C>{"Optionen anzeigen"}</C> (de.ts:185-191). <C>loadingMessage</C> and{" "}
          <C>emptyMessage</C> override per instance for copy that is the page&rsquo;s own —
          a filtered list of deployments, say. Because the listbox takes its name from the{" "}
          <C>placeholder</C> when no <C>aria-label</C> is set (Combobox.tsx:497-502),
          localising the placeholder is what makes a German screen reader say{" "}
          &ldquo;Region wählen&hellip;&rdquo; rather than reading an English hint. One caveat
          worth planning around: the filter is a case-folded substring test on{" "}
          <C>value</C> and <C>label</C> with no locale collation (Combobox.tsx:313-321), so
          an accented query matches by codepoint — a page with diacritic-heavy labels filters
          upstream and passes the rows it wants shown.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default ComboboxPage;
