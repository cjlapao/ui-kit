import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardBinding,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { FieldRowPlayground } from "./FieldRowPlayground";
import RecordFields from "./examples/RecordFields";
import recordFieldsCode from "./examples/RecordFields.tsx?raw";
import ExplorerRow from "./examples/ExplorerRow";
import explorerRowCode from "./examples/ExplorerRow.tsx?raw";
import Bands from "./examples/Bands";
import bandsCode from "./examples/Bands.tsx?raw";
import EscapeHatch from "./examples/EscapeHatch";
import escapeHatchCode from "./examples/EscapeHatch.tsx?raw";

/* -------------------------------------------------------------------------- *
 * FieldRow's own contract is three props. Everything interesting about the
 * component is what it does to its children, which is why the second table
 * documents what a child has to bring — none of it is a prop of this component,
 * and saying so is the point.
 * -------------------------------------------------------------------------- */

export const FIELD_ROW_PROPS: PropDoc[] = [
  {
    name: "gap",
    type: "ControlSize",
    default: '"md"',
    description:
      "The column gutter, on the shared control scale: xs gap-x-2, sm gap-x-3, md gap-x-4, lg gap-x-6, xl gap-x-8 (:8–14). The row gutter is gap-y-2 whatever the size — a FieldRow is one line deep, and the class list says so (:17). A size the map does not know falls back to md's classes (:61).",
  },
  {
    name: "columns",
    type: "string",
    description:
      'CSS grid tracks applied to the row (:74). For example, "minmax(0, 1fr) 5rem auto" gives a field the remaining width, a count a fixed track and an action its intrinsic width. Omit it for automatic tracks.',
  },
  {
    name: "actionAlign",
    type: '"stretch" | "center"',
    default: '"stretch"',
    description:
      'Aligns bare controls vertically in the shared control band (:81). Center keeps a small icon button at its natural height; stretch retains the existing behavior.',
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      'A FormField is placed on the bands directly: it spans all three with subgrid (FormField.tsx:141). Every other child is put into a cell of its own — flex self-stretch at grid-row 2 (:20, :67–69) — which is what keeps a label-less Button at field height instead of reaching up beside the labels. The test is identity, not shape: child.type === FormField, or a component wearing displayName "FormField" (:22–25). A FormField behind a div fails that test, and the whole field lands in the control band with its label left out of the label band. Use columns for explicit tracks, or size the FormField itself with className="w-80".',
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended to the grid's own classes on the root div, which also carries data-field-row (:59–61). The row is a single line: there is no wrap flag, and the file is explicit that responsive collapsing belongs to Toolbar and FormLayout, not here (:49–51).",
  },
];

/** Not props of this component — what the children bring to the row. */
export const FIELD_CHILD_PROPS: PropDoc[] = [
  {
    name: "inRow",
    type: "boolean — context, not a prop",
    description:
      "The row wraps its children in a provider and every field control asks it: Input (:156–157), Picker (:400, :406), Select (:214, :372), Combobox (:254, :604), and likewise Textarea, SearchBar, TagPicker, InputOtp, SmartInput, DatePicker and FormField itself. In a row the box is h-full and the band owns the height; outside one the box is its content's height (FieldRowContext.tsx:13–23).",
  },
  {
    name: "lines",
    type: "1 | 2",
    description:
      "The escape hatch for a control with no row to join: it applies the shared floor, min-h-[38px] for one line and min-h-[54px] for two at md (Theme.ts:1030–1044). A Picker sets itself to 2 as soon as any item has a subtitle or a body (Picker.tsx:407–409). Inside a row this only floors the band — a taller sibling still wins.",
  },
  {
    name: "items[].subtitle",
    type: "PickerItem",
    description:
      "The second line in a trigger, and therefore the reason one box in the row is taller than the others (Picker.tsx:407–409). It is the case this component exists for.",
  },
  {
    name: "data-field-row",
    type: "attribute on the root, not a prop",
    description:
      "The only thing the row puts on the DOM. It has no role and no aria-*: the row is decoration, the fields are the semantics (:60).",
  },
];

/**
 * The copy the row lays out. None of these is a prop of FieldRow — they belong
 * to the field and to the control inside it, and the row only decides which
 * band they land on.
 */
