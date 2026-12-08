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
} from "../../shared/A11ySections";
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";
import { RadioPlayground } from "./RadioPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import WithDescription from "./examples/WithDescription";
import withDescriptionCode from "./examples/WithDescription.tsx?raw";
import InlineGroup from "./examples/InlineGroup";
import inlineGroupCode from "./examples/InlineGroup.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";

/**
 * Every prop `RadioGroupProps` declares (:52-121). Nothing here is invented:
 * each row names the line the prop is declared on or the line its default is
 * written (:122-143).
 */
export const RADIOGROUP_PROPS: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    description:
      "The `Radio` options. They are rendered inside a plain wrapper whose only job is the layout direction (:81,:254-263) — no extra DOM semantics, since the `radiogroup` role is the outer element already (:209).",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "The heading above the options (:77,:223-240), wired up as the group&rsquo;s accessible name through `aria-labelledby` (:210,:225).",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "Muted copy under the heading (:79,:242-249), pointed at by the group&rsquo;s `aria-describedby` (:203-204,:211).",
  },
  {
    name: "name",
    type: "string",
    default: "radiogroup-{id}",
    description:
      "The `name` every option receives (:56,:148,:284 of Radio.tsx). It is what the browser&rsquo;s native arrow-key roving runs on, so a generated fallback still keeps the options in one group (:160-162).",
  },
  {
    name: "value",
    type: "string",
    description:
      "The selected option, when the app owns the selection (:71,:154-158). Each option compares itself against it (Radio.tsx:262-264).",
  },
  {
    name: "defaultValue",
    type: "string",
    description:
      "The seed when the group owns the selection (:73,:155-157). Ignored once `value` is passed (:154).",
  },
  {
    name: "onValueChange",
    type: "(value: string) => void",
    description:
      "Fires with the new value on every selection, controlled or not (:75,:167). Unlike Checkbox, there is no event to forward — a radio selection is a value, not a toggle.",
  },
  {
    name: "direction",
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Stacked column, or a wrapping row (`flex-row flex-wrap items-start gap-4`) (:83,:133,:256-258).",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md" (per option)',
    description:
      "The xs–xl scale every option inherits unless it overrides (:73,:212-213 of Radio.tsx). The group itself only sets the defaults; the circles step with the shared `SIZE_STYLES` (:127).",
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"flat" (per option)',
    description:
      "The resting surface every option inherits (:75,:216-217 of Radio.tsx): flat, outline, filled, elevated, glass, gradient.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The accent the rest wash, dot and focus ring are built from (RadioGroup.tsx:89; Radio.tsx:76,:188,:228). 21 true colours.",
  },
  {
    name: "color",
    type: "TrueColor (deprecated)",
    description:
      "Deprecated legacy spelling of `tone` — `tone ?? color` (RadioGroup.tsx:91; Radio.tsx:78,:228). Kept for the pages that already pass it; new code should use `tone`.",
  },
  {
    name: "activeColor",
    type: "TrueColor",
    description:
      "Default hue of the checked family — ring border, dot and focus ring (RadioGroup.tsx:82-91; Radio.tsx:229-235). Options resolve own prop, then this, then their accent; a violet group can check in emerald.",
  },
  {
    name: "hoverColor",
    type: "TrueColor",
    description:
      "Default hue of the hover rim on the unchecked circle (RadioGroup.tsx:82-91; Radio.tsx:233,:235). Resolves like `activeColor`; the rim itself is guarded `:not(:checked):not(:disabled)` (`getRadioHoverTokens`, <C>Theme.ts:3598-3602</C>).",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "Every option gets the real `disabled` attribute (RadioGroup.tsx:93; Radio.tsx:229,:292), not just `aria-disabled` — so the whole group stops participating in forms and tab order.",
  },
  {
    name: "required",
    type: "boolean",
    description:
      "Adds `aria-required` to the group and the native `required` to every option (RadioGroup.tsx:98,:195; Radio.tsx:230,:293), and marks the heading with the aria-hidden asterisk (:214-221).",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description:
      "The group fills its container and every option&rsquo;s label column grows to spend the space (:100,:140; Radio.tsx:256,:386-389).",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none"',
    description:
      "Tints the message (:106,:141,:271-274) and sets `aria-invalid` on the group (:194) — the error is about *the choice*, which is a group fact. Circles keep their variant border; only an option&rsquo;s own `validationStatus` reddens its border Radio.tsx:101,:338-340.",
  },
  {
    name: "validationMessage",
    type: "ReactNode",
    description:
      "The copy under the options (:108,:266-279), attached through `aria-describedby` alongside the description (:203-204,:211).",
  },
  {
    name: "aria-label",
    type: "string",
    description:
      "The accessible name when there is no visible heading (:110,:214). Without either, a development warning fires (:146).",
  },
  {
    name: "className",
    type: "string",
    description: "Appended to the outer element (:109,:215-219).",
  },
  {
    name: "id",
    type: "string",
    default: "useId()",
    description:
      "Also seeds the generated shared `name` and the ids behind `aria-labelledby`/`describedby` (:69,:147-151,:162).",
  },
];

