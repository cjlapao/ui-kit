import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { InputMaskPlayground } from "./InputMaskPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import FormatPatterns from "./examples/FormatPatterns";
import formatPatternsCode from "./examples/FormatPatterns.tsx?raw";
import DefinitionsCase from "./examples/DefinitionsCase";
import definitionsCaseCode from "./examples/DefinitionsCase.tsx?raw";
import Optional from "./examples/Optional";
import optionalCode from "./examples/Optional.tsx?raw";
import SlotChar from "./examples/SlotChar";
import slotCharCode from "./examples/SlotChar.tsx?raw";
import Unmask from "./examples/Unmask";
import unmaskCode from "./examples/Unmask.tsx?raw";
import AutoClear from "./examples/AutoClear";
import autoClearCode from "./examples/AutoClear.tsx?raw";

const RENDERED_CODE = `<!-- what the a11y tree gets: the kit Input's one text field, nothing extra -->
<label for="phone">Phone</label>
<input id="phone" type="text" autocomplete="off" value="(555) 123-4567" class="…" />
<!-- the mask never reaches the DOM — it lives in props, so a screen reader
     hears the value itself, literals included -->`;

const PATTERN_ROWS: { token: string; meaning: string }[] = [
  { token: "9", meaning: "Any digit, 0–9." },
  { token: "a", meaning: "Any letter, A–Z either case." },
  {
    token: "A",
    meaning:
      "Only with caseSensitive: an uppercase letter — and a then takes lowercase only. Without it, A is an ordinary literal.",
  },
  { token: "*", meaning: "A digit or a letter." },
  {
    token: "?",
    meaning:
      "Everything after it is optional — the entry is complete without it, and the blur commit trims the field back to the last filled slot.",
  },
  {
    token: "any other character",
    meaning:
      "A literal: painted into the field, skipped over while typing, and typed characters never land on it — unless definitions hands that character a class of its own, the way h takes hex digits.",
  },
];

/**
 * Every prop the API table prints. Exported so the snippet test can assert the
 * Code view only ever names a prop the component actually takes — a printed
 * attribute with no row here is a documentation bug.
 */
