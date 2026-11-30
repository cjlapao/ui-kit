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
import { WaterfallChartPlayground } from "./WaterfallChartPlayground";
import WaterfallEu from "./examples/WaterfallEu";
import WaterfallCarbon from "./examples/WaterfallCarbon";
import WaterfallEbitda from "./examples/WaterfallEbitda";
import WaterfallArr from "./examples/WaterfallArr";
import euCode from "./examples/WaterfallEu.tsx?raw";
import carbonCode from "./examples/WaterfallCarbon.tsx?raw";
import ebitdaCode from "./examples/WaterfallEbitda.tsx?raw";
import arrCode from "./examples/WaterfallArr.tsx?raw";
import {
  BRIDGE_NAME,
  CALLER_TOTAL,
  DEFAULT_DOWN,
  DEFAULT_TOTAL,
  DEFAULT_UP,
  EMPTY_TEXT,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  STATIC_COLOUR,
  WATERFALL_ENGLISH_ONLY,
  WATERFALL_ENGINE_EXCERPTS,
  WATERFALL_FEATURE_TABLE,
  WATERFALL_KEYBOARD,
  WATERFALL_NEVER_IN_CATALOG,
  WATERFALL_ROOT_EXCERPTS,
  WATERFALL_ROOT_TABLE,
  WATERFALL_SERIES_EXCERPTS,
  WATERFALL_SERIES_TABLE,
  WATERFALL_TRANSLATED_BY_CALLER,
} from "./waterfallFixture";

/**
 * The Waterfall page.
 *
 * The playground is the schema-driven one, so the controls, the stage and the Code view all come
 * from `waterfallPlayground.ts`, and every sentence the stage prints is measured off the document
 * rather than repeated from this file. The four shipped examples below are the kit's own, unchanged,
 * because the point of them is that the same twelve rows can be drawn four different ways.
 */