/**
 * Every prop `RadioProps` declares (:47-109). `checked`, `defaultChecked` and
 * `onChange` are not rows — they arrive through the input spread and behave
 * standalone-only; the note under the table says where they land.
 */
export const RADIO_PROPS: PropDoc[] = [
  {
    name: "value",
    type: "string",
    description:
      "What this option *is* — the string the group compares against and reports (:67,:272-273,:310). An option without one can never be selected inside a group (:272).",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "The text beside the circle (:57,:355-390). The row is a single `<label>` that wraps the input (:400-411), so the whole line is the click target — no `htmlFor` (:212-216).",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "Secondary copy under or beside the label (:59,:342-353), pointed at by `aria-describedby` (:219,:278-279,:313).",
  },
  {
    name: "descriptionPlacement",
    type: '"bottom" | "inline"',
    default: '"bottom"',
    description:
      "Under the label, or trailing it on the same line (:73,:373,:391-393).",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md" (or the group)',
    description:
      "The shared xs–xl scale (:66,:127-169,:226-227): circle, dot, label and gap step together; an unknown value falls back to `md` (:227).",
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"flat" (or the group)',
    description:
      "The resting surface of the circle (:70,:236-237). Checked is always the tone, and an unchecked circle hovers to the tone as well (:313-315) — the variant owns the resting border only.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue" (or the group)',
    description:
      "The accent (:76,:228-234). The dot and checked ring sit on `-700` light / `-400` dark and the hover rim on `-500`/`-400`, so a filled graphic that carries meaning clears 3:1 (`getRadioControlTokens`, <C>Theme.ts:3573-3596</C>). On `glass` and `ghost` it also washes the resting fill — `bg-{c}-100/45` frost, `bg-{c}-200` ghost (`getRadioRestTintTokens`, <C>Theme.ts:3622-3632</C>) — the way the kit&rsquo;s glass fields stay sheer when asked for a colour.",
  },
  {
    name: "color",
    type: "TrueColor (deprecated)",
    description:
      "Deprecated legacy spelling of `tone` — `tone ?? color` (:78,:228).",
  },
  {
    name: "activeColor",
    type: "TrueColor",
    default: "the accent (or the group)",
    description:
      "Hue of the checked family — ring border, dot, focus ring (:82-86,:229-235). Identity and state separate: a glass option washed violet can check in emerald, frost staying violet while the dot goes opaque emerald (:244-251).",
  },
  {
    name: "hoverColor",
    type: "TrueColor",
    default: "the accent (or the group)",
    description:
      "Hue of the guarded hover rim, independent of the checked hue (:87-90,:233,:235). The rim is `:not(:checked):not(:disabled)` — see the emission-order note in the variants topic (`getRadioHoverTokens`, <C>Theme.ts:3598-3602</C>).",
  },
  {
    name: "controlAlign",
    type: '"left" | "right"',
    default: '"left"',
    description:
      '`"right"` lays the row as `flex-row-reverse justify-between` (:94,:429) — the main axis flips, so in RTL it lands on the visual left. Same reading as Checkbox\'s.',
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false (or the group)",
    description:
      "Fills the container and grows the label column, not just the wrapper (:92,:256,:386-389,:422).",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: '"none"',
    description:
      "`error` replaces the variant border and hover rim outright (:101,:252,:338-340) and sets `aria-invalid` (:316).",
  },
  {
    name: "validationMessage",
    type: "ReactNode",
    description:
      "Copy under the row, tinted by the status (:103,:439-453), in the option&rsquo;s own `aria-describedby` (:220,:278-279).",
  },
  {
    name: "required",
    type: "boolean",
    default: "group value",
    description:
      "The native `required` attribute plus the aria-hidden asterisk (:105,:255,:318,:404-411).",
  },
  {
    name: "className",
    type: "string",
    description: "Appended to the outer wrapper (:106,:420-423).",
  },
  {
    name: "inputClassName",
    type: "string",
    description:
      "The name says `input`; the class lands on the drawn circle (:108,:351) — the same naming as Checkbox, kept for consistency. The overlay itself is not reachable, on purpose.",
  },
];

