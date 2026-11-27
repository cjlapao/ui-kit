import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardBinding,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { InputPlayground } from "./InputPlayground";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import Labeled from "./examples/Labeled";
import labeledCode from "./examples/Labeled.tsx?raw";
import Validation from "./examples/Validation";
import validationCode from "./examples/Validation.tsx?raw";
import Icons from "./examples/Icons";
import iconsCode from "./examples/Icons.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import Password from "./examples/Password";
import passwordCode from "./examples/Password.tsx?raw";
import InRow from "./examples/InRow";
import inRowCode from "./examples/InRow.tsx?raw";
import FillVsTone from "./examples/FillVsTone";
import fillVsToneCode from "./examples/FillVsTone.tsx?raw";

/**
 * Every prop the component declares of its own, in the order the source declares
 * them, plus the one row that names what is left to the browser.
 *
 * `InputProps` is `Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "color" |
 * "className">` (`react/src/components/Input.tsx:53`), so the native half is not a
 * list of exceptions — it is the whole rest of the element.
 */
export const INPUT_PROPS: PropDoc[] = [
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "One of the shared xs–xl rungs (`react/src/components/Input.tsx:58`, `FIELD_SIZE_STYLES` at common/theme/Theme.ts:974). Horizontal and vertical padding, the text size, the icon size and the inline button’s box all come off the same rung, so a field, a Button and a Select at the same size line up. `InputSize` is a plain alias for `ControlSize` (`:39`): before it, `xs` and `xl` were unreachable from this control.",
  },
  {
    name: "lines",
    type: "1 | 2",
    description:
      "Floors the box at the height a two-line `Picker` beside it reaches, for the case where no `FieldRow` is doing the alignment (`:115`, `getFieldMinHeightClass` at common/theme/Theme.ts:1039). A floor, not a textarea: it reserves room, it does not wrap.",
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"flat"',
    description:
      "One of exactly six surfaces — `flat`, `elevated`, `ghost`, `underline`, `glass`, `gradient` (`INPUT_VARIANTS` at common/theme/Theme.ts:517, tokens at :598). The table is shared with `Textarea` and `SearchBar`, which is why the three are the same box when they sit next to each other.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The hue of the focus border, the focus ring, the focused icons and the gradient’s glow (`:60`, `getFieldToneTokens` at common/theme/Theme.ts:959). The ring is `ring-2 ring-inset` on purpose — a ring outside the border box is clipped by any `overflow:auto` ancestor, and `Panel`’s body is one by default.",
  },
  {
    name: "color",
    type: "TrueColor",
    description:
      'An alias for `tone` carrying `SearchBar`’s prop name (`:62`). `tone ?? color ?? "blue"` — one effective hue (`:151`), never two.',
  },
  {
    name: "fillTone",
    type: "TrueColor",
    default: '"none" — the variant’s own',
    description:
      "Takes the fill off the tone’s table and leaves the other five decisions with `tone`, so a rose-filled field still focuses blue (`:80`, applied at common/theme/Theme.ts:900). Each variant paints that fill with its own recipe — `ghost` moves only its washes, whose hover rim is an affordance the pointer asked for and so stays in `tone`; `underline` paints no box, so there the prop is an honest no-op; `neutral` restores the variant’s resting fill.",
  },
  {
    name: "gradientFrom / gradientTo",
    type: "string",
    default: "the tone’s 600 / 400",
    description:
      "The two lobes of the glow, read out of Tailwind’s own custom properties rather than a hex table — `var(--color-blue-600)` and `var(--color-blue-400)` for an untinted field (`:82-84`, `resolveGlowGradient` at common/theme/Theme.ts:2093).",
  },
  {
    name: "glowIntensity",
    type: "GlowIntensity",
    default: '"subtle"',
    description:
      "Only the `gradient` variant has an emitter to turn up: `subtle`, `soft`, `medium`, `strong` set the two box-shadows’ blur, spread, reach and opacity — 0.1 → 0.22 at rest → focus for `subtle`, 0.45 → 0.8 for `strong` (`:86`, `glowTokens` at common/theme/Theme.ts:2047). The glow lives inside the component’s own padded, `overflow-hidden` box, so a clipping ancestor cannot shear it off.",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none"',
      description:
        'Paints the shared status surface on the box (`:88`, `FIELD_STATUS_CLASSES` at common/theme/Theme.ts:1057) and sets `aria-invalid` on the input — after the spread, so a caller’s own `aria-invalid="false"` cannot leave a field claiming to be valid while wearing the error surface (`:289`). The status border replaces the variant’s border colour and the tone’s focus ring: one ring, one colour, chosen by the state that is currently speaking.',
  },
  {
    name: "leadingIcon",
    type: "string | ReactElement",
    description:
      "A registry icon name or the reader’s own element, drawn as a flex sibling before the input at the size the rung picked (`:89`). Resting colour comes from the variant, the tone’s highlight from focus; a status tints it rose or emerald instead.",
  },
  {
    name: "trailingIcon",
    type: "string | ReactElement",
    description:
      "The same, after the input (`:90`). With no `onTrailingIconClick` it is a `pointer-events-none` span — decoration, not a control that announces itself as one.",
  },
  {
    name: "onTrailingIconClick",
    type: "(event) => void",
      description:
        'Turns that glyph into a real `<button type="button">` in the tab order, which follows the field’s own `disabled` (`:92`, `:205-223`). It is the last element inside the box, so the field is reached first.',
  },
  {
    name: "trailingIconLabel",
    type: "string",
    default: 't("kit.input.trailingAction")',
    description:
      "The name that button is announced by; unset, the kit’s translated default speaks (`:97`, used at `:210`). The button carries `focus-visible:outline-none focus-visible:ring-2` with the tone’s ring, so it is visible on the keyboard route as well as the pointer’s.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Added to the field box — the `<span>` that carries border, fill, radius and status (`:103`). The surface moved from the `<input>` to its wrapper, so this is where the surface is tuned.",
  },
  {
    name: "wrapperClassName",
    type: "string",
    description:
      "Deprecated alias for `className`, still applied to the box (`:105`, `:262`).",
  },
  {
    name: "inputClassName",
    type: "string",
    description:
      "Added to the inner `<input>` — text size, alignment, tabular numerals (`:107`).",
  },
  {
    name: "unstyled",
    type: "boolean",
    default: "false",
    description:
      "Drops the surface, the tone’s focus border and ring and the status classes — the seam `InputGroup` stitches through (`:109`, `:242-255`). The padding and the disabled opacity stay; they belong to the layout, not the paint.",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Stretches the field to the height its parent gives it (`:116`). A field inside a `FieldRow` gets the same treatment for free: `growsFull = fullHeight || inRow` (`:157`).",
  },
  {
    name: "ref",
    type: "Ref<HTMLInputElement>",
    description:
      "`forwardRef` hands out the real `<input>` element (`:119`), which is what `FormField` uses for label wiring and focus management, and what an app hands to its own validator.",
  },
  {
    name: "value / defaultValue / type / placeholder / name / maxLength / minLength / readOnly / required / disabled / autoComplete / id / aria-label / aria-describedby / onChange / onFocus / onBlur",
    type: "native input attributes",
    description:
      "Everything `InputHTMLAttributes<HTMLInputElement>` holds that the three omitted names do not, spread straight onto the inner `<input>` (`:286`). The kit owns the box and the states; the browser keeps its own semantics, including the `required` bubble, the `maxLength` ceiling, `readOnly` selection, and the number and date editors.",
  },
];

