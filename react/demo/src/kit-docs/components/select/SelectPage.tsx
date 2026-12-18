import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { SelectPlayground } from "./SelectPlayground";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import InRow from "./examples/InRow";
import inRowCode from "./examples/InRow.tsx?raw";

export const SelectPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Select"
      description="The native dropdown with the kit&rsquo;s caret. Surface, size, corner and tone come from the scales Input and SearchBar use, so a form reads as one piece of furniture — while the popup, the value and everything a screen reader says about the field stay the browser&rsquo;s."
    />
    <SelectPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every variant"
        description="All six surfaces at the same size, so a Select lines up with the Input and SearchBar beside it."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared control scale — xs to xl. The option rows&rsquo; line heights follow it too, so the box and the dropdown never disagree."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="Focus one to see its border and ring; the tone tokens are generated from the palette, not hand-written, which is why gray, zinc and stone no longer render as neutral."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="Validation, disabled, a leading icon, a hidden caret and multiple selection."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="In a row"
        description="In a FieldRow beside a two-line Picker the select grows to the shared control band — no lines prop needed, because the row owns the height there."
        code={inRowCode}
        filename="InRow.tsx"
      >
        <InRow />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "(native attributes)",
          type: "SelectHTMLAttributes",
          description:
            "Everything the platform takes is passed straight through to the <select>: value and defaultValue, onChange, name, multiple, required, id, placeholder-free labelling like aria-label… The Select stays a select — the form value, the popup, the keyboard and the OS typeahead are the browser&rsquo;s, and the kit neither intercepts nor re-implements them.",
        },
        {
          name: "variant",
          type: "InputVariant",
          default: '"flat"',
          description:
            "One of the six shared field surfaces, so a Select can be made to match the Input beside it: `flat` and `elevated` put a border on the box, `ghost` is a wash with no border at rest, `underline` drops the box entirely — and with it the horizontal padding and the focus ring, since a ring around a rule reads as a stray box. `glass` really blurs; `gradient` puts one glowing halo behind the field.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale, xs to xl: text size, padding, glyph size and the minimum height all come from it. The dropdown follows the box — each size pins its own <C>&gt;option</C> line height, because the select itself is forced to `leading-6` to make the platform centre the value, and the options would otherwise inherit those four extra pixels.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "The hue every state answers in: the focus border and ring, the caret and leading glyph once the field has focus, and the styled popup&rsquo;s hover and selected colours — those three travel as inline CSS variables (`--ui-select-accent`, `-strong`, `-soft`, from the tone&rsquo;s 500, 700 and 300) so the stylesheet stays colour-agnostic and nothing needs safelisting. They are merged into your own `style` rather than spread over it, so passing a style of your own no longer drops the accent.",
        },
        {
          name: "color",
          type: "TrueColor",
          description:
            "Deprecated alias for `tone`. The resolution is `tone ?? color ?? &quot;blue&quot;`, so a page setting both gets `tone`.",
        },
        {
          name: "fillTone",
          type: "TrueColor",
          default: '"none"',
          description:
            "The hue the box&rsquo;s *fill* wears when it should disagree with `tone`. The fill is repainted through the variant&rsquo;s own recipe, not one fixed step — `glass` stays sheer, `gradient` keeps its blur, the bordered variants keep their border — while focus, the caret and the popup&rsquo;s own colours keep answering `tone`, so a rose-filled select still focuses blue. `ghost` is the honest exception on one side only: its washes follow `fillTone`, its hover rim stays in `tone`, because a rim the pointer asks for is an affordance and not paint. `underline` has no box to paint, and `neutral` means the variant&rsquo;s own resting fill.",
        },
        {
          name: "corner",
          type: "SurfaceCorner",
          default: '"auto"',
          description:
            "`auto` leaves the radius baked into the surface in place — `rounded-lg`, the theme&rsquo;s control corner, one step looser than the container default so a field sits proud of the card it lives in. Any other token replaces it on every surface except `underline`, which has no box for a corner to land on.",
        },
        {
          name: "glowIntensity / gradientFrom / gradientTo",
          type: "GlowIntensity / string",
          default: '"subtle" / the tone&rsquo;s 600 → 400 shades',
          description:
            "The `gradient` variant&rsquo;s halo, identical to the one `Input`, `Textarea` and `SearchBar` put behind themselves: one absolutely positioned layer throwing two lobes of shadow apart on the horizontal axis, dimmer at rest and brighter while the field has focus, inside a host that carries the padding so the glow never leaves the component&rsquo;s own box. Nothing about it appears for any other variant, or for a `gradient` that was also asked to be `unstyled`.",
        },
        {
          name: "validationStatus",
          type: '"none" | "error" | "success"',
          default: '"none"',
          description:
            "The field&rsquo;s own verdict. A status strips the border out of the variant&rsquo;s surface and puts the status border and ring in its place, and tints the caret and the leading glyph to match — so a select cannot show an error box and still light up blue. `error` also sets `aria-invalid` on the control *after* the prop spread, which is what stops a caller from leaving a field that looks broken claiming to be valid. The native `required` and pattern machinery is left alone.",
        },
        {
          name: "placeholder",
          type: "ReactNode",
          description:
            "Rendered as a third option carrying `value=&quot;&quot;` with both `disabled` and `hidden`. The part everyone gets wrong is the second half: for a single select with no `value` and no `defaultValue`, the component passes `defaultValue=&quot;&quot;` itself — an uncontrolled select lands on the first *selectable* option, and a hidden one is not selectable, so without that seed the placeholder would never be the thing showing. Pass your own value or defaultValue and the seed is left alone.",
        },
        {
          name: "leadingIcon",
          type: "string | ReactElement",
          description:
            "A registry icon name — rendered at the size&rsquo;s own glyph size — or an element of your own. It is `pointer-events-none`, so it can never eat a click meant for the popup, and it rests in the variant&rsquo;s muted colour before picking up the tone on focus or the status colour when there is one.",
        },
        {
          name: "hideCaret",
          type: "boolean",
          default: "false",
          description:
            "Drops the kit&rsquo;s caret glyph. It is always dropped for `multiple` — a box of rows has no popup to point at — and it is never the only caret around, because `appearance-none` on the control has already hidden the platform&rsquo;s.",
        },
        {
          name: "closeOnSelect",
          type: "boolean",
          default: "false",
          description:
            "Blurs the control after a change, which is how a page dismisses a popup the platform would otherwise leave open. Your `onChange` runs first, and the element is captured before it, in case your own handler unmounts the field. Ignored for `multiple`, where closing on every tick would be hostile. `false` is the browser&rsquo;s own behaviour, which normally closes a single-select popup by itself — this prop does not force anything open.",
        },
        {
          name: "disabled",
          type: "boolean",
          description:
            "Set on the control, where the platform takes over: a disabled select leaves the tab order, opens nothing and is left out of a form submission entirely. On the wrapper it is opacity and a not-allowed cursor — opacity rather than a grey fill, because a same-specificity `bg-neutral-100` fought every variant&rsquo;s own fill and turned a glass or underline field into an opaque slab.",
        },
        {
          name: "multiple",
          type: "boolean",
          description:
            "Passed to the control, where the platform turns the popup into a list of rows. The kit adds a minimum height so an empty list is still a target, drops the caret, stretches the wrapper instead of centre-aligning it, and wraps the control in a `ScrollArea` capped at 18rem so the frame owns the scrollbar rather than the widget — where the browser supports a styled popup at all, the stylesheet also gives the list `height: fit-content` for the same reason.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the wrapper span, not on the control — the surface moved to the wrapper so the caret and leading glyph could be flex siblings of a box that has a border, a fill and a radius. The <C>&lt;select&gt;</C> underneath stays transparent, borderless and unpadded on purpose.",
        },
        {
          name: "selectClassName",
          type: "string",
          description:
            "Classes for the inner <C>&lt;select&gt;</C> itself, for the rare thing that has to sit on the control: option styling, a width, `!important` over the forced `leading-6`.",
        },
        {
          name: "unstyled",
          type: "boolean",
          default: "false",
          description:
            "Drops the surface, the padding, the focus border and the ring off the wrapper, leaving the bare control — which is what `InputGroup` asks for, and how it knows to ask: `InputGroup` recognises a Select child by the marker the component sets on itself, not by a display name. The caret and any leading glyph stay, because they are siblings of the box rather than parts of it.",
        },
        {
          name: "lines",
          type: "1 | 2",
          description:
            "Reserves a floor of that many text lines of box height, so a one-line select beside a two-line `Picker` lines up when there is no `FieldRow` sizing the shared control band for it. Inside a `FieldRow` the row already owns the height and the control simply fills it.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          It is a real <C>&lt;select&gt;</C>, and that is the entire accessibility
          argument: the role, the option count, the value announcement, the typeahead
          and the popup&rsquo;s own labelling are produced by the browser, so they
          cannot drift out of sync with the markup the way a listbox built out of{" "}
          <C>div</C>s can. The kit adds one thing a hand-rolled field usually forgets
          — <C>validationStatus=&quot;error&quot;</C> sets <C>aria-invalid</C> on the
          control after the prop spread, so a caller cannot leave a field that looks
          broken reporting itself as valid. Everything else is yours: the kit never
          invents a name, so give the field a <C>&lt;label htmlFor&gt;</C> or an{" "}
          <C>aria-label</C>, and keep <C>name</C> — a select nobody can name
          contributes nothing to a submit either.
        </p>
        <A11yCode
          filename="Rendered select"
          code={`<span class="group relative flex w-full … rounded-lg border … px-3 …">
  <span class="pointer-events-none mr-2 …">        <!-- only with leadingIcon -->
    <svg …/>
  </span>
  <select name="region" aria-label="Region" aria-invalid="true"
          class="min-w-0 appearance-none border-none bg-transparent p-0 outline-none
                 leading-6 [&>option]:leading-5 ui-select"
          style="--ui-select-accent: var(--color-blue-500);
                 --ui-select-accent-strong: var(--color-blue-700);
                 --ui-select-accent-soft: var(--color-blue-300);">
    <option value="" disabled hidden>Choose a region</option>
    <option value="eu-west-1">eu-west-1</option>
  </select>
  <span class="pointer-events-none ml-2 …">         <!-- the kit’s caret, dropped for multiple -->
    <svg …/>
  </span>
</span>`}
        />
        <p>
          One honest caveat about the popup: where the browser supports{" "}
          <C>appearance: base-select</C> the kit styles the dropdown — options,
          checkmarks, the open animation — from those accent variables, and where it
          does not, every rule in that block is skipped by an <C>@supports</C> guard
          and the platform popup is used instead with the same fills. Nothing about
          the field&rsquo;s behaviour depends on which half of that you are looking
          at, so a page that works in one browser works in the other.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The control is a <C>&lt;select&gt;</C> with no <C>tabIndex</C> of its own and
          no key handler at all, so the keyboard belongs to the platform. What follows
          is what the component itself guarantees; the rest of what a focused select
          does with keys — Home, End, typing a letter to jump — is the
          browser&rsquo;s, unmediated here.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Into the field, which is the control itself and nothing else: the ScrollArea frame wrapped around a multiple list carries tabIndex={-1} on purpose, so the box never becomes a second stop in front of its own rows. A disabled select is dropped from the order by the platform.",
            },
            {
              keys: ["ArrowUp", "ArrowDown"],
              action:
                "Move the selection, exactly as the browser does for any select — including inside an open popup, and across the rows of a multiple list. The kit intercepts nothing, so the wheel, the arrows and the drag-select on a list all still belong to the platform.",
            },
            {
              keys: ["Enter"],
              action:
                "Opens the popup on the focused control. The one corner the component does own is the mouse: the caret and the wrapper padding live outside the select, so a click that misses the control is routed to showPicker() — with a focus fallback where the platform has no such method — while clicks that land on the control are left to the platform, and a list has no popup to open.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Nothing, deliberately: <C>Select.tsx</C> imports no translation hook and
          renders no string of its own, so there is no <C>kit.select</C> entry in the
          English, German, French, Spanish or Portuguese catalogues to translate —
          and no English that can leak into a translated page. The kit draws a box, a
          border and a caret; every word inside the control comes from the caller
          (<C>placeholder</C>, the <C>&lt;option&gt;</C> text, an{" "}
          <C>aria-label</C>) or from the browser&rsquo;s own popup chrome, which the
          user&rsquo;s OS locale already renders.
        </p>
        <p>
          Two consequences worth knowing. A localised placeholder is localised text,
          which means it must be translated by the page, not by the kit — and in a
          right-to-left locale the caret, the leading glyph and the value&rsquo;s
          alignment flip with the writing mode, because the wrapper is a flex row and
          the popup is the platform&rsquo;s, not an absolutely positioned{" "}
          <C>div</C> the kit would have to mirror.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default SelectPage;