const NAMING_CODE = `// The group is named once; every option names itself.
<RadioGroup
  label="Billing cycle"
  description="Determines when the invoice lands."
>
  <Radio label="Monthly" value="monthly" description="Billed every 30 days" />
  <Radio label="Annual" value="annual" description="Two months free" />
</RadioGroup>

// No visible heading? Name the group yourself, or hear it in dev (:146):
<RadioGroup aria-label="Billing cycle">…</RadioGroup>`;

export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        One stop for the whole group: the browser focuses the selected option,
        or the first when nothing is selected — because they all share the
        group&rsquo;s <C>name</C> (RadioGroup.tsx:162; Radio.tsx:267,:284). The
        ring is drawn on the circle beside the invisible input by{" "}
        <C>peer-focus-visible:ring-2</C> plus the tone ring (:343-344), so a
        mouse click does not ring it and a keyboard press does.
      </>
    ),
  },
  {
    keys: ["ArrowDown", "ArrowRight"],
    action: (
      <>
        Selects and focuses the next option, wrapping at the end — the
        browser&rsquo;s own same-name roving. Neither file registers an{" "}
        <C>onKeyDown</C>, so there is nothing to drift; the selection lands in
        the app through <C>select</C> (RadioGroup.tsx:164-170).
      </>
    ),
  },
  {
    keys: ["ArrowUp", "ArrowLeft"],
    action: (
      <>
        The mirror image, for the same reason. A stray <C>name</C> on one
        option would split the native group and stop the roving dead — which is
        why the group&rsquo;s name always wins (Radio.tsx:265-267).
      </>
    ),
  },
  {
    keys: ["Space"],
    action: (
      <>
        Selects the focused option — the native radio activation. It arrives at{" "}
        <C>handleChange</C> (:269-276), which only calls <C>group.select</C>{" "}
        when the input really became checked <em>and</em> the option has a{" "}
        <C>value</C> (:272).
      </>
    ),
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Submits the surrounding form, as it does on any native radio. There is
        no Escape and no type-ahead: those never belonged to a radio, and the
        component added none.
      </>
    ),
  },
];

const I18N_CODE = `// All the copy is the caller's; the kit draws no English.
<RadioGroup
  label={t("checkout.shipping")}
  validationMessage={t("checkout.shippingRequired")}
  required
>
  {options.map((option) => (
    <Radio key={option.id} value={option.id} label={t(option.labelKey)} />
  ))}
</RadioGroup>`;

