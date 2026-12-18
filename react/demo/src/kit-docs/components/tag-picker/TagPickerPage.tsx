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
import { TagPickerPlayground } from "./TagPickerPlayground";
import Create from "./examples/Create";
import createCode from "./examples/Create.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import FillVsPills from "./examples/FillVsPills";
import fillVsPillsCode from "./examples/FillVsPills.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";

export const TagPickerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Tag Picker"
      description="A controlled multi-select that paints its own selection as pills, with a searchable popup and optional free-text creation. The array you pass in is the only selection it knows about — pills, list and all."
    />

    <TagPickerPlayground />

    <PropsTable
      props={[
        {
          name: "items / value / onChange",
          type: "TagPickerItem[] / string[] / (values: string[]) => void",
          description:
            "All three are required: a TagPicker has no uncontrolled mode. `value` is the array of ids and is the whole of the selection — the pills, the ticks in the list and the `+N` button are all read off it. A value with no matching item is a free-text entry, painted with its raw text as the pill label. The component sets `aria-selected` on every row itself, and `aria-multiselectable` on the listbox: there is no prop for either, and an unchecked row gets `false` rather than no attribute at all.",
        },
        {
          name: "items[].icon / items[].tags",
          type: "ReactNode / PickerTag[]",
          description:
            "The two things that make a row more than a word: a leading element, and pills at the trailing edge. Tags are not decoration for the eye only — `filtered` reads the label *and* every tag label, so searching for a tag word narrows the list to the rows wearing it. Both are `aria-hidden` or `svg`, so neither adds to a row’s name.",
        },
        {
          name: "multi",
          type: "boolean",
          default: "true",
          description:
            "Off, the same array holds one id: a pick replaces it and the popup closes itself. The pills then carry no remove button at all — the only way out of a value is the list — and `Backspace` stops doing anything.",
        },
        {
          name: "allowCreate / onCreateItem",
          type: "boolean / (label: string) => void",
          default: "false / —",
          description:
            "A query that matches no item label exactly and is not already in `value` offers a Create row. Handled, `onCreateItem` takes persistence over entirely: the component reports the confirmed label and stores nothing, so nothing appears until the owner puts it in `value`. Without it the text lands in `value` straight through `onChange`. The row itself is a `role=&quot;option&quot;` that answers `aria-selected=&quot;false&quot;` even after it has been used.",
        },
        {
          name: "normalizeValue",
          type: "(value: string) => string",
          description:
            "Run over what gets stored, not over what gets typed — and over known-item picks as well as creations. `(v) => v.toUpperCase()` therefore stores `PROD`, which matches no item id any more, so the pill comes back wearing the raw upper-cased text instead of the item’s label. That is the documented behaviour, but it is worth seeing before a form starts saving shouted ids.",
        },
        {
          name: "tagLimit",
          type: "number",
          default: "3",
          description:
            "How many pills are painted before the rest hide behind a neutral `+N`. That counter is a real button named `Show {count} more tags`; clicking it expands in place and a text button reading `Show less` collapses it again. `0` means no limit — every pill is painted and there is nothing to expand.",
        },
        {
          name: "format",
          type: "ComponentFormat",
          default: '"desktop"',
          description:
            "The theme engine&rsquo;s shared ladder, not a TagPicker-private list. `desktop` is the card hung under the field as it always was, three pills before the counter. `tablet` is that same card at the same anchor with nothing dropped — the search row tightens and two pills fit. `mobile` lays the card on the bottom edge instead: full-bleed, capped at 72% of the viewport, a grabber above the header, thumb-height rows, a 16px search box so the browser will not zoom, one pill. Left alone, `tagLimit` follows the rung; a number typed into it wins on every rung. The mobile footer carries `Done` and nothing else — TagPicker has no bulk-clear on any rung, and `Done` only puts the sheet away.",
        },
        {
          name: "highlightNew",
          type: "boolean",
          default: "true",
          description:
            "Values absent from the array the field first mounted with wear emerald instead of `itemColor` or `tone`, both as a pill and as a `new` flag in the list — the cue for “what I just did”. The comparison is against the array captured on mount, so an id the caller adds later counts as new too.",
        },
        {
          name: "readOnly / disabled / loading",
          type: "boolean",
          default: "false",
          description:
            "`readOnly` hides every remove button, makes the rows ignore clicks and puts a default cursor and `opacity-75` on the field. `disabled` dims to `opacity-50` with a not-allowed cursor. `loading` replaces the pills with a spinner and the loading sentence and sets `cursor-wait`. None of them is a native `disabled` attribute: the chevron stays in the tab order and reports `aria-disabled` (and `aria-busy` when loading), and its click handler is what refuses.",
        },
        {
          name: "placeholder / searchPlaceholder / emptyMessage / loadingMessage",
          type: "string",
          description:
            "Four pieces of text, each with a catalogued default: `Select…`, `Search…`, `No items found.` and `Loading…`. Leaving a box empty is what asks the kit for its own words — a default left in the destructuring would be English in every locale. Two different sentences cover an empty list: `emptyMessage` for a list that was never given rows, and the `emptyFiltered` sentence for a search that ran dry.",
        },
        {
          name: "tone / itemColor / optionSelectedTone / optionHoverTone",
          type: "TrueColor / OptionRowTone",
          default: '"blue" / tone / tone / the kit’s neutral blend',
          description:
            "Four hues, four owners. `tone` accents the focus border, the open state and the picked rows; `itemColor` re-tints the pills alone (and is overridden by the emerald of `highlightNew`); `optionSelectedTone` moves the picked rows’ fill, copy and checkmark ink inside the popup; `optionHoverTone` tints the wash an *unchecked* row wears under the keyboard cursor — a checked one takes an inset ring instead, so the cursor never fights the selection. `color` is a deprecated alias for `tone`.",
        },
        {
          name: "variant / size / validationStatus / inputFillTone / glowIntensity",
          type: "InputVariant / ControlSize / ValidationStatus / TrueColor / GlowIntensity",
          default: '"flat" / "md" / "none" / — / "subtle"',
          description:
            "Straight from the field system shared with Input, Select, SearchBar and Picker, so a TagPicker stacked beside an Input lines up. `inputFillTone` is the field’s own fill when it should disagree with `tone`; the focus border, ring, caret and glow keep following `tone`. `validationStatus=&quot;error&quot;` is what sets `aria-invalid` on the chevron. `glowIntensity` only has something to talk about on `variant=&quot;gradient&quot;`.",
        },
        {
          name: "panelVariant / panelTone / panelCorner / raisedSurface",
          type: '"auto" | SurfaceVariant / SurfaceTone / SurfaceCorner / boolean',
          default: '"auto" / "auto" / "auto" / false',
          description:
            "The dropdown card, which used to be a hardcoded white box. `auto` follows the field’s variant through `SURFACE_VARIANT_FOR_FIELD` — `flat` becomes an outlined card, `glass` a glass one. `raisedSurface` forces the card’s first nested-panels depth step, the tinted-card-on-matching-background fix.",
        },
        {
          name: "gradientFrom / gradientTo",
          type: "string",
          description:
            "The two ends of the glow’s gradient. Only `variant=&quot;gradient&quot;` paints the box-shadow they live in; on any other variant they are stored and never seen. The emitter is `aria-hidden` and sits beside the field, not inside it.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the field body — the div that holds the pills. Not on the popup: that is a portal on `document.body` and no prop reaches it.",
        },
        {
          name: "escapeBoundary",
          type: "boolean",
          default: "—",
          description:
            "@deprecated — accepted and ignored. The dropdown is portaled to the document root, so it always positions against the viewport; inside a panel or modal the popup lands below the field either way.",
        },
      ]}
    />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Variants"
        description="Every InputVariant the other fields offer. The trigger painted a hardcoded white box before, so none of these were reachable."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="A fill of its own, pills of their own"
        description="Three hues, three owners: `inputFillTone` paints the trigger's fill, `tone` still owns the focus border and ring, and the pills answer `itemColor` — falling back to `tone`, never to the fill, which is why the lower picker is rose with blue pills. Open either one and the menu stays neutral: that surface is `panelTone`'s."
        code={fillVsPillsCode}
        filename="FillVsPills.tsx"
      >
        <FillVsPills />
      </ExampleCard>
      <ExampleCard
        title="Loading, disabled, read-only and error"
        description="Loading disables the trigger as well as showing the spinner — there is nothing to pick yet. Read-only dims rather than repainting the surface, which used to turn a glass trigger into a grey slab."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Creating values"
        description="A query matching nothing offers a create row, and values added this session are flagged so the user can see what they just did."
        code={createCode}
        filename="Create.tsx"
      >
        <Create />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The field body is a plain <C>&lt;div&gt;</C>: no <C>role</C>, no <C>tabindex</C>{" "}
          and no key handler. That is deliberate — each pill carries its own named remove
          button (<C>Remove prod</C>), so wrapping them in an interactive container would
          nest interactive controls. The consequence is worth saying plainly: a keyboard
          cannot open the field by clicking the field, because the field is not a button.
        </p>
        <p>
          The keyboard path is the chevron at the right edge, a real <C>&lt;button&gt;</C>{" "}
          whose accessible name is the catalogued <C>Toggle options</C>. It carries{" "}
          <C>aria-haspopup=&quot;listbox&quot;</C>, <C>aria-expanded</C>, and{" "}
          <C>aria-controls</C> — the last only while the popup is open, because a name for
          a listbox that is not in the document would be a broken reference.{" "}
          <C>aria-disabled</C> and <C>aria-busy</C> cover <C>disabled</C> and{" "}
          <C>loading</C>, and <C>aria-invalid</C> follows{" "}
          <C>validationStatus=&quot;error&quot;</C>. None of them are native attributes here,
          so the button never leaves the tab order.
        </p>
        <p>
          Inside the popup the search input is the <C>role=&quot;combobox&quot;</C>, named{" "}
          <C>Search tags</C> by the kit, with <C>aria-autocomplete=&quot;list&quot;</C> and{" "}
          <C>aria-activedescendant</C> pointing at the row under the cursor — focus never
          leaves the box, the list moves underneath it. The list itself is{" "}
          <C>role=&quot;listbox&quot;</C> named <C>Options</C> and always answers{" "}
          <C>aria-multiselectable</C>: <C>true</C> in multi, a plain <C>false</C> in single,
          never an absent attribute. Every row is a <C>role=&quot;option&quot;</C> that
          answers <C>aria-selected</C>, <C>false</C> included, and the Create row answers{" "}
          <C>false</C> even immediately after it has been used. Icons, tag pills, the spinner
          and the caret are all <C>svg</C> or <C>aria-hidden</C>, so none of them adds a word
          to a name.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Two elements listen, and the rows are not one of them: an option carries{" "}
          <C>onClick</C> and <C>onMouseDown</C> only, so a click on a row is a convenience
          on top of the combobox, not a keyboard path of its own. <C>Tab</C> is handled by
          the browser — it reaches the chevron button, then the pills&rsquo; remove buttons,
          then the <C>+N</C> and <C>Show less</C> buttons when they exist, and once the
          popup is open, the search input and the popup&rsquo;s own controls. Everything
          below is a handler in the component, verified against the source.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowDown"],
              action: (
                <>
                  On the chevron: opens the popup and moves focus into the search box.
                  Inside the box: one row down, clamped at the ends of the filtered list —
                  the cursor does not wrap.
                </>
              ),
            },
            {
              keys: ["ArrowUp"],
              action: (
                <>
                  One row up, clamped at the top. Only the search box sees this key; the
                  chevron ignores it.
                </>
              ),
            },
            {
              keys: ["Enter"],
              action: (
                <>
                  Toggles the row the cursor points at — staying open in multi, closing in
                  single. With nothing under the cursor and a query typed, it takes the
                  first match; with the cursor on the Create row, it creates.
                </>
              ),
            },
            {
              keys: ["Backspace"],
              action: (
                <>
                  With an empty query and a multi-select holding values, removes the last
                  pill. With text in the box it edits the text, as usual; single-select
                  ignores it.
                </>
              ),
            },
            {
              keys: ["Escape"],
              action: (
                <>
                  Closes the popup and forgets the query, and stops the event so a parent
                  overlay stays open. A document-level handler, so it works wherever focus
                  happens to be.
                </>
              ),
            },
          ]}
        />
        <p>
          Opening lights the first checked row so <C>aria-activedescendant</C> has something
          to say; a multi-select with nothing picked opens unlit rather than presenting one
          lit row among unchecked ones, which reads as already picked. There is no{" "}
          <C>Home</C> or <C>End</C> handler — the arrow keys clamp, they do not jump.
        </p>
      </A11yTopic>

      <A11yTopic title="Contrast">
        <p>
          The pills are soft <C>Pill</C>s in <C>itemColor</C> or <C>tone</C>, except the ones{" "}
          <C>highlightNew</C> flags, which are forced to emerald — a hue that has nothing to
          do with the field’s own palette, and the only place in this control where a colour
          is not the caller’s to decide. The <C>+N</C> counter is deliberately neutral so it
          reads as chrome rather than as another value.
        </p>
        <p>
          Three quiet greys carry more weight than they look like they should: the remove{" "}
          <C>×</C> is <C>text-neutral-400</C> on a <C>hover:bg-neutral-200</C> disc, the{" "}
          <C>Show less</C> link is <C>text-neutral-400</C> and only underlines on hover, and
          the search box’s placeholder is <C>placeholder:text-neutral-400</C> (
          <C>neutral-500</C> in the dark theme). All three are the kit’s own choices, not
          adjustable by prop.
        </p>
        <p>
          The keyboard cursor is a wash on an unchecked row and an inset ring —{" "}
          <C>ring-neutral-400/40</C>, <C>ring-white/25</C> in the dark theme — on a checked
          one, because a tinted cursor over a tinted selection is invisible; and it only
          appears when the last move came from the keyboard, so a click that just answered
          itself with a tick does not also leave a highlight parked on the row. Disabled
          paints <C>opacity-50</C> on the whole field and read-only <C>opacity-75</C>, while
          loading keeps full opacity and says so with a spinner and <C>cursor-wait</C> —
          three states that must not be confused with each other.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Fourteen strings live in the kit catalogues (<C>en</C>, <C>de</C>, <C>fr</C>,{" "}
          <C>es</C>, <C>pt</C>) under <C>kit.tagpicker.*</C>: <C>placeholder</C>,{" "}
          <C>search</C>, <C>empty</C>, <C>emptyFiltered</C>, <C>loading</C>,{" "}
          <C>searchTags</C>, <C>clearSearch</C>, <C>options</C>, <C>create</C>,{" "}
          <C>newBadge</C>, <C>remove</C> (with a <C>{"{label}"}</C> parameter),{" "}
          <C>showMore</C> (with <C>{"{count}"}</C>) and <C>showLess</C>, plus <C>toggle</C>{" "}
          for the chevron’s name. The four caller-facing props default to <C>undefined</C>{" "}
          and resolve through <C>t()</C> rather than through destructuring defaults, so a
          German page gets <C>Auswählen…</C>, <C>Optionen umschalten</C> and{" "}
          <C>prod entfernen</C> with no English leaking through.
        </p>
        <p>
          Two visible words are the caller’s to supply and are not catalogued at all: the{" "}
          <C>label</C> of every item and the text of a created value, which is exactly why a
          value that no item matches comes back as raw text. The <C>×</C> on a pill is a{" "}
          <C>svg</C> and carries its name from <C>kit.tagpicker.remove</C>, so removing an
          item announces itself in the reader’s language rather than as an unnamed button.
        </p>
        <p>
          The popup inherits the document’s direction: it is positioned from the field’s
          bounding rect, so it flips with <C>dir=&quot;rtl&quot;</C> without a prop, while the
          field body keeps its own <C>text-left</C> — pills wrap left-to-right inside a
          right-to-left page, which is the one direction decision the component makes for
          itself.
        </p>
      </A11yTopic>
    </A11ySection>

  </div>
);

export default TagPickerPage;
