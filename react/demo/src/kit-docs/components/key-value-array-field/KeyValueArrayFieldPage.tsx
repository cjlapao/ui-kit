import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import type { KeyboardBinding } from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { KeyValueArrayFieldPlayground } from "./KeyValueArrayFieldPlayground";
import EnvironmentVariables from "./examples/EnvironmentVariables";
import environmentVariablesCode from "./examples/EnvironmentVariables.tsx?raw";
import DuplicateKeys from "./examples/DuplicateKeys";
import duplicateKeysCode from "./examples/DuplicateKeys.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Surfaces from "./examples/Surfaces";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import RowHues from "./examples/RowHues";
import rowHuesCode from "./examples/RowHues.tsx?raw";

/* -------------------------------------------------------------------------- *
 * Three tables, one per thing the component actually owns: the array and the
 * words around it, the rules that govern its rows, and the surfaces the rows
 * are drawn on. Every row here is a prop the component declares, with the
 * default it declares for it — including the ones the playground prints.
 * -------------------------------------------------------------------------- */

export const ARRAY_PROPS = [
  {
    name: "value",
    type: "KeyValuePair[]",
    description: (
      <>
        The pairs. Always controlled — the field never keeps a copy, and each
        add, edit and remove hands a whole new array out through{" "}
        <C>onChange</C>. Rows are keyed by internal ids, not by their content,
        so typing in a key never remounts the input under the caret.
      </>
    ),
  },
  {
    name: "onChange",
    type: "(value: KeyValuePair[]) => void",
    description: (
      <>
        Called with the next array on every keystroke in a cell, on every added
        row and on every removed one. There is no per-field callback: a row is
        added as <C>{"{ key: “”, value: “” }"}</C> and removed by index.
      </>
    ),
  },
  {
    name: "label",
    type: "ReactNode",
    description: (
      <>
        Required. Rendered in a <C>span</C> that the group points at with{" "}
        <C>aria-labelledby</C> — it is the group&rsquo;s only accessible name,
        and it is not a <C>label</C> element, so it never names the two inputs.
      </>
    ),
  },
  {
    name: "hint",
    type: "ReactNode",
    default: "none",
    description:
      "One quiet line directly under the label, in the card&rsquo;s muted colour. The playground opens with a line of its own, so a printed hint there is the demo speaking, not the component.",
  },
  {
    name: "help",
    type: "string",
    default: "none",
    description: (
      <>
        A <C>CollapsibleHelpText</C> under the label, on the card&rsquo;s hue and
        a plain surface so the field never stacks a second card inside itself.
        Past 200 characters it truncates behind a button; shorter, it shows
        whole with no button at all. The playground opens with an explainer of
        its own, deliberately over that length so the disclosure is on screen.
      </>
    ),
  },
  {
    name: "error",
    type: "string",
    description: (
      <>
        Field-level message under the rows, with <C>role=&ldquo;alert&rdquo;</C>{" "}
        and the id the group&rsquo;s <C>aria-describedby</C> points at.
      </>
    ),
  },
  {
    name: "isVisible",
    type: "boolean",
    default: "true",
    description: (
      <>
        <C>false</C> returns <C>null</C> — not a hidden box. The field leaves
        the tab order and the accessibility tree entirely.
      </>
    ),
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: (
      <>
        Reaches both inputs of every row, every remove button and the add
        button. It is a prop, not a lock on the array: an outer{" "}
        <C>onChange</C> can still change the value from elsewhere.
      </>
    ),
  },
] as const;

export const ROW_PROPS = [
  {
    name: "maxRows",
    type: "number",
    default: "— (uncapped)",
    description: (
      <>
        How many rows may exist. At the count the add button disables and{" "}
        <C>“Limit of {"{max}"} reached”</C> appears beside it. It caps adding
        only — an array handed in longer than the cap is rendered as it came.
      </>
    ),
  },
  {
    name: "flagDuplicateKeys",
    type: "boolean",
    default: "true",
    description: (
      <>
        Compares each key after trimming, ignores empty ones, and marks{" "}
        <em>both</em> halves of a collision rather than only the later one, so
        the pair is visible. A flagged row&rsquo;s input takes{" "}
        <C>validationStatus=&ldquo;error&rdquo;</C> and gains a rose line of its
        own.
      </>
    ),
  },
  {
    name: "keyLabel",
    type: "string",
    default: "“Key” (catalog)",
    description: (
      <>
        One word, three jobs: the column heading, the key input&rsquo;s
        placeholder, and the first word of every row&rsquo;s accessible name,{" "}
        <C>Remove key 1</C> — lower-cased, as the component lower-cases it.
      </>
    ),
  },
  {
    name: "valueLabel",
    type: "string",
    default: "“Value” (catalog)",
    description: "The value column&rsquo;s heading and placeholder.",
  },
  {
    name: "addLabel",
    type: "string",
    default: "“Add entry” (catalog)",
    description: (
      <>
        The add button&rsquo;s words, after its leading <C>Add</C> icon.
      </>
    ),
  },
  {
    name: "emptyState",
    type: "ReactNode",
    default: "“No entries yet.” (catalog)",
    description: (
      <>
        What the dashed box says while the array is empty. A replacement, not an
        addition: the box&rsquo;s own padding and centring stay.
      </>
    ),
  },
] as const;