export const INPUT_MASK_PROPS: PropDoc[] = [
  {
    name: "mask",
    type: "string",
    description:
      "The pattern the entry must fit — required, with no default to fall back on. `9` takes a digit, `a` a letter, `*` either, every other character is a literal, and `?` makes everything after it optional (`InputMask.tsx:304-347`).",
  },
  {
    name: "slotChar",
    type: "string",
    default: '"_"',
    description:
      "The character unfilled slots wear while editing. More than one character cycles: position i wears slotChar[i], falling back to the first when they run out.",
  },
  {
    name: "autoClear",
    type: "boolean",
    default: "true",
    description:
      "Whether blur clears an entry whose required slots are not all full. What it emits is the empty string, never the placeholder skeleton (`InputMask.tsx:254-263`). With it off, a half-typed entry stays visible to be finished later.",
  },
  {
    name: "unmask",
    type: "boolean",
    default: "false",
    description:
      "The currency of the model value: the raw entry with literals and placeholders stripped, instead of the masked text. Flipping it re-emits, so the parent&rsquo;s copy matches the new rule without waiting for a keystroke (`InputMask.tsx:394-408`). `onValueChange` reports both forms either way.",
  },
  {
    name: "definitions",
    type: "Record<string, string>",
    description:
      "New slot characters as regex sources: `{ h: \"[0-9a-fA-F]\" }` turns `h` into a hex digit, both cases. Keys may also overwrite the defaults `9`, `a`, `*`; an undefined character stays an ordinary literal, so a new slot letter costs nothing in masks that do not use it. An unusable source is dropped with a warning.",
  },
  {
    name: "caseSensitive",
    type: "boolean",
    default: "false",
    description:
      "Match letters by case: `a` then takes lowercase only, and `A` — otherwise an ordinary literal — becomes an uppercase-only slot. Licence keys and serials use it to insist on the case they are printed in.",
  },
  {
    name: "value",
    type: "string",
    description:
      "The controlled value. Masked or raw — the re-lay-out tells neither apart and lays the characters over the pattern either way. Later moves re-lay out; the seed below is mount-only (`InputMask.tsx:380-390`).",
  },
  {
    name: "defaultValue",
    type: "string",
    description:
      "The uncontrolled seed, accepted under the same rules as `value`, read once at mount: a complete value shows trimmed, a partial one sits empty until the first focus — clearing is a blur decision, not a mount one (`InputMask.tsx:158-176`).",
  },
  {
    name: "onChange",
    type: "(event: InputMaskChangeEvent) => void",
    description:
      "Input-shaped change event whose `target.value` is the model value — the masked text, or the raw entry under `unmask`.",
  },
  {
    name: "onValueChange",
    type: "(detail: InputMaskValueDetail) => void",
    description:
      "Both currencies, always: `{ value, rawValue }`, whichever one `unmask` makes the model. Fired by every path that changes the value — typing, pasting, deleting, blur commit and Escape alike.",
  },
  {
    name: "onComplete",
    type: "(detail: InputMaskValueDetail) => void",
    description:
      "Fired on the keystroke that fills the last required slot — once, not on every later keystroke, and not again until the field has been emptied and filled once more. With a `?` tail, the required slots are what must be full.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "The shared control ladder, passed through to the underlying Input.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The hue the focus border and ring follow — the Input family&rsquo;s effective tone (`tone ?? color ?? &quot;blue&quot;`).",
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"flat"',
    description: "Which of the shared input surfaces the field wears.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "The real `disabled` attribute on the real input — announced off and out of the tab order, not merely dimmed.",
  },
  {
    name: "readOnly",
    type: "boolean",
    default: "false",
    description:
      "The real `readOnly` attribute: the text stays selectable, and the key handlers stand down.",
  },
  {
    name: "autoComplete",
    type: "string",
    default: '"off"',
    description:
      "Arrives as `off` unless a form asks for something else (`InputMask.tsx:424`) — phone fields have no business feeding password managers.",
  },
  {
    name: "…all other Input props",
    type: "InputProps",
    description:
      "`placeholder`, `leadingIcon`, `trailingIcon`, `validationStatus`, `name`, `maxLength`, `required`, `className`, `inputClassName` and the rest ride through to the kit Input untouched; the component forces `type=&quot;text&quot;` and owns the change, key and blur handlers. A ref lands on the `<input>` itself.",
  },
];

