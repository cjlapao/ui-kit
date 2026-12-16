import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { MultiTogglePlayground } from "./MultiTogglePlayground";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import LongLabels from "./examples/LongLabels";
import longLabelsCode from "./examples/LongLabels.tsx?raw";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";
import Separators from "./examples/Separators";
import separatorsCode from "./examples/Separators.tsx?raw";
import HiddenDisabled from "./examples/HiddenDisabled";
import hiddenDisabledCode from "./examples/HiddenDisabled.tsx?raw";

export const MultiTogglePage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Multi Toggle"
      description="A segmented control — a radiogroup with a sliding indicator. The track takes the same nine surface variants as Panel, so it sits flush beside a card; the indicator is its own scale, and `background={false}` takes the track away altogether. A `{ type: &quot;separator&quot; }` option rules a group boundary whose own padding — not the item `gap` — spaces it. An option can carry its own `tone`: a permanent dot queues what it does — green Allow, red Deny, amber Ask — and while that option is selected the pill, the active label and the focus ring wear its tone, while the track and every other segment&rsquo;s hover stay on the group&rsquo;s. Set `showToneDot: false` on a toned option to drop the permanent dot and let the hue speak only while that segment is selected. Arrow keys, Home and End move the selection and skip hidden options, disabled options and separators alike — and a `{ hidden: true }` option leaves the row entirely, the indicator jumping rather than sliding when it is the selected one."
    />
    <MultiTogglePlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Grouped filters without a track"
        description="A filter row with no track at all — `background={false}` lets the segments float on the page. The `{ type: &quot;separator&quot; }` option draws a hairline wherever a group boundary belongs; its own padding, not the item `gap`, spaces it from its neighbours."
        code={separatorsCode}
        filename="Separators.tsx"
      >
        <Separators />
      </ExampleCard>
      <ExampleCard
        title="Hiding &amp; disabling segments"
        description="The two ways a segment stops being selectable are not the same control. `disabled` keeps it in the row, dimmed — still the selection if it was. `hidden` removes it outright: the others close ranks, the arrow keys never meet it, and hiding the <em>selected</em> segment makes the indicator jump out of sight instead of sliding over the wrong one — the value is the caller&rsquo;s and stays untouched."
        code={hiddenDisabledCode}
        filename="HiddenDisabled.tsx"
      >
        <HiddenDisabled />
      </ExampleCard>
      <ExampleCard
        title="Long labels in a narrow parent"
        description="Resize the parent to compare natural label widths with full-width truncation. Select each option to check the indicator at both edges."
        code={longLabelsCode}
        filename="LongLabels.tsx"
      >
        <LongLabels />
      </ExampleCard>
      <ExampleCard
        title="Track variants and indicators"
        description="The track is a surface, so it takes the Panel family — each toggle here is paired with the Panel it matches. The indicator is separate: it is what the old `theme | solid | soft` variant was really describing."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Sizes"
        description="The full shared control scale. It used to declare its own `sm | md | lg`, so a toggle could not line up with the `xs` or `xl` Button beside it."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="Tones"
        description="Generated from the theme. The 21-entry map this replaced had `green` painting emerald classes and `red` painting rose, so those two tones rendered as their neighbours."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "options",
          type: "MultiToggleOption[]",
          description:
            "`value`, `label`, `icon` (registry name or element), `disabled`, `hidden`, an optional fixed `width` for icon-only segments, and an optional `tone` — a TrueColor that queues what the option does: a permanent dot before the icon, and while the option is selected the pill, the active label and the focus ring wear that tone instead of the group&rsquo;s (the track and hover do not; an explicit `accentTone` still wins the label). `showToneDot: false` on a toned option drops the permanent dot — the hue is then spent only while that option is selected. A `{ type: &quot;separator&quot; }` entry draws a vertical hairline instead of a segment — as many as the row needs; separators are not radios and the arrow keys step over them. A `hidden` entry is gone from the track altogether — unmeasured, untabbable, skipped by the arrow keys — and the group keeps its `value` even when the hidden option is the selected one; the indicator just withdraws. Labels are ReactNodes and entirely the caller&rsquo;s — this component owns no strings.",
        },
        {
          name: "value",
          type: "string",
          description:
            "The selected option&rsquo;s value. Selection always lives up here — one option is always the radio that is checked.",
        },
        {
          name: "onChange",
          type: "(value: string) => void",
          description:
            "Fires with the new value — from clicks and from the arrow keys alike, which is the whole point of a radiogroup that handles keys.",
        },
        {
          name: "variant",
          type: "SurfaceVariant",
          default: '"subtle"',
          description:
            "The track, from the Panel family — nine surfaces that read identically beside a `Panel` at the same tone. (The old union described the indicator and is deprecated.)",
        },
        {
          name: "indicator",
          type: '"solid" | "soft" | "tonal"',
          default: '"solid"',
          description:
            "How the active segment is drawn, independent of the track — `solid` is a raised card with a full-strength hairline, `tonal` the most washed. All three carry a tone-following edge, because a white pill on a light track is nearly invisible.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "Accent for the indicator edge, the active label and the focus ring — generated from the theme, so `green` is green. `color` is the deprecated alias; `tone` wins when both are set.",
        },
        {
          name: "accentTone",
          type: "TrueColor",
          description:
            "Overrides only the active label&rsquo;s colour, leaving the edge on the tone. `accentColor` is the deprecated alias.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale — an `xs` or `xl` toggle lines up with the Button of the same size beside it. It used to declare its own three sizes.",
        },
        {
          name: "format",
          type: '"desktop" | "tablet" | "mobile"',
          default: '"desktop"',
          description:
            "The theme engine's shared ladder (`ComponentFormat`), not a track-private list. Nothing is dropped at any rung — a segmented group has no part to spare — so the ladder only raises the row of the size table the group wears: `tablet` renders the `sm` row and up, `mobile` the `lg` row and up, which is `h-11 text-base` — a 44px track carrying a 16px label. A pinned `lg` or `xl` draws as pinned on all three.",
        },
        {
          name: "rounded",
          type: "MultiToggleShape",
          default: '"lg"',
          description:
            "Track corner, with the indicator&rsquo;s corner lagging one step behind so the pill never pokes through the track.",
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description:
            "Disables the whole group — `aria-disabled` on the radiogroup, `tabIndex` pulled from every segment.",
        },
        {
          name: "showOnlyActiveLabel",
          type: "boolean",
          default: "false",
          description:
            "Icon-only segments that widen to show the label only on the active one. The widths are measured, not guessed, so the pill lands where the text actually is.",
        },
        {
          name: "fullWidth",
          type: "boolean",
          default: "false",
          description: "Segments share the width evenly.",
        },
        {
          name: "background",
          type: "boolean",
          default: "true",
          description:
            "Paints the track at all. `false` drops the surface — no fill, border, shadow or blur — so the segments float on whatever is behind the group; the copy falls back to the solid-surface pair so it stays legible on the page.",
        },
        {
          name: "gap",
          type: "number",
          description:
            "Space between adjacent segments, in px. A flex gap, so nothing is imposed on the outer edges, and it is cancelled on both sides of a separator — that space belongs to `separatorPadding` alone.",
        },
        {
          name: "separatorPadding",
          type: "number",
          default: "8",
          description:
            "Horizontal padding each separator keeps on either side of its rule, in px. This is the only space a separator leaves to its neighbours — the item `gap` is cancelled on both sides of the hairline so the two never add up.",
        },
        {
          name: "truncateOverflow",
          type: "boolean",
          default: "true",
          description:
            "Whether a label may be ellipsised. The label span gets `truncate` when this is on and `whitespace-nowrap` when it is off, so `false` does not wrap — it lets the label push its segment as wide as it likes.",
        },
        {
          name: "adaptiveWidth",
          type: "boolean",
          default: "false",
          description:
            "Segments size themselves to their labels — `width: auto` and `flex: 0 1 auto`, so a segment grows to its text and shrinks back when the parent runs out of room. An `option.width` on a single option pins that one segment without switching this on.",
        },
        {
          name: "activeWidthStrategy",
          type: '"auto" | "max"',
          default: '"auto"',
          description:
            "What decides a segment&rsquo;s width once widths are being measured. `auto` lets each segment take its own label; `max` measures every label off-screen and gives all of them the widest, which is what the hidden measuring element in the track is for.",
        },
        {
          name: "optionMaxWidth",
          type: "number | string",
          description:
            "A ceiling for a segment, in px or any CSS length. It is written only where the row is sizing itself &mdash; with `adaptiveWidth` on, or an `option.width` pinning a segment &mdash; because that is the only path that puts an inline width on one; left alone, the segments are flex items and no ceiling is written.",
        },
        {
          name: "spring",
          type: "ControlSpring",
          default: '"bouncy"',
          description:
            "Which of the kit&rsquo;s four shared curves the indicator rides: `bouncy` overshoots over 600ms, `snappy` overshoots briefly, `gentle` travels further and softer, `precise` never overshoots. The curve lands on the track as `--mt-spring-easing` and `--mt-spring-duration`.",
        },
        {
          name: "springDuration",
          type: "number",
          description:
            "Overrides just the travel time in ms and leaves the chosen curve alone. Written straight into `--mt-spring-duration`, so the element and the prop agree.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the track — the element that carries the group&rsquo;s `role` — alongside the surface classes; `background={false}` simply stops adding those.",
        },
        {
          name: "…HTMLAttributes",
          type: "HTMLAttributes",
          description:
            "`id`, `data-*` and the rest of the native props are spread onto the group div, which is where `aria-label` belongs too — one name for the row, not one per segment. Segment-level attributes are not settable: a segment&rsquo;s `role`, `aria-checked`, `tabIndex` and handlers are the component&rsquo;s, and that is what keeps the roving tabindex honest.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A real <C>role=&quot;radiogroup&quot;</C> of{" "}
          <C>role=&quot;radio&quot;</C> segments announcing state once, as{" "}
          <C>aria-checked</C>. It used to also carry <C>aria-pressed</C> — a
          radio&rsquo;s state and a toggle button&rsquo;s state on one element,
          in two vocabularies, so screen readers narrated the selection twice in
          different grammars. Disabled segments stay in the a11y tree as
          unchecked radios, which is how a user learns the option exists but is
          not available. Native props (<C>id</C>, <C>aria-label</C>,{" "}
          <C>data-*</C>) land on the group, not once per option — they used to
          be spread onto every segment, so an <C>id</C> appeared three times and
          an <C>onClick</C> replaced each segment&rsquo;s own handler.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The row used to be a roving tabindex with no key handling at all: a
          keyboard user could reach the group and then had no way to change the
          selection. Every binding below is read by the group&rsquo;s own{" "}
          <C>onKeyDown</C>, and the arrow keys commit as they move &mdash;{" "}
          <C>onChange</C> fires and the newly chosen segment takes focus, with{" "}
          <C>preventDefault</C> so the page does not scroll sideways under the
          keys. The stop tracks the <em>selection</em> &mdash; the same{" "}
          <C>value</C> the pill is drawn under &mdash; so there is never a split
          state where the pill says one segment and the keyboard enters at
          another.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowRight", "ArrowDown"],
              action:
                "Move to the next segment that can be chosen and select it. Separators, hidden options and disabled ones are stepped over, and the row wraps from the last back to the first.",
            },
            {
              keys: ["ArrowLeft", "ArrowUp"],
              action:
                "The same walk backwards, wrapping off the front to the last selectable segment.",
            },
            {
              keys: ["Home"],
              action:
                "Jump to the first selectable segment and select it — the first option of the row, unless it is hidden or disabled.",
            },
            {
              keys: ["End"],
              action: "Jump to the last selectable segment and select it.",
            },
            {
              keys: ["Tab"],
              action:
                "One stop into the row and one out. Only the selected segment is tabbable; every other segment carries tabIndex -1, so a five-segment group is a single stop rather than five.",
            },
            {
              keys: ["Enter", "Space"],
              action:
                "Activate the focused segment. The component adds no handler for these — they come from the native button under each segment, which is also why clicking the segment that is already chosen does nothing instead of firing a second onChange.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Nothing to translate &mdash; deliberately. Every visible word is a label
          in <C>options</C>, which is the caller&rsquo;s content rendered as
          ReactNodes, and the component reads no catalogue strings at all: there is
          no <C>kit.multitoggle.*</C> namespace to complete, because there is
          nothing the component could say on its own. A separator is not even a
          word &mdash; it is <C>{'{'} type: &quot;separator&quot; {'}'}</C>, a rule
          with a fixed <C>aria-orientation</C>.
        </p>
        <p>
          What is <em>not</em> language-neutral is order, and this component takes
          no position on it. Segments render in the order you pass, and the arrow
          keys walk that array: <C>ArrowRight</C> and <C>ArrowDown</C> mean{" "}
          <em>next option</em>, not <em>further right</em>. Under{" "}
          <C>dir=&quot;rtl&quot;</C> the row mirrors with the rest of the page while
          the keys keep their array meaning, so <C>&#8592;</C> advances. That is a
          deliberate non-decision &mdash; a shared segmented control cannot know
          whether a given row&rsquo;s order is reading order or a scale, so the
          caller who knows gets to decide, and the component stays honest about
          which it assumed.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default MultiTogglePage;
