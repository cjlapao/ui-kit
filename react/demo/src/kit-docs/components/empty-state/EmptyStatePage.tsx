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
import { EmptyStatePlayground } from "./EmptyStatePlayground";
import NoResults from "./examples/NoResults";
import noResultsCode from "./examples/NoResults.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import VariantGallery from "./examples/VariantGallery";
import variantGalleryCode from "./examples/VariantGallery.tsx?raw";
import GlassAndPlain from "./examples/GlassAndPlain";
import glassAndPlainCode from "./examples/GlassAndPlain.tsx?raw";

/**
 * The interface&apos;s own members, one row each, in declaration order.
 * `emptyStateSnippet.test.ts` reads `EmptyStateProps` out of
 * `react/src/components/EmptyState.tsx` and fails if this list and the
 * interface ever hold different names, so the table cannot drift from the type
 * and the Code view cannot print a prop the table does not document.
 */
export const EMPTY_STATE_PROPS: PropDoc[] = [
  {
    name: "title",
    type: "ReactNode",
    description: (
      <>
        The heading. Present and truthy, it becomes the accessible name of the{" "}
        <C>section</C> through <C>aria-labelledby</C>; absent, empty or{" "}
        <C>0</C>, the section carries no name and is not a landmark. It is a
        <C>ReactNode</C> here rather than a string because the interface omits
        the element attribute of the same name (<C>:107</C>).
      </>
    ),
  },
  {
    name: "subtitle",
    type: "ReactNode",
    description: (
      <>
        Supporting copy under the heading, in its own <C>p</C> with{" "}
        <C>max-w-prose break-words</C> — the second half of that pair replaced{" "}
        <C>break-all</C>, which split ordinary sentences mid-word. Coloured by{" "}
        <C>useSurfaceText()</C>, so it reads correctly on glass.
      </>
    ),
  },
  {
    name: "variant",
    type: "EmptyStateVariant",
    default: `"outlined"`,
    description: (
      <>
        The surface to wear: the nine container variants plus{" "}
        <C>plain</C>, which is <C>EMPTY_STATE_VARIANTS</C> (<C>:34</C>). Every
        value except <C>plain</C> renders a <C>Panel</C>; <C>plain</C> renders a
        bare <C>section</C> and discards the card props below.
      </>
    ),
  },
  {
    name: "tone",
    type: "EmptyStateTone",
    default: `"none"`,
    description: (
      <>
        The card tint, read as <C>tone ?? color ?? &quot;none&quot;</C> (
        <C>:373</C>) — so the <C>@default &quot;neutral&quot;</C> in the JSDoc
        describes the accent, not the surface: an untinted card is handed{" "}
        <C>&quot;none&quot;</C> by <C>Panel</C> and <C>&quot;neutral&quot;</C>{" "}
        by <C>getSurfaceAccentColor()</C> for the glyph, the dashed rule and the
        button.
      </>
    ),
  },
  {
    name: "color",
    type: "TrueColor",
    description: (
      <>
        Documented as an alias for <C>tone</C> &ldquo;matching Panel&rdquo;, and
        it is — but it sits on the right of that same <C>??</C> chain, so it is
        read only while <C>tone</C> is unset. Set both and this one does nothing
        at all. Unlike <C>tone</C> it cannot be <C>&quot;none&quot;</C>.
      </>
    ),
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: `"rounded-md"`,
    description: (
      <>
        The shared container corner scale, forwarded to <C>Panel</C>. The names
        are deliberately offset from what they draw: <C>rounded-md</C> resolves
        to <C>rounded-2xl</C>. Ignored on <C>plain</C>.
      </>
    ),
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: `"lg"`,
    description: (
      <>
        Container padding on the shared scale, forwarded to <C>Panel</C>.
        Ignored on <C>plain</C>, which is flush by definition.
      </>
    ),
  },
  {
    name: "size",
    type: "EmptyStateSize",
    default: `"md"`,
    description: (
      <>
        Density, read as <C>size ?? textSize ?? &quot;md&quot;</C> (
        <C>:376</C>). One value picks the glyph dimensions, the padding of its
        disc, both type scales, the vertical gap, the space above the action and
        the action button&apos;s own size.
      </>
    ),
  },
  {
    name: "textSize",
    type: "ControlSize",
    description: (
      <>
        Deprecated alias of <C>size</C>. It is only consulted when <C>size</C>{" "}
        is absent, so passing both silences this one entirely — which is why the
        plate offers it as an explicit &ldquo;ignored&rdquo; choice rather than
        hiding a prop that still ships.
      </>
    ),
  },
  {
    name: "dashed",
    type: "boolean",
    default: "true",
    description: (
      <>
        The rule that marks a slot waiting to be filled: <C>outline-2
        outline-dashed -outline-offset-2</C> in <C>outline-{`{tone}`}-300</C>,
        drawn as an outline so it needs no box-model space and does not fight the
        card&apos;s own border. Suppressed on <C>plain</C> (<C>:413</C>), where
        there is no card to mark.
      </>
    ),
  },
  {
    name: "icon",
    type: "string | ReactElement",
    default: `"Add"`,
    description: (
      <>
        A registry name or a node. The default used to be <C>&quot;Plus&quot;</C>
        , which is not a registry key, so every default empty state rendered{" "}
        <C>CustomIcon</C>&rsquo;s missing-glyph placeholder instead of a glyph.
        An unknown name still renders that placeholder — an uppercase initial in
        a box — and warns once per name.
      </>
    ),
  },
  {
    name: "showIcon",
    type: "boolean",
    default: "true",
    description: (
      <>
        The glyph block is gated <C>showIcon &amp;&amp; icon</C> (<C>:275</C>),
        so this switch is what <C>iconSize</C> and <C>iconColor</C> depend on:
        with it off, an <C>iconSize</C> alone renders nothing.
      </>
    ),
  },
  {
    name: "iconSize",
    type: "string",
    description: (
      <>
        A class string, not a scale token — it replaces the dimensions the{" "}
        <C>size</C> step would have chosen (<C>iconSize ?? sizeToken.icon</C>,{" "}
        <C>:404</C>) and is merged into the icon&apos;s own class list.
      </>
    ),
  },
  {
    name: "iconColor",
    type: "TrueColor",
    description: (
      <>
        Recolors the glyph and its disc alone (<C>iconColor ?? effectiveTone</C>
        , <C>:375</C>). Because <C>effectiveTone</C> is already{" "}
        <C>&quot;neutral&quot;</C> on an untinted card, the glyph is never
        colourless.
      </>
    ),
  },
  {
    name: "iconBackground",
    type: "boolean",
    default: "true",
    description: (
      <>
        The tinted disc behind the glyph. The container is always{" "}
        <C>rounded-full</C>; this switch only decides whether the{" "}
        <C>bg-{`{tone}`}-100/70</C> tint is added. It used to be a light-mode-less{" "}
        <C>dark:bg-white/5</C> square, which appeared out of nowhere in dark mode.
      </>
    ),
  },
  {
    name: "actionLabel",
    type: "string",
    description: (
      <>
        Truthiness is the whole gate for the generated button (<C>:254</C>). It
        used to be gated on the label <em>and</em> <C>onAction</C> together, so a
        label whose handler was resolved later rendered nothing at all.
      </>
    ),
  },
  {
    name: "onAction",
    type: "() => void",
    description: (
      <>
        Passed straight to the button as <C>onClick</C>. It is not required for
        the button to exist or to be clickable, so a labelled action is a real{" "}
        <C>button</C> element even with no handler wired.
      </>
    ),
  },
  {
    name: "actionVariant",
    type: "ButtonVariant",
    default: `"soft"`,
    description: (
      <>
        The button treatment, applied as <C>actionVariant ?? &quot;soft&quot;</C>{" "}
        (<C>:257</C>) — the fallback lives in the call, not in the destructure.
      </>
    ),
  },
  {
    name: "actionColor",
    type: "ButtonColor",
    description: (
      <>
        Applied as <C>actionColor ?? tone</C>, where <C>tone</C> is the body
        prop&apos;s <C>effectiveTone</C> — the accent, not the surface. Leave it
        unset on a toneless card and the button is neutral, never unstyled.
      </>
    ),
  },
  {
    name: "actionSize",
    type: "ButtonSize",
    description: (
      <>
        Applied as <C>actionSize ?? sizeToken.action</C>: the density table picks{" "}
        <C>xs</C> for <C>xs</C> and <C>sm</C>, <C>sm</C> for <C>md</C> and{" "}
        <C>md</C> for <C>lg</C> and <C>xl</C>.
      </>
    ),
  },
  {
    name: "actionLeadingIcon",
    type: "string | ReactElement",
    description: (
      <>
        Forwarded to <C>Button</C>&rsquo;s <C>leadingIcon</C> — and it is the
        first thing the loading state evicts: while <C>actionLoading</C> is on,
        the spinner takes that slot and the trailing icon is hidden.
      </>
    ),
  },
  {
    name: "actionLoading",
    type: "boolean",
    description: (
      <>
        Blocks the second press of a retry. <C>Button</C> renders the prop as{" "}
        <C>{"disabled={isDisabled || loading}"}</C> plus <C>aria-busy</C>, so a
        waiting action leaves the tab order and announces nothing but its busy
        state. Note the dimming is skipped while loading, so the button still
        looks pressed-ready.
      </>
    ),
  },
  {
    name: "actionDisabled",
    type: "boolean",
    description: (
      <>
        The native <C>disabled</C> attribute, so a disabled action is not
        focusable — the plate reads that back off the DOM rather than assuming a
        button is a tab stop.
      </>
    ),
  },
  {
    name: "actions",
    type: "ReactNode",
    description: (
      <>
        Any footer content, in place of the generated button: <C>actions ??
        (actionLabel ? &lt;Button/&gt; : null)</C> (<C>:253</C>). Because the
        whole chain is a <C>??</C>, an empty fragment wins and suppresses the
        button while leaving every <C>action*</C> prop set and inert.
      </>
    ),
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description: (
      <>
        Forwarded to <C>Panel</C>. The <C>plain</C> branch hardcodes{" "}
        <C>w-full</C> instead, so this prop only matters on a card — where it is
        what makes an empty state fill a table body.
      </>
    ),
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description: (
      <>
        Adds <C>h-full</C> to the wrapper on both branches (<C>:423</C>,{" "}
        <C>:438</C>), so vertical centring survives the plain branch even though
        its alignment classes do not.
      </>
    ),
  },
  {
    name: "disableBorder",
    type: "boolean",
    default: "false",
    description: (
      <>
        Deprecated. Read only as a pair: <C>disableBorder &amp;&amp;
        transparentBackground</C> collapses the variant to <C>plain</C> (
        <C>:381</C>). Either flag alone leaves the half-drawn surface it was
        meant to avoid.
      </>
    ),
  },
  {
    name: "transparentBackground",
    type: "boolean",
    default: "false",
    description: (
      <>
        The other half of that pair, and the same trap: alone it changes nothing.
      </>
    ),
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    description: (
      <>
        Forwarded to <C>Panel</C>, whose own default is <C>&quot;frosted&quot;</C>
        — so the value the plate shows for a card that never sets it is{" "}
        <C>Panel</C>&rsquo;s, not the empty state&apos;s. Only the see-through
        variants read it.
      </>
    ),
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description: (
      <>
        Forwarded to <C>Panel</C>, which has no default for it and derives the
        fill from the variant instead.
      </>
    ),
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description: (
      <>
        Backdrop blur for the see-through variants; <C>Panel</C>&rsquo;s own
        default is <C>&quot;medium&quot;</C>.
      </>
    ),
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    description: (
      <>
        The highlight on the glass edge, resolved inside <C>Panel</C> from the
        theme when unset, so &ldquo;no opinion&rdquo; is a distinct third state
        beside <C>none</C>, <C>classic</C> and <C>halo</C>.
      </>
    ),
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description: (
      <>
        Forwarded to <C>Panel</C> to force at least the first nested-panels depth
        step — the fix for a tinted card that vanishes on a matching background.
        Meaningless on <C>plain</C>, which is why its control leaves the plate
        with the rest of the card props.
      </>
    ),
  },
];