export const WaterfallChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Waterfall"
      description="Bridge analysis on a running total: each step is told where the bridge stood before it arrived, and only the steps named as totals are allowed to stand on the ground. Vertical or horizontal, signed figures beside the bars, dashed connectors at the level each step handed on, and steps built from layers whose sum is the bar."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <WaterfallChartPlayground />
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          What is announced is one element: a <C>&lt;svg role=&quot;img&quot;&gt;</C> or a{" "}
          <C>&lt;canvas role=&quot;img&quot;&gt;</C> whose name is the title, failing that the{" "}
          <C>ariaLabel</C>, failing that the word <C>Chart</C>. A bridge with a title mounted therefore
          never says its <C>ariaLabel</C> out loud, and the prop is called <C>ariaLabel</C> rather than{" "}
          <C>aria-label</C>, which is the sort of thing that silently buys a chart an unnamed box.
        </p>
        <p>
          Inside that box the bridge writes real <C>&lt;text&gt;</C> elements — one figure per step, in the
          caller&apos;s own words where <C>valueLabelFormat</C> was passed — but they sit inside an element
          the kit has already declared to be a single image, so a reader hears the name of the chart and not
          the numbers on it. The figure&apos;s own text is worth knowing about when it is chosen: the kit&apos;s
          default writes a plus sign in front of anything above zero and gives two decimal places to anything
          that is not a whole number, so <C>448</C> reads <C>+448</C> and <C>-3.4</C> reads{" "}
          <C>-3.40</C> with the sign the caller never wrote.
        </p>
        <p>
          There is one element under the plot that does speak, and it is the legend chip: a real{" "}
          <C>&lt;button&gt;</C> with <C>aria-pressed</C>, labelled with the series <C>name</C>. That is the
          prop a caller usually fills in, which means what a reader is told about a bridge is that it is
          called <C>{BRIDGE_NAME}</C> — not where any step stands, and not what any step moved by.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={WATERFALL_KEYBOARD} />
        <p>
          Nothing about a bridge can be steered from the keyboard. The transparent rectangle{" "}
          <C>Chart.Hover</C> mounts, and the whole pointer story depends on, has no tabindex, so the card
          cannot be raised without a pointer; the bars are <C>&lt;rect&gt;</C> elements with no focus
          handler; and the axis, the connectors and the figures are painted rather than tabbed to. Walking
          every file in the chart tree turns up no key handler at all, which is why the table above has
          three rows and all three of them belong to one button. That button is the chart&apos;s own, and it
          works: the chip is a native <C>&lt;button type=&quot;button&quot;&gt;</C>, so Enter and Space both
          reach the kit&apos;s own toggle, and a bridge left hidden by a keyboard reader is left hidden the
          same way as one hidden by a mouse — opacity zero and no pointer events, with every bar still in the
          document to be counted.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered by the root, not by the series, and it answers in a way worth reading
          twice. A bar is resolved by <C>category</C>: the pointer&apos;s distance is snapped to the nearest
          band centre, too far from every centre means no answer at all, and the item handed back is the{" "}
          <C>index</C>th row whose category matches — so the card&apos;s figure is the step&apos;s own move
          while the bar the reader aimed at is a span between two running totals. The stage measures both and
          prints them side by side, which is the only place on this page where that disagreement is said out
          loud. The dot in the card and the swatch in the legend both carry the series colour the root resolved
          once for the whole bridge, which is why a bridge painted by <C>colors</C> has a chip in a colour no
          bar wears: <C>{DEFAULT_UP}</C>, <C>{DEFAULT_DOWN}</C> and <C>{DEFAULT_TOTAL}</C> belong to
          the painter, and the routing has exactly those three roles, so a step is never coloured after its
          own name.
        </p>
        <p>
          Two more things the stage can be asked to show rather than believe. A second bridge mounted without
          an <C>id</C> is not a second bridge: each instance looks itself up by <C>id</C> and, finding none,
          takes the first waterfall descriptor in the root, so both groups paint the same rows under the same
          series id and the second chip hides nothing when pressed. And a bridge is a cartesian series, so it
          shares its categories and its value scale with a bar in the same box — and, being counted as a bar
          for the domain, it drags the axis to the ground whenever the whole bridge sits above zero.
        </p>
        <p>
          There is one entrance and it is arithmetic rather than a fade: the value scale is fixed first, then
          every bar grows from the edge it stands on toward the other end of its span, its figure riding the
          edge that is still moving while its connector is struck at the level the step will finish at, with
          the group&apos;s opacity multiplied by the
          same progress only when <C>animation.type</C> is <C>fade</C>. That is the whole of what{" "}
          <C>type</C> decides here, and it is why the playground prints the prop the reader asked for and then
          says which of the two it got. <C>duration</C> and <C>easing</C> do reach the growth, the operating
          system&apos;s reduced-motion setting removes it outright, and so does{" "}
          <C>animation=&quot;false&quot;</C> — the last of these being what the stage does before it measures
          anything, because a half-grown bar is not a fact about the bridge.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing in this chart is translated, because nothing in it has words of its own to translate: there
          is no <C>useTranslation</C>, no catalogue and no message id anywhere under the chart directory. What
          a bridge says out loud comes from four places, all of them the caller&apos;s:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {WATERFALL_TRANSLATED_BY_CALLER.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          Three things are English in the kit and stay that way whatever the caller does:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {WATERFALL_ENGLISH_ONLY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          The empty-state words are the sharpest of the three: <C>{EMPTY_TEXT}</C> is written into the root as
          JSX text, not as a catalogue entry with a key and not as a default a caller can pass, so a product
          with a localised empty state elsewhere in it will find that this chart does not join in. The words
          this page puts on its own steps — <C>{WATERFALL_NEVER_IN_CATALOG.join(", ")}</C> — are all absent
          from the English catalogue, and the one loading word the kit does own, <C>{SPINNER_LOADING_KEY}</C>,{" "}
          <C>{SPINNER_LOADING_EN}</C> in English and <C>{SPINNER_LOADING_DE}</C> in German, belongs to the
          spinner rather than to the bridge and appears only on the two overlay loaders.
        </p>
        <p>
          Direction is the other half of the answer, and a bridge does not respond to it: bars are placed by
          arithmetic against a band scale, connectors are struck between those places, and the figures are
          anchored to the bar they belong to, so an ancestor <C>dir=&quot;rtl&quot;</C> leaves the painted
          bridge exactly as it is — the first step still on the left. The HTML turns around, because it is
          HTML: the legend row and the card&apos;s rows are flex and text, so a right-to-left product gets a
          left-to-right bridge with a right-to-left legend under it. The only lever on how much room the words
          get is <C>valueLabels</C>, which decides whether there are figures at all; nothing here measures a
          string before writing it.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={WATERFALL_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters take the same props and the same children, and the one that matters most here is{" "}
        <C>height</C>: the bridge fills the box it is given, so a short box does not compress a bridge, it
        squeezes the running total into fewer pixels and leaves the figures of neighbouring steps standing on
        top of one another. <C>axes</C> is chrome in the precise sense — the stage keeps every bar where the
        scales put it and takes back the margins — and <C>loading</C> is the rare prop whose effect is
        structural: with the default <C>loaderType</C> a skeleton stands where the bridge would be, while a
        spinner or a progress bar lays itself over a bridge that has finished painting, which is the
        difference the stage reports by whether there is anything in the document to describe at all.{" "}
        <C>hoverDim</C> is the prop this page has a control for and no use for on its own: a bridge alone in a
        root is the only series the pointer ever mentions, so it is never the one pushed back. Put a bar in the
        same box and the dimming starts working — and the bridge stops being asked about at all, because the
        root asks a cartesian series first.
      </p>
      <PropsTable title="Chart.Waterfall" props={WATERFALL_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the four things here that are easiest to get wrong, and proves them by measuring
        rather than by repeating. The accumulation: on the ARR rows the three positive drivers lift the bridge
        from <C>+420</C> to <C>+544</C> before churn, credits and reserve pressure pull it back to{" "}
        <C>+448</C>, and the closing total is then painted from the ground to <C>+448</C> rather than from where
        the bridge stood, because a step named as a total is the only kind whose height is its own value. Switch
        the total rule to nothing named and the opening bar floats up from <C>0</C> to <C>+420</C> like any
        other, which is the difference between a bridge and a pile of deltas. The base: each step&apos;s is the previous step&apos;s far edge, in the order the rows
        were handed over, so re-ordering the array re-draws the bridge and nothing in the kit sorts it. The
        domain: it is built from those spans and then widened to the ground, and the fit the stage solves from
        the painted rects — worst edge within a fraction of a pixel across every bar — is what says the kit
        measured the totals rather than the values. And the layers: a step built from layers is worth their
        sum, so <C>valueYField</C> is read for nothing, the figure beside the bar is the sum, and the segments
        are painted square from the step&apos;s own base edge whatever <C>cornerRadius</C> says. One prop here
        is worth a sentence of its own because the interface does not warn about it: a plain string on{" "}
        <C>color</C> — <C>{STATIC_COLOUR}</C> in the playground — never reaches a bar, only the chip and the
        card&apos;s dot, while a function on the same prop is read per datum and wins over the trio,{" "}
        <C>{CALLER_TOTAL}</C> and all.
      </p>
      <PropsTable title="Chart.Legend / Chart.Tooltip / Chart.Hover" props={WATERFALL_FEATURE_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The three elements that draw no geometry of their own decide what a bridge can be asked about. The
        legend has no case for a waterfall, so a bridge gets the line-and-dot glyph a line chart gets, one chip
        per series rather than one per step, and pressing it takes the group to opacity zero without removing a
        single bar from the tree. The card is proved by driving a pointer onto a bar and reading it back: the
        header is the category the pointer snapped to, the default row&apos;s figure is the step&apos;s move,{" "}
        <C>valueLabelFormat</C> never runs through it, and its name slot is the series <C>name</C> — empty when
        none was passed, which is the moment a reader learns the bridge has no name at all. <C>Chart.Hover</C>{" "}
        is the least glamorous and the most load-bearing: without its rectangle the bridge answers nothing, so
        the stage keeps both mounted and says so when either is switched off. <C>tickCount</C> on the axis is
        the one control here that does nothing: a band axis takes its ticks from the categories themselves, so
        a bridge with seven steps gets seven of them whatever the number says.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the series keeps of the caller&apos;s props, what it makes of them, and where the growth is
        measured from:
      </p>
      {WATERFALL_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — one running total in data order, the two ways a step can start, and the
        spans the root is handed to build a domain out of:
      </p>
      {WATERFALL_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles for the pointer, how a bridge is counted when the axis is worked out, and the
        list of series kinds that have a glyph of their own:
      </p>
      {WATERFALL_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Two of those lines are worth naming outright. The step value the card is handed is{" "}
        <C>yAccessor</C>, which the descriptor points at the running steps rather than at the row, so a bar
        drawn from a span and a card quoting a delta are both telling the truth about different things; and the
        corner radius is copied into the descriptor with no default at all, so the zero every unrounded bar
        carries in its <C>rx</C> is the painter&apos;s own rather than the interface&apos;s — and a layered
        step&apos;s segments get no radius at all, which is the difference the stage reads off the document
        rather than assuming.
      </p>
    </section>

    <ExampleCard
      title="EU-27 government revenue and spending"
      description="A classic bridge: the total-revenue marker anchors the spending steps and the closing deficit total sits below the baseline. Colors route by the kind field."
      code={euCode}
      filename="WaterfallEu.tsx"
    >
      <WaterfallEu />
    </ExampleCard>
    <ExampleCard
      title="Global carbon budget 2022"
      description="Horizontal orientation: fossil sources accumulate to the gross total, the sinks float down from it, and a dashed reference line marks the 1.5°C budget."
      code={carbonCode}
      filename="WaterfallCarbon.tsx"
    >
      <WaterfallCarbon />
    </ExampleCard>
    <ExampleCard
      title="FY 2023 EBITDA bridge"
      description="Stacked waterfall: each step carries a core and an incremental layer; the running total accumulates the combined values. Break-even reference line at zero."
      code={ebitdaCode}
      filename="WaterfallEbitda.tsx"
    >
      <WaterfallEbitda />
    </ExampleCard>
    <ExampleCard
      title="ARR bridge by driver"
      description="Floating steps with dashed running-total connectors, Open/Closing ARR totals, and dashed reference lines at the Open and Close levels."
      code={arrCode}
      filename="WaterfallArr.tsx"
    >
      <WaterfallArr />
    </ExampleCard>
  </div>
);

export default WaterfallChartPage;
