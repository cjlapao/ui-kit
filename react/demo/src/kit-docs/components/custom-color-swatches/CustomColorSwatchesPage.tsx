/**
 * The Custom Color Swatches docs page.
 *
 * The playground carries the reader into the row — the mono CustomColorSwatches
 * caption over a picker that reports what it holds — and everything under it is
 * read off the component: three tables for its surface, five worked examples, and
 * an accessibility section whose keyboard table contains only the keys the file
 * actually installs.
 */
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import CustomColorSwatchesPlayground from "./CustomColorSwatchesPlayground";
import {
  CUSTOM_COLOR_SWATCHES_PASSTHROUGH,
  CUSTOM_COLOR_SWATCHES_PROPS,
  CUSTOM_COLOR_SWATCHES_SWATCH_DOM,
  CUSTOM_SWATCH_KEYS,
  CUSTOM_SWATCH_LABELS,
  CUSTOM_SWATCH_POINTER_KEYS,
  FALLBACK_CUSTOM_HEX,
  HARD_CODED_COPY,
  LITERALS_CODE,
  SEED_HEX,
  STORAGE_PREFIX,
} from "./customColorSwatchesFixture";
import Single from "./examples/Single";
import singleCode from "./examples/Single.tsx?raw";
import Dual from "./examples/Dual";
import dualCode from "./examples/Dual.tsx?raw";
import Preselected from "./examples/Preselected";
import preselectedCode from "./examples/Preselected.tsx?raw";
import Disabled from "./examples/Disabled";
import disabledCode from "./examples/Disabled.tsx?raw";
import SavedLoaded from "./examples/SavedLoaded";
import savedLoadedCode from "./examples/SavedLoaded.tsx?raw";

