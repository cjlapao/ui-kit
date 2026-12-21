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
import AutoGrow from "./examples/AutoGrow";
import autoGrowCode from "./examples/AutoGrow.tsx?raw";
import EnterToSend from "./examples/EnterToSend";
import enterToSendCode from "./examples/EnterToSend.tsx?raw";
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
      "Padding, type scale and a starting height from this component's own table — xs `min-h-20`, sm `min-h-24`, md `min-h-28`, lg `min-h-32`, xl `min-h-40` (:54-58). It is a floor, not a height: the reader can drag past it, and `resize` decides which way — or `autoGrow` takes the floor away and `minRows` replaces it (:364). The native `size` attribute is deliberately omitted from the prop type (:122-124).",
  },
  {
    name: "variant",
    type: '"flat" | "elevated" | "ghost" | "underline" | "glass" | "gradient"',
    default: '"elevated"',
    description:
      "The six surfaces every text-entry control shares, read from `INPUT_VARIANTS` (:203, Theme.ts:833). `underline` paints a border with no box, so the kit swaps the focus ring for a border-only focus (:286-289) and gives it `px-0` (:359). `gradient` is the same control with a halo behind it in its own layer (:422-440).",
    },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The accent the states answer in: focus border, focus ring, the gradient halo's default stops and `ghost`'s hover rim. Resolved from `toneProp ?? 'blue'` (:235) so the token call can tell a caller who chose blue from one who said nothing (:272-275). Rings are generated for all 21 colours and are `focus:ring-inset` — an outer ring gets sheared to squares by any clipping ancestor (:87-97).",
  },
  {
    name: "fillTone",
    type: "TrueColor",
    description:
      "The hue the fill wears when it should disagree with `tone`. There is no default assignment (:204) — the JSDoc's `@default \"none\"` describes the effect, not a value — so leaving it off means the variant paints its own resting fill. It has the last word on the fill for every variant but `ghost` (Theme.ts:898-912), where only the wash follows it and the hover rim stays on `tone`; `glass` takes its tint from `tone` unless this names a hue; and on `underline`, which paints no box, it is an honest no-op (Theme.ts:812-822).",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none"',
    description:
      "Tints the surface through the shared `FIELD_STATUS_CLASSES` (:103) and recolours the hint — rose for error, emerald for success (:106-110). `error` alone sets `aria-invalid` (:459); `success` claims nothing to a screen reader, so it is colour and prose only.",
  },
  {
    name: "resize",
    type: '"none" | "vertical" | "horizontal" | "both"',
    default: '"vertical"',
    description:
      "Maps one-to-one onto the CSS `resize` property (:115-120, :277-279) — `resize-none`, `resize-y`, `resize-x`, `resize`. The grip is a pointer affordance: no key resizes a field. Under `autoGrow` it is ignored and the class is forced to `resize-none` — a grip the reader drags and a height the kit just measured cannot both win.",
  },
  {
    name: "autoGrow",
    type: "boolean",
    default: "false",
    description:
      "Grow the field with its own content instead of painting the `size` floor: the kit sets `height: auto`, reads `scrollHeight` and writes the clamped result back from an internal hook (`hooks/useAutoGrow.ts`, called at :298-303) that measures on every value change, every keystroke — uncontrolled fields included, through `input`/`compositionend` — and every width reflow. The `min-h-*` class steps aside at its source (:364), `resize` is forced to `none` (:277-279), and the height is written imperatively so a caller's `style` prop is never touched. Past the ceiling the field scrolls with the kit's own bar — the `ScrollArea` format, shared down to the class strings (`scrollbarKit.ts`): the same `w-2.5` lane, `p-[3px]` grip and pill, mounted only while the content actually overflows.",
  },
  {
    name: "minRows",
    type: "number",
    default: "1 — `rows` if given",
    description:
      "The row floor under `autoGrow`: `minRows`, else the native `rows`, else 1 — floored, and never below 1 (:63-70, :244-247). The element is given `rows={floor}` (:446), so the no-JS paint agrees with the measured floor. Short content stays this tall; scrolling only begins past `maxRows`.",
  },
  {
    name: "maxRows",
    type: "number",
    default: "8 — `0` uncapped",
    description:
      "The row ceiling under `autoGrow` (:63, :249-251): past it the measured height clamps, `overflow-y` turns to `auto` and the kit's own bar takes over the lane — the `ScrollArea` format, mounted only while there is something to scroll. `0` means uncapped — the `KeyValueArrayField` idiom for a box the page may fill with as many lines as it needs.",
  },
  {
    name: "onSend",
    type: "(text: string) => void",
    default: "undefined — Enter behaves natively",
    description:
      "The chat composer's chord: a plain Enter on a non-blank field is prevented and calls this with the **raw** text (:324-350); Shift, Ctrl, Alt or Meta keep the native newline; IME composition keeps Enter for the IME (:329); a blank Enter does nothing at all — no send, no newline (:340-346); `readOnly` is inert (:338). The page's own `onKeyDown` runs first and a prevented event vetoes the kit (:327). Presence of the callback is the feature — the `SearchBar.onSearch` rule; the kit never clears the field, clearing after a send is the page's job.",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "A real `<label htmlFor>` above the field (:404-410), wired to the `id ?? useId()` the kit settled on (:237-238). Omit it and nothing else names the field — a placeholder is not a name.",
  },
  {
    name: "helpText",
    type: "ReactNode",
    description:
      "Rendered in the footer with `id={`${textareaId}-help`}` and pointed at by the field's `aria-describedby` (:239, :460, :504), so it is announced with the name. Its colour follows `validationStatus`, which means an error hint is the only place the reason is written down.",
  },
  {
    name: "showCount",
    type: "boolean",
    default: "false",
    description:
      "Draws the `used/limit` counter in the footer — and only when `maxLength` is also set (:397, :510). What it prints is `value ?? defaultValue` measured once (:293-296): in an uncontrolled field it keeps reporting the length it was handed, however much has been typed since. That is the trap this page's playground exists to show.",
  },
  {
    name: "maxLength",
    type: "number",
    description:
      "The hard limit. The browser enforces it on typing, the kit only measures against it, and the counter turns rose at or past it (:514-516). There is no default: no `maxLength`, no counter, however loudly `showCount` asks.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "true",
    description:
      "`w-full` on the wrapper (:401). Set it false to let a flex row size the field instead.",
  },
  {
    name: "gradientFrom / gradientTo",
    type: "string",
    description:
      "The two lobes of the halo's `boxShadow` (:429-431). Unset they resolve to the tone's own `var(--color-{tone}-600)` and `-400`, which is why the shadow's string names a custom property rather than a hex (:281-285).",
  },
  {
    name: "glowIntensity",
    type: '"subtle" | "soft" | "medium" | "strong"',
    default: '"subtle"',
    description:
      "`DEFAULT_GLOW_INTENSITY` (:216) — the geometry of the halo: offsets, blur, spread and the idle/focus opacities. Only `variant='gradient'` paints a halo, so everywhere else this does nothing at all.",
  },
  {
    name: "value / defaultValue",
    type: "string",
    description:
      "Taken out of the rest spread and handed straight to the `<textarea>` (:222-223, :456-457) — they are also the only thing the counter can read (:293-296), and under `autoGrow` the pair the measuring effect re-runs on (:302). This is the pair that decides whether the counter moves.",
  },
  {
    name: "onChange",
    type: "ChangeEventHandler<HTMLTextAreaElement>",
    description:
      "Native, and passed through the rest spread (:461). The kit has no callbacks of its own beyond the focus pair below.",
  },
  {
    name: "onFocus / onBlur",
    type: "FocusEventHandler<HTMLTextAreaElement>",
    description:
      "The kit wraps them (:447-454): it tracks focus for the halo's opacity and then calls yours. Focus moves nothing else — the ring is CSS `focus:`.",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "Goes to the `<textarea>` (:445), where the `disabled:` classes live (:112-113) — greyed frame, `cursor-not-allowed`. The label and the hint are outside the control, so they do not dim with it.",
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
      "`id ?? useId()` (:237-238), used by both the label's `htmlFor` and the hint's `aria-describedby`. Pass one when you need the pair to be stable.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended to the `<textarea>` itself (:370) — never to the wrapper. That is where a per-instance height or a `dark:` override goes.",
  },
  {
    name: "ref",
    type: "Ref<HTMLTextAreaElement>",
    description:
      "The component is a `forwardRef` (:199, :436), so a form can focus, measure or reset the real element. Under `autoGrow` the kit composes its own measuring ref with yours (:254-264) — you still get the element, and the kit gets its height.",
  },
  {
    name: "…rest",
    type: "Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, \"size\" | \"color\">",
    description:
      "Everything the wrapper does not claim — `name`, `required`, `aria-*`, `dir` — spreads onto the native `<textarea>` (:461). Two keyboard props are taken out of that spread: `onKeyDown` is destructured (:219), and when either it or `onSend` exists a wrapper (:324-350) calls yours first and the kit's Enter chord second; with neither callback the wrapper is not installed at all, so the field is today's field byte for byte. `rows` is the one native attribute that is destructured (:228): passed straight through normally, and read as the `minRows` floor under `autoGrow` (:446). `color` is omitted from the type, which is why there is no `color` prop: the accent is `tone`.",
  },
];

