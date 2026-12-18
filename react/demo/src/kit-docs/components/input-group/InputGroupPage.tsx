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
import { InputGroupPlayground } from "./InputGroupPlayground";
import UrlBuilder from "./examples/UrlBuilder";
import urlBuilderCode from "./examples/UrlBuilder.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import Compound from "./examples/Compound";
import compoundCode from "./examples/Compound.tsx?raw";

const RENDERED_GROUP = `// The URL builder above, as the kit draws it. The box is the group's;
// the field between the addons has had its own surface taken away.
<div class="flex w-full items-stretch overflow-hidden transition
            …surface… outline outline-1 -outline-offset-1
            focus-within:outline-2 focus-within:-outline-offset-2
            outline-blue-200/70 focus-within:outline-blue-400"
     data-status="none" data-disabled="false">
  <span class="inline-flex min-w-0 shrink-0 items-center whitespace-nowrap
               border border-transparent font-medium px-3 text-sm
               bg-blue-50/80 border-blue-200 text-blue-700 border-r">
    https://
  </span>
  <div class="flex min-w-0 flex-1 items-center">
    <span class="…"><input name="website" aria-label="Website"
                           placeholder="your-company" /></span>
  </div>
  <span class="… border-l">.com</span>
</div>`;

export const InputGroupPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Input Group"
      description="A field with addons welded to its edges. The group owns the box — its children render unstyled — so it takes the same surface, size, corner and tone scales as the Input inside it, glass and gradient glow included."
    />
    <InputGroupPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="URL builder"
        description="The canonical case: a protocol prefix and a domain suffix welded to a field, so the user only types the middle."
        code={urlBuilderCode}
        filename="UrlBuilder.tsx"
      >
        <UrlBuilder />
      </ExampleCard>
      <ExampleCard
        title="Every variant"
        description="All six surfaces — the group owns the box, so the addon fill and focus edge follow the same tone tokens as a standalone Input."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared control scale — the addon's padding and type track the field at every step."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Compound"
        description="More than a field inside: an unstyled Select as a unit picker, and a solid Button as a submit."
        code={compoundCode}
        filename="Compound.tsx"
      >
        <Compound />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "children",
          type: "ReactNode",
          description:
            "The elements to weld together. Children the kit recognises as fields — the ones carrying the internal `__UI_INPUT` or `__UI_SELECT` marker, which today means `Input`, `Textarea` and `Select` — are cloned with `tone`, `size`, `unstyled` and the group&rsquo;s `disabled`, so the box belongs to the group alone. Anything else — a `Button`, a `span`, a plain `div` — is handed back exactly as written, with its own surface, padding and `disabled` intact.",
        },
        {
          name: "leadingAddon / trailingAddon",
          type: "ReactNode",
          description:
            "The `https://` and the `.com`. Each is a <span> carrying the tone&rsquo;s addon fill, the size&rsquo;s own padding and type, a right border on the leading one and a left border on the trailing one. Both are drawn whenever the prop is not `undefined` — passing `null` therefore draws an empty bordered span rather than nothing, which is the difference between a gap and a rule.",
        },
        {
          name: "variant",
          type: "InputGroupVariant",
          default: '"elevated"',
          description:
            "The shared field surfaces, worn by the group rather than by the field inside it. `ghost` reads the tone — a group can only be tinted here, because its children are unstyled — and `gradient` puts one glowing emitter behind the whole box. `underline` has no box, so it takes the focus answer on a bottom rule instead.",
        },
        {
          name: "size",
          type: "InputGroupSize",
          default: '"md"',
          description:
            "The shared control scale. It pads and types the addons from the theme&rsquo;s field table and is pushed into every recognised child, so half a group can never sit a step away from its other half.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "One hue for four decisions: the resting edge, the focus outline, the addon fill and border, and the gradient glow. The tokens are generated from the shared TrueColor list, so any of the twenty names works — the map this replaced covered six and crashed on the other fifteen.",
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
          default: '"none" — the variant&rsquo;s own fill',
          description:
            "The hue the box&rsquo;s *fill* wears when it should disagree with `tone`. The edge, the addons and the glow keep following `tone`, so a rose-filled group still lights blue. The fill keeps the variant&rsquo;s own recipe rather than one fixed tone step; `underline` paints no box, so it is a no-op there, and `neutral` restores the variant&rsquo;s resting fill. In `ghost` only the washes move — the hover rim is an affordance the pointer asks for, so it stays in `tone`.",
        },
        {
          name: "corner",
          type: "SurfaceCorner",
          default: '"auto"',
          description:
            "Group radius. `auto` keeps the control corner every field shares; an explicit token replaces it on the box, and the addons are clipped by it because the box is `overflow-hidden`.",
        },
        {
          name: "glowIntensity / gradientFrom / gradientTo",
          type: "GlowIntensity / string",
          default: '"subtle" / the tone&rsquo;s 600 → 400 shades',
          description:
            "The `gradient` variant&rsquo;s focus halo, identical to `Input`, `Textarea` and `SearchBar`: two lobes of the gradient pushed apart on the shadow axis, lit while anything inside the group has focus. Moving focus between two children never blinks it — the component ignores a blur whose `relatedTarget` is still inside the box.",
        },
        {
          name: "validationStatus",
          type: '"none" | "error" | "success"',
          default: '"none"',
          description:
            "Replaces the tone edge rather than stacking on it — rose or emerald for the outline, and the bottom-rule pair on `underline`. Also written to the box as `data-status`, next to `data-disabled`.",
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description:
            "Dims the box to 60% with a not-allowed cursor *and* hands `disabled` to every recognised child, so the fields really leave the tab order and the submit rather than merely looking locked. A child that sets its own `disabled` stays locked even while the group is enabled.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Lands on the group box. Under `gradient` the box is rendered inside a clipping host that carries the halo, so these classes reach the box and never the host.",
        },
        {
          name: "name",
          type: "string",
          description:
            "Not the group&rsquo;s — this belongs on the field you hand it, and it is the only reason a submit carries anything. An unstyled field with no `name` contributes nothing to a form.",
        },
        {
          name: "aria-label",
          type: "string",
          description:
            "Also the field&rsquo;s, not the group&rsquo;s. The group renders no label and no role, so this — or a real label bound to the child by `id` — is what names the control. An addon is not a name: see Screen reader.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The box is a presentational <C>&lt;div&gt;</C>, deliberately. The role of
          a field belongs to the field inside, so a <C>&lt;label&gt;</C> bound to
          the child, an <C>aria-label</C> on it and its validation states keep
          working exactly where they would outside the group. The component itself
          adds no role, no <C>aria-*</C> and no text of its own: its only
          accessibility attribute is <C>aria-hidden</C> on the gradient halo, which
          is decoration. What needs care are the addons — <C>https://</C> before a
          field called &ldquo;Website&rdquo; carries information a screen reader
          never hears if the field is named only at the child, because an addon is
          a <C>&lt;span&gt;</C> sitting beside the control, not a name attached to
          it. Say it in the name —{" "}
          <C>aria-label=&quot;Website URL, without the prefix&quot;</C> or a visible{" "}
          <C>&lt;label&gt;</C> that includes it — or mark a purely decorative addon{" "}
          <C>aria-hidden</C> so it cannot read as stray prose.
        </p>
        <p>
          Two behaviours are worth knowing rather than working around.{" "}
          <C>disabled</C> reaches the fields inside, so a locked group really does
          take its controls out of the tab order and out of the form — a dimmed
          input a reader could still type into would be the worse bug. And{" "}
          <C>data-status</C> / <C>data-disabled</C> on the box exist for styling;
          they announce nothing, so a status still needs text a reader can hear
          outside the group.
        </p>
        <A11yCode code={RENDERED_GROUP} filename="Rendered group" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The group owns no key handling: no <C>tabIndex</C>, no <C>onKeyDown</C>,
          nothing that intercepts a keystroke. It is a box of controls, and the
          controls inside it are real <C>&lt;input&gt;</C>, <C>&lt;select&gt;</C>{" "}
          and <C>&lt;button&gt;</C> elements that the platform already knows how to
          walk. What the group adds is the answer to &ldquo;you are inside the same
          control&rdquo;: a tone edge drawn — and not a ring but an{" "}
          <C>outline</C>, because a ring is painted in the box&rsquo;s own
          background layer and the opaque addons were painting straight over it,
          leaving a bar across the middle rather than an edge around the control.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the fields inside, in document order. The group takes no stop of its own — it has no `tabIndex` — and the box&rsquo;s edge lights from CSS `focus-within` rather than from a key the component listens for. Addons are `<span>`s, so they are never a stop; a `Button` inside the group is, because the group leaves it alone.",
            },
          ]}
        />
        <p>
          The one place focus is tracked in JavaScript is the gradient halo: the box
          watches React&rsquo;s bubbling focus and blur, and ignores a blur whose{" "}
          <C>relatedTarget</C> is still inside — which is why Tab from the field to
          the unit picker keeps the halo lit instead of blinking it off and on.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Nothing to translate, deliberately. The component reads no i18n hook and
          holds no strings of its own: addons, children and their labels are all the
          caller&rsquo;s, and there is no <C>kit.inputGroup</C> entry in any of the
          five catalogues the kit ships. There is no placeholder to localise either,
          because the group renders none.
        </p>
        <p>
          What is not locale-neutral is content order. An <C>https://</C> prefix
          reads left-to-right in every language, while a currency or unit addon may
          belong on the right in the reader&rsquo;s language — and the group has no
          opinion: <C>leadingAddon</C> and <C>trailingAddon</C> are its only
          positions, and both are plain flex children, so under{" "}
          <C>dir=&quot;rtl&quot;</C> the row flips and each addon keeps its own
          border. Put the addon on the side the language wants, and keep the
          field&rsquo;s own name in the language too: an addon is never part of it.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default InputGroupPage;