export const SURFACE_PROPS = [
  {
    name: "variant",
    type: "KeyValueArrayFieldVariant",
    default: "&ldquo;outlined&rdquo;",
    description: (
      <>
        Every container surface, because the field renders a <C>Panel</C> — plus{" "}
        <C>plain</C>, which drops the card entirely and puts the rows in a plain{" "}
        <C>div</C> so an existing card can hold them.
      </>
    ),
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: "&ldquo;none&rdquo;",
    description: (
      <>
        The card&rsquo;s tint, and the accent its furniture follows: the add
        button&rsquo;s colour and, unless <C>inputTone</C> says otherwise, the
        inputs&rsquo; focus and caret. <C>none</C> is not colourless — it
        resolves to <C>neutral</C>, so the default field is grey, not blue.
      </>
    ),
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: "&ldquo;auto&rdquo;",
    description: (
      <>
        The card&rsquo;s radius. <C>auto</C> is not a radius but a request to
        follow the theme&rsquo;s container corner, which today means a 1rem
        rounding.
      </>
    ),
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: "&ldquo;sm&rdquo;",
    description: "The inset the card keeps inside itself.",
  },
  {
    name: "glassOpacity / transparency / vibrancy / specularMode",
    type: "GlassOpacity / SurfaceTransparency / GlassVibrancy / PanelSpecularMode",
    default: "— (the card&rsquo;s own)",
    description: (
      <>
        Forwarded to the <C>Panel</C> untouched, so a glass card behaves exactly
        as a glass card does anywhere else; on an opaque surface they are inert.
      </>
    ),
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description: (
      <>
        Lifts the card off a host of the same tint, which is the case where a
        nested card otherwise stops existing visually.
      </>
    ),
  },
  {
    name: "inputVariant",
    type: "&ldquo;auto&rdquo; | InputVariant",
    default: "&ldquo;auto&rdquo;",
    description: (
      <>
        The two inputs&rsquo; own surface. <C>auto</C> resolves through the
        shared surface map — flat on outlined, elevated, default and plain, ghost
        on subtle, tonal and simple, glass on the two glass surfaces. The add
        button takes its variant from the same list, except that a glass card
        keeps a glass button whatever the field is.
      </>
    ),
  },
  {
    name: "inputFillTone",
    type: "TrueColor",
    default: "— (the variant&rsquo;s own fill)",
    description: "A hue for the inputs&rsquo; fill alone; the accent stays the card&rsquo;s.",
  },
  {
    name: "inputTone",
    type: "TrueColor",
    default: "— (the card&rsquo;s accent)",
    description: (
      <>
        A hue for the inputs&rsquo; focus, ring and caret only. The add button,
        the headings and the help block are the card&rsquo;s furniture and never
        follow it; the remove buttons are rose whoever they belong to.
      </>
    ),
  },
  {
    name: "size",
    type: "KeyValueArrayFieldSize",
    default: "&ldquo;sm&rdquo;",
    description: (
      <>
        The shared control scale, taken by both inputs, every remove button and
        the add button alike — which is what lets the field line up with the
        controls beside it.
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    description: (
      <>
        Goes on the card — the <C>Panel</C>, or the plain <C>div</C> when{" "}
        <C>variant</C> is <C>plain</C>.
      </>
    ),
  },
] as const;

const BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Steps through the field in DOM order: the help disclosure when there is one, then each row’s key input, value input and remove button, then the add button. Nothing in the component listens for Tab.",
  },
  {
    keys: ["Shift", "Tab"],
    action: "The same order backwards. Focus is never moved by the component itself, so removing a row leaves focus where the browser put it.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Activates whichever button has focus — the add button appends an empty row, a remove button drops its row, the help disclosure folds its region open. The inputs have no key handler, so Enter inside a row does nothing the component notices.",
  },
  {
    keys: ["Any character"],
    action:
      "Types into the focused input. That one cell is replaced and the whole array handed to onChange on the keystroke; the row keeps its internal id, so the input is not remounted and the caret stays.",
  },
];

