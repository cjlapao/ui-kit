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
import { PickerPlayground } from "./PickerPlayground";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Workspace from "./examples/Workspace";
import workspaceCode from "./examples/Workspace.tsx?raw";
import CustomBody from "./examples/CustomBody";
import customBodyCode from "./examples/CustomBody.tsx?raw";
import InRow from "./examples/InRow";
import inRowCode from "./examples/InRow.tsx?raw";

export const PickerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Picker"
      description="A searchable single- or multi-select over rich rows — icon, title, subtitle, description and pills. The list is portaled and flips above the trigger when there is no room below."
    />
    <PickerPlayground />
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
      <ExampleCard title="Workspace picker and trigger icons"
        description="A fixed leadingIcon is shown before and after selection. Item icons, paths and branch/status tags populate the searchable rows. hideCaret removes only the arrow, keeping the full button and keyboard behavior."
        code={workspaceCode} filename="Workspace.tsx">
        <Workspace />
      </ExampleCard>
      <ExampleCard title="Custom item body" description="Supply body to replace the standard title, subtitle and description with JSX in both the dropdown and selected trigger. Icons and tags remain separate. Provide textValue for search, accessible naming and multi-select pill labels."
        code={customBodyCode} filename="CustomBody.tsx"><CustomBody /></ExampleCard>
      <ExampleCard
        title="Loading, disabled and error"
        description="All three come from the shared field system, so a Picker and an Input agree on them. The loading row's chevron now sits at the trailing edge — it used to sit against the word Loading."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Tones"
        description="Generated from the palette. The literal map this replaced spelled red as rose and green as emerald — and since those literals were also what Tailwind scanned, the correct classes had never been emitted."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
      <ExampleCard
        title="In a row"
        description="Where a Picker actually lives: a toolbar beside fields of its own height. The two-line trigger sets the FieldRow's control band and the combobox and the button fill it — no alignment props anywhere."
        code={inRowCode}
        filename="InRow.tsx"
      >
        <InRow />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        { name: "item.body / item.textValue", type: "ReactNode / string", description: "Body replaces the standard text block, preserving icon and tags. Use non-interactive JSX rather than nested buttons/links. textValue provides searchable/accessibility text and multi-select labels; falls back to title, then id. Raw HTML strings are not parsed." },
        { name: "corner", type: "SurfaceCorner", default: '"auto"', description: "Trigger radius on the shared scale, matching Select. Auto uses the theme field corner; underline stays square." },
        { name: "panelCorner", type: "SurfaceCorner", default: '"auto"', description: "Independent dropdown radius on the shared Panel corner scale. The last row clips to these corners without outer padding. The dropdown card also takes `raisedSurface` — it forces the first nested-panels depth step, the tinted-card-on-matching-background fix." },
        { name: "format", type: "ComponentFormat", default: '"desktop"', description: "The theme engine&rsquo;s shared ladder (`COMPONENT_FORMATS`), not a Picker-private list. `desktop` is the card hung under the field, exactly as it always was: three chips before the counter, the small filter chip, the picked-count row inside the list. `tablet` is that same card at the same anchor with nothing dropped — the search row tightens and two chips fit. `mobile` takes the card off the anchor and lays it on the bottom edge: full-bleed, capped at 72% of the viewport, a grabber above the header, thumb-height rows, a 16px search box so the browser will not zoom, one chip, and multi mode grows a footer of `Clear · N selected · Done`. `Done` only puts the sheet away — the selection has been live since the first tap — and `Clear` is the one button that changes it." },
        { name: "leadingIcon", type: "string | ReactElement", description: "Fixed trigger icon, by registry name or custom element. Overrides the selected item's trigger icon and also appears on placeholders and in multi-select mode. Dropdown item icons remain independent." },
        { name: "hideCaret", type: "boolean", default: "false", description: "Removes the decorative caret and its space. The trigger remains a keyboard-accessible button with aria-expanded and aria-haspopup." },
        {
          name: "items",
          type: "PickerItem[]",
          description:
            "Rich rows: `title`, `subtitle`, `description`, `icon`, `tags`. This is why the widget is an ARIA listbox rather than a native <select> — native options cannot carry this content.",
        },
        {
          name: "item.tone",
          type: "TreeTone",
          description:
            "Declared on `PickerItem` and never read by the component: a row&rsquo;s icon takes the popup&rsquo;s muted ink, and only a picked row lifts it to the selected hue. A tone set here changes nothing today — `tags[].tone` is the item-level colour that does land.",
        },
        {
          name: "lines",
          type: "1 | 2",
          description:
            "Trigger line reservation. Unset auto-detects: any item carrying a `subtitle` or a `body` reserves the second line, so the toolbar a picker sits in never jumps when the first thing is picked. `2` asks for the height always, `1` opts out even when the rows are tall.",
        },
        {
          name: "groupSelectable",
          type: "boolean",
          default: "false",
          description:
            "Multi-select only: each group header becomes a real button that picks or clears every visible member of its group, announcing itself as `role=&quot;checkbox&quot;` with `aria-checked` true, false or &ldquo;mixed&rdquo;. It is deliberately not an option — the listbox still counts rows only, and a header is a header.",
        },
        {
          name: "panelVariant / panelTone / raisedSurface",
          type: "&quot;auto&quot; | SurfaceVariant / … / boolean",
          default: '"auto" / "auto" / false',
          description:
            "The card the list sits on. `auto` follows the field&rsquo;s own variant through `SURFACE_VARIANT_FOR_FIELD`, so a glass field opens a glass popup instead of an opaque slab; `panelTone` tints the card on its own, and `raisedSurface` forces the first nested-panels depth step so a tinted card stays visible on a matching background.",
        },
        {
          name: "selectedId",
          type: "string",
          description:
            "Single-select selection. Omit for uncontrolled none; the trigger shows `placeholder` until something is picked.",
        },
        {
          name: "onSelect",
          type: "(item: PickerItem) => void",
          description:
            "Fires with the whole item — the row, not just its id, so callers rarely need a lookup.",
        },
        {
          name: "multi / selectedIds / onMultiChange",
          type: "boolean / string[] / (ids) => void",
          description:
            "Multi-select mode: `aria-multiselectable` on the listbox, pills on the trigger, and a `3 selected / Clear` summary when they overflow `maxPillsShown`.",
        },
        {
          name: "allowCreate / onCreateItem / normalizeValue / createLabel",
          type: "boolean / (item: PickerItem) => void / (label: string) => string / string",
          default: "false / — / — / `kit.picker.create`",
          description:
            "Let the list offer what it was never given. `allowCreate` puts one more option at the end of the listbox for a query that matches no row: the query itself, committed as `{ id, title }` — `id` folded through `normalizeValue` when given, `title` left exactly as typed. It is a row of the list, not a footer below it, so the keyboard ring reaches it, `aria-activedescendant` names it and Enter commits it: there is no second gesture to learn. It shows only while there is something to offer — never for an empty query, never while `loading`, and never for text a row already carries (compared case-insensitively, and after `normalizeValue`, so `ALPHA` and `alpha` are one value). `onCreateItem` is a *notification*, not a gate: `onSelect`/`onMultiChange` have already fired with the synthesized item, the popup and the query stay as they were in multi mode, and the component remembers the value for the session so a ticked-off addition can be ticked back on. The catalogue stays the caller&rsquo;s: append it there and the row&rsquo;s emerald cue and its `new` marker hand over to the normal selected tone; ignore the hook and the label survives only as long as the field does. `createLabel` replaces the kit&rsquo;s verb — the offer says &ldquo;Add&rdquo;, deliberately not TagPicker&rsquo;s &ldquo;Create&rdquo;, because what is being added here is a value, not a record.",
        },
        {
          name: "defaultFilter",
          type: "{ label, predicate }",
          description:
            "A pre-applied slice of the list with a toggle in the search row — the search placeholder names the active slice (&ldquo;Search running items…&rdquo;) so users never wonder what they are searching.",
        },
        {
          name: "placeholder / searchPlaceholder / emptyMessage / loadingMessage",
          type: "string",
          description:
            "All optional — and their defaults now live in the kit catalogue, so leaving them out gets the user&rsquo;s language, not English. `searchPlaceholder` has three defaults, not one: a plain prompt, an &ldquo;all items&rdquo; prompt, and one interpolated from the active filter slice (`searchIn` — &ldquo;Search running items…&rdquo;), so the hint always says what is being searched.",
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description:
            "Disables the trigger (a loading picker must not be re-opened) with a wait cursor rather than the disabled dim, and shows a spinner row while keeping the list browsable.",
        },
        {
          name: "tone / color",
          type: "TrueColor",
          default: '"blue"',
          description:
            "The shared field tone. `color` is the deprecated alias and `tone` wins when both are set — the family rule.",
        },
        {
          name: "optionSelectedTone / optionHoverTone",
          type: "TrueColor / OptionRowTone",
          description:
            "The popup&rsquo;s own hues, decoupled from the field. `optionSelectedTone` moves the selected rows&rsquo; fill, copy and icon ink (default: the field&rsquo;s `tone`); `optionHoverTone` tints the wash unchecked rows wear under the pointer — and the keyboard cursor follows hover by construction. `\"selected\"` makes the wash follow the selected hue. Both props live entirely inside the dropdown: focus border, ring and glow keep following `tone`.",
        },
        {
          name: "variant / size / validationStatus / glowIntensity",
          type: "InputVariant / ControlSize / ValidationStatus / …",
          description:
            "Straight from the field system shared with Input, Select and SearchBar — same surfaces, same scale, same focus treatment, so a Picker stacked beside an Input lines up.",
        },
        {
          name: "inputFillTone",
          type: "TrueColor",
          default: '"none" — the variant\'s own fill',
          description:
            "The hue the field&rsquo;s *fill* wears when it should disagree with `tone` — focus border, ring, icons, the gradient glow and `ghost`&rsquo;s hover rim keep following `tone`, so a rose-filled field still focuses blue. It is the field&rsquo;s own fill only — the card or menu this control opens is `panelTone`&rsquo;s and `panelVariant`&rsquo;s, and option rows keep `tone`, so a rose trigger still opens a neutral menu.",
        },
        {
          name: "escapeBoundary",
          type: "boolean",
          default: "—",
          description:
            "@deprecated — accepted and ignored. The dropdown is portaled to the document root, so it always positions against the viewport: inside a scrollable Panel or a Modal the popup lands below the field either way, the way the DatePicker&rsquo;s overlay has since been fixed. And Escape was never this flag&rsquo;s business: while the dropdown is open, its own document-level handler closes the popup and stops the key&rsquo;s propagation from there. A dialog behind it survives for a different reason — the Modal stack lets only the innermost open dialog answer for Escape — which is worth knowing before crediting either mechanism for a stack that closes at once.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the trigger button and nowhere else. The dropdown is a portal on the document root with its own classes, so no class written here reaches the list — that card is `panelVariant`, `panelTone` and `panelCorner`&rsquo;s business. Use this for the row the field sits in.",
        },
        {
          name: "fullWidth / fullHeight / maxPillsShown",
          type: "boolean / boolean / number",
          description:
            "Layout knobs: fill the container, let the list grow past the capped dropdown height, and how many pills before the count summary.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A deliberate ARIA implementation: the search field is a{" "}
          <C>role=&quot;combobox&quot;</C> driving a{" "}
          <C>role=&quot;listbox&quot;</C> of <C>role=&quot;option&quot;</C>{" "}
          rows, with the keyboard highlight announced through{" "}
          <C>aria-activedescendant</C> — focus never leaves the field, so the
          typed query survives. A native <C>&lt;select&gt;</C> cannot host
          icon-subtitle-tag rows, so the pattern is not laziness; the localized
          names (&ldquo;Search options&rdquo;, &ldquo;Options&rdquo;) come from
          the kit catalogue, not from hardcoded English.
        </p>
        <p>
          The field itself is a plain <C>&lt;button&gt;</C> carrying{" "}
          <C>aria-haspopup=&quot;listbox&quot;</C>, <C>aria-expanded</C> and —
          only while the popup is open — <C>aria-controls</C>; loading adds{" "}
          <C>aria-busy</C> and an <C>error</C> status adds <C>aria-invalid</C>.
          Two consequences are worth knowing before shipping one. The trigger
          takes no <C>aria-label</C>, because <C>PickerProps</C> declares no such
          prop and spreads no HTML attributes either — nothing a caller passes can
          land on that button — so its accessible name is simply the text it
          renders: the picked row&rsquo;s <C>title</C>, or the placeholder while
          nothing is picked. Naming a Picker means naming what it says, not
          passing a label. And in single-select mode an unpicked option carries{" "}
          <C>aria-selected</C> not at all rather than <C>false</C>, while the
          check that is visible on the picked row is a decorative{" "}
          <C>&lt;svg&gt;</C>: the attribute is the announcement.
        </p>
        <p>
          Multi-select moves the claim onto the list itself:{" "}
          <C>aria-multiselectable=&quot;true&quot;</C>, and every picked row says{" "}
          <C>aria-selected=&quot;true&quot;</C>. What the eye reads as a checkbox in
          front of each row is a drawn <C>&lt;span&gt;</C> and an{" "}
          <C>&lt;svg&gt;</C>, never an input, so a reader hears the selection from the
          option and nothing else. The row the keyboard is on is marked{" "}
          <C>data-active</C> and painted with the same whisper as a pointer hover —
          deliberately not a selection colour, so a cursor can never be reported as a
          choice. Group headers are the one exception: under <C>groupSelectable</C>{" "}
          each is a <C>role=&quot;checkbox&quot;</C> whose{" "}
          <C>aria-checked</C> says all, some or none of its members are picked.
        </p>
        <p>
          <C>allowCreate</C> keeps its promise to a reader too. The offer is one more{" "}
          <C>role=&quot;option&quot;</C> <em>inside</em> the listbox — never a footer{" "}
          <C>div</C> below it, which is where such affordances usually go and why they
          are usually unreachable — named by an <C>aria-label</C> from the catalogue ({" "}
          <C>kit.picker.createAria</C>, &ldquo;Add &lsquo;Gamma&rsquo; as a new
          value&rdquo;) rather than by the words printed in it, because the visible row
          reads &ldquo;Add&rdquo; plus a quoted query plus a badge and that is not a
          sentence a screen reader should have to assemble. It carries no{" "}
          <C>aria-selected</C>: it is not a value anyone has picked yet. A value created
          this session that <em>is</em> picked is an ordinary option saying{" "}
          <C>aria-selected=&quot;true&quot;</C>, with the localized{" "}
          <C>kit.picker.newBadge</C> beside it — so eye and ear both learn the list does
          not really have it.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Every key the popup answers to is read on <em>one</em> element: the
          search input. The option rows carry no key handler of their own — the
          comment above them in the source says so — and it is why a typed query
          survives a walk down the list: focus never leaves the field, and the
          cursor is announced through <C>aria-activedescendant</C>. There is no
          wrapping either, so <C>&darr;</C> stops at the last row rather than
          arriving back at the first, and <C>Home</C>/<C>End</C> jump within the
          rows the query has left, not the whole list. Opening highlights the
          selected row, or nothing at all in multi mode with nothing picked, so a
          lone lit row is never mistaken for a choice. The trigger reads no keys
          of its own: <C>Enter</C> and <C>Space</C> open it because it is a native
          <C>&lt;button&gt;</C>, and a group header under <C>groupSelectable</C>{" "}
          is a real button too, which is what gives it a keyboard for free. No
          handler reads <C>Tab</C> either: while the popup is open the focusable
          things in it are the search box and the buttons of the search row, and
          when the popup closes with focus still inside it the component hands
          focus back to the trigger.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowDown", "ArrowUp"],
              action: (
                <>
                  Move the cursor one row down or up. The index is clamped to the
                  ends of the list, so the cursor stops instead of wrapping, and
                  the highlighted row is scrolled into view.
                </>
              ),
            },
            {
              keys: ["Home"],
              action: (
                <>
                  Jump to the first of the rows the query has left, not of the
                  whole list.
                </>
              ),
            },
            {
              keys: ["End"],
              action: (
                <>
                  Jump to the last row the query has left — under{" "}
                  <C>allowCreate</C>, that is the offer row when one is showing: the
                  ring ends there, and <C>ArrowDown</C> cannot walk off the end of it.
                </>
              ),
            },
            {
              keys: ["Enter"],
              action: (
                <>
                  Choose the row under the cursor — single-select closes the
                  popup, multi-select stays open so a second row can be added.
                  With nothing under the cursor, the key does nothing at all.
                  With the offer under it, it commits the typed value by the very
                  same key: no modifier, no separate gesture to remember.
                </>
              ),
            },
            {
              keys: ["Escape"],
              action: (
                <>
                  Close the popup and forget the typed query. It is the only key
                  the document-level handler acts on, and it stops the
                  key&rsquo;s propagation from there.
                </>
              ),
            },
            {
              keys: ["Enter", "Space"],
              action: (
                <>
                  On the trigger, and on a group header when{" "}
                  <C>groupSelectable</C> is on: these are native buttons, which is
                  why no handler is needed. Inside the search box a <C>Space</C>{" "}
                  is a character.
                </>
              ),
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Contrast">
        <p>
          Three decisions in the dropdown are contrast decisions, and each one is a
          class the source can be read for. The popup&rsquo;s copy colour is not
          hardcoded: it comes from{" "}
          <C>getSurfaceTextTokens(resolvedPanelVariant)</C>, which is what keeps copy
          readable when the card is glass rather than an opaque slab. The keyboard
          cursor is <C>bg-neutral-900/5</C> — five percent of ink, the same whisper as
          a pointer hover — while a picked row is filled with{" "}
          <C>bg-&lt;tone&gt;-50</C>, so the two states can never be confused by colour
          alone. And the multi-select pills are a tinted pair,{" "}
          <C>bg-&lt;tone&gt;-100</C> with <C>text-&lt;tone&gt;-600</C>, not a hue
          slapped on white.
        </p>
        <p>
          Two weaker spots are worth knowing about. The search box&rsquo;s hint is the
          faintest text in the popup — <C>placeholder:text-neutral-400</C>, one step
          darker in the dark theme — and it is the only thing telling a user what they
          are allowed to type there; overriding <C>searchPlaceholder</C> with something
          unusual is fine, but the hint cannot be made to carry a longer instruction.
          And <C>disabled</C> dims the whole trigger to <C>opacity-60</C>, which is
          correct for a switched-off field and wrong for a busy one — that is why{" "}
          <C>loading</C> deliberately keeps full opacity and shows a spinner instead,
          as the comment above the trigger&rsquo;s class list explains.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Everything visible by default is a kit string —{" "}
          <C>kit.picker.placeholder</C>, <C>empty</C>, <C>loading</C>, the three
          search placeholders (including the interpolated <C>searchIn</C>,
          &ldquo;Search {`{group}`} items…&rdquo;), <C>selectedCount</C> and the
          accessible names — so an untouched <C>&lt;Picker items /&gt;</C>{" "}
          renders in the user&rsquo;s language. The items themselves are caller
          content, translated upstream. The German tests assert &ldquo;Wird
          geladen…&rdquo; and the German listbox names, because these defaults
          used to be English baked into the component — the kind of bug no one
          sees until they are wrong in front of a user. The kit&rsquo;s own test
          suite asserts the German loading row, which is only worth asserting
          because it once was not localised at all.
        </p>
        <p>
          <C>allowCreate</C> brings three more of them: <C>kit.picker.create</C> is the
          verb on the offer row (&ldquo;Add&rdquo;, chosen over &ldquo;Create&rdquo;
          because the field adds a <em>value</em> where TagPicker creates a{" "}
          <em>record</em>), <C>kit.picker.createAria</C> is the row&rsquo;s entire
          accessible name with the typed value interpolated — each locale keeps its own
          quoting, &ldquo;…&rdquo; in English and Spanish, «…» in French, „…&ldquo; in
          German — and <C>kit.picker.newBadge</C> is the marker on a value the list has
          only this session. Nothing there is a literal in the component, so an untouched{" "}
          <C>&lt;Picker allowCreate /&gt;</C> offers a new value in the user&rsquo;s
          language.
        </p>
        <p>
          One visible word is the exception, and it matters to anyone auditing a
          page for untranslated strings: the filter pill reads{" "}
          <C>&quot;All&quot;</C> once the caller&rsquo;s slice is switched off —
          a literal written into the component rather than a catalogue key, while
          the other half of that pill is the <C>label</C> the caller supplied.
        </p>
        <p>
          Direction: the component holds no <C>dir</C> logic of its own, and for
          the keyboard that costs nothing — the cursor keys here are vertical, so
          <C>&darr;</C> means the next row in the array in either direction and
          nothing has to flip. The trigger is a flexbox, so its icon, text and
          caret reverse with the document the way a row should; its alignment,
          though, is the literal class <C>text-left</C>, which stays on the left
          in a right-to-left document while the fields beside it move. That is the
          one thing here a mirrored page will not settle by itself.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default PickerPage;