/**
 * Only bindings that exist in the source. `EmptyState.tsx` and the{" "}
 * `Button.tsx` it delegates to compare no key and register no listener, so
 * every row below is either the browser acting on a real element or the absence
 * of a component behaviour — never an invented shortcut.
 */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the action button, and nothing else. Neither <C>EmptyState.tsx</C>{" "}
        nor its wrapper sets <C>tabIndex</C>, so the card, the glyph and the copy
        are passed over; a button rendered with <C>actionDisabled</C> or{" "}
        <C>actionLoading</C> is passed over too, because <C>Button</C> renders the
        native <C>disabled</C> attribute and a disabled button is not a tab stop.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Activates the action. This is the browser responding to a real{" "}
        <C>button</C> element — <C>Button.tsx</C> writes <C>type=&quot;button&quot;</C>{" "}
        at <C>:141</C> and adds no key handler of its own — so the press reaches{" "}
        <C>onAction</C> through <C>onClick</C>. The <C>type</C> is why an empty
        state inside a form does not submit it.
      </>
    ),
  },
  {
    keys: ["Any other key"],
    action: (
      <>
        Handled by the page around it. <C>EmptyState.tsx</C> contains no{" "}
        <C>onKeyDown</C>, <C>onKeyUp</C>, <C>onKeyPress</C> or{" "}
        <C>addEventListener</C>, and it calls no <C>focus()</C>, so the component
        neither intercepts a key nor moves focus into itself.
      </>
    ),
  },
];