export default function CustomColorSwatchesPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Custom Color Swatches"
        description="A palette you can leave: the tone dots double as a door to your own colour. Single mode picks one — a tone, or whatever the OS picker returns, which joins the strip as its own swatch. Dual mode paints each choice as a filled pill and labels it with its hex, in an ink the kit computes to stay readable; click the chosen pill and the hex popover hands you the pen — pick the text colour by tone, or by colour, or hand it back to Auto."
      />
      <CustomColorSwatchesPlayground />

      <PropsTable title="CustomColorSwatches" props={CUSTOM_COLOR_SWATCHES_PROPS} />
      <PropsTable
        title="Spread onto the wrapper"
        props={CUSTOM_COLOR_SWATCHES_PASSTHROUGH}
      />
      <PropsTable title="What a swatch is" props={CUSTOM_COLOR_SWATCHES_SWATCH_DOM} />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Single"
          description="One colour, tone or custom: the rainbow + opens the native picker and its answer joins the row, painted with itself."
          code={singleCode}
          filename="Single.tsx"
        >
          <Single />
        </ExampleCard>
        <ExampleCard
          title="Dual"
          description="Filled pills carrying their own hex — the ink is auto-computed until you click the chosen pill and override it from the popover."
          code={dualCode}
          filename="Dual.tsx"
        >
          <Dual />
        </ExampleCard>
        <ExampleCard
          title="Preselected"
          description="A custom border arriving pre-chosen, its text overridden to a palette tone — the dotted underline marks an ink the kit did not pick."
          code={preselectedCode}
          filename="Preselected.tsx"
        >
          <Preselected />
        </ExampleCard>
        <ExampleCard
          title="Disabled"
          description="Inert but still legible: both modes read their value, nothing clicks, the group is aria-disabled."
          code={disabledCode}
          filename="Disabled.tsx"
        >
          <Disabled />
        </ExampleCard>
        <ExampleCard
          title="Saved & loaded"
          description="Custom colours stay: commit one and it pins as its own pill — click to select, click again to re-edit, × (or right-click) to forget. storageKey persists them; extraColors loads brand swatches the consumer owns, deduped against the palette and never persisted."
          code={savedLoadedCode}
          filename="SavedLoaded.tsx"
        >
          <SavedLoaded />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            One landmark, named by what a pick means: <C>role="group"</C> reads{" "}
            <C>Colour swatches</C> in single mode and <C>Border colour</C> in
            dual, and it is the only group in the row — the text-colour popover
            is a portal to the document, with its own group named{" "}
            <C>Text colour</C> and a visible heading saying the same words.
            Every swatch is a button whose accessible name is its tone, or the
            hex it paints for a custom one, and the chosen one alone carries{" "}
            <C>aria-pressed="true"</C>: a row nobody has picked from has no
            pressed button at all.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {CUSTOM_SWATCH_LABELS.map((row) => (
              <li key={`${row.node}:${row.said}`}>
                <C>{row.node}</C> says <strong>{row.said}</strong> — {row.when}.
              </li>
            ))}
          </ul>
          <p>
            Condensing is honest, not merely visual: the swatches folded behind
            the chip sit in wrappers the component marks{" "}
            <C>aria-hidden</C> and <C>inert</C> at once, so a condensed row
            shrinks in the aural document as well as on screen, and the chip
            that controls them is{" "}
            <C>aria-expanded</C> with <C>aria-controls</C> pointing at the row's
            own id. A chosen colour never disappears into the fold either — it
            trades places into the last visible slot, because a picker that
            hides your answer is a bug.
          </p>
          <p>
            The doors to a custom colour are real <C>{"input[type=color]"}</C>{" "}
            elements folded behind each swatch, so they arrive with a name of
            their own — <C>Custom colour</C>, <C>Custom border colour</C>,{" "}
            <C>
              Edit saved colour #rrggbb
            </C>
            , <C>Custom text colour</C> — while the decorative rainbow, the{" "}
            <C>+</C> glyph and a pill's hex are all <C>aria-hidden</C>, so a
            reader hears <C>red</C> rather than <C>red #ef4444 plus</C>. A saved
            pill's <C>×</C> is the one control that exists before it is
            reachable: it carries its name while <C>aria-hidden</C> and{" "}
            <C>tabIndex="-1"</C>, until hovering, focusing or choosing the pill
            opens it.
          </p>
          <p>
            <C>disabled</C> puts <C>aria-disabled</C> on the group and leaves
            every swatch named and in place; the pick is still readable, and the
            row still reports its value — nothing is dimmed out of the document.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The component installs exactly one key handler: a document-level{" "}
            <C>keydown</C> that acts on <C>Escape</C> alone, closing the
            text-colour popover and returning focus to the pill that opened it.
            Everything else a keyboard can do here is the browser's own doing on
            a row of <C>{"button"}</C> and <C>{"input"}</C> elements — which is
            worth saying plainly, because it means the palette has no arrow-key
            walk and no type-ahead, and a reader reaches a colour the palette
            does not carry only through the native picker.
          </p>
          <KeyboardSupportTable bindings={CUSTOM_SWATCH_KEYS} />
          <p>
            The row's other affordances are pointer routes, and none of them has
            a key equivalent:
          </p>
          <KeyboardSupportTable bindings={CUSTOM_SWATCH_POINTER_KEYS} />
          <p>
            Two of those routes are the only ways to forget a saved colour —{" "}
            <C>×</C>, a right-click or a 500 ms long-press, the last two of
            which are pointer gestures with no key counterpart. A keyboard user
            deletes a saved pill through the <C>×</C> button once the pill is
            open, which Tab can reach as soon as focus is on the pill.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The row speaks English and has no way to speak anything else. There
            is no dictionary in the file at all: its only import from the i18n
            folder is <C>isDev</C>, a development-warning helper, and it never
            calls <C>useI18n</C> or resolves a key. Wrapping it in an{" "}
            <C>I18nProvider</C> set to another locale changes nothing on screen —
            switch the playground's provider language and watch the labels stay
            put; that is the honest demonstration, rather than a claim about
            what the component &ldquo;supports&rdquo;.
          </p>
          <A11yCode code={LITERALS_CODE} filename="CustomColorSwatches.tsx" />
          <p>
            Because the labels are built by string concatenation, the number in{" "}
            <C>
              Show &#123;hiddenCount&#125; more colours
            </C>{" "}
            sits inside an English sentence with no plural rules attached to it:
            one swatch behind the chip reads &ldquo;Show 1 more colours&rdquo;,
            and a language with more than one plural form has nothing to key
            off. Tone names are theme identifiers rather than prose, so a
            German interface still says <C>red</C> and <C>amber</C>. Everything
            the row says, in full:
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {HARD_CODED_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            The row's two complaints about bad input are English too, though they
            only reach a developer: a value the mode cannot draw and a{" "}
            <C>defaultCustomHex</C> that is not a hex each warn once in
            development and fall back — the first to rendering unselected, the
            second to <C>{FALLBACK_CUSTOM_HEX}</C>, the same seed{" "}
            <C>{SEED_HEX}</C> the picker opens with when nothing custom exists
            yet. Persistence is language-free, at least: saved colours go into{" "}
            <C>{STORAGE_PREFIX}</C> as hexes, never as names.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
