/**
 * Color Swatches — the schema-driven playground page.
 *
 * One field list (`colorSwatchesPlayground.ts`) writes the controls, the
 * preview's props and the Code view; the tables below are the component's own
 * surface, read out of `ColorSwatchesProps`, and the keyboard and
 * internationalization topics say what the component does rather than what a
 * component of its kind might. The uncomfortable truths — a strip with no key
 * handler at all, and four strings that never reach the dictionary — are stated
 * rather than glossed, and the two test files hold the page to them.
 */
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  Kbd,
  PropsTable,
} from "../../shared/A11ySections";
import { ExampleCard } from "../../shared/ExampleCard";
import { PageHeader } from "../../shared/PageHeader";
import ColorSwatchesPlayground from "./ColorSwatchesPlayground";
import {
  COLORSWATCHES_DOT_DOM,
  COLORSWATCHES_PASSTHROUGH,
  COLORSWATCHES_PROPS,
  HARD_CODED_COPY,
  SWATCH_CHIP_KEYS,
  SWATCH_LABELS,
  SWATCH_NO_KEYS,
  SWATCH_TAB_KEYS,
} from "./colorSwatchesFixture";
import Condensed from "./examples/Condensed";
import condensedCode from "./examples/Condensed.tsx?raw";
import DesignerSet from "./examples/DesignerSet";
import designerSetCode from "./examples/DesignerSet.tsx?raw";
import ExpandOnHover from "./examples/ExpandOnHover";
import expandOnHoverCode from "./examples/ExpandOnHover.tsx?raw";
import Selectable from "./examples/Selectable";
import selectableCode from "./examples/Selectable.tsx?raw";
import TrueColors from "./examples/TrueColors";
import trueColorsCode from "./examples/TrueColors.tsx?raw";

/** The four literals, as the component writes them. */
const LITERALS_CODE = `// ColorSwatches.tsx — every string the strip speaks, verbatim.
<div role="group" aria-label="Colour swatches" id={regionId}>

  <button aria-expanded={expanded} aria-controls={regionId}
    aria-label={expanded ? "Collapse colours"
              : hiddenCount > 0 ? \`Show \${hiddenCount} more colours\`
              : "Expand colours"}>
    <span aria-hidden="true">+</span>
    {hiddenCount > 0 && hiddenCount}
  </button>
</div>`;

