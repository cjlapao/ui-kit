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
import { MultiSelectPanelPlayground } from "./MultiSelectPanelPlayground";
import Capabilities from "./examples/Capabilities";
import capabilitiesCode from "./examples/Capabilities.tsx?raw";
import LabelAlign from "./examples/LabelAlign";
import labelAlignCode from "./examples/LabelAlign.tsx?raw";
import SingleChoice from "./examples/SingleChoice";
import singleChoiceCode from "./examples/SingleChoice.tsx?raw";
import Overrides from "./examples/Overrides";
import overridesCode from "./examples/Overrides.tsx?raw";
import Hues from "./examples/Hues";
import huesCode from "./examples/Hues.tsx?raw";
import FormSubmit from "./examples/FormSubmit";
import formSubmitCode from "./examples/FormSubmit.tsx?raw";

export const MultiSelectPanelPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Multi Select Panel"
      description="A grid of selectable cards, built out of the kit's own Panel and Checkbox rather than a second implementation of either: Panel brings the surface, the pointer answer and the selection rim, Checkbox brings the drawn box, the form field and the card's type scale. Title, icon, subtitle and label pills are each optional — only the title is required — and every card in a row is the same size."
    />
    <MultiSelectPanelPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Input and output"
        description="Two equal columns under an uppercase group label, with icons, subtitles and pills on the title row, one card disabled per-option, and the values a real form submit carries."
        code={capabilitiesCode}
        filename="Capabilities.tsx"
      >
        <Capabilities />
      </ExampleCard>
      <ExampleCard
        title="Where the label pills sit"
        description="The same group twice: labelAlign hugs the pills to the title or pins them to the trailing edge of the row. Both groups are tonal and both carry a disabled card, which is dimmed by its own checkbox rather than by a sheet laid over the card."
        code={labelAlignCode}
        filename="LabelAlign.tsx"
      >
        <LabelAlign />
      </ExampleCard>
      <ExampleCard
        title="Single choice"
        description={
          'selectionMode="single" turns the group into a radiogroup: one tab stop, arrows walk and pick, and with allowDeselect off there is always exactly one card selected.'
        }
        code={singleChoiceCode}
        filename="SingleChoice.tsx"
      >
        <SingleChoice />
      </ExampleCard>
      <ExampleCard
        title="Into a form, in both shapes"
        description={
          'One <form>, two groups, two field names: the checkbox grid submits modalities[]=… per card and the radiogroup submits a single plain plan=…, while a group with nothing in it contributes no key at all. The field is a checkbox either way — the grid changes the name, not the input type — and allowDeselect={false} is what keeps the plan out of being empty.'
        }
        code={formSubmitCode}
        filename="FormSubmit.tsx"
      >
        <FormSubmit />
      </ExampleCard>
      <ExampleCard
        title="Per-card overrides"
        description="Group surface props are defaults each card may outvote — variant, tone, corner, padding, pulse, checkboxVariant and the three hues below — while the group's tone is still what every card and box wears when nobody has an opinion."
        code={overridesCode}
        filename="Overrides.tsx"
      >
        <Overrides />
      </ExampleCard>
      <ExampleCard
        title="Hues of its own"
        description="The same blue group twice. Top: the default, where tone is the card, its selection rim, the wash and the checkbox box. Bottom: checkboxTone puts the boxes in emerald, the Priority card selects in amber and pulses in rose, and one card outvotes the group on its box alone. The selection keeps its non-colour signals either way — an outline, the tick, aria-checked."
        code={huesCode}
        filename="Hues.tsx"
      >
        <Hues />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "name",
          type: "string",
          description:
            "Form field name, built onto the checkbox the card already carries. Multiple mode posts a field per picked card, `name[]=…`; single mode drops the brackets and posts one plain field, `name=…`. The field is a checkbox either way — the kit changes the name, not the input type — which is invisible to a form handler and invisible to a screen reader, since that input is `aria-hidden` and the card carries the role.",
        },
        {
          name: "options",
          type: "MultiSelectPanelOption[]",
          description:
            "`{ value, title, subtitle?, icon?, labels?, disabled?, variant?, tone?, corner?, padding?, pulse?, pulseTone?, activeTone?, hoverColor?, checkboxTone?, checkboxVariant? }`. `title` is the only required field; `icon` is a registry name or any node; `labels` are the pills on the title row. Every surface and hue field beats the group's equivalent for that card.",
        },
        {
          name: "label / description",
          type: "ReactNode",
          description:
            "The group heading — an uppercase `<legend>`, which names the group for assistive tech — and the helper under it, wired through `aria-describedby`.",
        },
        {
          name: "value / defaultValue",
          type: "string[]",
          description:
            "Controlled and uncontrolled selections, as on an `<input>`: `defaultValue` is the value at mount, and re-rendering with a fresh array of the same content does not reset a group in use.",
        },
        {
          name: "onChange",
          type: "(selectedValues: string[]) => void",
          description:
            "Fires once per activation with the whole next selection — in click order for multiple mode, one item (or none) for single.",
        },
        {
          name: "selectionMode",
          type: '"multiple" | "single"',
          default: '"multiple"',
          description:
            'Multiple is a checkbox group (`role="checkbox"`, every card its own tab stop); single is a radiogroup (`role="radio"`, one tab stop, arrows pick).',
        },
        {
          name: "allowDeselect",
          type: "boolean",
          default: "true",
          description:
            "In single mode, whether clicking the selected card clears the group. Off makes the choice required. The arrow keys move to a different card and pick it, so they only ever clear it in the one case where they land on the card already picked — Home or End on the first or last usable card while that is the selected one, which is a click like any other.",
        },
        {
          name: "format",
          type: "ComponentFormat",
          default: '"desktop"',
          description:
            "The theme engine&rsquo;s shared ladder (`COMPONENT_FORMATS`), not a panel-private list. This group has no popup, so no rung moves it and none removes anything: every option, description, label pill, legend and helper line is drawn at all three rungs, and there is deliberately no `+N` cap — hiding options on the smallest screen to save a row a finger can reach is the wrong trade. What a phone costs instead is reach. `desktop` is the grid as it has always been, cards sized by `size`. `tablet` keeps the composition and the tracks and floors every card at the pointer&rsquo;s 40px — the card is the control (it carries the `role` and the click), so flooring it floors the tap target, while the 20px box inside stays decoration. `mobile` floors at the thumb&rsquo;s 44px and, when `columns` was left unset, drops the grid to one card per row: at two, a card on a 390px screen is about 180px wide and a two-word title wraps into the floor. Both answers are defaults — `columns={3}` keeps 3 tracks on a phone.",
        },
        {
          name: "columns",
          type: "number",
          default: "2",
          description:
            "Grid tracks, clamped to 1–6. Every card is then the same width, and `grid-auto-rows: 1fr` gives every row one height, so a card with a subtitle and three pills is exactly as tall as one with only a title. Left unset, the rung answers: 2 on `desktop` and `tablet`, 1 on `mobile`.",
        },
        {
          name: "gap",
          type: "ControlSize",
          default: '"md"',
          description:
            "Space between cards, on the shared control scale — the same map MultiSelectPills uses for the space between pills.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "Card typography, icon and checkbox box together: it is handed to `Checkbox`, so a card's type scale is the checkbox's own.",
        },
        {
          name: "checkboxVariant",
          type: "InputVariant",
          default: '"flat"',
          description:
            "The textbox surface scale — `flat`, `elevated`, `ghost`, `underline`, `glass`, `gradient` — for the drawn box, the same `variant` `Input` and `Checkbox` wear. Per-option as `checkboxVariant`.",
        },
        {
          name: "checkboxTone",
          type: "TrueColor",
          default: "the card’s tone",
          description:
            "The accent of the drawn box, allowed to disagree with the card it sits on — an emerald tick on a blue card. Omitted, each box wears its own card's tone, blue where the card is untinted. The box keeps the hue's contrast pair (`-{tone}-700` filled, `-{tone}-500` resting), so only the hue is yours, never the legibility. Per-option as `checkboxTone`.",
        },
        {
          name: "pulse / raisedSurface",
          type: "boolean",
          default: "false / false",
          description:
            "`pulse` is Panel&rsquo;s attention glow — an inset box-shadow in `pulseTone`, which by default rides the hue the card is selected in, so a card that is both says both things in one colour. A disabled card never pulses: the rim is information that stays under the veil and a glow is a demand it may not make. With reduce-motion the animation is dropped for a static inner glow, so which card is asking survives without motion. `raisedSurface` forces Panel&rsquo;s nested-panels depth step on every card. `pulse` is also per-option.",
        },
        {
          name: "variant / tone / corner / padding",
          type: "SurfaceVariant / SurfaceTone / SurfaceCorner / SurfacePadding",
          default: '"elevated" / "blue" / "rounded-sm" / "sm"',
          description:
            'The `Panel` surface every card wears, and the defaults an option may outvote with `variant`, `tone`, `corner`, `padding` and `pulse`. `tone` is one hue for the card, its rim when selected and the checkbox box, so a card and its box read as one thing; `tone="none"` leaves the card untinted and keeps the box readable. `raisedSurface` forces every card’s first nested-panels depth step — the tinted-card-on-matching-background fix.',
        },
        {
          name: "activeTone / pulseTone / hoverColor",
          type: "TrueColor",
          default: "the card’s hue / the selected hue / the selected hue, then the card’s tone",
          description:
            "The hues a card may keep to itself. `activeTone` dresses the whole selected state — rim and wash together — so a blue card can be selected in amber; `pulseTone` is the colour of the attention glow, which by default rides the selection so a selected-and-pulsing card says both things in one colour. Omitted, both fall back through `borderColor` to the card's own tone. `hoverColor` is the hue the card wears under the pointer, and by default that is the hue it is selected in — but only while it is: the selected card hovers in the colour of its own state while its neighbours keep hovering in their tone, rather than the whole grid wearing a state one card has. Give it a hue to keep a card hovering in its brand colour. Per-option as `activeTone` / `pulseTone` / `hoverColor`.",
        },
        {
          name: "transparency / hoverable / hoverShadow / decoration / borderColor / backgroundColor",
          type: "as on Panel",
          description:
            "The rest of the `Panel` surface vocabulary, forwarded to every card. Panel’s own `title`, `subtitle`, `badge`, `media`, `actions` and `loading` are deliberately not exposed — the card’s copy comes from the option fields.",
        },
        {
          name: "glassOpacity / vibrancy / specularMode",
          type: "GlassOpacity / GlassVibrancy / SpecularMode",
          description:
            "Glass chrome, for the cards a reader can see through — `glass`, `liquid-glass` and `default`, the same three `Panel` counts as glass. Omitted, `Panel` decides each one: the sheen comes on for a glass card, the blur and saturation take its own middle settings, and `raisedSurface` is what keeps a glass card off a glass page from vanishing.",
        },
        {
          name: "labelTone / labelVariant",
          type: "TrueColor / PillVariant",
          default: "the card’s tone, \"outline\"",
          description:
            "The `labels` pills, rendered with the kit&rsquo;s `Pill` at `sm`. They wrap when they overflow, and are kept out of the card&rsquo;s accessible name — the card is named by the title span alone. A card whose `tone` is `none` has no hue to lend, so its pills go neutral rather than borrowing one.",
        },
        {
          name: "labelAlign",
          type: '"left" | "right"',
          default: '"left"',
          description:
            "Which end of the title row the pills sit on. `left` hugs the title, so title and label read as one phrase; `right` pins them to the trailing edge, which lines a column of cards up. Logical, not physical — `right` means the end, so an RTL card pushes left.",
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description:
            "Disables the group through the `<fieldset>`, so every card is inert natively; `option.disabled` does the same for one card, which is then dimmed, unfocusable and absent from a submitted form. A card says it once, the way a lone disabled `Checkbox` does — `Panel`&rsquo;s own disabled sheet is switched off, because on a flat `simple` or `tonal` card a translucent rectangle inside the padding reads as a panel within the panel.",
        },
        {
          name: "className",
          type: "string",
          description: "Lands on the `<fieldset>` around the grid.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The group is a real <C>fieldset</C> with a <C>legend</C>, so it is
          named natively; in single mode the fieldset also carries{" "}
          <C>role="radiogroup"</C>. Each card is a <C>Panel</C> section given{" "}
          <C>role="checkbox"</C> (or <C>role="radio"</C>) and a live{" "}
          <C>aria-checked</C> — one announced control per card, named by{" "}
          <C>aria-labelledby</C> pointing at the <em>title only</em>, so the
          label pills never fold into the name, and described by{" "}
          <C>aria-describedby</C> pointing at the subtitle. The{" "}
          <C>Checkbox</C> inside is a form field and nothing else: its{" "}
          <C>input</C> is <C>display: none</C> and <C>aria-hidden</C>, out of the
          tab order, so the value still travels to a submit without a second
          checkbox being announced inside the card. That is the deliberate
          tradeoff of this composition: the box is drawn, not a second tab stop —
          the card is the control. <C>Panel</C> warns in development about a
          clickable card whose body holds controls, and this input is the one case
          it lets through: unfocusable <em>and</em> inside an{" "}
          <C>aria-hidden</C> subtree is something nobody can reach, so it is
          furniture rather than a competing control. The group is named by{" "}
          <C>aria-labelledby</C> pointing at the <C>legend</C> and described by{" "}
          <C>aria-describedby</C> pointing at the helper line, so heading and hint
          reach a screen reader even though neither is attached to a field.
        </p>
        <A11yCode
          code={`<section role="radio" aria-checked="true" tabindex="0"
         aria-labelledby="…-text-title"
         aria-describedby="…-text-input-description"
         data-multiselect-card="text" data-active>
  <span class="inline-flex flex-col …">        <!-- the Checkbox -->
    <label class="group flex items-start …">
      <span class="relative inline-block …">   <!-- the drawn box -->
        <input type="checkbox" name="modality" value="text"
               tabindex="-1" aria-hidden="true" style="display:none" />
        <span … class="… peer-checked:opacity-100" />   <!-- the tick -->
      </span>
      <span>
        <span id="…-text-title">Text</span>    <!-- the card's whole name -->
        <span id="…-text-input-description">Prompt in, prose out</span>
      </span>
    </label>
  </span>
</section>`}
          filename="Rendered card"
        />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Multiple mode is a checkbox group, so every enabled card is its own tab
          stop and the arrow keys are not read at all — the handler returns before
          them. A key pressed inside a card is not the card being pressed either:
          the handler starts by comparing its target with its currentTarget, which
          is what keeps a control a reader put in a label pill from moving the
          group. Single mode is the radiogroup pattern the
          kit uses elsewhere: one tab stop — the selected card, or the first
          usable one while nothing is selected — and the arrow keys move{" "}
          <em>and pick</em>, wrapping at both ends and stepping over disabled
          cards. Keys are read on the card itself, so a key that came from
          somewhere inside it is not the card being pressed.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Multiple: every enabled card. Single: the selected card, or the first enabled one.",
            },
            {
              keys: ["Space"],
              action:
                "Toggles the focused card (single mode: picks it) and prevents the page scroll.",
            },
            {
              keys: ["Enter"],
              action: "Same as Space.",
            },
            {
              keys: ["ArrowRight", "ArrowDown"],
              action:
                "Single mode only — move to the next enabled card and select it, wrapping past the last one.",
            },
            {
              keys: ["ArrowLeft", "ArrowUp"],
              action:
                "Single mode only — move to the previous enabled card and select it, wrapping before the first.",
            },
            {
              keys: ["Home", "End"],
              action:
                "Single mode only — the first or last enabled card, selected; a disabled end card is skipped. These are still picks, so the one case that lands on the card already picked follows the click rule: with allowDeselect on, Home on the first card while it is the picked one clears the group.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Colour that carries state">
        <p>
          A card&rsquo;s hue is never the only thing saying what it is. Selection
          is an outline — a 2px inset rim, not a tint alone — plus the tick in
          the box and a live <C>aria-checked</C>; <C>checkboxTone</C>,{" "}
          <C>activeTone</C> and <C>pulseTone</C> move those colours, never the
          signals. A disabled card is dimmed <em>and</em> inert natively, and the
          pulse survives <C>prefers-reduced-motion</C> as a static inner glow, so
          which card is asking stays visible with no motion at all. Each hue is
          the theme&rsquo;s own contrast pair for that tone —{" "}
          <C>{"-{tone}-700"}</C> on a filled box, <C>{"-{tone}-500"}</C> on its
          rim, the brighter step in the dark theme — so choosing a hue is not
          choosing a legibility risk. One thing does not ride the surface: the
          group heading and its helper take hard-coded <C>text-neutral-500</C>{" "}
          with a dark-mode step, page-ink rather than the pair the card text
          reads from <C>useSurfaceText</C> — so they stay legible on the page
          around the grid instead of picking up a card&rsquo;s fill, which is
          also why they read as the form&rsquo;s own labelling rather than as
          part of a card.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Nothing inside to translate: the group label, the helper, every title,
          subtitle and pill label is caller-supplied, and selection travels as
          ARIA attributes rather than prose. <C>Panel</C> and <C>Checkbox</C>{" "}
          are handed no text of their own here either — no loading state, no
          actions, no validation message — so nothing they say can leak into a
          card. Icons are registry names resolved through the kit registry, so
          host-level icon localisation reaches them the way it reaches every other
          component. Text wraps rather than truncating: a long translated title
          grows its card, and <C>grid-auto-rows: 1fr</C> keeps every card in the
          row the same height. Layout follows the writing direction rather than
          fighting it — <C>labelAlign="right"</C> is{" "}
          <C>margin-inline-start: auto</C>, so an RTL card pushes its pills to the
          left, and the grid’s tracks run the other way too because they are
          tracks, not absolutely positioned boxes.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default MultiSelectPanelPage;