export const InputMaskPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Input Mask"
      description="A text field constrained to a pattern: phone numbers, social-security numbers, serials, card numbers. Literals are painted in and stepped over, slots accept only what the pattern says, and the model can hand the form either the masked text or the raw entry — while a ref, focus and the tab order all behave like the plain Input underneath."
    />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        The pattern language
      </h2>
      <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        The <C>mask</C> string is the whole contract — there is no other
        configuration and nothing to register. Each character of it decides what
        the same position of the entry may hold:
      </p>
      <div className="max-w-3xl">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-neutral-800 dark:border-neutral-800 dark:text-neutral-200">
              <th className="w-40 py-2 font-semibold">Character</th>
              <th className="py-2 font-semibold">Means</th>
            </tr>
          </thead>
          <tbody>
            {PATTERN_ROWS.map((row) => (
              <tr
                key={row.token}
                className="border-b border-neutral-100 last:border-0 dark:border-neutral-800/60"
              >
                <td className="py-2 align-top">
                  <Kbd>{row.token}</Kbd>
                </td>
                <td className="py-2 align-top leading-6 text-neutral-600 dark:text-neutral-400">
                  {row.meaning}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <InputMaskPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="A phone number field seeded with a complete entry — the value can be handed over raw, the mask lays it out."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="Format patterns"
        description="Three shapes, three patterns: digits only, digits only with different grouping, and a serial whose slots take letters as well as digits."
        code={formatPatternsCode}
        filename="FormatPatterns.tsx"
      >
        <FormatPatterns />
      </ExampleCard>
      <ExampleCard
        title="Definitions and case"
        description="A hex colour whose `h` slots come from a definitions dictionary — digits and a–f, either case — and a licence key whose `A` slots insist on uppercase through caseSensitive."
        code={definitionsCaseCode}
        filename="DefinitionsCase.tsx"
      >
        <DefinitionsCase />
      </ExampleCard>
      <ExampleCard
        title="Optional tail"
        description="A phone number that is complete at ten digits — the extension after the `?` is there for whoever has one, and the blur commit trims the field back to the last filled slot."
        code={optionalCode}
        filename="Optional.tsx"
      >
        <Optional />
      </ExampleCard>
      <ExampleCard
        title="Slot character"
        description="A card number whose unfilled slots wear `.` instead of the default `_` — the editing view only; a committed field shows what was typed, not the skeleton."
        code={slotCharCode}
        filename="SlotChar.tsx"
      >
        <SlotChar />
      </ExampleCard>
      <ExampleCard
        title="Raw values"
        description="`unmask` makes the model the raw entry while the field keeps showing the masked one — the panel prints both forms `onValueChange` reports."
        code={unmaskCode}
        filename="Unmask.tsx"
      >
        <Unmask />
      </ExampleCard>
      <ExampleCard
        title="Blur decisions"
        description="Two fields, both left half-typed: the first clears on blur the way the kit defaults to; the second keeps its work visible to be finished later."
        code={autoClearCode}
        filename="AutoClear.tsx"
      >
        <AutoClear />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          InputMask renders the kit <C>Input</C>&rsquo;s one{" "}
          <C>&lt;input type="text"&gt;</C> and adds nothing to the a11y tree of
          its own — no role, no live region, no generated label. That is the
          honest announcement: a masked field is a plain text field, and the
          value a screen reader hears is what is on screen, mask literals
          included. The pattern never reaches the DOM, so the field needs naming
          the way any input does — a wrapping <C>Label</C>, or an{" "}
          <C>aria-label</C> or <C>placeholder</C> of yours. <C>autoComplete</C>{" "}
          arrives as <C>"off"</C> unless the form asks otherwise, so a phone
          field does not invite the password manager.
        </p>
        <A11yCode code={RENDERED_CODE} filename="rendered.html" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The field reads a small, deliberate set of keys and lets the browser
          keep everything else (<C>InputMask.tsx:265-347</C>) — caret movement,
          selection and shortcuts are native because the component never
          intercepts them.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Type"],
              action: (
                <>
                  A printable character goes into the next open slot if its
                  pattern position accepts it — and the caret hops over
                  literals the field fills in. A character the slot refuses is
                  consumed and never reaches the field.
                </>
              ),
            },
            {
              keys: ["Backspace"],
              action:
                "Clears the slot before the caret and compacts what followed it one slot left.",
            },
            {
              keys: ["Delete"],
              action:
                "Clears the slot after the caret and compacts what followed it.",
            },
            {
              keys: ["Enter"],
              action:
                "Blurs the field, which runs the blur commit: an incomplete entry clears under autoClear, and a complete one trims.",
            },
            {
              keys: ["Escape"],
              action:
                "Reverts the field to the value it held when focus arrived.",
            },
            {
              keys: ["Tab"],
              action:
                "Moves focus, unintercepted — the field is an ordinary input in the tab order.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          The component speaks no strings of its own — everything the field says
          comes in as a prop: the <C>mask</C>, the <C>slotChar</C>, the{" "}
          <C>placeholder</C>, the label around it. Nothing to translate, and
          nothing localised for you either: a mask is locale data. Phone, postal
          and card layouts differ per country, so the pattern that fits your
          users is yours to pass.
        </p>
        <p>
          One sharp edge to know: the slot tests are ASCII — <C>9</C> is{" "}
          <C>[0-9]</C>, <C>a</C> is <C>[A-Za-z]</C>. Digits and letters outside
          that range are rejected as surely as a letter in a phone number, so a
          form that expects them wants a looser pattern or no mask at all. The
          field inherits the document&rsquo;s direction and adds no bidi
          behaviour of its own.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        API
      </h2>
      <div className="max-w-3xl">
        <PropsTable props={INPUT_MASK_PROPS} />
      </div>
    </section>
  </div>
);

export default InputMaskPage;
