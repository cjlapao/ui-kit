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
import { MultiSelectPillsPlayground } from "./MultiSelectPillsPlayground";
import ResourceFilter from "./examples/ResourceFilter";
import resourceFilterCode from "./examples/ResourceFilter.tsx?raw";
import SingleChoice from "./examples/SingleChoice";
import singleChoiceCode from "./examples/SingleChoice.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import UncontrolledAndGlass from "./examples/UncontrolledAndGlass";
import uncontrolledAndGlassCode from "./examples/UncontrolledAndGlass.tsx?raw";
import FormSubmit from "./examples/FormSubmit";
import formSubmitCode from "./examples/FormSubmit.tsx?raw";

/**
 * The DOM the component actually puts down, for a reader who wants to know what
 * to inspect in devtools. Written out from the render: a `<fieldset>`, its
 * legend and helper, then per option the hidden input that carries the value
 * followed by the `Pill` that carries the semantics.
 */
const RENDERED = `// Multiple mode. The fieldset is what \`disabled\` and \`className\` land on;
// the pills sit in an inner row, which \`className\` cannot reach.
<fieldset class="flex flex-col" disabled={disabled}>
  <legend id="…-legend" class="text-sm font-medium …">What to collect</legend>
  <p class="pb-2 text-xs …">The checked boxes behind the pills are what the request carries.</p>

  <div class="flex flex-wrap gap-2">
    {/* The value carrier: read by the browser at submit, hidden from
        assistive tech so the pill beside it is announced once. */}
    <input type="checkbox" name="resources[]" value="logs" checked
           class="sr-only" tabindex="-1" aria-hidden="true" />

    {/* The semantic one — \`Pill\` renders a real <button> because it is
        given an onClick, so Space and Enter activate it natively. */}
    <button type="button" role="checkbox" aria-checked="true"
            class="… rounded-full … cursor-pointer … focus-visible:ring-2 …">
      <span class="flex shrink-0 items-center text-inherit">{/* the Server glyph */}</span>
      <span>Logs</span>
      <span class="ml-2 text-xs opacity-70">14-day retention</span>
    </button>
    …
  </div>
</fieldset>

// Single mode changes four things, and only four:
//   <fieldset role="radiogroup" aria-labelledby="…-legend">
//   <input type="radio" name="resources" …>          ← no brackets
//   <button role="radio" aria-checked tabindex="0">  ← 0 on one pill, -1 on the rest
//   <button onKeyDown={handleRadioKeyDown}>          ← the arrows live here only`;