export const FIELD_COPY_PROPS: PropDoc[] = [
  {
    name: "label",
    type: "ReactNode",
    description:
      "On FormField (:177–210). Empty and there is no label element at all, which is the one thing in this row a screen reader will notice.",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "On FormField, above the control (:211–218). Its id joins the control's aria-describedby (:104, :109–112) — read with the field whenever the control prints the props it is handed, unreferenced when it does not.",
  },
  {
    name: "hint",
    type: "ReactNode",
    description:
      "On FormField, under the control (:105, :245–253). An error replaces it on screen while its id stays in the list — see the Form page.",
  },
  {
    name: "helpText",
    type: "ReactNode",
    description:
      "On FormField (:237–244). The note that stays beside the control when an error takes the hint's place.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "On FormField (:46–52). It sizes the label and the notes only — the control beside it has its own size prop and the row never reconciles the two.",
  },
  {
    name: "width",
    type: '"auto" | "full"',
    default: '"auto"',
    description: "On FormField (:147). auto leaves the sizing to the className.",
  },
  {
    name: "required",
    type: "boolean",
    description:
      "On FormField. The control gets aria-required (:130–133); the asterisk beside the label is aria-hidden typography (:190–197), not the announcement.",
  },
  {
    name: "className",
    type: "string",
    description:
      "On FormField (:175). Use a width class for an individual field or set columns on the row to distribute available width.",
  },
  {
    name: "defaultValue",
    type: "string",
    description:
      "On the control, and only on the third field: an uncontrolled default is enough for a row that keeps no state of its own.",
  },
  {
    name: "items",
    type: "PickerItem[]",
    description:
      "On Picker. An item carrying a subtitle is what makes this box the tallest thing in the row, which is the whole reason the row exists.",
  },
  {
    name: "selectedId",
    type: "string",
    description: "On Picker — which item the trigger is showing.",
  },
  {
    name: "onSelect",
    type: "(item: PickerItem) => void",
    description:
      "On Picker. The row keeps no state of its own — the selection, like every other value here, is the page's business.",
  },
  {
    name: "options",
    type: "string[]",
    description: "On Combobox. A native Select takes option children instead.",
  },
  {
    name: "value",
    type: "string",
    description: "On Combobox and Select. Neither row nor context holds any state.",
  },
  {
    name: "onChange",
    type: "(value: string) => void",
    description: "On Combobox; Select's is the native event handler.",
  },
  {
    name: "placeholder",
    type: "string",
    description:
      "On the control. It is not a label: a box with only a placeholder is still nameless to a screen reader, and the row cannot repair that either.",
  },
  {
    name: "variant",
    type: "InputVariant and its siblings",
    default: '"ghost" here',
    description:
      "On every control in the row. ghost is what the kit's own toolbar examples reach for, because a band of boxes with eleven borders reads as a fence.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue" on the button here',
    description:
      "On Button. The row has no accent: the one action in the line wears its own colour, and a field's tone is chosen per control.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"neutral" here',
    description: "On every control in the row, individually — the row sets no accent for its children.",
  },
];

const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves through the row's children in the order they are written. Native focus order — the row adds no tabIndex and no key handler of its own.",
  },
  {
    keys: ["Space"],
    action:
      "Activates a Button child, or opens a Picker or Combobox trigger. The control's own behaviour, reached through the browser.",
  },
  {
    keys: ["Enter"],
    action:
      "Activates a Button child. Nothing here submits: the row is a div, not a form, and has no onSubmit.",
  },
];

const BAND_CODE = `// the row, verbatim
<div data-field-row className="grid grid-flow-col items-stretch [grid-template-rows:auto_1fr_auto] gap-x-4 gap-y-2">
  // a FormField child, from FormField's own class list
  <div className="grid [grid-row:span_3] [grid-template-rows:subgrid] w-auto">…</div>
  // any other child — a Button, or a field the page wrapped
  <div className="flex self-stretch [grid-row:2]">…</div>
</div>`;