/** Only what the source actually binds — which, for this control, is nothing. */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the field, then the trailing action button when the field has one — it is the last element in the box, so the input is always first. A disabled field is skipped by the browser itself; `Input.tsx` binds no key handler of its own.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Activate the trailing action button, because it is a native <button type=\"button\">. A static trailing glyph is a pointer-events-none span, so it never enters the order at all.",
  },
  {
    keys: ["Any other key"],
    action:
      "Goes to the browser’s own text editing — caret, selection, undo, IME composition, and Enter submitting the surrounding form. Nothing here intercepts, prevents or rebinds a key.",
  },
];

const SR_SAMPLE = `// A bare field has no name of its own, which is exactly how native inputs
// fail their audits: pair it with FormField, or give it a label of its own.
<FormField
  label="Work email"
  hint="Used for the weekly digest."
  error={!valid ? "That address is not on the team roster." : undefined}
  required
>
  <Input
    type="email"
    leadingIcon="Send"
    defaultValue="kelp@harbour.test"
    validationStatus={valid ? "success" : "error"}
  />
</FormField>

// What a screen reader announces, in order, from the browser and FormField:
//   "Work email, edit text, kelp@harbour.test, invalid entry,
//    Used for the weekly digest."   — the error replaces the hint's slot
//
// A trailing glyph with nothing to do says nothing at all; the same glyph
// given a click handler is announced as a button with its own name.`;

