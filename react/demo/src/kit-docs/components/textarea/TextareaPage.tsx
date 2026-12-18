import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { TextareaPlayground } from "./TextareaPlayground";
import Description from "./examples/Description";
import descriptionCode from "./examples/Description.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import ValidationStates from "./examples/ValidationStates";
import validationStatesCode from "./examples/ValidationStates.tsx?raw";
import ResizeModes from "./examples/ResizeModes";
import resizeModesCode from "./examples/ResizeModes.tsx?raw";
import CharacterCount from "./examples/CharacterCount";
import characterCountCode from "./examples/CharacterCount.tsx?raw";
import UncontrolledCount from "./examples/UncontrolledCount";
import uncontrolledCountCode from "./examples/UncontrolledCount.tsx?raw";
import GradientGlow from "./examples/GradientGlow";
import gradientGlowCode from "./examples/GradientGlow.tsx?raw";
import { DEFAULT_TEXT, LIMIT, PLACEHOLDER } from "./textareaFixture";

/* -------------------------------------------------------------------------- *
 * Every claim below is read off `react/src/components/Textarea.tsx`. Where the
 * JSDoc and the code disagree — and on one prop they do — the code is what the
 * table says, because that is what the reader's build does.
 * -------------------------------------------------------------------------- */

export const TEXTAREA_PROPS: PropDoc[] = [
  {
    name: "size",
    type: '"xs" | "sm" | "md" | "lg" | "xl"',
    default: '"md"',
    description:
      "Padding, type scale and a starting height from this component's own table — xs `min-h-20`, sm `min-h-24`, md `min-h-28`, lg `min-h-32`, xl `min-h-40` (:43-48). It is a floor, not a height: the reader can drag past it, and `resize` decides which way. The native `size` attribute is deliberately omitted from the prop type (:100-103).",
  },
  {
    name: "variant",
    type: '"flat" | "elevated" | "ghost" | "underline" | "glass" | "gradient"',
    default: '"elevated"',
    description:
      "The six surfaces every text-entry control shares, read from `INPUT_VARIANTS` (:106, Theme.ts:833). `underline` paints a border with no box, so the kit swaps the focus ring for a border-only focus (:193-196) and gives it `px-0` (:211). `gradient` is the same control with a halo behind it in its own layer (:261-280).",
    },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The accent the states answer in: focus border, focus ring, the gradient halo's default stops and `ghost`'s hover rim. Resolved from `toneProp ?? 'blue'` (:173) so the token call can tell a caller who chose blue from one who said nothing (:182-185). Rings are generated for all 21 colours and are `focus:ring-inset` — an outer ring gets sheared to squares by any clipping ancestor (:57-67).",
  },
  {
    name: "fillTone",
    type: "TrueColor",
    description:
      "The hue the fill wears when it should disagree with `tone`. There is no default assignment (:148) — the JSDoc's `@default \"none\"` describes the effect, not a value — so leaving it off means the variant paints its own resting fill. It has the last word on the fill for every variant but `ghost` (Theme.ts:898-912), where only the wash follows it and the hover rim stays on `tone`; `glass` takes its tint from `tone` unless this names a hue; and on `underline`, which paints no box, it is an honest no-op (Theme.ts:812-822).",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none"',
    description:
      "Tints the surface through the shared `FIELD_STATUS_CLASSES` (:81) and recolours the hint — rose for error, emerald for success (:84-88). `error` alone sets `aria-invalid` (:300); `success` claims nothing to a screen reader, so it is colour and prose only.",
  },
  {
    name: "resize",
    type: '"none" | "vertical" | "horizontal" | "both"',
    default: '"vertical"',
    description:
      "Maps one-to-one onto the CSS `resize` property (:93-98, :186) — `resize-none`, `resize-y`, `resize-x`, `resize`. The grip is a pointer affordance: no key resizes a field.",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "A real `<label htmlFor>` above the field (:251-258), wired to the `id ?? useId()` the kit settled on (:175-176). Omit it and nothing else names the field — a placeholder is not a name.",
  },
  {
    name: "helpText",
    type: "ReactNode",
    description:
      "Rendered in the footer with `id={`${textareaId}-help`}` and pointed at by the field's `aria-describedby` (:177, :301, :308), so it is announced with the name. Its colour follows `validationStatus`, which means an error hint is the only place the reason is written down.",
  },
  {
    name: "showCount",
    type: "boolean",
    default: "false",
    description:
      "Draws the `used/limit` counter in the footer — and only when `maxLength` is also set (:245, :314). What it prints is `value ?? defaultValue` measured once (:200-203): in an uncontrolled field it keeps reporting the length it was handed, however much has been typed since. That is the trap this page's playground exists to show.",
  },
  {
    name: "maxLength",
    type: "number",
    description:
      "The hard limit. The browser enforces it on typing, the kit only measures against it, and the counter turns rose at or past it (:318-320). There is no default: no `maxLength`, no counter, however loudly `showCount` asks.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "true",
    description:
      "`w-full` on the wrapper (:249). Set it false to let a flex row size the field instead.",
  },
  {
    name: "gradientFrom / gradientTo",
    type: "string",
    description:
      "The two lobes of the halo's `boxShadow` (:274-277). Unset they resolve to the tone's own `var(--color-{tone}-600)` and `-400`, which is why the shadow's string names a custom property rather than a hex (:188-192).",
  },
  {
    name: "glowIntensity",
    type: '"subtle" | "soft" | "medium" | "strong"',
    default: '"subtle"',
    description:
      "`DEFAULT_GLOW_INTENSITY` (:160) — the geometry of the halo: offsets, blur, spread and the idle/focus opacities. Only `variant='gradient'` paints a halo, so everywhere else this does nothing at all.",
  },
  {
    name: "value / defaultValue",
    type: "string",
    description:
      "Taken out of the rest spread and handed straight to the `<textarea>` (:164-165, :297-298) — and they are also the only thing the counter can read (:200-203). This is the pair that decides whether the counter moves.",
  },
  {
    name: "onChange",
    type: "ChangeEventHandler<HTMLTextAreaElement>",
    description:
      "Native, and passed through the rest spread (:302). The kit has no callbacks of its own beyond the focus pair below.",
  },
  {
    name: "onFocus / onBlur",
    type: "FocusEventHandler<HTMLTextAreaElement>",
    description:
      "The kit wraps them (:289-296): it tracks focus for the halo's opacity and then calls yours. Focus moves nothing else — the ring is CSS `focus:`.",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "Goes to the `<textarea>` (:288), where the `disabled:` classes live (:90-91) — greyed frame, `cursor-not-allowed`. The label and the hint are outside the control, so they do not dim with it.",
  },
  {
    name: "readOnly",
    type: "boolean",
    description:
      "Native, via the rest spread. Selectable and copyable, not editable — and the surface says nothing about it, so a hint has to.",
  },
  {
    name: "placeholder",
    type: "string",
    description:
      "Native, via the rest spread. Unlike `SearchBar`, this field has no translated placeholder of its own: the kit contributes no words, so untranslated words are exactly what the reader sees.",
  },
  {
    name: "id",
    type: "string",
    description:
      "`id ?? useId()` (:175-176), used by both the label's `htmlFor` and the hint's `aria-describedby`. Pass one when you need the pair to be stable.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended to the `<textarea>` itself (:219) — never to the wrapper. That is where a per-instance height or a `dark:` override goes.",
  },
  {
    name: "ref",
    type: "Ref<HTMLTextAreaElement>",
    description:
      "The component is a `forwardRef` (:143, :282), so a form can focus, measure or reset the real element.",
  },
  {
    name: "…rest",
    type: "Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, \"size\" | \"color\">",
    description:
      "Everything the wrapper does not claim — `name`, `rows`, `required`, `aria-*`, `dir`, the keyboard handlers — spreads onto the native `<textarea>` (:302). `color` is omitted from the type, which is why there is no `color` prop: the accent is `tone`.",
  },
];

