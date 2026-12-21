/**
 * The Stat Card page.
 *
 * Four claims this page insists on saying out loud, each readable off the
 * rendered stage rather than off a docstring: the card is a `div` that only
 * grows a `role="button"`, a `tabIndex` and an Enter/Space handler once
 * `onClick` or `drilldown` gives it something to do, and `onClick` is dropped
 * entirely the moment `drilldown` arrives; the card never asks the dictionary
 * for a word — its failure copy, its retry label, its bar caption and its
 * pager's arrow names are its own English, while the kit translates those same
 * words for the components that do call; the drilldown is the card wearing the
 * overlay's `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls` on
 * itself, not a second widget; and `spinnerVariant` and `spinnerThickness` are
 * accepted, defaulted and never passed on.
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
import Activatable from "./examples/Activatable";
import activatableCode from "./examples/Activatable.tsx?raw";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import Drilldown from "./examples/Drilldown";
import drilldownCode from "./examples/Drilldown.tsx?raw";
import ErrorState from "./examples/ErrorState";
import errorStateCode from "./examples/ErrorState.tsx?raw";
import Gradient from "./examples/Gradient";
import gradientCode from "./examples/Gradient.tsx?raw";
import Health from "./examples/Health";
import healthCode from "./examples/Health.tsx?raw";
import MetaStrip from "./examples/MetaStrip";
import metaStripCode from "./examples/MetaStrip.tsx?raw";
import Paged from "./examples/Paged";
import pagedCode from "./examples/Paged.tsx?raw";
import Mobile from "./examples/Mobile";
import mobileCode from "./examples/Mobile.tsx?raw";
import MobileStacked from "./examples/MobileStacked";
import mobileStackedCode from "./examples/MobileStacked.tsx?raw";
import Progress from "./examples/Progress";
import progressCode from "./examples/Progress.tsx?raw";
import Selection from "./examples/Selection";
import selectionCode from "./examples/Selection.tsx?raw";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import StatCardPlayground from "./StatCardPlayground";
import Trend from "./examples/Trend";
import trendCode from "./examples/Trend.tsx?raw";
import Typography from "./examples/Typography";
import typographyCode from "./examples/Typography.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import WithIcon from "./examples/WithIcon";
import withIconCode from "./examples/WithIcon.tsx?raw";
import WithProgress from "./examples/WithProgress";
import withProgressCode from "./examples/WithProgress.tsx?raw";
import {
  CARD_COPY,
  CATALOG_EXCERPTS,
  COMPONENT_EXCERPTS,
  DRILLDOWN_EXCERPTS,
  OVERLAY_EXCERPTS,
  PAGER_EXCERPTS,
  PAGER_HOOK_EXCERPTS,
  PROGRESS_EXCERPTS,
  SPINNER_CATALOG_KEY,
  STAT_KEYS,
  STAT_KEYLESS,
  STAT_TABLES,
  TRANSLATED_ELSEWHERE,
} from "./statCardFixture";

const LOCALES = "English, German, Spanish, French and Portuguese";

export default function StatCardPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Stat Card"
        description="A metric in a card — label, big value, optional trend pill, icon, optional progress, and a full-size surface underneath. Every Panel variant, tone and corner works; `gradient` paints the surface itself, and `raisedSurface` forces the first nested-panels depth step — the tinted-card-on-matching-background fix."
      />

      <StatCardPlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>label</C> and <C>value</C> are the two things a card is for, and
          everything else is a question about the surface it sits on. The surface
          is a <C>Panel</C>: <C>variant</C>, <C>tone</C>, <C>padding</C>,{" "}
          <C>decoration</C> and <C>raisedSurface</C> are forwarded to it untouched,
          so the eight treatments and every hue behave exactly as they do on a
          panel. One exception is worth knowing: the card pins{" "}
          <C>corner="rounded-lg"</C> for itself where <C>Panel</C> would have used{" "}
          <C>rounded-md</C>, because a metric wants the softer edge,{" "}
          <C>hoverable</C>, <C>active</C>, <C>activeTone</C>, <C>pulse</C>,{" "}
          <C>pulseTone</C> and <C>hoverColor</C> are the same surface states a panel
          has, so a chosen card answers the pointer in the hue it was chosen in
          unless <C>hoverColor</C> pins it somewhere else.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Three props are honest quirks. <C>onClick</C> is dropped the moment{" "}
          <C>drilldown</C> is set — one click, one action — so navigation goes in{" "}
          <C>onItemClick</C> or the overlay&apos;s footer. <C>progressBar</C> is the
          old bar shape: giving it implies <C>progressType="bar"</C> and outranks{" "}
          <C>progress</C>, <C>progressLabel</C> and <C>progressTone</C>, so the three
          are ignored beside it. And <C>spinnerVariant</C> and{" "}
          <C>spinnerThickness</C> are accepted, defaulted to <C>"segments"</C> and{" "}
          <C>"normal"</C> and then never passed on: the corner ring is built with
          only its size, its colour and its value, so those two knobs change
          nothing about what you see. <C>spinnerTone</C>, by contrast, does reach
          the panel loader that covers the card.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Paging and the drilldown are both about a card standing for a dataset.{" "}
          <C>pages</C> keeps one card and swaps what it says — each page overrides
          only the fields it states, and the index is clamped by the same hook the
          paged panel uses, so a list that shrinks under a mounted card lands on the
          last real page instead of reading <C>undefined</C>. <C>drilldown</C> keeps
          the card as the trigger of an anchored overlay whose rows arrive page by
          page from the app&apos;s <C>fetchItems</C>, and nothing is requested until
          the card is first opened.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard title="Loading and error" description="The three loader treatments, skeleton by default and shaped like the card so the grid keeps its layout — the spinner and progress types cover the card instead, keeping the previous value readable underneath." code={statesCode} filename="States.tsx"><States /></ExampleCard>
        <ExampleCard title="Progress: spinner or bar" description="One feature, two renderings. The bar spans the full width at the bottom; `syncValueToProgress` drives it from the card's own figure so a percentage is written once." code={progressCode} filename="Progress.tsx"><Progress /></ExampleCard>
        <ExampleCard title="Label and value typography" description="Each carries its own tone and type scale, falling back to the card's `size`. They used to share one `valueTone`, so a muted label over a coloured figure — the common case — was impossible." code={typographyCode} filename="Typography.tsx"><Typography /></ExampleCard>
        <ExampleCard title="Selected, pulsing &amp; hovering" description="The state half of the Panel surface, forwarded whole: `active` for the selection rim and wash, `pulse` for the glow that swells inward from the rim, and `activeTone` / `pulseTone` for the hues they wear when those should disagree with the card. The hover wears the hue the card is chosen in, but only while it is — the pointer never contradicts the state, and unchosen cards keep hovering in their own tone. `hoverColor` overrules that, while `hoverable` lets a card nobody clicks answer the pointer anyway. Every Stat tile takes them the same way. A `gradient` card is the exception worth knowing — its own background outranks the wash, so there the selection reads as rim and glow." code={selectionCode} filename="Selection.tsx"><Selection /></ExampleCard>
        <ExampleCard
          title="Basic"
          description="A label, a value, and a trend pill. The trend's direction picks its tone — up is emerald, down is rose, neutral is slate."
          code={basicCode}
          filename="Basic.tsx"
        >
          <Basic />
        </ExampleCard>
        <ExampleCard
          title="With Icon"
          description={'By default the `icon` renders bare before the title — the tone (or an overriding `iconTone`) tints the glyph itself. `iconBackground` paints the toned chip back behind it, and `iconPlacement="right"` pins the icon to the card\'s top-right instead of centring the title on it.'}
          code={withIconCode}
          filename="WithIcon.tsx"
        >
          <WithIcon />
        </ExampleCard>
        <ExampleCard
          title="Gradient"
          description={'`gradient` paints the surface with a dark diagonal `tone` wash (950 → 800 → 700, the PrimeVue showcase look) and switches the copy to white. On translucent variants the stops step down to 60% alpha so the backdrop blur stays visible — the third card is a `liquid-glass` Panel wearing the same wash.'}
          code={gradientCode}
          filename="Gradient.tsx"
        >
          <Gradient />
        </ExampleCard>
        <ExampleCard
          title="With Progress"
          description={'`progress` pins a `ProgressSpinner` to the bottom-right corner, tinted by the card\'s `tone` and sized to it. Bare `progress` is indeterminate; a number is a clamped determinate value. Works on plain cards too — the third card has no `gradient`.'}
          code={withProgressCode}
          filename="WithProgress.tsx"
        >
          <WithProgress />
        </ExampleCard>
        <ExampleCard
          title="Sizes"
          description="The full control scale — `xs` through `xl` — steps the value font, chip, icon and trend pill together. `sm`/`md`/`lg` keep the metrics they always had."
          code={sizesCode}
          filename="Sizes.tsx"
        >
          <Sizes />
        </ExampleCard>
        <ExampleCard
          title="Variants"
          description="Every Panel surface works as the card's base — `elevated`, `outlined`, `glass`, `liquid-glass` — with its tone applied on top. `gradient` and `variant` compose: the variant keeps its shadow, ring and blur while the wash replaces the fill."
          code={variantsCode}
          filename="Variants.tsx"
        >
          <Variants />
        </ExampleCard>
        <ExampleCard
          title="Paging"
          description={'`pages` turns any Stat card into a paged one — prev / next arrows with the page title between them. Each page overrides the card while it shows and falls back to it for anything left out. Add `page` + `onPageChange` to control it, `loopPages` to wrap, `pagerPlacement="bottom"` to pin the strip under the content.'}
          code={pagedCode}
          filename="Paged.tsx"
        >
          <Paged />
        </ExampleCard>
        <ExampleCard
          title="Mobile row"
          description={'`format="mobile"` trades the stack for the one line a phone header has room for — glyph, figure, word. What the thumb has no room for is never mounted: no subtitle, no pill, no strip, no pager arrows — and a `tone` fills the whole item instead of just the chip. `square` and `iconPlacement` have no meaning in a row; `pages` keeps resolving its data.'}
          code={mobileCode}
          filename="Mobile.tsx"
        >
          <Mobile />
        </ExampleCard>
        <ExampleCard
          title="Mobile row, stacked"
          description={'`labelLayout="stacked"` is the row paying one line of height for the whole width: the glyph and the figure keep the first line, the word takes the one below, flush with the glyph, so a long label reads in full instead of ellipsising against whatever the figure left. The row keeps everything else — the tone that fills the item, the page data, the type scale — and the stack, which already puts its title above the figure, ignores it.'}
          code={mobileStackedCode}
          filename="MobileStacked.tsx"
        >
          <MobileStacked />
        </ExampleCard>
        <ExampleCard
          title="Health strip"
          description={'The ECG strip is its own component now: `StatHealthCard` is a `StatCard` with the monitor as its body, so every card prop still applies. `state` follows `healthy`, `warning`, `unhealthy`; `bpm` sets the tempo.'}
          code={healthCode}
          filename="Health.tsx"
        >
          <Health />
        </ExampleCard>
        <ExampleCard
          title="Trend"
          description="The pill is one object with three jobs: `direction` decides the tone and the arrow together — up emerald, down rose, neutral slate with an equals sign — so the colour can't disagree with the claim. `value` is the app's string, `label` the caption that says what it is being compared to."
          code={trendCode}
          filename="Trend.tsx"
        >
          <Trend />
        </ExampleCard>
        <ExampleCard
          title="Activatable"
          description="The card is a plain div until something gives it a job: `onClick` or `drilldown` adds the button role, the tab stop and the Enter/Space handler, and a drilldown takes the click for itself. Tab through it — only two of the three cards are reachable."
          code={activatableCode}
          filename="Activatable.tsx"
        >
          <Activatable />
        </ExampleCard>
        <ExampleCard
          title="The list behind the number"
          description={'`drilldown` gives the card an anchored overlay whose rows arrive page by page from the app\'s `fetchItems`: page state, the lazy first load, the skeleton, load-more and retry are the kit\'s. Rows become real buttons only when `onItemClick` is given — the second card has none, so its rows cannot be pressed.'}
          code={drilldownCode}
          filename="Drilldown.tsx"
        >
          <Drilldown />
        </ExampleCard>
        <ExampleCard
          title="Meta and footer"
          description={'`meta` is a wrapping row of short items, each a string plus an optional glyph; `footer` is free-form content below it, so a link or a legend needs no prop of its own. Both sit under a hairline, both can be overridden per page, and both are dropped while an error is showing. `square` keeps a wide column from stretching the card into a banner.'}
          code={metaStripCode}
          filename="MetaStrip.tsx"
        >
          <MetaStrip />
        </ExampleCard>
        <ExampleCard
          title="Error"
          description={'`error.message` is shown verbatim, and leaving it out falls back to the card\'s own line — one of the few sentences here the kit wrote rather than the app. `retryLabel` renames the link; the failure takes the card over, dropping the figure, the subtitle, the progress and the strip beneath it.'}
          code={errorStateCode}
          filename="ErrorState.tsx"
        >
          <ErrorState />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The card is one <C>div</C> and stays one <C>div</C>: it is given{" "}
            <C>role="button"</C>, <C>tabIndex=&#123;0&#125;</C> and a cursor only
            when <C>onClick</C> or <C>drilldown</C> gives it something to do, so an
            ordinary metric is not announced as a control a reader cannot use.
            There is no heading, no region and no list around the figure — a grid of
            twelve cards is twelve unnamed groups, and the title and the number are
            read as the two lines of text they are.
          </p>
          <p>
            The two things that do speak are small. The pager&apos;s{" "}
            <C>2 / 5</C> is a <C>role="status"</C> live region, so paging announces
            the new position rather than leaving a reader wondering whether the
            arrows did anything; its two arrows carry the accessible names{" "}
            <C>{`"${CARD_COPY.previousPage}"`}</C> and{" "}
            <C>{`"${CARD_COPY.nextPage}"`}</C>. The progress is a real{" "}
            <C>role="progressbar"</C> whose name is the bar&apos;s caption — or, for
            the corner ring, the single word <C>{`"${CARD_COPY.progressLabel}"`}</C>{" "}
            the card passes down. The skeleton, and every decoration behind the
            surface, is <C>aria-hidden</C>.
          </p>
          <p>
            A drilldown changes what the card <em>is</em>: the overlay writes{" "}
            <C>aria-haspopup="dialog"</C>, <C>aria-expanded</C> and{" "}
            <C>aria-controls</C> onto the card itself, and the rows live in a{" "}
            <C>role="dialog"</C> that is not modal. A row is a real{" "}
            <C>button</C> only when the app gives <C>onItemClick</C>; without it the
            same row is a <C>div</C> that cannot be reached or pressed.
          </p>
          <A11yCode code={COMPONENT_EXCERPTS.join("\n")} filename="StatCard.tsx" />
          <A11yCode code={PROGRESS_EXCERPTS.join("\n")} filename="Progress.tsx and ProgressSpinner.tsx" />
          <A11yCode code={OVERLAY_EXCERPTS.join("\n")} filename="Popover.tsx" />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            One handler, attached only when the card is activatable, and it is a
            comparison against two keys. Everything else is the browser doing its
            job on elements the kit left in the document as buttons and links.
          </p>
          <KeyboardSupportTable bindings={[...STAT_KEYS]} />
          <p>
            The keys the card deliberately leaves alone matter as much. Nothing
            pages a paged card from the keyboard — the arrows are buttons, and the
            counter exists precisely because pressing one changes content a reader
            cannot see move. Escape belongs to the overlay, not to the card.
          </p>
          <KeyboardSupportTable bindings={[...STAT_KEYLESS]} />
          <A11yCode code={PAGER_EXCERPTS.join("\n")} filename="StatPager.tsx" />
          <A11yCode code={PAGER_HOOK_EXCERPTS.join("\n")} filename="usePager.ts" />
          <A11yCode code={DRILLDOWN_EXCERPTS.join("\n")} filename="StatTileDrilldownPanel.tsx" />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            This component never asks the dictionary for anything. Its sentences are
            either the app&apos;s own — <C>label</C>, <C>value</C>,{" "}
            <C>subtitle</C>, <C>footer</C>, the page titles — or prop defaults the
            card was written with: <C>{`"${CARD_COPY.errorMessage}"`}</C>,{" "}
            <C>{`"${CARD_COPY.retryLabel}"`}</C> for the retry,{" "}
            <C>{`"${CARD_COPY.progressLabel}"`}</C> for the bar and the ring,{" "}
            <C>{`"${CARD_COPY.drilldownError}"`}</C> and{" "}
            <C>{`"${CARD_COPY.drilldownRetry}"`}</C> inside the list. There is no{" "}
            <C>kit.statcard</C> namespace to translate, and no <C>labels</C> escape
            hatch to hand an app the words instead — the only door is the prop. The
            one word that stood to arrive translated does not: the corner ring is a
            <C>ProgressSpinner</C>, which names itself from <C>{SPINNER_CATALOG_KEY}</C>{" "}
            when nothing gives it an <C>aria-label</C>, and the card gives it one —{" "}
            <C>{`"${CARD_COPY.progressLabel}"`}</C>, a literal — so the ring answers to
            English whatever language the page around it speaks.
          </p>
          <p>
            The words themselves are not untranslateable, which is the part worth
            reading: the kit already ships them for other components,{" "}
            {TRANSLATED_ELSEWHERE.map((row, index) => (
              <span key={row.text}>
                {index > 0 && ", "}
                <C>{`"${row.text}"`}</C> under <C>{row.owner}</C>
              </span>
            ))}
            , all five of {LOCALES}. So a localised page can pass{" "}
            <C>progressLabel</C>, <C>error.retryLabel</C> and its own page titles and
            be complete — while the pager&apos;s arrows and the list&apos;s retry
            stay in English, because those two are hardcoded a component over.
          </p>
          <p>
            Direction is the other half. Nothing here is written with a physical
            direction in mind — the pager arrows are glyphs, the trend pill and the
            meta strip sit in a flex row, and the bar pins to the bottom edge — so a
            right-to-left page needs no variant of this card. The figure itself is
            the app&apos;s string: the card never reformats a number, which is why{" "}
            <C>value</C> is a <C>ReactNode</C> and not a <C>number</C>.
          </p>
          <A11yCode code={CATALOG_EXCERPTS.join("\n")} filename="common/i18n/builtIn/en.ts" />
        </A11yTopic>
      </A11ySection>

      {STAT_TABLES.map((props, index) => (
        <PropsTable
          key={props[0]?.name ?? index}
          title={
            [
              "StatCard props",
              "The trend pill",
              "A meta item",
              "One page of a paged card",
              "The failure the card reports",
              "The list behind the card",
            ][index]
          }
          props={props}
        />
      ))}
    </div>
  );
}
