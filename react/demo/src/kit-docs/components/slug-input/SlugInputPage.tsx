import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardBinding,
  KeyboardSupportTable,
  PropDoc,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { SlugInputPlayground } from "./SlugInputPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import CustomRules from "./examples/CustomRules";
import customRulesCode from "./examples/CustomRules.tsx?raw";
import Validation from "./examples/Validation";
import validationCode from "./examples/Validation.tsx?raw";

/**
 * The API table is the component’s own eight props, then the half it inherits from
 * **Input** that this page’s playground actually turns. Citations live here and in the
 * prose — never in a control’s label, where a reader has no checkout to open.
 */
export const SLUG_INPUT_PROPS: PropDoc[] = [
  {
    name: "showSlug",
    type: "boolean",
    default: "true",
    description:
      "Render the derived slug under the field box (`:20`, `:150-159`). The line also hides itself whenever the value has nothing sluggable in it, so an empty slug never leaves an empty paragraph behind — `showSlug && slug` is the whole test.",
  },
  {
    name: "slugLabel",
    type: "string | boolean",
    default: "undefined — off, the same as false",
    description:
      "A prefix in front of the slug. `true` renders the kit’s own `id:` (`DEFAULT_SLUG_LABEL`, `:16`, `:102-107`); a string renders that text; an empty or whitespace-only string collapses to no prefix at all. The TSDoc says `false` and the destructure has no default, so the prop is off either way. It is part of the announced text, not decoration, so it belongs in the reader’s language — the kit does not translate it.",
  },
  {
    name: "slugifyOptions",
    type: "SlugifyOptions",
    default:
      '{ separator: "_", case: "lower", allowed: "", transform: undefined }',
    description:
      "The four rules, in the order the pipeline applies them: `transform` rewrites the raw value first (common/utils/slugify.ts:47), accents fold by NFKD and the combining marks are dropped so `café` survives as `cafe` (`:50`), whitespace runs become `separator` (`:52`), anything that is not a letter, a digit, an `allowed` character or the separator itself is dropped — symbols are ignored, never turned into separators (`:55-59`) — and `case` is applied last, which is what makes `preserve` keep the typed shape (`:61-62`). Runs of the separator collapse and both ends are trimmed (`:25-31`).",
  },
  {
    name: "slugify",
    type: "(value: string) => string",
    description:
      "Replaces the default algorithm entirely, and wins over `slugifyOptions` (`:86-92`, `:27-30`). The rules are not consulted while it is set — which is why the playground hides them.",
  },
  {
    name: "onValueChange",
    type: "(value, slug) => void",
    description:
      "Fires on every change with the raw value and the slug derived from *that keystroke* (`:146`), not from a re-read of state, so the pair the app is handed can never desync from what was typed. The field’s own `onChange` still runs afterwards (`:147`).",
  },
  {
    name: "error",
    type: "ReactNode",
    description:
      'Rose note under the slug line (`:44`, `:167-170`) — and it implies the invalid state: `validationStatus ?? (error ? "error" : "none")` (`:74`), the same rule **FormField** enforces, so a field cannot show rose copy while its box claims to be fine.',
  },
  {
    name: "hint",
    type: "ReactNode",
    description:
      "Muted note that follows the verdict — rose in error, emerald in success, the surface’s muted copy otherwise (`:126-131`) — and renders only when there is no `error` (`:171-175`). One note speaks at a time; `helpText` is the one that does not compete.",
  },
  {
    name: "helpText",
    type: "ReactNode",
    description:
      "Muted note that survives an `error` and is printed above it (`:162-166`) — the field’s permanent explanation, as opposed to the hint’s conditional one.",
  },
  {
    name: "value / defaultValue",
    type: "string",
    description:
      "The component keeps a copy of the text only while uncontrolled (`:78-84`); a controlled field lets `value` drive the slug line (`:94-98`) and the app must write the keystroke back through `onChange`, or the field will not move (`:145`).",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "One prop, two independent scales: the field’s geometry comes from **Input** (Input.tsx:152) while the slug line and all three notes sit on `FORM_FIELD_NOTE_TOKENS` (`:124`, FormField.tsx:46-59) — a `lg` field types its text at `text-base` and its slug at `text-sm`. The two cannot drift from a **FormField**’s hint, because all three read one exported map.",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none" — or "error" when `error` is set',
    description:
      "Handed straight to Input (`:138`), which paints the shared status surface and sets `aria-invalid`. Leaving it out is what lets an `error` imply the state, so pass it only when the verdict is the app’s rather than the note’s.",
  },
  {
    name: "variant / tone / color / fillTone",
    type: "InputVariant / TrueColor",
    description:
      'The six surfaces and the two hues, unchanged from **Input**: `tone ?? color ?? "blue"` drives focus border, ring, icons and the glow, while `fillTone` moves the fill alone and keeps the variant’s own recipe. `underline` paints no box, so a fill there is a documented no-op.',
  },
  {
    name: "disabled / readOnly / required",
    type: "boolean",
    description:
      "Native attributes, spread to the input (`:142`). Switching the field off leaves the slug line and the notes where they are — they are text about the value, not part of the control.",
  },
  {
    name: "leadingIcon / trailingIcon / onTrailingIconClick / trailingIconLabel",
    type: "IconName | string",
    description:
      'Input’s glyphs, through the same spread. A trailing glyph is a `pointer-events-none` span until `onTrailingIconClick` makes it a real `<button type="button">` named by `trailingIconLabel` — the only thing in this component with a key binding of its own.',
  },
  {
    name: "id / aria-label / aria-describedby / placeholder / maxLength / name / autoComplete",
    type: "string | number",
    description:
      "Native attributes through the spread. An `id` is worth passing: the slug line and the notes are named `<id>-slug`, `<id>-error`, `<id>-hint`, `<id>-help` (`:70`, `:109-112`), so without one the kit generates `slug-input-<useId>` and **FormField** supplies its own instead.",
  },
  {
    name: "lines / fullHeight",
    type: "1 | 2 / boolean",
    description:
      "Input’s two growth props ride through the same spread: `lines` floors the box at a two-line height and `fullHeight` lets it fill a **FieldRow** (Input.tsx:115-116, `:260-261`). Neither moves the slug line — what sits under the box is content flow, not part of the field’s measured height.",
  },
  {
    name: "glowIntensity / gradientFrom / gradientTo",
    type: "GlowIntensity / TrueColor",
    description:
      "The gradient’s two lobes, unchanged from **Input** — and the one place the kit writes physical directions, hard-coded to left and right (Input.tsx:317). `unstyled` drops the whole glow wrapper along with the surface.",
  },
  {
    name: "className / inputClassName / wrapperClassName / unstyled",
    type: "string / boolean",
    description:
      "Input’s escape hatches, unchanged: the box, the element inside it, the box again, and the switch that strips the surface and keeps the layout.",
  },
  {
    name: "ref",
    type: "Ref<HTMLInputElement>",
    description:
      "Forwarded to the real `<input>` (`:47`, `:136`), not to the wrapper — the wrapper is a column of text around the field, and it is the field that has to be focused.",
  },
];