export const RadioPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Radio"
      description="A drawn radio — the circle and dot are the kit's own, so they follow the tone in both themes. The native input is still underneath, keeping focus, the arrow-key roving and form participation. RadioGroup supplies the shared name, the one selected value and the heading; Radio also stands alone, exactly like Checkbox."
    />
    <RadioPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="A controlled group: the app owns the value, the group reports through onValueChange."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="With description"
        description="Explain the consequence of each choice right where the decision is made — one option keeps its copy on the same line."
        code={withDescriptionCode}
        filename="WithDescription.tsx"
      >
        <WithDescription />
      </ExampleCard>
      <ExampleCard
        title="Inline group"
        description="Direction horizontal turns the column into a wrapping row; the heading stays above it."
        code={inlineGroupCode}
        filename="InlineGroup.tsx"
      >
        <InlineGroup />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="Group-level and per-option disabling, a required group and a validation message under the options."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="Standalone radios on the shared xs–xl scale — each rung its own native group, each circle on the label's cap height."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours, on an opaque circle and on glass — the dot is the legibility test in both themes."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          Each option is one control, and it is a native{" "}
          <C>type=&quot;radio&quot;</C> (Radio.tsx:299) laid invisibly over the
          circle with <C>opacity-0</C> (:308) — not <C>sr-only</C>, and
          deliberately still pointer-enabled so the tone hover rim can see it
          (:303-308). Everything you can see is <C>aria-hidden</C>: the circle
          (:324-325) and the dot (:353-354). The selection lives in the input
          alone — inside a group, <C>checked</C> is simply{" "}
          <C>group.value === value</C> (:262-264,:311) — so a reader hears
          &ldquo;selected&rdquo; from one place and never from a second, drawn
          copy of it.
        </p>
        <p>
          The group is named by the <em>component</em>: the <C>radiogroup</C>{" "}
          role (:209) takes <C>aria-labelledby</C> pointing at the heading span
          (:210,:225) or a caller <C>aria-label</C> (:214), and an unnamed one
          warns in development (:132, message at <C>warn:71</C>). Each option
          is named by <em>nesting</em>: the row is a single <C>&lt;label&gt;</C>{" "}
          that contains the input (Radio.tsx:426-437), so there is no{" "}
          <C>htmlFor</C> to keep in sync — and nothing to get wrong when the id
          is generated (:212-216). <C>description</C> and{" "}
          <C>validationMessage</C> ride on one <C>aria-describedby</C> that
          lists both ids in order (Radio.tsx:219-220,:253-254,:288); the
          group&rsquo;s <C>validationStatus=&quot;error&quot;</C> sets{" "}
          <C>aria-invalid</C> on the group (RadioGroup.tsx:212) — an error
          about <em>the choice</em> is a group fact — while an option&rsquo;s
          own status sets it on the input (Radio.tsx:316); and <C>required</C>{" "}
          sets the native attribute on each option (:318) plus{" "}
          <C>aria-required</C> on the group (:213).
        </p>
        <A11yCode code={NAMING_CODE} filename="Naming.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          All of it is native, because neither file registers a key handler at
          all: there is no <C>onKeyDown</C> in <C>Radio.tsx</C> or{" "}
          <C>RadioGroup.tsx</C>. The arrow-key roving works for one reason —
          every option in the group carries the same <C>name</C>{" "}
          (RadioGroup.tsx:162,:160; Radio.tsx:267,:284) — and that is also the
          single way it can break: an option that pins its own <C>name</C>{" "}
          splits the native group, which is why the group&rsquo;s name is not
          negotiable (Radio.tsx:265-267).
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          <C>Space</C> and the arrows both end at <C>group.select</C>{" "}
          (RadioGroup.tsx:164-170) through <C>handleChange</C>{" "}
          (Radio.tsx:244-251), whose guard (:272) drops two things the browser
          will hand you: label-triggered change events that did not actually
          check this input, and options with no <C>value</C> to report. If a
          group is controlled and the app does not update <C>value</C>, the
          arrow keys move focus but the circles stay where they were — the
          DOM&rsquo;s <C>checked</C> re-syncs to the props on the next render
          (:311). That is the trap the playground&rsquo;s <em>Controlled by
          state</em> knob exists to demonstrate.
        </p>
      </A11yTopic>

      <A11yTopic title="Variants and the glass dot">
        <p>
          A variant styles the <em>rest</em> surface — the circle when nothing
          is selected. The checked state deliberately replaces it: the tone
          owns the checked border and ring (<C>peer-checked:border-{'{'}tone{'}'}-700</C>{" "}
          light / <C>-400</C> dark, <C>getRadioControlTokens</C> in{" "}
          <C>common/theme/Theme.ts</C>), so switching variants while an option
          is selected shows only the decorative differences. The dot itself is
          the <C>700</C>/<C>400</C> step, not the <C>500</C> one: a mid-tone
          disc on white measures under the 3:1 bar for a graphic that carries
          the selection. Two things do reach the rest state: the hover rim —
          an unchecked circle takes
          <C>peer-[:not(:checked):not(:disabled):hover]:border-{'{'}tone{'}'}-500</C>{" "}
          (dark <C>-400</C>), guarded because the built stylesheet sorts{" "}
          <C>peer-hover</C> rules <em>after</em> <C>peer-checked</C> at equal
          specificity — unguarded, the cursor would lighten a checked circle&rsquo;s
          <C>-700</C> ring (<C>getRadioHoverTokens</C>,{" "}
          <C>Theme.ts:3598-3602</C>) — and, on <C>glass</C> and <C>ghost</C>{" "}
          only, the rest wash: the accent enters the <em>fill</em> while
          nothing is selected (<C>getRadioRestTintTokens</C>,{" "}
          <C>Theme.ts:3622-3632</C>), the same deal{" "}
          <C>fieldFillFor</C> makes with the kit&rsquo;s glass fields — a
          circle asked for rose stays sheer rose. No guard is needed there:
          the wash is a plain <C>bg-*</C> at specificity (0,1,0) and every
          state fill is a <C>peer-*</C> rule at (0,2,0), so the states win
          structurally. Both hues can also leave the accent entirely —{" "}
          <C>activeColor</C> pins the checked family, <C>hoverColor</C> the
          rim, the group supplying defaults the way it does for{" "}
          <C>tone</C>.
        </p>
        <p>
          <C>glass</C> is the exception the Toggle taught the kit: the frost
          edge stays and the opaque checked ring is dropped (:244-251) — a
          solid ring would hide the very blur that makes it glass — while the
          dot goes <em>fully opaque</em> at <C>-500</C>/<C>-400</C>{" "}
          (<C>getRadioGlassDotTokens</C>), because a translucent disc seen{" "}
          <em>through</em> the blur is a disc nobody can pick out. And the
          frost itself wears the accent at rest: with <C>activeColor</C>
          &nbsp;diverging, that is a violet chip checking in emerald —
          identity in the fill, state in the mark.
        </p>
        <p>
          Two geometry decisions are worth keeping in mind before reaching for{" "}
          <C>inputClassName</C>: every drawn layer is a <em>sibling</em> of the
          input, never a child, because <C>peer-*</C> compiles to a
          general-sibling selector (the comment at :322-324), and the dot is
          centred with <C>inset-0 m-auto</C> on a fixed size (:357-360) since
          a wrapper would demote it below sibling range. And unlike Checkbox,
          no <C>rounded-none</C> reset appears anywhere: the kit draws the
          circle, so there is no native radio widget whose stylesheet could
          fight it.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          There is nothing to translate inside <C>Radio</C> or{" "}
          <C>RadioGroup</C>: neither imports <C>useKitT</C> and{" "}
          <C>common/i18n/builtIn/en.ts</C> has no <C>kit.radio.*</C> keys.{" "}
          <C>label</C>, <C>description</C> and <C>validationMessage</C> are
          caller text and pass through untouched. The only English either file
          contains is the development warning (:132; Radio.tsx:212-216), which
          is a console message for the developer, never for the user.
        </p>
        <p>
          The two glyphs the components draw — the heading&rsquo;s and the
          option&rsquo;s required asterisks — are <C>aria-hidden</C>{" "}
          (RadioGroup.tsx:232-239; Radio.tsx:404-411) so no reader ever has to
          guess what &ldquo;star&rdquo; means: the meaning comes from the
          native <C>required</C> attribute and <C>aria-required</C>, which the
          browser announces in the user&rsquo;s own language. Layout is logical
          too — the <C>direction</C> classes lay <C>flex-col</C>/
          <C>flex-row</C> (RadioGroup.tsx:256-258) so the row follows the
          writing direction, and <C>controlAlign=&quot;right&quot;</C> is{" "}
          <C>flex-row-reverse</C> (Radio.tsx:429), which reverses the{" "}
          <em>main axis</em> rather than pinning a physical side.
        </p>
        <A11yCode code={I18N_CODE} filename="Checkout.tsx" />
      </A11yTopic>
    </A11ySection>

    <PropsTable props={RADIOGROUP_PROPS} title="RadioGroup props" />
    <PropsTable props={RADIO_PROPS} title="Radio props" />

    <p className="text-xs opacity-70">
      On a standalone <C>Radio</C>, everything else — <C>checked</C>,{" "}
      <C>defaultChecked</C>, <C>onChange</C>, <C>name</C>, <C>tabIndex</C>,
      aria attributes — spreads straight through to the native input
      (:320), so the uncontrolled/controlled split and form participation work
      exactly as they do on a plain radio; inside a group, <C>name</C> and the
      checked pair are supplied by the group on purpose (the comment at
      :232-242).
    </p>
  </div>
);

export default RadioPage;