export const KeyValueArrayFieldPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Key/Value Array"
      description="Collect arbitrary metadata pairs — every container surface, duplicate-key flagging, a row cap and collapsible help."
    />
    <KeyValueArrayFieldPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Environment variables"
        description="The canonical case: a hint under the label, collapsible help that really is long enough to fold, and four seeded pairs. Add, edit and remove rows freely."
        code={environmentVariablesCode}
        filename="EnvironmentVariables.tsx"
      >
        <EnvironmentVariables />
      </ExampleCard>
      <ExampleCard
        title="Duplicate keys"
        description="Two rows share the key `region` — both are flagged, because the second would silently win when the map is serialised. Turn `flagDuplicateKeys` off and the pair disappears without a trace, which is why it is on by default."
        code={duplicateKeysCode}
        filename="DuplicateKeys.tsx"
      >
        <DuplicateKeys />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="The empty placeholder with a custom message, and a field capped at three rows — the add button disables at the limit — with a field-level error wired to the group."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Every surface, including none"
        description="The rows are the same markup on every container surface; only the card beneath them changes. `plain` is not a transparent card — it drops the `Panel` altogether and hands the surface back to the page."
        code={surfacesCode}
        filename="Surfaces.tsx"
      >
        <Surfaces />
      </ExampleCard>
      <ExampleCard
        title="Three hues, three owners"
        description="`tone` tints the card and is the accent everything else follows; `inputTone` takes the inputs' focus away from it; `inputFillTone` tints only their fill. The remove buttons are rose whoever they belong to."
        code={rowHuesCode}
        filename="RowHues.tsx"
      >
        <RowHues />
      </ExampleCard>
    </section>

    <PropsTable title="The array and its words" props={[...ARRAY_PROPS]} />
    <PropsTable title="Rows, limits and copy" props={[...ROW_PROPS]} />
    <PropsTable title="The card and the two inputs" props={[...SURFACE_PROPS]} />

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The whole field is a single <C>role=&ldquo;group&rdquo;</C> named by
          the <C>label</C> span through <C>aria-labelledby</C>. That label is
          not a <C>label</C> element and names nothing on its own: each input
          carries its own <C>aria-label</C> made of the column word and the row
          number — <em>Key 1</em>, <em>Value 1</em> — so the two boxes are never
          announced as unlabelled. The KEY / VALUE headings above them are{" "}
          <C>aria-hidden</C> for exactly that reason: they are for the eye, and
          the placeholders repeat them decoratively.
        </p>
        <p>
          A field-level <C>error</C> is <C>role=&ldquo;alert&rdquo;</C> and the
          target of the group&rsquo;s <C>aria-describedby</C>, so it is
          announced on arrival and read with the group afterwards. A
          duplicate-key warning is different, and worth knowing before you rely
          on it: the row&rsquo;s input takes{" "}
          <C>validationStatus=&ldquo;error&rdquo;</C> — which sets{" "}
          <C>aria-invalid</C> — while the words <em>Duplicate key</em> are a
          plain sibling with no id and no reference. A screen reader says the
          field is invalid, and reads the reason in passing rather than as its
          description.
        </p>
        <p>
          The remove control is an icon button named by the row, not by the word{" "}
          <em>Remove</em>: <C>Remove key 1</C>, <C>Remove key 2</C>, so a list of
          rows announces which one a press will delete. The empty-state box is
          plain text with no <C>role=&ldquo;status&rdquo;</C>, so deleting the
          last row replaces the rows without announcing anything; and{" "}
          <C>isVisible=&ldquo;false&rdquo;</C> returns <C>null</C>, which is the
          only way this field truly disappears.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={BINDINGS} />
        <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          There is no arrow-key walk between rows, no shortcut that deletes one
          and none that adds one — every one of those is a button press, which
          is why they are buttons and why the only keys the component would have
          to intercept are the ones it never listens for. That also means a{" "}
          <C>form</C> around the field behaves as a form always does: Enter in a
          text input follows the browser&rsquo;s own rules, not the
          field&rsquo;s.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Eight strings come from the catalog under{" "}
          <C>kit.keyValueArrayField.*</C>, and in English they are{" "}
          <C>key</C> &ldquo;Key&rdquo;, <C>value</C> &ldquo;Value&rdquo;,{" "}
          <C>addEntry</C> &ldquo;Add entry&rdquo;, <C>duplicateKey</C>{" "}
          &ldquo;Duplicate key&rdquo;, <C>empty</C> &ldquo;No entries yet.&rdquo;,{" "}
          <C>remove</C> &ldquo;Remove&rdquo; (the visual tooltip),{" "}
          <C>removeAria</C> &ldquo;Remove {"{key}"} {"{index}"}&rdquo; and{" "}
          <C>limitReached</C> &ldquo;Limit of {"{max}"} reached&rdquo;. The row
          name interpolates the column word <em>lower-cased</em> and a
          one-based index, so overriding <C>keyLabel</C> moves the row names with
          it — and reads oddly in a language where the word does not lowercase
          nicely. Pass <C>keyLabel</C> when the heading and the name should
          disagree.
        </p>
        <p>
          Two words in this part of the tree are not in the catalog at all:{" "}
          <C>CollapsibleHelpText</C> defaults its button to &ldquo;Show
          more&rdquo; and &ldquo;Show less&rdquo;, and{" "}
          <C>KeyValueArrayField</C> renders that block without forwarding{" "}
          <C>expandLabel</C> or <C>collapseLabel</C>, so a translated site sees
          English there. Everything else the field says is either those eight
          strings or words the caller passed in. Nothing here formats a date or
          a number, and the row is a plain flex layout with no direction
          branching of its own.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default KeyValueArrayFieldPage;