export const FieldRowPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="FieldRow"
      description="A toolbar row for controls of different heights — shared label, control and note bands, so a two-line picker sizes them all."
    />
    <FieldRowPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Flexible field and compact action"
        description="Let the record type fill the row while the count and delete action stay compact."
        code={recordFieldsCode}
        filename="RecordFields.tsx"
      >
        <RecordFields />
      </ExampleCard>
      <ExampleCard
        title="The row that motivated it"
        description="The GraphExplorer toolbar from aeon, before and after. The picker renders title + subtitle, which makes its trigger two lines tall; plain flex leaves the combobox and button on the bottom edge at their own heights. The same children in a FieldRow share one control band — the button included."
        code={explorerRowCode}
        filename="ExplorerRow.tsx"
      >
        <ExplorerRow />
      </ExampleCard>
      <ExampleCard
        title="Shared bands"
        description="A wrapping label, a description, none: per-field flex lets the controls start at three different baselines. The row sizes the label band, the control band and the notes band once each, and aligns every field to them."
        code={bandsCode}
        filename="Bands.tsx"
      >
        <Bands />
      </ExampleCard>
      <ExampleCard
        title="Outside a row — the lines escape hatch"
        description={`With no row to share a band with, a two-line picker still stands taller than its neighbours. lines={2} floors a field at the size's two-line height from the shared theme token; the picker does it itself as soon as any option has a subtitle.`}
        code={escapeHatchCode}
        filename="EscapeHatch.tsx"
      >
        <EscapeHatch />
      </ExampleCard>
    </section>
    <PropsTable title="FieldRow" props={FIELD_ROW_PROPS} />
    <PropsTable title="What a child brings" props={FIELD_CHILD_PROPS} />
    <PropsTable title="The copy the row lays out" props={FIELD_COPY_PROPS} />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The row contributes nothing a screen reader can hear. Its root is a plain{" "}
          <C>div</C> carrying <C>data-field-row</C> and no role, no label, no live
          region (:59–61), and <C>FieldRowContext</C> is a React context, invisible
          to the DOM (FieldRowContext.tsx:13–23). That is the right outcome for a
          row: the fields carry the roles and a bare <C>Button</C> child is a real
          button whichever band it is parked on.
          Nothing in the row itself is focusable, so reading order is simply the
          children&rsquo;s order. Two details worth knowing: the row is not a{" "}
          <C>form</C>, so nothing here submits or announces a submission, and a field
          the page wrapped in a <C>div</C> keeps its working label — what breaks is
          the alignment, not the association.
        </p>
        <p className="mt-3">
          What the row does not do is repair a field, and the stage shows why that
          matters. <C>FormField</C> hands its child <C>id</C>,{" "}
          <C>aria-describedby</C> and <C>aria-required</C> by cloning them onto the
          element it was given (FormField.tsx:118–135), so the association works
          exactly as far as the control prints the props it is handed: the second
          field&rsquo;s <C>Combobox</C> carries the id its <C>label for</C> names,
          while the first field&rsquo;s <C>Picker</C> writes its trigger button out
          with an aria block of its own and keeps none of the cloned names
          (Picker.tsx:1205–1219). That field&rsquo;s label therefore points at an id
          nothing in it carries, and its description and hint sit in the document
          unreferenced. The row shares bands; it shares no blame for this, and it
          fixes none of it — no field of the kit can be made to announce a note by
          laying it out better.
        </p>
        <p className="mt-3">
          Outside a row, <C>FormField</C> grows a decorative spacer between label and
          control so stacked fields line up in a column; inside a row it does not,
          because the bands do that work (FormField.tsx:165, :224). The spacer is{" "}
          <C>aria-hidden</C> either way.
        </p>
        <A11yCode code={BAND_CODE} filename="the classes the row writes" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          <C>FieldRow.tsx</C> and <C>FieldRowContext.tsx</C> contain no{" "}
          <C>onKeyDown</C>, no <C>onKeyPress</C> and no <C>tabIndex</C> — checked
          against the source, not assumed. Every binding in this table is the
          browser&rsquo;s own, arriving through whichever control happens to be
          focused; the row neither intercepts keys nor moves focus between cells.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Neither file contains a string: no copy to translate, no catalogue key, no
          provider, no locale prop. Every word on screen is passed in by the caller
          as <C>children</C>. Nor does either file name a side — there is no{" "}
          <C>ml-*</C>, <C>mr-*</C>, <C>pl-*</C>, <C>pr-*</C>, left or right class
          anywhere in them, and the row&rsquo;s one directional verb,{" "}
          <C>grid-flow-col</C>, flows in the inline direction, so an RTL document
          mirrors the row for free: the first child lands at the right and the
          label-less action closes the line at the left (:17). Widening a label costs
          nothing structurally, because the label band is <C>auto</C> and sized by the
          longest label in the row — which is also its cost: one very long label
          widens the label band for every field beside it.
        </p>
      </A11yTopic>
      <A11yTopic title="What the bands cost">
        <p>
          The alignment is CSS grid&rsquo;s <C>subgrid</C>, and it is load-bearing: a
          field&rsquo;s label, control and notes are auto-placed onto the row&rsquo;s{" "}
          <C>auto 1fr auto</C> rows by <C>[grid-row:span_3]</C> plus{" "}
          <C>[grid-template-rows:subgrid]</C> (FormField.tsx:139–141). There is no
          fallback in these files and no feature test — on a browser without subgrid
          the field lays out its own three rows, and the row then looks the way two
          fields in flex do, which is the misalignment this component was written to
          remove. Whether that browser is one you support is a deployment question the
          kit does not answer.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default FieldRowPage;