export default function ColorSwatchesPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Color Swatches"
        description="Colours on display: a strip of dots for the theme's tones, condensed into an overlapping stack behind a +N chip when the count (or the container width) outgrows the row, and expanded — height first, dots popping in left to right — into the full palette. Made selectable, the same strip is a tone picker: buttons with a ring on the chosen dot, which is how the playgrounds ask for a tone."
      />

      <ColorSwatchesPlayground />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="True Colors"
          description="Every tone, sized to be seen, names revealed with the expansion."
          code={trueColorsCode}
          filename="TrueColors.tsx"
        >
          <TrueColors />
        </ExampleCard>
        <ExampleCard
          title="Condensed"
          description="Four dots and a +17: the whole palette keeping one line until the chip is clicked."
          code={condensedCode}
          filename="Condensed.tsx"
        >
          <Condensed />
        </ExampleCard>
        <ExampleCard
          title="Expand On Hover"
          description={
            'expandOn="hover" for strips with room around them — opened by the pointer, folded by its leaving, chip still there for keyboard and touch.'
          }
          code={expandOnHoverCode}
          filename="ExpandOnHover.tsx"
        >
          <ExpandOnHover />
        </ExampleCard>
        <ExampleCard
          title="Selectable"
          description={
            "selectable turns the strip into a tone picker: the dots become buttons, the chosen one carries a ring, and onSelect reports the tone — the same swatch language the playgrounds use for tone."
          }
          code={selectableCode}
          filename="Selectable.tsx"
        >
          <Selectable />
        </ExampleCard>
        <ExampleCard
          title="Designer Set"
          description={
            "colors is the palette you want rather than the whole theme: eight ordered tones, a strip wide enough to show all of them, and names to read them by — the one case where the chip appears with nothing hidden."
          }
          code={designerSetCode}
          filename="DesignerSet.tsx"
        >
          <DesignerSet />
        </ExampleCard>
      </section>

      <PropsTable title="ColorSwatches" props={COLORSWATCHES_PROPS} />
      <PropsTable title="The spread" props={COLORSWATCHES_PASSTHROUGH} />
      <PropsTable title="What the dots carry" props={COLORSWATCHES_DOT_DOM} />

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The whole strip is one named region: a <C>div</C> with{" "}
            <C>role=&quot;group&quot;</C>, a <C>useId</C> and an accessible name that is the
            literal <C>&quot;Colour swatches&quot;</C>. It is the only landmark, and it cannot
            be renamed from outside: the props spread onto the outer wrapper div, not onto the
            group inside it, so a <C>aria-label</C> you pass lands on the wrapper and the group
            keeps its own name.
          </p>
          <ul className="flex flex-col gap-2 text-sm">
            {SWATCH_LABELS.map((row) => (
              <li
                key={`${row.node}-${row.said}`}
                className="flex flex-col gap-1 border-l-2 border-neutral-200 pl-3 dark:border-neutral-800"
              >
                <span className="flex flex-wrap items-baseline gap-2">
                  <C>{row.node}</C>
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {row.said}
                  </span>
                </span>
                <span className="text-neutral-500 dark:text-neutral-400">{row.when}</span>
              </li>
            ))}
          </ul>

          <p>
            Every tone is in the DOM whether the strip is folded or not — that is the whole
            point of the design, and it is why a screen reader hears all twenty-one colours
            before anyone has clicked. What changes with the fold is not presence but
            reachability: a hidden dot wrapper is scaled to nothing, its width zeroed and its
            button given <C>tabIndex=&quot;-1&quot;</C>, so a keyboard reader never walks into
            the stack, while the tone&rsquo;s <C>title</C> stays where it was. A display-only
            strip therefore names its dots with a tooltip and nothing else; only{" "}
            <C>selectable</C> puts <C>aria-label</C> and <C>aria-pressed</C> on a button.
          </p>
          <p>
            The hover halo is <C>aria-hidden</C> — a second circle of the same colour has
            nothing to say — and so is the chip&rsquo;s <C>+</C> glyph, which leaves the chip
            named by its <C>aria-label</C> alone: <C>Collapse colours</C> while open,{" "}
            <C>Show &#123;hiddenCount&#125; more colours</C> while folded with dots behind it,
            and <C>Expand colours</C> when a <C>showNames</C> strip has room for everything and
            is still worth opening. The chip carries <C>aria-expanded</C> and{" "}
            <C>aria-controls</C> pointing at the group, which makes it the strip&rsquo;s one
            real control when the dots are spans.
          </p>
          <p>
            <C>showNames</C> adds a text label under each dot, and folded it is at{" "}
            <C>opacity: 0</C> — invisible to eyes, still read aloud, and read again as the
            dot&rsquo;s <C>title</C>. A reader hears each tone twice on a names-and-tooltip
            strip; that duplication is the component&rsquo;s, not yours, and the only way to
            drop it is to stop showing names.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There is no keyboard code in this component to document. <C>ColorSwatches</C>{" "}
            installs no key handler of any kind — no <C>onKeyDown</C>, no{" "}
            <C>onKeyUp</C> — so what a reader can do with the keyboard is exactly what a
            browser does with a button, and nothing more. These are those behaviours.
          </p>
          <KeyboardSupportTable bindings={SWATCH_TAB_KEYS} />
          <p>
            The fold is the interesting part, because the strip hides its own dots from the
            tab order rather than from the page.
          </p>
          <KeyboardSupportTable bindings={SWATCH_CHIP_KEYS} />
          <KeyboardSupportTable bindings={[SWATCH_NO_KEYS]} />
          <p>
            So a keyboard reader reaches a folded palette in two stops — Tab to the chip,
            Enter to open it — and has no way to jump to a tone by name, no arrow keys to walk
            the palette, no <Kbd>Home</Kbd> or <Kbd>End</Kbd>, and no <Kbd>Escape</Kbd> to
            fold what they opened. <C>expandOn=&quot;hover&quot;</C> is not a keyboard route
            either: it listens to <C>onPointerEnter</C> and <C>onPointerLeave</C>, which a
            keyboard focus does not fire. The chip is the only door, which is why it works in
            every configuration — even the ones where a strip has nothing hidden.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The strip is not localized, and it is not localizable from the outside either.
            There is no <C>locale</C> prop, no <C>labels</C> prop, no{" "}
            <C>useI18n</C> call and no catalog key anywhere in the component: it imports
            React, the theme&rsquo;s dot classes and its tone list, and nothing that knows
            languages exist. Wrapping it in an <C>I18nProvider</C> — which the
            playground&rsquo;s language control lets you do — changes not one character on
            screen, and the honest reading of that is a to-do rather than a feature.
          </p>
          <p>
            What a reader in another language gets is four English literals, listed here in
            the order a screen reader meets them, and the component&rsquo;s own{" "}
            <C>+</C>:
          </p>
          <A11yCode code={LITERALS_CODE} filename="the four strings" />
          <p>
            Only one of them is assembled at all: <C>Show &#123;hiddenCount&#125; more
            colours</C> is a template string, so the number sits inside an English sentence
            with no plural rules behind it — one hidden colour is still{" "}
            <C>Show 1 more colours</C>. The kit&rsquo;s ICU plural machinery would have
            handled that in the catalog; because these strings never reach it, nothing does.
          </p>
          <p>
            The tone names under the dots, and the <C>title</C> and <C>aria-label</C> beside
            them, are not copy: they are the members of <C>TRUE_COLORS</C> —{" "}
            <C>red</C>, <C>emerald</C>, <C>fuchsia</C> and the rest — printed as the theme
            spells them. They are the same in every locale because they are identifiers — the
            keys the theme indexes its palette by — and renaming <C>slate</C> to{" "}
            <C>ardoise</C> would rename a token, not translate a word.
          </p>
          <p>
            Everything the strip prints that a reader could ask to have changed:{" "}
            {HARD_CODED_COPY.map((row, index) => (
              <span key={row.text}>
                <C>{row.text}</C> — {row.where}
                {index === HARD_CODED_COPY.length - 1 ? "." : ", "}
              </span>
            ))}
            There is no key to add and no override to pass; the strings are in the component.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