/**
 * What the source binds. `SlugInput` has no key handler and neither does the `Input`
 * underneath it, so the table is the field’s native reach and nothing more.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the field — and a trailing glyph that `onTrailingIconClick` has turned into a button. The slug line and the three notes are plain paragraphs, so the tab order passes straight through them.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Press the trailing glyph, and only once `onTrailingIconClick` has made it a real `<button type=\"button\">` (Input.tsx:206-223). Without that handler there is nothing in this component to press, which is why the row belongs to **Input** rather than to the slug.",
  },
  {
    keys: ["Any other key"],
    action:
      "Belongs to the browser’s own editing of the native input. Neither this component nor the field underneath it binds a key — the slug re-derives from the value the field reports, whichever key produced it, so no key has a meaning the component claims.",
  },
];

const SR_SAMPLE = `// What a reader hears, once FormField has given the field its label and the
// notes have been collected into the field's aria-describedby:
//
//   "Post title, edit text, Hello, World! Foo_Bar 2024,
//    id: hello_world_foo_bar_2024,
//    Edit the title and the slug follows.,
//    That slug is already taken."
//
// The slug paragraph is aria-live="polite", so a re-derivation is announced when
// the reader pauses rather than on every keystroke.
<FormField label="Post title">
  <SlugInput
    defaultValue="Hello, World! Foo_Bar 2024"
    slugLabel
    helpText="Edit the title and the slug follows."
    error="That slug is already taken."
  />
</FormField>`;

export const SlugInputPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Slug Input"
      description="The Input with a live slug underneath. Everything the field does — variants, sizes, tones, validation — stays; the derived slug renders under the box in the surface’s muted copy, validation notes stack below it, and onValueChange hands you both halves."
    />
    <SlugInputPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="Type and watch the slug line update on every keystroke — symbols ignored, whitespace collapsed to _, lowercased. The readout shows exactly what onValueChange received."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="Custom rules"
        description="SlugifyOptions moves the separator, raises or preserves case and whitelists extra characters; the slugify prop replaces the whole algorithm when the rules are truly yours."
        code={customRulesCode}
        filename="CustomRules.tsx"
      >
        <CustomRules />
      </ExampleCard>
      <ExampleCard
        title="Validation"
        description="The status paints the box as it always does; the explanation sits under the slug line — error rose, hint status-aware, helpText surviving the error."
        code={validationCode}
        filename="Validation.tsx"
      >
        <Validation />
      </ExampleCard>
    </section>

    <PropsTable props={SLUG_INPUT_PROPS} />
    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Everything else is <strong>Input</strong>&rsquo;s: the full <C>InputProps</C>{" "}
      surface spreads through to the field underneath, and the field is the same
      component the <strong>Input</strong> page documents. The algorithm is exported
      separately as <C>slugify(value, options)</C> — framework-agnostic, in{" "}
      <C>common/utils/slugify.ts</C> — so a preview pane or a server can compute the
      slug the field is showing without mounting a field.
    </p>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The slug line is a <C>{`<p id data-slug aria-live="polite">`}</C> whose id is
          put into the field&rsquo;s <C>aria-describedby</C> alongside the notes, in the
          order slug &rarr; help &rarr; error &rarr; hint, after anything the caller
          already had (
          <C>:113-122</C>). That reference, not the live region, is what a reader can
          rely on: the paragraph is mounted in the same moment its text appears, and a
          region created together with its first content is not reliably announced.
          What the wiring does guarantee is that the derived text is heard as part of
          the field when the field is reached — and that switching <C>showSlug</C> off
          takes the id out of the list along with the line off the page (<C>:115</C>).
        </p>
        <p>
          Validation is copy, never colour alone, and an <C>error</C> implies{" "}
          <C>aria-invalid</C> the way <strong>FormField</strong> enforces it (`:74`). A
          hint that an error has replaced stays in the described-by list, so what the
          reader hears is the set of notes the app actually set.
        </p>
        <A11yCode code={SR_SAMPLE} />
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          Nothing new. The control is the native <C>{`<input>`}</C> that{" "}
          <strong>Input</strong> already is, and neither component attaches a key
          handler — there is no completion list to arrow through, no shortcut to
          regenerate the slug, and no Escape to press.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The component renders no translated strings of its own: the notes are the
          app&rsquo;s words, and the one piece of copy the kit supplies — the{" "}
          <C>id:</C> of <C>DEFAULT_SLUG_LABEL</C> (`:16`) — is a hard-coded token rather
          than a catalog key, so an app writing Spanish passes its own <C>slugLabel</C>{" "}
          and gets what it asked for.
        </p>
        <p>
          The rules are Unicode-aware rather than ASCII-only: letters and digits are
          matched by Unicode property (common/utils/slugify.ts:55-59), so Greek, Cyrillic
          and Devanagari survive as themselves; accented Latin is decomposed by NFKD and
          its combining marks dropped (`:50`), which is why <C>café</C> becomes{" "}
          <C>cafe</C> instead of vanishing with the punctuation; and casing is applied to
          the whole string at the end (`:61-62`), following the character rather than{" "}
          <C>A&ndash;Z</C>. Transliteration the kit should not guess — Cyrillic to Latin,
          say — belongs in the app&rsquo;s own <C>transform</C> or <C>slugify</C>.
        </p>
        <p>
          The one translated string reachable through the component is{" "}
          <strong>Input</strong>&rsquo;s: a trailing glyph with a click handler is named
          by <C>kit.input.trailingAction</C> (Input.tsx:210) — <C>Input action</C>,{" "}
          <C>Acción de entrada</C>, <C>Action de champ</C>, <C>Feldaktion</C>,{" "}
          <C>Ação do campo</C> — unless <C>trailingIconLabel</C> overrides it, and it
          ships in all five built-in catalogs (common/i18n/builtIn/en.ts:374). A key the
          catalog does not have renders the key itself rather than throwing, so a typo
          is visible instead of silent (common/i18n/createI18n.ts:63-79).
        </p>
        <p>
          On direction: the column the field, the slug line and the notes are stacked in
          is <C>{`flex flex-col`}</C> (`:134`) with no left or right anywhere in it, so
          all four lines follow the document&rsquo;s direction. The field box underneath
          is a different story, and it is <strong>Input</strong>&rsquo;s: its root is
          forced to <C>dir=&quot;ltr&quot;</C> (Input.tsx:239), which suits a URL slug but
          means an RTL document&rsquo;s field does not mirror; its glyph spacing is
          physical (<C>mr-2</C> at Input.tsx:190, <C>ml-2</C> at :227) and its gradient
          lobes are written to the left and right (`:317`).
        </p>
      </A11yTopic>
    </A11ySection>

    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      The two halves are worth keeping separate in your head when you reach for this
      component: the field answers to the browser, and the line under it answers to the
      value the field is displaying. That is why the slug moves on every keystroke, why
      it disappears entirely when nothing survives the rules, and why a controlled field
      has to write its own text back before either of them will move.
    </p>
  </div>
);

export default SlugInputPage;