/**
 * Only what the source contains. `Textarea` binds no key: it has no `onKeyDown`
 * and no `onKeyUp` anywhere in its 337 lines, only the `onFocus`/`onBlur` pair
 * it wraps for the halo. So every row below is the native element, named as
 * such — there is nothing to invent.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the field. The label is read with it, and the hint follows
        because <C>aria-describedby</C> points at the span under the field.
      </>
    ),
  },
  {
    keys: ["Shift", "Tab"],
    action: <>Leaves the field backwards. Nothing here traps or rewires a key.</>,
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Inserts a newline. Nothing is submitted and nothing is saved: the kit
        binds no keys, so submitting is the enclosing <C>&lt;form&gt;</C>'s
        business, not the field's.
      </>
    ),
  },
  {
    keys: ["↑ ↓ ← →"],
    action: (
      <>
        Moves the caret through the text, because it is a real{" "}
        <C>&lt;textarea&gt;</C> and the component adds no key handling to get in
        the way.
      </>
    ),
  },
  {
    keys: ["Backspace", "Delete"],
    action: (
      <>
        Edits as the browser does. In a field the page does not control, this is
        also the one change the counter will never hear about.
      </>
    ),
  },
];

const ANNOUNCED_TREE = `// <Textarea label="Description" helpText="Markdown is supported." maxLength={200} showCount />

textbox "Description"            ← the native <textarea>'s implicit role
   describedby "…-help"          ← only ever the hint below; never the counter
     StaticText "Markdown is supported."
   StaticText "41/200"           ← visible text nothing points at, and no live region

// validationStatus="error" adds aria-invalid="true" to the textbox.
// validationStatus="success" adds nothing a screen reader can hear.`;

const TextareaPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Textarea"
      description="Multi-line input sharing Input's variants and sizes, with label, status-aware help text and a character counter."
    />
    <TextareaPlayground />

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the kit draws, and what it is told
      </h2>
      <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        Three things on screen belong to the component: the{" "}
        <C>label</C> above, the <C>helpText</C> below and the{" "}
        <C>used/limit</C> counter in the same footer. The first two are
        plumbing — a real <C>&lt;label htmlFor&gt;</C> against{" "}
        <C>id ?? useId()</C>, and a hint wired with <C>aria-describedby</C> so
        it is announced with the name. The counter is the one that can lie: it
        measures <C>value ?? defaultValue</C> (:200-203), so a field the page
        does not control keeps printing the length it was handed. The playground
        says so twice — the kit's own counter, and the number of characters the
        reader has actually got in there.
      </p>
      <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The rest of the field is the browser. <C>maxLength</C> is enforced by
        the <C>&lt;textarea&gt;</C>, not by the kit; <C>readOnly</C>,{" "}
        <C>rows</C>, <C>name</C>, <C>required</C> and every keyboard handler
        arrive through the rest spread (:302) and land on the native element.
        The height the reader meets is <C>size</C>'s <C>min-h-*</C> floor plus
        whatever they drag it to — <C>resize</C> is the CSS property by another
        name, and the grip that drags it is pointer-only.
      </p>
    </section>

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Description field"
        description="The everyday form field: a label wired with `htmlFor`, help text wired with `aria-describedby`, and a counter that moves because the page holds the text."
        code={descriptionCode}
        filename="Description.tsx"
      >
        <Description />
      </ExampleCard>
      <ExampleCard
        title="All variants"
        description="The shared input variant set — `flat`, `elevated`, `ghost`, `underline`, `glass`, `gradient` — so a Textarea never looks out of place beside an Input. `ghost` tints its wash through the tone; `underline` has no box to ring."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Validation states"
        description="`validationStatus` tints the border and ring and recolours the hint — error in rose, success in emerald. Only error reaches a screen reader, through `aria-invalid`."
        code={validationStatesCode}
        filename="ValidationStates.tsx"
      >
        <ValidationStates />
      </ExampleCard>
      <ExampleCard
        title="Character count, controlled and not"
        description="Two fields, the same seed, the same limit. The one the page holds counts what the reader types; the one the field holds keeps counting what it was handed. This is why the playground lets you choose who owns the value."
        code={uncontrolledCountCode}
        filename="UncontrolledCount.tsx"
      >
        <UncontrolledCount />
      </ExampleCard>
      <ExampleCard
        title="Resize modes"
        description="`resize` maps straight onto the CSS property — `none`, `vertical` (default), `horizontal` or `both`. `size` sets where the field starts, not where it ends: the reader drags from there."
        code={resizeModesCode}
        filename="ResizeModes.tsx"
      >
        <ResizeModes />
      </ExampleCard>
      <ExampleCard
        title="Character count"
        description={`\`showCount\` needs \`maxLength\`: without a limit the footer prints nothing at all. The counter turns rose once the value reaches the limit (${LIMIT} in the playground, ${DEFAULT_TEXT.length} characters in it to begin with).`}
        code={characterCountCode}
        filename="CharacterCount.tsx"
      >
        <CharacterCount />
      </ExampleCard>
      <ExampleCard
        title="Gradient glow"
        description={`The gradient variant glows with a two-lobe shadow — the tone's 600 shade from the left, its 400 from the right — brightening only while the field has the caret. \`glowIntensity\` sets the geometry; \`gradientFrom\` and \`gradientTo\` replace the shades.`}
        code={gradientGlowCode}
        filename="GradientGlow.tsx"
      >
        <GradientGlow />
      </ExampleCard>
    </section>

    <PropsTable props={TEXTAREA_PROPS} />
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Props that do not exist, because they are the ones people reach for:{" "}
      <C>color</C> (omitted from the prop type — the accent is <C>tone</C>),{" "}
      <C>hint</C>, <C>error</C> and <C>status</C> (the hint is <C>helpText</C>{" "}
      and the state is <C>validationStatus</C>), <C>counter</C> and{" "}
      <C>count</C> (it is <C>showCount</C>, and it needs <C>maxLength</C>),{" "}
      <C>minHeight</C> (that is <C>size</C>'s table, and the reader's dragging)
      and <C>rows</C>, which is not a kit prop at all — it is the native
      attribute, and it arrives through the rest spread like{" "}
      <C>placeholder={PLACEHOLDER}</C> does.
    </p>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The control is a native <C>&lt;textarea&gt;</C>, so it arrives with
          the implicit <C>textbox</C> role and needs nothing from the kit to be
          found. What it is <em>for</em> comes from <C>label</C>: a real{" "}
          <C>&lt;label htmlFor&gt;</C> against the kit's{" "}
          <C>id ?? useId()</C>. Bring your own <C>&lt;label htmlFor&gt;</C> with
          an <C>id</C> you pass, or name it from elsewhere with{" "}
          <C>aria-labelledby</C> — all three work, and none of them are the
          placeholder, which is a hint most screen readers will use only when
          nothing else names the field. The hint is announced because{" "}
          <C>aria-describedby</C> points at the very span holding it (:301,
          :308); <C>validationStatus="error"</C> adds <C>aria-invalid</C>, while{" "}
          <C>success</C> adds nothing anyone can hear.
        </p>
        <p>
          The counter is visible text that nothing points at: it has no{" "}
          <C>id</C>, no <C>aria-describedby</C> and no live region, so a screen
          reader never hears <C>41/200</C>. If the limit is part of the
          requirement, say it in <C>helpText</C> — that is the one place the
          footer is wired to the field — and announce the remaining count
          yourself if it has to change while the reader is typing.
        </p>
        <A11yCode filename="Textarea.a11y.txt" code={ANNOUNCED_TREE} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          <C>Textarea</C> binds no keys. The component has no{" "}
          <C>onKeyDown</C> and no <C>onKeyUp</C> — only an{" "}
          <C>onFocus</C>/<C>onBlur</C> pair it wraps so the gradient halo can
          brighten (:289-296), after which your handlers run. Everything in the
          table is the native element doing its own job, and your{" "}
          <C>onKeyDown</C> arrives through the rest spread if you want to add a
          binding of your own. There is also no keyboard path to resizing: the
          grip at the corner is a pointer affordance, so give a{" "}
          <C>className</C> height if the layout depends on it.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The component contributes no words. It imports no translation context
          and reads no catalog key — <C>label</C>, <C>helpText</C>,{" "}
          <C>placeholder</C> and any ARIA names are your strings, and an English{" "}
          <C>placeholder="Tell people about yourself…"</C> in a Hebrew form is
          exactly what a Hebrew reader will see. Unlike <C>SearchBar</C>, which
          falls back to a translated <C>kit.searchbar.placeholder</C>, this field
          has nothing to fall back to.
        </p>
        <p>
          The one string the kit draws is the counter: digits, a slash, no
          spaces — <C>41/200</C>, in <C>tabular-nums</C> so the footer does not
          jitter as it changes (:315-323). There is nothing to translate and
          nothing locale-aware either: a limit of 1500 prints{" "}
          <C>1500/1500</C>, not a grouped figure. Direction needs no handling
          because the component carries no directional classes at all — the
          footer is a <C>flex</C> row with <C>justify-between</C> and{" "}
          <C>gap</C>, which follow the document, and <C>dir</C> itself reaches
          the <C>&lt;textarea&gt;</C> through the rest spread like any other
          attribute.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export { TextareaPage };
export default TextareaPage;