/**
 * Only what the source contains. A `Textarea` without `onSend` binds no key:
 * its only wrapping of its own is the `onFocus`/`onBlur` pair the halo needs
 * (:447-454), and a field with no `onKeyDown` either installs no `onKeyDown`
 * at all (:324). Hand it `onSend` and exactly one chord exists — plain Enter,
 * guarded at :324-350. Every other row below is the native element, named as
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
        Without <C>onSend</C>: inserts a newline — nothing is submitted,
        submitting stays the enclosing <C>&lt;form&gt;</C>&rsquo;s business.
        With it: a non-blank field is sent with its raw text and the newline
        is swallowed; a blank one does nothing at all.
      </>
    ),
  },
  {
    keys: ["Shift", "Enter"],
    action: (
      <>
        Always drafts. Even where <C>onSend</C> is armed, a modified Enter is
        never prevented — the newline is the <C>&lt;textarea&gt;</C>&rsquo;s own
        behaviour, not a feature anyone implemented.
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
        measures <C>value ?? defaultValue</C> (:293-296), so a field the page
        does not control keeps printing the length it was handed. The playground
        says so twice — the kit's own counter, and the number of characters the
        reader has actually got in there.
      </p>
      <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The rest of the field is the browser. <C>maxLength</C> is enforced by
        the <C>&lt;textarea&gt;</C>, not by the kit; <C>readOnly</C>,{" "}
        <C>name</C>, <C>required</C> and every keyboard handler arrive through
        the rest spread (:461) and land on the native element; <C>rows</C> is
        the exception — destructured (:228) and re-applied (:446), because it
        doubles as the floor under <C>autoGrow</C>. The height the reader meets
        is <C>size</C>'s <C>min-h-*</C> floor plus whatever they drag it to —{" "}
        <C>resize</C> is the CSS property by another name, and the grip that
        drags it is pointer-only. Ask for <C>autoGrow</C> and both go away: the
        kit measures the text, floors it at <C>minRows</C>, ceilings it at{" "}
        <C>maxRows</C>, and takes the grip along with the drag.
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
        title="Grows with the answer"
        description="`autoGrow` measures the field instead of painting the size floor: it starts at `minRows` lines (the native `rows` if given, else one), grows with the text, and stops at `maxRows` — eight by default, `0` for uncapped — scrolling past the ceiling. `resize` is ignored while it grows: a grip and a measured height disagree."
        code={autoGrowCode}
        filename="AutoGrow.tsx"
      >
        <AutoGrow />
      </ExampleCard>
      <ExampleCard
        title="Enter sends, Shift+Enter drafts"
        description="The composer shape: `autoGrow` rows from one to four, `onSend` for the chord, and a Send button wired to the same page function. The kit swallows plain Enter on a blank field and hands over the raw text otherwise; deciding what counts as a message, and clearing the field, stays the page's job."
        code={enterToSendCode}
        filename="EnterToSend.tsx"
      >
        <EnterToSend />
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
      <C>minHeight</C> (that is <C>size</C>'s table — or <C>minRows</C>, once{" "}
      <C>autoGrow</C> starts measuring) and <C>rows</C>, which is only half a
      kit prop: normally it is the native attribute arriving through the rest
      spread like <C>placeholder={PLACEHOLDER}</C> does, but under{" "}
      <C>autoGrow</C> the kit reads it as the row floor (:228, :446).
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
          <C>aria-describedby</C> points at the very span holding it (:376,
          :383); <C>validationStatus="error"</C> adds <C>aria-invalid</C>, while{" "}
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
          <C>Textarea</C> binds no keys until the page asks: its only wrapping
          of its own is the <C>onFocus</C>/<C>onBlur</C> pair that lets the
          gradient halo brighten (:447-454). Hand it an <C>onSend</C> and one
          chord exists — plain Enter sends, while <C>Shift</C>, <C>Ctrl</C>,{" "}
          <C>Alt</C> or <C>Meta</C> keep drafting (:324-350); Enter
          mid-IME-composition belongs to the IME (:329), a blank field answers
          nothing (:340-346), and your own <C>onKeyDown</C> is called first
          with <C>preventDefault()</C> as a veto (:327). Everything else in the
          table is the native element doing its own job, and your{" "}
          <C>onKeyDown</C> still arrives whole — the wrapper hands you the
          event before the kit reads it. There is also no keyboard path to
          resizing: the grip at the corner is a pointer affordance, so give a{" "}
          <C>className</C> height if the layout depends on it — or ask for{" "}
          <C>autoGrow</C> and let the kit measure it instead. And when the
          text does outgrow the box, the bar that appears is a pointer
          affordance too — the <C>ScrollArea</C>&rsquo;s own, <C>aria-hidden
          </C> among its rows: the field itself is the focusable control, and
          the keyboard scrolls it natively without ever meeting the thumb.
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
          jitter as it changes (:510-518). There is nothing to translate and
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
