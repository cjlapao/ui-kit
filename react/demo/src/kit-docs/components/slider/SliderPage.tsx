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
import { SliderPlayground } from "./SliderPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import Step from "./examples/Step";
import stepCode from "./examples/Step.tsx?raw";
import Range from "./examples/Range";
import rangeCode from "./examples/Range.tsx?raw";
import HandlesDistance from "./examples/HandlesDistance";
import handlesDistanceCode from "./examples/HandlesDistance.tsx?raw";
import Vertical from "./examples/Vertical";
import verticalCode from "./examples/Vertical.tsx?raw";
import Disabled from "./examples/Disabled";
import disabledCode from "./examples/Disabled.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import ValueChange from "./examples/ValueChange";
import valueChangeCode from "./examples/ValueChange.tsx?raw";
import Filter from "./examples/Filter";
import filterCode from "./examples/Filter.tsx?raw";

export const SliderPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Slider"
      description="Drag a handle along a track — solid, soft, outline, ghost and glass variants, range mode, steps, vertical layout and full keyboard support."
    />
    <SliderPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="Uncontrolled, with the value set by `defaultValue`. The handle can be dragged, or focused and moved with the keyboard."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="Variants"
        description="The `variant` treatments from `Button`'s vocabulary that make sense for a track. `tone` takes any of the palette tones."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Step"
        description="The size of each movement is defined with `step` — values snap to the step grid."
        code={stepCode}
        filename="Step.tsx"
      >
        <Step />
      </ExampleCard>
      <ExampleCard
        title="Range"
        description="`range` adds a second handle, and the value becomes a `[min, max]` pair."
        code={rangeCode}
        filename="Range.tsx"
      >
        <Range />
      </ExampleCard>
      <ExampleCard
        title="Handles Distance"
        description="`minStepsBetweenHandles` keeps the two range handles a minimum number of steps apart."
        code={handlesDistanceCode}
        filename="HandlesDistance.tsx"
      >
        <HandlesDistance />
      </ExampleCard>
      <ExampleCard
        title="Vertical"
        description={`orientation="vertical" turns the track into a column — a natural fit for equalizer-style controls.`}
        code={verticalCode}
        filename="Vertical.tsx"
      >
        <Vertical />
      </ExampleCard>
      <ExampleCard
        title="Disabled"
        description="`disabled` freezes the whole slider; `disabledMinHandle` / `disabledMaxHandle` freeze a single range handle."
        code={disabledCode}
        filename="Disabled.tsx"
      >
        <Disabled />
      </ExampleCard>
      <ExampleCard
        title="Controlled"
        description="The slider and a number input share one state, so either can drive the value."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>
      <ExampleCard
        title="Value Change"
        description="`onChange` fires while the value moves; `onSlideEnd` fires once when the drag is released."
        code={valueChangeCode}
        filename="ValueChange.tsx"
      >
        <ValueChange />
      </ExampleCard>
      <ExampleCard
        title="Filter"
        description="Multiple sliders driving a CSS filter — the image updates as each handle moves."
        code={filterCode}
        filename="Filter.tsx"
      >
        <Filter />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "value / defaultValue",
          type: "SliderValue | null",
          description:
            "A number — or a `[min, max]` pair in range mode. Uncontrolled, the kit seeds it with the bounds: the bottom of the axis alone, or the whole span `[min, max]` in range mode, which is why a range slider nobody gave a value to looks full. Whatever you pass is put through the same route a drag takes — clamped into the axis, then rounded onto the step grid, in that order — and a reversed pair is sorted rather than refused. A value that is not a number arrives as `min`.",
        },
        {
          name: "onChange / onSlideEnd",
          type: "(value: SliderValue) => void",
          description:
            "`onChange` fires on every move — each step of a drag, a track click, each arrow key — whether or not the number actually changed. `onSlideEnd` is released only by a pointer going up or being cancelled, never by a key, and it reports the pair as it stood at the last render rather than re-measuring.",
        },
        {
          name: "min / max / step",
          type: "number",
          default: "0 / 100 / 1",
          description:
            "The value axis, each one guarded on the way in: a bound that is not a number falls back to `0`/`100`, `max` is held at or above `min` (so `max={10}` against `min={20}` draws an axis of 20 to 20 with nothing to travel), and a step that is not a positive number is not a step — `0` and `NaN` both come back as 1. The rounding is `toFixed(10)`, which is what stops a long drag through `0.1 + 0.2` from printing float dust.",
        },
        {
          name: "range",
          type: "boolean",
          default: "false",
          description:
            "Two handles that cannot cross, picking a `[min, max]` pair — which is also what changes the type of the value and of `onChange`, so a page switches both at once or neither.",
        },
        {
          name: "minStepsBetweenHandles",
          type: "number",
          default: "0",
          description:
            "Range mode: the handles may not come closer than this many *steps* apart — multiplied by `step`, so it moves with the grid rather than with the axis. Enforced where a handle is moved, not on a value handed in: a `[0, 0]` pair with a gap of 25 still renders two handles stacked at the bottom, and the next arrow key is what pulls one away.",
        },
        {
          name: "orientation",
          type: "Orientation",
          default: '"horizontal"',
          description:
            "The shared orientation family. Every part of a slider is absolutely positioned, so the root has no intrinsic size: horizontal gets `h-6 w-full`, vertical gets `w-6` and an `h-64` **only when you pass no `className` at all** — give the root a class of your own and you have to bring the height with it, or the slider renders as nothing. The handle is anchored by `bottom` in this mode, then shifted down half its own height, the mirror of the `left` case.",
        },
        {
          name: "variant",
          type: "SliderVariant",
          default: '"solid"',
          description:
            "Five of `Button`&rsquo;s treatments — `solid`, `soft`, `outline`, `ghost`, `glass` — resolved through the shared slider token map. `link`, `clear` and `icon` are excluded rather than aliased: a track has no text to treat and is not a square affordance. Each maps onto exactly two paintable surfaces, the active run and the handle&rsquo;s rim, plus the handle&rsquo;s focus ring.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "Fill and handle colour. A solid run takes `-{tone}-500`, a soft one `-{tone}-200`, an outline run a border with a `-{tone}-50` wash — and `ghost` and `glass` keep the run and the ring on the tone while giving the handle a rim of its own (neutral, then near-white), so a slider in those two treatments reads quieter than its tone suggests. `color` still works as a deprecated alias: the resolution is `tone ?? color ?? &quot;blue&quot;`, so a page setting both gets `tone`. The root carries both as `data-variant` and `data-color`.",
        },
        {
          name: "invalid",
          type: "boolean",
          default: "false",
          description:
            "Paints the run, the handle&rsquo;s rim and the focus ring with the error colour — all three at once, whichever treatment was asked for, because an invalid slider that keeps its blue run looks valid to anyone not reading the label.",
        },
        {
          name: "disabled / disabledMinHandle / disabledMaxHandle",
          type: "boolean",
          default: "false",
          description:
            "Whole-control freeze, or one range handle frozen while the other stays live. A frozen handle gets `tabIndex={-1}` and `aria-disabled`, drops to fifty per cent opacity and a `cursor-not-allowed`, and its pointer and key handlers return before anything moves; `disabled` additionally dims the whole root to sixty per cent, so a frozen handle inside a disabled slider is dimmed twice. The per-handle pair is read only in range mode.",
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description:
            "Focusable but not editable: `tabIndex` stays `0`, the handle keeps its colour and its grab cursor, and nothing about it looks read-only — only `aria-readonly` says so. Pointer and key handlers both bail first, so the freeze is real and merely invisible. A page that means &ldquo;the reader may not change this&rdquo; has to pick which of the two it wants, because the component will not dim on `readOnly`&rsquo;s behalf.",
        },
        {
          name: "ariaLabel",
          type: "string",
          default: '"Slider" (`kit.slider.label`)',
          description:
            "Names the handle(s) — and that is the whole accessible name, not a prefix glued onto a number. Alone, a single handle is named `Slider` out of the catalog and a range pair &ldquo;Minimum&rdquo;/&ldquo;Maximum&rdquo;; given a name, the pair is taken from the catalog&rsquo;s own phrases around it (&ldquo;Volume min&rdquo;, German `Lautstärke: Mindestwert`) so no English is bolted onto the caller&rsquo;s words. The number itself is never part of the name: see `aria-valuenow` below.",
        },
        {
          name: "className / ref",
          type: "string / Ref<HTMLDivElement>",
          description:
            "The ref lands on the root, and `className` with it — the root is also where `data-variant` and `data-color` are written, which is the cheapest way to style or test a slider from outside. See `orientation` for the height the root does not have of its own.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          Each handle is a real <C>role=&quot;slider&quot;</C> carrying{" "}
          <C>aria-valuemin</C>, <C>aria-valuemax</C>, <C>aria-valuenow</C> and{" "}
          <C>aria-orientation</C> — not a styled <C>input</C>, and not a listbox
          impression either, so a reader is told the bounds as well as the value
          and can ask for the ends. Range mode is two such sliders side by side on
          one track, each with its own name, which is why a name has to be unique
          per slider on a page: two handles called &ldquo;Minimum&rdquo; with
          nothing to tell them apart is what an unnamed pair of range sliders
          gives you. <C>readOnly</C> announces <C>aria-readonly</C> without
          pretending the handle is gone; a frozen handle gets{" "}
          <C>aria-disabled</C> and <C>tabIndex=&quot;-1&quot;</C> instead, so it
          leaves the tab order rather than merely looking dimmed — the dimming is
          decoration on top. The track, the painted run and the handle&rsquo;s
          shadow are all decoration: the run is the one element marked{" "}
          <C>aria-hidden</C>, because a reader already heard the number.
        </p>
        <A11yCode
          code={`<div class="relative touch-none select-none h-6 w-full"
     data-variant="solid" data-color="blue">
  <div class="absolute cursor-pointer rounded-full bg-neutral-200 …">   <!-- the track -->
    <div class="absolute rounded-full inset-y-0 bg-blue-500 dark:bg-blue-400"
         style="left: 0%; width: 50%;" aria-hidden="true"></div>        <!-- the run -->
  </div>
  <div role="slider" tabindex="0" aria-orientation="horizontal"
       aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"
       aria-label="Slider"
       class="absolute z-10 h-4 w-4 rounded-full border-2 bg-white … focus-visible:ring-2
              border-blue-500 focus-visible:ring-blue-500 cursor-grab"
       style="left: 50%;"></div>
  <!-- range: a second handle, aria-label from kit.slider.min / kit.slider.max -->
</div>`}
          filename="Rendered slider"
        />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The slider role&rsquo;s standard key set, all of it, handled by the
          component itself on the focused handle. The two axes are
          interchangeable — <C>ArrowLeft</C> and <C>ArrowDown</C> both subtract and{" "}
          <C>ArrowRight</C>/<C>ArrowUp</C> both add — because the handler reads the
          key and never asks which way the track is drawn, so a vertical slider
          answers to the horizontal arrows too. Every bound key calls{" "}
          <C>preventDefault</C>, which is what stops the page scrolling under a
          reader&rsquo;s arrows; a key the switch does not recognise falls out
          through <C>default: return</C> without preventing anything, so{" "}
          <C>Space</C>, <C>Enter</C> and letters are the browser&rsquo;s, not the
          slider&rsquo;s. Frozen and read-only handles answer no key at all: the
          handler returns before the switch. A track click drags the nearest handle
          and then parks focus on it, so the keyboard continues from where the
          pointer left off.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Onto the handle. A live slider is one tab stop per handle — two in range mode — and a frozen one is out of the running entirely (tabIndex −1), so Tab passes it by.",
            },
            {
              keys: ["ArrowRight", "ArrowUp"],
              action:
                "Add one step. The same keys in a vertical slider, because the handler reads the key and not the orientation.",
            },
            {
              keys: ["ArrowLeft", "ArrowDown"],
              action:
                "Subtract one step, clamped at min: at the bottom of the axis the key is swallowed and the value stays put.",
            },
            {
              keys: ["PageUp"],
              action:
                "Add ten steps — ten times step, so 10 by default and 50 with step={5}.",
            },
            {
              keys: ["PageDown"],
              action: "Subtract ten steps, same clamp.",
            },
            {
              keys: ["Home"],
              action: "Go to min.",
            },
            {
              keys: ["End"],
              action: "Go to max.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Five catalog keys carry everything this component says out loud, and
          none of them is a string in the component: <C>kit.slider.label</C> names
          a lone handle (<C>Slider</C>, <C>Schieberegler</C>, <C>Curseur</C>,{" "}
          <C>Control deslizante</C>, <C>Controle deslizante</C>), and{" "}
          <C>kit.slider.min</C>/<C>kit.slider.max</C> name the pair when the caller
          gave the slider no name of its own. Given one, the pair comes from a
          different pair of keys — <C>kit.slider.minOf</C>/<C>kit.slider.maxOf</C>{" "}
          — and that is the whole reason they exist: English puts the qualifier
          after the name with nothing between (<C>Volume min</C>) while German,
          French and Spanish put it first behind a colon (<C>Lautstärke:
          Mindestwert</C>, <C>Volume : minimum</C>, <C>Volumen: mínimo</C>), so a
          template is the only way to be right in all of them. Nothing is ever
          concatenated in the component. What the catalog does <em>not</em> cover
          is the number: <C>aria-valuenow</C> is a bare number and there is no{" "}
          <C>aria-valuetext</C> to hang a formatted one on, so a unit, a currency
          or a percentage has to live in the <C>ariaLabel</C> instead —{" "}
          &ldquo;Volume, percent&rdquo; is spoken by the handle as it arrives,
          untranslated and correct.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default SliderPage;