const P = "text-sm leading-6 text-neutral-600 dark:text-neutral-300";

export const EmptyStatePage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Empty State"
      description="The placeholder shown when there is nothing to display. It renders a Panel, so it inherits every surface variant, tone, corner and padding — plus `raisedSurface` (forces the first nested-panels depth step — the tinted-card-on-matching-background fix) and a dashed rule for a slot waiting to be filled."
    />
    <EmptyStatePlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="No results"
        description="The canonical search state, with a custom footer of two buttons in place of the generated action."
        code={noResultsCode}
        filename="NoResults.tsx"
      >
        <NoResults />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="One size prop drives the icon, the type scale, the gaps and the action button — everything moves together."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Variant gallery"
        description="Every surface treatment at once, plus plain — no card at all, for a panel the app already owns."
        code={variantGalleryCode}
        filename="VariantGallery.tsx"
      >
        <VariantGallery />
      </ExampleCard>
      <ExampleCard
        title="Glass and plain"
        description="The glass variant on a glass panel over a gradient, and plain sitting inside an outlined panel."
        code={glassAndPlainCode}
        filename="GlassAndPlain.tsx"
      >
        <GlassAndPlain />
      </ExampleCard>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        How the card gets built
      </h2>
      <p className={P}>
        One destructure decides the whole component, and then it forks.{" "}
        <C>variant</C> is <C>&quot;plain&quot;</C> — or the two deprecated flags
        are both on, which collapses to <C>plain</C> at <C>:381</C> — and the
        component returns a bare <C>section</C> that keeps <C>flex w-full
        flex-col</C>, <C>h-full</C> and the caller&apos;s <C>className</C> and
        drops everything else: the corner, the padding, <C>fullWidth</C>,{" "}
        <C>raisedSurface</C>, the see-through props and the dashed rule all went
        to a <C>Panel</C> that was never rendered. That is why the plate takes
        those controls away with the variant: they are accepted, typed and
        discarded.
      </p>
      <p className={P}>
        Tone is the other thing the JSDoc gets ahead of. <C>tone</C> is documented{" "}
        <C>@default &quot;neutral&quot;</C>, but the surface is resolved as{" "}
        <C>tone ?? color ?? &quot;none&quot;</C>, and the card is handed that
        literal: an empty state with no tone is an untinted card, not a neutral
        one. <C>getSurfaceAccentColor()</C> then maps <C>&quot;none&quot;</C> to{" "}
        <C>&quot;neutral&quot;</C> and that accent — not the surface tone — is what
        colours the glyph, the dashed outline and, through{" "}
        <C>actionColor ?? tone</C>, the action button. So a toneless card is not
        unstyled; it is neutral in exactly three places and colourless in the
        fourth.
      </p>
      <A11yCode
        filename="EmptyState.tsx"
        code={`const surfaceTone = tone ?? color ?? "none";            // :373 — the card wears this
const effectiveTone = getSurfaceAccentColor(surfaceTone); // :374 — "none" becomes "neutral" here
const iconTone = iconColor ?? effectiveTone;
const effectiveSize = size ?? textSize ?? "md";
const sizeToken = SIZE_STYLES[effectiveSize] ?? SIZE_STYLES.md;

// :381 — the two deprecated flags mean "no card at all", which is what "plain" is
const effectiveVariant = disableBorder && transparentBackground ? "plain" : variant;
const isPlain = effectiveVariant === "plain";

// :412 — and the rule needs a card to sit on
const dashedClass = dashed && !isPlain
  ? classNames("outline-2 outline-dashed -outline-offset-2",
      \`outline-\${effectiveTone}-300 dark:outline-\${effectiveTone}-500/40\`)
  : undefined;`}
      />
      <p className={P}>
        The density table is the quiet half of this component.{" "}
        <C>size</C> alone picks the glyph&apos;s <C>h-*/w-*</C>, the padding of its
        disc, both type scales, the gap between the pieces, the space above the
        action row and the action button&apos;s own size — which is how{" "}
        <C>SizeLadder</C> can be one prop wide and still look like five different
        components. <C>iconSize</C> overrides the first of those as a class string
        (<C>iconSize ?? sizeToken.icon</C>), and <C>textSize</C> is the deprecated
        way to ask for the whole row: it is consulted only when <C>size</C> is
        absent, so passing both quietly ignores one of them.
      </p>
      <p className={P}>
        Two gates are worth remembering when a card comes out blank. The glyph
        block needs <C>showIcon &amp;&amp; icon</C>, so an <C>iconSize</C> with{" "}
        <C>{"showIcon={false}"}</C> draws nothing; and the copy block needs at least
        one truthy string, so <C>title=&quot;&quot;</C> and an empty{" "}
        <C>subtitle</C> leave an icon floating where a message should be. The
        footer is a <C>??</C> chain too — <C>actions ?? (actionLabel ? Button :
        null)</C> — so a passed-but-empty fragment suppresses the generated button
        and leaves every <C>action*</C> prop set and inert. The plate shows this by
        hiding the action controls the moment a custom footer is switched on.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The card is a named region only when it has a heading. Both branches
          render a <C>section</C>, and both set <C>aria-labelledby</C> from{" "}
          <C>title ? titleId : undefined</C> (<C>:427</C>): give the empty state a
          title and a reader hears it announced as a region bearing those words;
          leave the title out and the same markup is an unnamed{" "}
          <C>section</C>, which no screen reader announces as a landmark at all. A
          captionless empty state is therefore invisible to navigation by landmark —
          the copy is the semantics, not decoration on top of them.
        </p>
        <p>
          The glyph carries nothing into the accessibility tree, by design and in
          both of its states. <C>CustomIcon</C> treats an icon with no{" "}
          <C>alt</C> as decoration and renders it <C>aria-hidden</C>, and the empty
          state never passes an <C>alt</C> — so the disc, the colour and the missing
          name are pixels only. That last part matters: an <C>icon</C> the registry
          does not know paints a box holding the uppercased first letter (and warns
          once per name), yet it is still <C>aria-hidden</C>, so a reader is told
          nothing is broken. The readout above distinguishes the two, because on
          screen they are a hair apart and to a reader they are both silence.
        </p>
        <p>
          What a reader does hear is the copy and the button label — the strings the
          caller supplied, nothing the component authored. The action is a real{" "}
          <C>button</C>, so it is announced as such with its label as the name.
          <C>actionLoading</C> replaces that announcement with only{" "}
          <C>aria-busy=&quot;true&quot;</C>: the spinner <C>Button</C> paints is an{" "}
          <C>aria-hidden</C> span, so a retry in flight says nothing about being in
          flight, and it also drops out of the tab order — dimming is skipped while
          loading, so the button still looks live to sighted users and is unreachable
          from the keyboard.
        </p>
        <p>
          Nothing in the tree is a live region, so an empty state that fills itself in
          — results arriving, a poll returning rows — announces nothing when it
          disappears or changes. Where that transition matters, it is the app that
          has to announce it; the component is a picture of the absence and stays one.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          The empty state has no keyboard behaviour of its own, and it does not
          interfere with the page&apos;s. It compares no key, registers no listener
          and never calls <C>focus()</C>, so it neither traps nor steals focus, and it
          does not autofocus its action when it appears — a decision worth making
          deliberately, because a search panel that steals focus on every keystroke
          is unusable. The only focusable thing it can render is the button it hands
          to <C>Button</C>.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
        <p>
          The two rows above that read like behaviour are the browser acting on a
          real element; the third is the honest negative. If the plate shows a
          button and <C>Tab</C> skips it, check <C>actionDisabled</C> and{" "}
          <C>actionLoading</C> first — both end up in the native <C>disabled</C>{" "}
          attribute, and the readout says so in words rather than leaving you to
          guess from the styling, which deliberately does not dim while loading.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          This component authors no words. Every string a reader hears inside an
          empty state was passed in by the app: <C>title</C>, <C>subtitle</C> and{" "}
          <C>actionLabel</C> are rendered verbatim, and <C>actions</C> is whatever the
          caller put there. Neither <C>EmptyState.tsx</C> nor the <C>Panel</C> it
          delegates to imports a translation hook of any kind, and the built-in
          catalogue&apos;s own inventory of which components read from it names{" "}
          <C>spinner</C>, <C>table</C>, <C>toast</C> and company — panel is not on
          that list, and an empty state never is. There is nothing here to localize,
          and correspondingly nothing here that can come out in the wrong language.
        </p>
        <p>
          Two consequences, one convenient and one not. Convenient: there is no
          English-literal baked into the card, so a French app can be entirely French
          without overriding anything — the props are the translation surface, and
          they are ReactNodes, so a translated heading can be a node with its own{" "}
          <C>lang</C> attribute. Not: the card never helps. It has no default
          &ldquo;Nothing here yet&rdquo;, no default &ldquo;Retry&rdquo;, and no
          localizable fallback for a missing copy, which is exactly why an{" "}
          <C>icon</C> name with no title produces a silently blank card in every
          locale alike.
        </p>
        <p>
          Two near-misses are worth knowing, because both would be the kit speaking
          rather than you. The first is the one place <C>Button</C> does read the
          catalogue: a single key, <C>kit.button.name</C>, &ldquo;Button&rdquo; in the
          built-in English, and only in icon mode —{" "}
          <C>isIconMode = iconOnly || variant === "icon"</C> (<C>:150</C>), where it
          speaks <C>srOnlyContent || t("kit.button.name")</C> (<C>:322</C>) instead of
          its children. That fallback stays out of reach from a card: the action this
          component mounts always hands <C>Button</C> a string child, and a string
          child is exactly what <C>srOnlyContent</C> (<C>:268</C>) speaks, so even
          choosing <C>actionVariant="icon"</C> on the plate announces your{" "}
          <C>actionLabel</C> rather than the kit&apos;s word for a button. The second
          is the waiting state. The kit does have a translated loading label —{" "}
          <C>kit.spinner.loading</C>, &ldquo;Loading&rdquo; — but it belongs to the{" "}
          <C>Spinner</C> component, and <C>Button</C> does not use <C>Spinner</C>: it
          paints its own <C>aria-hidden</C> spinning span (<C>:250</C>). So{" "}
          <C>actionLoading</C> is untranslatable by construction, in any locale,
          because it is not spoken at all; pass an <C>actionLabel</C> that says the
          thing is in progress, or announce it yourself, if a waiting retry has to
          mean something to a reader.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      {/* `PropsTable` brings its own heading, which names the interface. */}
      <PropsTable title="EmptyStateProps" props={EMPTY_STATE_PROPS} />
      <p className={P}>
        The interface extends the element&apos;s own attributes minus{" "}
        <C>title</C>, <C>color</C> and <C>children</C>, which the component reclaims:{" "}
        <C>title</C> becomes the heading node, <C>color</C> becomes the tone alias,
        and <C>children</C> is not accepted at all — the body is composed from{" "}
        <C>title</C>, <C>subtitle</C> and the action, and the spread order puts{" "}
        <C>...rest</C> last (<C>:428</C>), so an explicit <C>aria-labelledby</C> or{" "}
        <C>role</C> from the caller wins over the component&apos;s own. The exported{" "}
        <C>EMPTY_STATE_VARIANTS</C> is the ten-surface list{" "}
        <C>VariantGallery</C> iterates, and <C>EmptyStateSize</C> is{" "}
        <C>ControlSize</C> — the five-step ladder the density table is keyed by, with{" "}
        <C>TextSize</C> kept as its deprecated alias.
      </p>
    </section>
  </div>
);

export default EmptyStatePage;
