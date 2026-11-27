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
import { RatingPlayground } from "./RatingPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import HalfStars from "./examples/HalfStars";
import halfStarsCode from "./examples/HalfStars.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import StarCount from "./examples/StarCount";
import starCountCode from "./examples/StarCount.tsx?raw";
import Vertical from "./examples/Vertical";
import verticalCode from "./examples/Vertical.tsx?raw";
import CustomIcons from "./examples/CustomIcons";
import customIconsCode from "./examples/CustomIcons.tsx?raw";
import Emoji from "./examples/Emoji";
import emojiCode from "./examples/Emoji.tsx?raw";
import ReadOnly from "./examples/ReadOnly";
import readOnlyCode from "./examples/ReadOnly.tsx?raw";
import Disabled from "./examples/Disabled";
import disabledCode from "./examples/Disabled.tsx?raw";
import Sample from "./examples/Sample";
import sampleCode from "./examples/Sample.tsx?raw";

export const RatingPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Rating"
      description="Star-based selection — typed or clicked, with half stars, hover preview, tones, sizes, vertical layout and custom icons."
    />
    <RatingPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="Uncontrolled, with the value set by `defaultValue`. Clicking a star updates the rating and the stars ahead of it light up."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="Half Stars"
        description="`allowHalf` splits every star into two half values, so a rating can land on 2.5 or 3.5."
        code={halfStarsCode}
        filename="HalfStars.tsx"
      >
        <HalfStars />
      </ExampleCard>
      <ExampleCard
        title="Controlled"
        description="Drive the rating from your own state — the buttons snap it to exact values and `onChange` follows along."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>
      <ExampleCard
        title="Star Count"
        description="The number of stars to display is set with `stars`."
        code={starCountCode}
        filename="StarCount.tsx"
      >
        <StarCount />
      </ExampleCard>
      <ExampleCard
        title="Vertical"
        description={`orientation="vertical" stacks the stars for tight side-by-side layouts.`}
        code={verticalCode}
        filename="Vertical.tsx"
      >
        <Vertical />
      </ExampleCard>
      <ExampleCard
        title="Custom Icons"
        description="`onIcon` and `offIcon` swap the star for any registry icon, element or per-position function."
        code={customIconsCode}
        filename="CustomIcons.tsx"
      >
        <CustomIcons />
      </ExampleCard>
      <ExampleCard
        title="Emoji"
        description="A function icon computes each star's content from its index — lit faces in full colour, unlit ones dimmed and greyed."
        code={emojiCode}
        filename="Emoji.tsx"
      >
        <Emoji />
      </ExampleCard>
      <ExampleCard
        title="Read Only"
        description="`readOnly` shows the value as a non-interactive display — the stars leave the tab order and cannot be changed."
        code={readOnlyCode}
        filename="ReadOnly.tsx"
      >
        <ReadOnly />
      </ExampleCard>
      <ExampleCard
        title="Disabled"
        description="`disabled` freezes the rating — the existing value stays visible but untouchable."
        code={disabledCode}
        filename="Disabled.tsx"
      >
        <Disabled />
      </ExampleCard>
      <ExampleCard
        title="Sample"
        description="A support sign-off: the value readout and submit action unlock only once a rating is given."
        code={sampleCode}
        filename="Sample.tsx"
      >
        <Sample />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "value / defaultValue",
          type: "number | null",
          description:
            "The rating — controlled and uncontrolled as on a native field. `null` or `0` leaves every star unlit. Either way the number is put through the component&rsquo;s own clamp: into 0–`stars`, floored unless `allowHalf` is on, and a value that is not a number at all arrives as 0. So `value={2.7}` with halves off reads 2.",
        },
        {
          name: "onChange",
          type: "(value: number) => void",
          description:
            "Fires when a star (or half star) is picked — and only on an actual change, since re-picking the value the rating already holds is not one. Nothing in the component clears a rating back to 0 either: a reset is the page&rsquo;s own button, which is what the playground shows.",
        },
        {
          name: "stars",
          type: "number",
          default: "5",
          description:
            "Star count, clamped to 1–15 — floored, and falling back to 5 when the number is not a number — so a typo in `stars` cannot render a wall.",
        },
        {
          name: "allowHalf",
          type: "boolean",
          default: "false",
          description:
            "Splits every star into two radios: the left half picks the star number minus a half, the right half the whole number. Each half anchors a full-size glyph to its own side inside an overflow-hidden box, so a half star shows a true half of the icon rather than a smaller one — and hovering previews the nearer half without committing it.",
        },
        {
          name: "name",
          type: "string",
          description:
            "Name shared by the radio inputs, which is what gives the group its native keyboard behaviour: radios only move as a group when they share one. Unique per rating; generated from `useId` when omitted, so two ratings on a page are two groups without being told. Give them the same name and the browser merges them — one arrow-key run across both, which the playground&rsquo;s second rating lets you try.",
        },
        {
          name: "orientation",
          type: "Orientation",
          default: '"horizontal"',
          description:
            "The shared orientation family. The group is an `inline-flex` of `select-none` items, `flex-col` when vertical; the gap comes from `size` either way.",
        },
        {
          name: "onIcon / offIcon",
          type: "RatingIcon",
          default: '"Star" / "Star"',
          description:
            "A registry name, a ready element, or a function computed per star. The function is called with the 1-based star number; whatever it returns goes through the icon renderer if it is a string or an element, and is otherwise centred in a box sized like the icon — which is how the emoji ladder below works. Lit and unlit stars ask separately, so one glyph can serve both.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale, driving the icon square and the gap between stars: `xs` `h-3.5` through `xl` `h-9`. The gap is not proportional — `xs` and `sm` share `gap-1`, `md` takes `gap-1.5`, and only `lg` and `xl` reach `gap-2`.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"amber"',
          description:
            "Lit-star colour, and the colour of the focus ring: every tone through the shared map (`text-{tone}-400` in both colour schemes), `amber` kept as the default by product convention (a blue star reads as &ldquo;favourited&rdquo;, not &ldquo;rated&rdquo;). A tone the map has never heard of falls back to amber&rsquo;s tokens rather than painting nothing.",
        },
        {
          name: "invalid / disabled / readOnly",
          type: "boolean",
          default: "false",
          description:
            "`invalid` paints the lit stars with the error colour and the focus ring rose. `disabled` and `readOnly` are the same in the browser&rsquo;s eyes — both set the real `disabled` attribute on every radio, so the stars leave the tab order and the group drops to sixty per cent opacity — and `readOnly` additionally marks the group `aria-readonly`, which is how a display-only rating says what it is instead of merely looking dimmed.",
        },
        {
          name: "ariaLabel",
          type: "string",
          default: '"Rating" (`kit.rating.label`)',
          description:
            "Names the radiogroup, and nothing else: each radio keeps the catalog&rsquo;s own name for the value it carries, so translating the group&rsquo;s name leaves the star count saying what the locale says.",
        },
        {
          name: "className / ref",
          type: "string / Ref<HTMLDivElement>",
          description: "Land on the group.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A real <C>role=&quot;radiogroup&quot;</C> of real radios: each star —
          or each half of one, with <C>allowHalf</C> — is an{" "}
          <C>input[type=&quot;radio&quot;]</C> carrying its own <C>value</C> and
          named through the catalog (<em>&ldquo;3 stars&rdquo;</em>,{" "}
          <em>&ldquo;2.5 stars&rdquo;</em>), so checked state and value are the
          browser&rsquo;s own rather than a WAI-ARIA impression of them. Only the
          selected radio is <C>checked</C>, which is what makes the group a single
          tab stop; the fill of the stars ahead of it is painted on the icons and
          is deliberately not said twice. The glyph spans are{" "}
          <C>aria-hidden</C>, the radios are <C>sr-only</C> rather than{" "}
          <C>display:none</C> — hidden to the eye, present to a reader — and the
          group carries the name plus <C>tabIndex=&quot;-1&quot;</C> as a stop for
          scripts, not for readers. <C>readOnly</C> and <C>disabled</C> both mark
          the radios disabled, so they leave the tab order natively; only{" "}
          <C>readOnly</C> adds <C>aria-readonly</C> to say why.
        </p>
        <A11yCode
          code={`<div role="radiogroup" aria-label="Rating" tabindex="-1"
      class="inline-flex select-none items-center flex-row gap-1.5">
  <span class="group relative inline-flex rounded-md h-5 w-5
               group-focus-within:ring-2 group-focus-within:ring-inset
               group-focus-within:ring-amber-400">      <!-- one per star -->
    <label for="score-1-2" class="relative block h-full overflow-hidden w-full cursor-pointer">
      <input type="radio" class="sr-only" name="score" value="2"
             aria-label="2 stars" checked />          <!-- the value, said once -->
      <span aria-hidden="true"
            class="absolute top-0 left-0 h-5 w-5 text-amber-400"> <!-- the glyph -->
        <svg … />
      </span>
    </label>
  </span>
  <!-- with allowHalf each star holds two such labels, w-1/2, the whole-star
       half anchored right so the clipped glyph reads as a true half -->
</div>`}
          filename="Rendered stars"
        />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The component reads no keys at all, which is the point: there is no
          custom keymap here to drift out of sync with a browser&rsquo;s. Every
          binding below is the native radio-group behaviour the shared <C>name</C>{" "}
          earns, and the group is a single tab stop because only the checked radio
          is checked — so the keyboard account is exactly the one a reader already
          knows from any other set of radios. With <C>allowHalf</C> the stops are
          twice as many, because each half really is a radio of its own. Hover only
          previews: <C>onMouseLeave</C> drops the preview and nothing commits until
          a click or Space. What the keyboard cannot do is clear a rating — no key
          takes it back to nothing, and re-picking the value it holds is not a
          change, so a reset has to be the page&rsquo;s own control.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Into the rating at its checked radio — one stop for the whole group, or the first star when nothing is picked. Out of the group, Tab goes on to whatever follows: the stars are not a ring.",
            },
            {
              keys: ["ArrowRight", "ArrowDown"],
              action:
                "Move to the next radio and pick it, as the browser does for radios sharing a name. With allowHalf that is the next half step; at the last star it stays put.",
            },
            {
              keys: ["ArrowLeft", "ArrowUp"],
              action:
                "The same run backwards. Nothing is committed until the browser checks the radio, so arrowing is picking — there is no separate cursor.",
            },
            {
              keys: ["Space"],
              action:
                "Picks the focused radio. Picking the value that is already picked fires onChange no second time.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Two catalog keys carry everything this component says out loud, and
          neither is a string in the component: <C>kit.rating.label</C> names the
          group (<C>Rating</C>, <C>Bewertung</C>, <C>Note</C>) and{" "}
          <C>kit.rating.value</C> names each radio by the value it carries — a
          real ICU plural over <C>count</C>, so English says <C>1 star</C> against{" "}
          <C>2 stars</C> and German <C>1 Stern</C> against <C>2 Sterne</C>. Half
          steps are not special-cased: <C>2.5</C> keeps the decimal the caller
          passed and rides the <em>other</em> category, which is why{" "}
          <C>allowHalf</C> needs no translated string of its own. Both keys come
          through <C>useKitT</C>, so they follow the app&rsquo;s locale with no
          prop, and <C>ariaLabel</C> replaces only the group&rsquo;s name — the
          star counts keep answering in the locale&rsquo;s own grammar. What stays
          put: the glyphs. A star is a star in five locales, and the icon is the
          caller&rsquo;s to choose.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default RatingPage;