export const InputPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Input"
      description="The text field. A native <input> inside a presentational box, wearing one of six surfaces from the scale the SearchBar, Select and Textarea share. Everything the kit does not name spreads onto the element, so the browser keeps its own semantics."
    />
    <InputPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Variants"
        description="Six surfaces for the same control — from a flat field in a dense form to a glowing gradient on a landing page. Glass is shown twice: it keeps its white wash until a tone is asked for."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Labeled"
        description="FormField wires the label to the input, and carries the description and hint copy."
        code={labeledCode}
        filename="Labeled.tsx"
      >
        <Labeled />
      </ExampleCard>
      <ExampleCard
        title="Validation"
        description="The validation status paints the field; FormField explains why, in the right place. The field sets aria-invalid itself and will not let a caller override the error."
        code={validationCode}
        filename="Validation.tsx"
      >
        <Validation />
      </ExampleCard>
      <ExampleCard
        title="Icons"
        description="Registry icons by name, leading or trailing — search fields and password inputs in particular. A trailing glyph is only a control once it is given something to do."
        code={iconsCode}
        filename="Icons.tsx"
      >
        <Icons />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared xs–xl scale — padding, text, icon size and the inline button step together."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours — focus one to see its border and its inset ring."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="A fill of its own"
        description="`fillTone` moves only the fill: focus border, ring, icons, the gradient glow and `ghost`’s hover rim keep following `tone`, so all four of these rest in rose and still focus blue. Each variant paints that fill with its own recipe rather than one fixed tone step; `underline` paints no box, so there the prop does nothing, and `neutral` is the way back to the variant’s own resting fill."
        code={fillVsToneCode}
        filename="FillVsTone.tsx"
      >
        <FillVsTone />
      </ExampleCard>
      <ExampleCard
        title="Password"
        description="PasswordInput is the same field with a built-in reveal toggle — a trailing button with a name, which is the shape this page’s playground reaches with onTrailingIconClick."
        code={passwordCode}
        filename="Password.tsx"
      >
        <Password />
      </ExampleCard>
      <ExampleCard
        title="In a row"
        description="In a FieldRow the box fills the shared control band set by a taller neighbour and the text keeps its vertical centre — outside a row, lines={2} floors it at the same height."
        code={inRowCode}
        filename="InRow.tsx"
      >
        <InRow />
      </ExampleCard>
    </section>

    <PropsTable props={INPUT_PROPS} />
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      The root is a <code>&lt;span&gt;</code>, not a <code>&lt;div&gt;</code>, so a
      field can sit inside a <code>&lt;p&gt;</code> or a label without breaking the
      markup; the box is one element carrying the surface, the two icons are its flex
      siblings, and the <code>&lt;input&gt;</code> between them owns the text. The
      surface is composed rather than asserted: a status strips the variant’s border
      colour before adding its own (<C>stripBorderColor</C>, common/theme/Theme.ts:678)
      because two same-specificity border colours are settled by emission order in the
      built stylesheet, which is how an errored field once turned rose while a
      successful one stayed grey.
    </p>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The field <em>is</em> a native <code>&lt;input&gt;</code> — the wrapper is
          presentational, so role, value and typing announcements come from the browser
          untouched, and the kit adds none of its own. A bare field therefore has no
          accessible name: pair it with <strong>FormField</strong>, which generates an
          id, wires <code>labelFor</code>, and hands the control{" "}
          <code>aria-describedby</code>, <code>aria-required</code> and a described-by
          chain for its notes — or name it directly with <code>aria-label</code>. An
          error status sets <code>aria-invalid</code> after the prop spread, so a
          caller cannot leave a field reporting itself valid while it wears the rose
          surface; the explanation is FormField’s copy, never the colour alone, and the
          status glyph tints without speaking. A trailing glyph is{" "}
          <code>pointer-events-none</code> and silent until it is given{" "}
          <C>onTrailingIconClick</C>, at which point it becomes a named{" "}
          <code>&lt;button&gt;</code> — always with a name, yours or the translated kit
          default.
        </p>
        <A11yCode code={SR_SAMPLE} filename="Input.announced.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          <C>Input.tsx</C> attaches no key handler at all — no{" "}
          <code>onKeyDown</code>, no arrow-key roving, no <C>Escape</C> branch. That is
          the whole keyboard story, and it is deliberate: a field that swallowed{" "}
          <Kbd>Enter</Kbd> would break form submission, and one that moved the caret
          would break IME composition.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          What the browser adds on top is worth knowing rather than re-inventing: the
          focus ring is <code>ring-2 ring-inset</code> precisely because a ring drawn
          outside the border box is clipped by scrolling ancestors — the classic
          “where did the focus go” bug in form-heavy panels — and the trailing button
          keeps a visible <code>focus-visible</code> ring in the field’s tone. Disabled
          fields drop out of the order natively and read at reduced opacity, not a
          repainted slab; <C>readOnly</C> keeps them in it, selectable, which is the
          difference between “you may look” and “you may not come near”.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The field holds whatever the reader types, in any script, with the browser’s
          own IME composition — the kit never reads or re-renders the value. There is
          exactly one kit-owned string on this control: the unnamed trailing button’s
          accessible name, <C>t(&quot;kit.input.trailingAction&quot;)</C> at{" "}
          <code>react/src/components/Input.tsx:210</code>. It is present in all five
          built-in catalogs — “Input action” (common/i18n/builtIn/en.ts:373),
          “Acción de entrada” (es.ts:340), “Action de champ” (fr.ts:343), “Feldaktion”
          (de.ts:341), “Ação do campo” (pt.ts:340) — and a missing key renders the key
          itself, which is why <C>trailingIconLabel</C> is the prop to reach for when
          the button does something nameable: <C>Reveal the code</C> beats any
          translation of “Input action”.
        </p>
        <p>
          Everything else the reader hears is somebody else’s copy: the{" "}
          <C>required</C> bubble and the <C>type=&quot;email&quot;</C> complaint come
          from the browser in the browser’s language; the hint, description and error
          are the app’s, carried by FormField. RTL is honest about its limits: the
          icons are flex siblings, so a <C>dir=&quot;rtl&quot;</C> ancestor mirrors the
          field and swaps leading for trailing for free — but the spacing between glyph
          and text is physical (<C>mr-2</C> leading, <C>ml-2</C> trailing, Input.tsx:190
          and :212), so the gap lands on the far side of the glyph when the field is
          mirrored; and the gradient’s two lobes are hard-coded left and right
          (Input.tsx:317), so the brighter lobe stays on the physical left rather than
          the reading start.
        </p>
      </A11yTopic>
    </A11ySection>

    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Reach for this component when the browser’s <code>&lt;input&gt;</code> is the
      right control — one line of text, typed by a person. Above it sit the composed
      fields: <strong>FormField</strong> for the label and notes, <strong>InputGroup</strong>{" "}
      for stitched segments, <strong>PasswordInput</strong>, <strong>SearchBar</strong>{" "}
      and <strong>SmartInput</strong> for their own behaviours. None of them validate or
      submit: the field reports what it holds, and the app decides what that means.
    </p>
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      The playground mounts one uncontrolled field, so the text you type stays in the
      browser and the two readouts are the only things React is told. That is the
      snippet’s shape too: <C>defaultValue</C> seeds it, <C>onChange</C> listens, and
      the state above is a copy of what the field already holds.
    </p>
  </div>
);

export default InputPage;
