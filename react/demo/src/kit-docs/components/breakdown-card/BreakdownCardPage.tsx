/**
 * The Breakdown Card page.
 *
 * One card, three claims: the shares are computed, the donut is a picture and the
 * rows are the text, and the card's own words are two English literals. Each of
 * them is a table on this page and an assertion in the tests beside it — the
 * playground's Code view prints the source of what is on screen, the API tables
 * list props that exist, and the keyboard table names the two keys the card
 * actually has and the gestures it never gave a key.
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
import BreakdownCardPlayground from "./BreakdownCardPlayground";
import BudgetSplit from "./examples/BudgetSplit";
import budgetSplitCode from "./examples/BudgetSplit.tsx?raw";
import LeadsBySource from "./examples/LeadsBySource";
import leadsBySourceCode from "./examples/LeadsBySource.tsx?raw";
import LoadingShape from "./examples/LoadingShape";
import loadingShapeCode from "./examples/LoadingShape.tsx?raw";
import PlainValues from "./examples/PlainValues";
import plainValuesCode from "./examples/PlainValues.tsx?raw";
import NothingToSplit from "./examples/NothingToSplit";
import nothingToSplitCode from "./examples/NothingToSplit.tsx?raw";
import {
  BREAKDOWN_CARD_PROPS,
  BREAKDOWN_DRAWN_PROPS,
  BREAKDOWN_KEYS,
  BREAKDOWN_KEYLESS,
  BREAKDOWN_LABELS,
  BREAKDOWN_PART_PROPS,
  DONUT_FALLBACK_NAME,
  HARD_CODED_COPY,
  LITERALS_CODE,
  PARTS_SUFFIX,
  PIE_CENTER_LABEL,
  SURFACE_TO_BUTTON,
} from "./breakdownCardFixture";

export default function BreakdownCardPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Breakdown Card"
        description="A whole split into parts: a donut for how much, labelled rows for of what, and a summary strip for so what — one card for the question where did it all go. Shares are computed from the values, so the numbers can never disagree with the picture."
      />

      <BreakdownCardPlayground />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          API
        </h2>
        <PropsTable title="BreakdownCard props" props={BREAKDOWN_CARD_PROPS} />
        <PropsTable title="A part, and a stat" props={BREAKDOWN_PART_PROPS} />
        <PropsTable title="What the card draws" props={BREAKDOWN_DRAWN_PROPS} />
        <div className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
          <p>
            The card is a caller of other components, and it is worth knowing
            which words are whose. <C>title</C>, <C>caption</C>, the parts and the
            stats all arrive from you; the surface — <C>variant</C>, <C>tone</C>,{" "}
            <C>padding</C>, <C>corner</C>, <C>raisedSurface</C> — is what{" "}
            <C>Panel</C> takes, and everything else in the props lands on that
            surface, so a <C>className</C> rides along with <C>w-full</C>. The one
            prop with no default of its own is <C>ctaVariant</C>: left alone it is
            read out of the card's surface, which is why an outlined card offers an{" "}
            <C>{SURFACE_TO_BUTTON["outlined"]}</C> button and a tonal one a{" "}
            <C>{SURFACE_TO_BUTTON["tonal"]}</C>.
          </p>
          <p>
            Each part's <C>tone</C> paints its slice and its legend dot — the
            kit's TrueColors, no raw hex anywhere — and a part without one is{" "}
            <C>blue</C>, decided per part rather than per card. A total of{" "}
            <C>0</C> is a first-class state, not a crash: an empty ring and a dash
            in every share column. The donut itself renders through the kit's own{" "}
            <C>Chart.Pie</C>, so slice hover, theming and animation are the
            chart's; the card only hands it the numbers and the recipe.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Budget Split"
          description="Quarterly cloud spend — donut for the shape, rows for the detail, strip for the totals."
          code={budgetSplitCode}
          filename="BudgetSplit.tsx"
        >
          <BudgetSplit />
        </ExampleCard>
        <ExampleCard
          title="Leads By Source"
          description="Where displayValue earns its keep: values feed the donut, formatted strings feed the rows."
          code={leadsBySourceCode}
          filename="LeadsBySource.tsx"
        >
          <LeadsBySource />
        </ExampleCard>
        <ExampleCard
          title="Loading Shape"
          description="The card mid-request: the heading stays, the body becomes its own placeholder at the height the rows will need."
          code={loadingShapeCode}
          filename="LoadingShape.tsx"
        >
          <LoadingShape />
        </ExampleCard>
        <ExampleCard
          title="Plain Values"
          description="No displayValue, no strip, no button — four counts and the shares the card worked out from them."
          code={plainValuesCode}
          filename="PlainValues.tsx"
        >
          <PlainValues />
        </ExampleCard>
        <ExampleCard
          title="Nothing To Split"
          description="A total of zero is a state, not a crash: no arc, and a dash in every share column."
          code={nothingToSplitCode}
          filename="NothingToSplit.tsx"
        >
          <NothingToSplit />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The card is a <C>{"<section>"}</C> with a heading and no accessible
            name of its own, so the <C>{"<h3>"}</C> is what a reader navigates by.
            Under it sit two tellings of the same numbers, and they are not equal:
            the ring is a single <C>{"<svg>"}</C> with <C>role="img"</C> whose name
            is <C>{DONUT_FALLBACK_NAME}</C> — the chart's own fallback, because the
            card hands it no title child and no <C>ariaLabel</C>. So the picture
            itself says one word: <C>{DONUT_FALLBACK_NAME}</C>. What the ring is a
            picture <em>of</em> reaches a reader twice over instead, as text — the
            centre readout, with its <C>{PIE_CENTER_LABEL}</C>, the total and the
            part count, is an overlay of <C>{"div"}</C>s positioned above the svg
            rather than inside it, and the rows beside the ring spell out every
            part again.
          </p>
          <p>
            Those rows are a real <C>{"<ul>"}</C>: one <C>{"<li>"}</C> per part,
            each carrying the label, the value (or its <C>displayValue</C>) and the
            computed share, with the colour dot marked <C>aria-hidden</C> so the
            list never announces a swatch as a bullet. The summary strip is not a
            list — two <C>{"<div>"}</C>s per stat, an uppercase label over a mono
            value — which means it reads as prose rather than as N cells, and a
            stat's label doubles as its React key.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {BREAKDOWN_LABELS.map((row) => (
              <li key={`${row.node}:${row.said}`}>
                <C>{row.node}</C> says <strong>{row.said}</strong> — {row.when}.
              </li>
            ))}
          </ul>
          <p>
            <C>loading</C> is the honest flaw on this page. The card does not dim
            its content, it removes it: ring, rows, strip and button are all
            replaced by a skeleton whose wrapper is <C>aria-hidden</C>, leaving the
            heading as the only thing left to hear — and because the card never
            forwards its own <C>loading</C> to <C>Panel</C>, the surface goes on
            reporting <C>aria-busy="false"</C> the whole time. A reader is told
            nothing is coming, only that the answer stopped being there. Say it
            yourself where you mount the card, or hold the previous numbers on
            screen until the new ones land.
          </p>
          <p>
            The CTA is a real <C>{"<button>"}</C> — the card's one control — with
            the label you pass and a trailing chevron that comes from the icon
            registry rather than from a word. With no <C>onCta</C> behind it the
            button still renders, so the dead button is your bug to catch, not the
            card's.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The component installs no key handler at all: not one{" "}
            <C>onKeyDown</C>, not one <C>addEventListener</C>. Everything a
            keyboard can do here is the browser's own doing on the single{" "}
            <C>{"<button>"}</C> the card renders — which is worth saying plainly,
            because the picture is the part a reader cannot reach.
          </p>
          <KeyboardSupportTable bindings={BREAKDOWN_KEYS} />
          <p>What the ring offers the pointer, and only the pointer:</p>
          <KeyboardSupportTable bindings={BREAKDOWN_KEYLESS} />
          <p>
            There is no arrow-key walk along the parts and no type-ahead, because
            no slice is focusable: <C>Chart.Hover</C> switches on{" "}
            <C>onPointerMove</C> and <C>onPointerLeave</C> and nothing else, and
            the centre readout changes only under a pointer. That is survivable for
            exactly one reason — every number the ring draws is written out again
            in the rows as text — and if you hide those rows in your own layout,
            the card has stopped being accessible.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Almost every word on this card is yours. <C>title</C>, <C>caption</C>,
            the part labels, the values, the stats and the button's label are all
            passed in, so a translated interface supplies them and the card has no
            opinion. What the card says in its own voice is four strings and an
            icon name, and none of them can be moved: there is no dictionary in the
            file at all, no <C>useI18n</C> and no key — switch the playground's
            provider language and the card will not change, which is the honest
            demonstration rather than a claim about what it{" "}
            &ldquo;supports&rdquo;.
          </p>
          <A11yCode code={LITERALS_CODE} filename="BreakdownCard.tsx" />
          <p>
            Two of them are worth complaining about. <C>{PIE_CENTER_LABEL}</C> is
            uppercase English, and because the readout is an overlay of{" "}
            <C>{"div"}</C>s rather than part of the picture, it is the one string
            this card says out loud to a reader; the part count is built by
            concatenation —{" "}
            <C>
              &#123;items.length&#125;{PARTS_SUFFIX}
            </C>{" "}
            — so one part reads &ldquo;1 parts&rdquo; and a language with more than
            one plural form has nothing to key off. The share column appends{" "}
            <C>%</C> in a template literal rather than through a number formatter,
            so it never follows a locale's spacing or grouping, and the dash a zero
            total prints is an em dash rather than anything locale-aware. The kit's
            own <C>parseMessage</C> is right there and this file never reaches for
            it.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {HARD_CODED_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            Numbers fare a little better, at least: the values a part carries are
            numbers, and the row prints them as they came. Format them in{" "}
            <C>displayValue</C> — that is what the prop is for — and the card will
            show your formatting while the ring keeps measuring the number behind
            it.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