export const MultiSelectPillsPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Multi Select Pills"
      description="A row of pills used as a checkbox or radio group — real form semantics, not toggle buttons that merely look the part. It renders the kit's Pill, so it inherits every variant, tone, size and corner, including the glass pair."
    />
    <MultiSelectPillsPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Resource filter"
        description="The canonical case: a multi-select of what to include, with icons and counts, and a live readout of what a form submit would carry."
        code={resourceFilterCode}
        filename="ResourceFilter.tsx"
      >
        <ResourceFilter />
      </ExampleCard>
      <ExampleCard
        title="Single choice"
        description="Single mode is a radiogroup — arrows walk and pick, picking another swaps the selection, and a check mark keeps the state out of colour alone."
        code={singleChoiceCode}
        filename="SingleChoice.tsx"
      >
        <SingleChoice />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="A required single choice that can't be emptied, and a whole group disabled with one option disabled per-option."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Uncontrolled and glass"
        description="An uncontrolled group that keeps its own state, and the glass variants sitting on a glass panel."
        code={uncontrolledAndGlassCode}
        filename="UncontrolledAndGlass.tsx"
      >
        <UncontrolledAndGlass />
      </ExampleCard>
      <ExampleCard
        title="Two modes, one form"
        description="Both groups inside a real <form>, submitting through FormData: the checkbox stack sends `resources[]=…` per picked pill, the radiogroup sends one plain `schedule=…`, an empty group sends no key at all, and the per-option disabled pill never appears in the body."
        code={formSubmitCode}
        filename="FormSubmit.tsx"
      >
        <FormSubmit />
      </ExampleCard>
    </section>
    <PropsTable
      title="The group and its value"
      props={[
        {
          name: "name",
          type: "string",
          description:
            "Required. Used for the hidden inputs the group draws: `name[]=…` checkboxes in multiple mode, a plain `name=…` radio field in single — the semantics carry into the request.",
        },
        {
          name: "options",
          type: "MultiSelectPillOption[]",
          description:
            "Required. `{ value, label, description?, disabled?, icon? }`. `icon` is a registry name, an element, or any node; `description` renders as a small dimmed span after the label. `disabled` on an option makes its pill a natively disabled button with `aria-disabled`, keeps its input out of a submit, and makes single-mode arrows step over it.",
        },
        {
          name: "value",
          type: "string[]",
          default: "none — uncontrolled without it",
          description:
            "Any array makes the group controlled, `[]` included: the component then never keeps a selection of its own and renders exactly what it is handed.",
        },
        {
          name: "defaultValue",
          type: "string[]",
          default: "[]",
          description:
            "The initial value for uncontrolled use, and nothing more — `useState` alone, so changing its identity later does not re-seed the group. (An earlier version mirrored it in an effect, and the `= []` default parameter made a fresh array every render: an infinite loop.)",
        },
        {
          name: "onChange",
          type: "(selectedValues: string[]) => void",
          description:
            "Fires with the whole next selection — click order in multiple mode, a one-item array (or an empty one) in single. It is the only source of truth for the value: the hidden inputs are checked by React, and their own change handler calls back into the same toggle. Nothing fires for a click on a disabled pill or a disabled group.",
        },
        {
          name: "legend",
          type: "ReactNode",
          default: "none — the playground opens with a line of its own",
          description:
            "A real `<legend>`. When it is there the fieldset also gets `aria-labelledby` pointing at it, which is what promotes single mode&rsquo;s group to a named radiogroup; without one the group has no accessible name at all.",
        },
        {
          name: "description",
          type: "ReactNode",
          default: "none — the playground opens with a line of its own",
          description:
            "Helper text under the legend, as a plain `<p class=\"pb-2 text-xs\">`. Nothing links it: there is no `aria-describedby` anywhere in the component, so assistive tech reaches it only by walking into the group. Say so yourself — or repeat it in the legend — when the instruction matters.",
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description:
            "Sets `disabled` on the `<fieldset>`, which the browser applies to every descendant control, and also passes down to each pill&rsquo;s own `disabled` — so the buttons are inert and dimmed on their own account too, not only by inheritance.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the `<fieldset>` only. The inner `flex flex-wrap` row that holds the pills, and the gap on it, are not reachable this way — that is what `gap` is for.",
        },
      ]}
    />
    <PropsTable
      title="How picking behaves"
      props={[
        {
          name: "selectionMode",
          type: '"multiple" | "single"',
          default: '"multiple"',
          description:
            "Multiple is a checkbox group: `role=\"checkbox\"` pills, every one of them a tab stop, no keys taken. Single is a radiogroup: the fieldset itself wears `role=\"radiogroup\"`, the pills become `role=\"radio\"`, one of them is the tab stop, and the arrow keys pick.",
        },
        {
          name: "allowDeselect",
          type: "boolean",
          default: "true",
          description:
            "Read only in single mode. On, clicking the selected pill empties the group; off, clicking it keeps it, which is what a required choice usually wants — the group then cannot be emptied by pointer. Arrows never clear either way, and nothing announces the requirement: the component sets no `aria-required`, so a keyboard user learns it only by failing to clear the group.",
        },
        {
          name: "checkmark",
          type: "boolean",
          default: "false",
          description:
            "On, a selected pill&rsquo;s icon becomes the registry&rsquo;s `Check`, so the state is not carried by fill alone — which matters most at the `neutral` end of the tone scale. Off, both states keep the option&rsquo;s own icon and only the variant says which is picked. An option with no icon gains the check when selected, which shifts its row slightly.",
        },
      ]}
    />
    <PropsTable
      title="The pill each state wears"
      props={[
        {
          name: "variant / unselectedVariant",
          type: "PillVariant",
          default: '"solid" / "outline"',
          description:
            "The `Pill` surface for each state — `solid`, `soft`, `outline`, `glass`, `liquid-glass`. A picked pill never wears `unselectedVariant`, so whichever of the two is a glass variant only ever renders on the other state.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: 'none destructured — resolves to "blue"',
          description:
            "The hue both states are painted in: the resolved value goes to `Pill` for picked and unpicked alike, so the only difference between the two is the variant. `tone ?? color ?? “blue”` is the whole resolution.",
        },
        {
          name: "color",
          type: "TrueColor",
          default: "none — `tone` wins when both are given",
          description:
            "Deprecated alias of `tone`, kept so older call sites still compile. It is read only as the fallback.",
        },
        {
          name: "format",
          type: "ComponentFormat",
          default: '"desktop"',
          description:
            "The theme engine&rsquo;s shared ladder (`COMPONENT_FORMATS`), not a pills-private list. This row has no popup, so no rung moves it and none removes anything: every pill, its icon, the legend and the helper line are drawn at all three rungs, and there is deliberately no `+N` cap — that folklore belongs to `Picker`, whose pills live inside a one-line trigger, while here every pill is already its own control and hiding options on the smallest screen to save a row a finger can reach is the wrong trade. What a phone costs instead is reach. `desktop` is the row as it has always been: `size` draws the pill (`md` is `h-6 px-3 text-xs`) and nothing is floored. `tablet` adds `min-h-10` and `mobile` `min-h-11` — floors, not replacements, so the pill keeps the box `size` drew and the glyph and label it carries; the whole pill is the `<button>`, which is why flooring the pill is what floors the tap target. The wrapping row itself is left alone at every rung.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale, straight to `Pill`: `md` is `h-6 px-3 text-xs`, `xl` is `h-8 px-5 text-sm`. The glyph inside takes `xs` up to `md` and `sm` from `lg` up, so it grows one step and then stops.",
        },
        {
          name: "corner",
          type: "PillCorner",
          default: 'none destructured — resolves to "full"',
          description:
            "The pill corner scale — `none`, `sm`, `md`, `lg`, `full`, one-to-one with `rounded-none…rounded-full` — deliberately not the container scale, whose `rounded-md` is 16px and would be a capsule on a 24px-tall pill anyway. `corner ?? rounded ?? “full”`.",
        },
        {
          name: "rounded",
          type: "PillCorner",
          default: "none — `corner` wins when both are given",
          description:
            "Deprecated alias of `corner`, the name `Pill` uses. Read only as the fallback.",
        },
        {
          name: "gap",
          type: "ControlSize",
          default: '"sm"',
          description:
            "Space between pills, from the exported `GAP_CLASSES` — `sm` is `gap-2`, `xl` is `gap-6` — the same map `MultiSelectPanel` uses for its grid, so the two shapes line up. A value outside the scale falls back to `gap-2`.",
        },
        {
          name: "glassOpacity / vibrancy / specularMode",
          type: "GlassOpacity / GlassVibrancy / SpecularMode",
          default:
            "none on this component — `Pill` decides: frosted / medium / classic on liquid-glass",
          description:
            "Forwarded to `Pill` on both states, and only ever painted when the variant in play is `glass` or `liquid-glass`. `Pill`&rsquo;s own defaults are `frosted` and `medium`; `specularMode` has none, and resolves to `classic` on `liquid-glass` and nothing on plain `glass` — so setting it to `classic` adds a sheen to a plain glass pill that was not there before. The playground leaves all three on Auto, which passes nothing and lets those rules stand.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The group is a real <C>{"fieldset"}</C>, so a <C>legend</C> names it
          natively — and in single mode the fieldset itself is promoted to{" "}
          <C>role="radiogroup"</C> with <C>aria-labelledby</C> pointing at that
          legend, one element carrying one role. Multiple mode&rsquo;s pills
          carry <C>role="checkbox"</C>; single mode&rsquo;s carry{" "}
          <C>role="radio"</C>. Either way <C>aria-checked</C> rides the real
          selection, so the announced state and the submitted value cannot drift
          apart. They used to be <C>aria-pressed</C> toggle buttons describing a
          state the hidden form inputs already owned; now the role and the value
          agree.
        </p>
        <p>
          Those inputs — <C>checkbox</C> named <C>name[]</C> in multiple mode, a{" "}
          <C>radio</C> named <C>name</C> in single — are <C>sr-only</C>,{" "}
          <C>tabIndex={"-1"}</C> and <C>aria-hidden</C>: carriers for the value at
          submit time, not a second set of controls to announce. Disabled pills
          are natively disabled buttons that also carry <C>aria-disabled</C>, and
          a disabled group is a disabled fieldset, which the browser empties of
          tab stops on its own.
        </p>
        <p>
          Two gaps worth knowing before you rely on this group. The{" "}
          <C>description</C> is a sibling paragraph that nothing points at —
          there is no <C>aria-describedby</C> in the component — so a helper line
          is not announced with the group. And the glyph inside a pill is a bare{" "}
          <C>{"svg"}</C> from the registry with no <C>aria-hidden</C>, no{" "}
          <C>role</C> and no <C>{"title"}</C>: it stays out of the announcement
          because it carries no name, not because anything declares it
          decorative.
        </p>
        <A11yCode code={RENDERED} filename="rendered-dom.tsx" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Multiple mode is a checkbox group, so it behaves like the native stack
          it mirrors and takes no keys: every pill is its own tab stop, and{" "}
          <em>Space</em> toggles the focused one — <em>Enter</em> activates it
          too, <C>Pill</C> rendering a real <C>{"button"}</C> the moment it is
          given an <C>onClick</C>. Single mode is the radiogroup pattern, the same
          one <C>MultiToggle</C> implements: one tab stop — the selected pill, or
          the first usable one while nothing is selected — and the arrows walk the
          options, <em>picking as they go</em>, wrapping at both ends and stepping
          over disabled ones. Each handled key calls <C>preventDefault</C>{" "}
          itself, so the row never scrolls while you are choosing in it; anything
          else, <em>Escape</em> included, is left entirely alone — the component
          has no cancel and no type-ahead, and a radio group has no way to say
          &ldquo;nothing&rdquo; anyway.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowRight", "ArrowDown"],
              action: (
                <>
                  Single mode only: focus the next usable pill and pick it,
                  wrapping from the last back to the first. A disabled group
                  answers nothing.
                </>
              ),
            },
            {
              keys: ["ArrowLeft", "ArrowUp"],
              action: (
                <>
                  Single mode only: the same walk backwards, wrapping from the
                  first to the last.
                </>
              ),
            },
            {
              keys: ["Home"],
              action: "Single mode only: jump to the first usable pill and pick it.",
            },
            {
              keys: ["End"],
              action: "Single mode only: jump to the last usable pill and pick it.",
            },
            {
              keys: ["Tab"],
              action: (
                <>
                  One stop in single mode, the whole row in multiple — native
                  behaviour, not a handler; <C>disabled</C> empties the group of
                  all of them.
                </>
              ),
            },
            {
              keys: ["Space", "Enter"],
              action: (
                <>
                  Activate the focused pill in either mode — the browser&rsquo;s
                  own button activation, which is why multiple mode needs no key
                  handling of its own.
                </>
              ),
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Nothing to translate inside: the component calls no <C>t()</C> and owns
          no string of its own. Legend, helper line, every option label and every
          option description are caller-supplied nodes, and the selection state
          travels as ARIA attributes rather than prose. The one glyph it chooses
          itself is the <C>Check</C> that <C>checkmark</C> swaps in, and that
          comes from the shared <C>Icon</C> registry — so an app&rsquo;s{" "}
          <C>IconProvider</C> reaches it exactly as it reaches the option icons.
          <C>Pill</C>&rsquo;s own two strings, the remove button and the link
          label, never render here: this component gives it neither{" "}
          <C>onRemove</C> nor <C>href</C>.
        </p>
        <p>
          Direction is only half handled. The pill row is <C>flex flex-wrap</C>,
          which reverses with the document, and the legend and helper take their
          colours from the host surface via <C>useSurfaceText</C> rather than a
          hard-coded neutral — so a group on a glass card over a photo reads
          properly in any language. But the option description hangs on the
          leader&rsquo;s trailing side with a literal <C>ml-2</C>, which does not
          flip: in a right-to-left document the small dimmed note lands on the
          wrong shoulder of its label.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default MultiSelectPillsPage;
