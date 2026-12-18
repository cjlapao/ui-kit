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
import { ScatterChartPlayground } from "./ScatterChartPlayground";
import ScatterRiskPortfolio from "./examples/ScatterRiskPortfolio";
import ScatterMoore from "./examples/ScatterMoore";
import ScatterRoi from "./examples/ScatterRoi";
import ScatterTech from "./examples/ScatterTech";
import scatterRiskCode from "./examples/ScatterRiskPortfolio.tsx?raw";
import scatterMooreCode from "./examples/ScatterMoore.tsx?raw";
import scatterRoiCode from "./examples/ScatterRoi.tsx?raw";
import scatterTechCode from "./examples/ScatterTech.tsx?raw";
import {
  CLUSTER_NAME,
  EMPTY_TEXT,
  PALETTE_FIRST,
  SCATTER_ENGLISH_ONLY,
  SCATTER_ENGINE_EXCERPTS,
  SCATTER_FEATURE_TABLE,
  SCATTER_KEYBOARD,
  SCATTER_NEVER_IN_CATALOG,
  SCATTER_ROOT_TABLE,
  SCATTER_SERIES_EXCERPTS,
  SCATTER_SERIES_TABLE,
  SCATTER_ROOT_EXCERPTS,
  SCATTER_TRANSLATED_BY_CALLER,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TOKEN_COLOUR,
  TOKEN_COLOUR_HEX,
  UNKNOWN_COLOUR,
} from "./scatterFixture";

/**
 * The Scatter & Bubble page.
 *
 * The playground is the schema-driven one, so the controls, the stage and the Code view all come from
 * `scatterPlayground.ts`, and every sentence the stage prints is measured off the painted document
 * rather than repeated from this file. The four shipped examples below are the kit's own, unchanged,
 * because the point of them is that the same kind of cluster can be drawn four different ways.
 */
export const ScatterChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Scatter & Bubble"
      description="One marker per datum on shared x and y scales, where a size column turns dots into bubbles. The radius is drawn between two bounds the caller sets and is linear in the square root of where a value sits between the smallest and the largest size of its own series, so a page that says the painted area is proportional to the value is making a claim the painter does not make. Six marker shapes, a hovered marker that grows and brightens, axes that read themselves as numbers, powers of ten, dates or words, and rules drawn between two data points."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <ScatterChartPlayground />
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          What is announced is one element: a <C>&lt;svg role=&quot;img&quot;&gt;</C> or a{" "}
          <C>&lt;canvas role=&quot;img&quot;&gt;</C> whose name is the title, failing that the{" "}
          <C>ariaLabel</C>, failing that the word <C>Chart</C>. A cluster with a title mounted therefore
          never says its <C>ariaLabel</C> out loud, and the prop is called <C>ariaLabel</C> rather than{" "}
          <C>aria-label</C>, which is the sort of thing that silently buys a chart an unnamed box.
        </p>
        <p>
          Inside that box the clusters write no text of their own — a marker is one <C>&lt;path&gt;</C>{" "}
          whose shape was worked out from a centre and a radius, and the only numbers a reader can reach
          are the axis labels and the legend chips. The count is not announced either: a row whose y is not
          a finite number, or whose x cannot be placed, is dropped before the point is pushed, so a cluster
          of six rows can paint five markers and the box still says nothing about the one it lost. The
          stage counts them and prints the difference.
        </p>
        <p>
          There is one element under the plot that does speak, and it is the legend chip: a real{" "}
          <C>&lt;button&gt;</C> with <C>aria-pressed</C>, labelled with the series <C>name</C>. A cluster
          with no name is announced under the automatic series id rather than under <C>{CLUSTER_NAME}</C>,
          and its card row has an empty name slot;
          a cluster whose bubbles carry a size column gets the same single chip as a cluster of flat dots,
          because the legend has one entry per series and does not know a size channel exists.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={SCATTER_KEYBOARD} />
        <p>
          Nothing about a cluster can be steered from the keyboard. The transparent rectangle{" "}
          <C>Chart.Hover</C> mounts, and the whole pointer story depends on, has no tabindex, so the card
          cannot be raised without a pointer; the markers are <C>&lt;path&gt;</C> elements with no focus
          handler; and the axes, the rules and the labels are painted rather than tabbed to. Walking every
          file in the chart tree turns up no key handler at all, which is why the table above has three rows
          and all three of them belong to one button. That button is the chart&apos;s own, and it works: the
          chip is a native <C>&lt;button type=&quot;button&quot;&gt;</C>, so Enter and Space both reach the
          kit&apos;s own toggle, and a cluster left hidden by a keyboard reader is hidden the same way as one
          hidden by a mouse — opacity zero and no pointer events, with every marker still in the document to
          be counted.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered by the root, not by the series, and it answers in a way worth reading
          twice. A bubble is resolved by distance: the engine measures from the pointer to each{" "}
          <C>centre</C>, keeps everything within the marker&apos;s own radius plus <C>pointHitRadius</C>,
          and hands back whichever of those is <C>nearest the centre</C> — so a small bubble buried inside a
          big one is the one that answers, and the reach of a marker grows with its size, which is the
          opposite of what a reader who aimed at an edge expects. The index handed back is the{" "}
          <C>plotted</C> index, not the row index: dropped rows are not counted, so the row the card quotes
          is found by walking the data again and skipping the same rows the geometry skipped. And the hit
          test runs on the settled geometry, so a bubble still in mid-entrance, painted at a fraction of its
          final radius, answers the pointer as though it had finished growing.
        </p>
        <p>
          Two more things the stage can be asked to show rather than believe. A scatter is only asked about
          at all when <C>every</C> visible cartesian series in the root is a scatter, so a{" "}
          <C>Chart.Bar</C> beside the clusters ends the conversation: the pointer answers nothing, the card
          cannot be raised, and <C>hoverDim</C> is left with nothing to dim — while the bar, counted as a
          bar, also drags the shared vertical domain down to the ground, moving every bubble that is still
          painted. Give that bar its own column of words and the shared horizontal domain stops being a
          single numeric scale at all, which the stage reports as the count of markers it found, not as a
          theory.
        </p>
        <p>
          There is one entrance and it is arithmetic rather than a fade: the positions are settled first and
          the <C>radius</C> is what grows, so a bubble is where it will finish from the first frame onward.{" "}
          <C>animation.type</C> decides only whether the group&apos;s opacity is multiplied by the same
          progress as well, and is read on the root alone — a clock declared on the series is kept in the
          descriptor and never read. <C>duration</C> and <C>easing</C> do reach the growth, the operating
          system&apos;s reduced-motion setting removes it outright, and so does switching the entrance off,
          which is what the stage does before it measures anything, because a half-grown bubble is not a
          fact about the data.
        </p>
      </A11yTopic>

      <A11yTopic title="Colour and contrast">
        <p>
          A cluster&apos;s colour is resolved once, by the root, and everything that carries it — the
          marker&apos;s fill, the chip&apos;s swatch, the card&apos;s dot — reads that one answer. A palette
          token such as <C>{TOKEN_COLOUR}</C> becomes <C>{TOKEN_COLOUR_HEX}</C>; a CSS colour passes
          through; a name the kit does not know and a colour that is not a colour at all both fall back to
          the palette slot for the series position, so <C>{UNKNOWN_COLOUR}</C> paints <C>{PALETTE_FIRST}</C>{" "}
          and looks like a decision that was made rather than one that was discarded. The stage compares the
          painted fill with what was asked for and says when they differ.
        </p>
        <p>
          Three props decide what a marker is painted with and none of them is obvious from the interface.{" "}
          <C>opacity</C> and <C>fillOpacity</C> are multiplied together into the fill of every marker the
          pointer is not on, and the marker the pointer <C>is</C> on is given neither: its fill opacity is
          written as 1 whatever both say, so a caller who dims a whole cluster to a quarter and expects the
          hovered one to stay faint will find it arriving at full strength. <C>borderWidth</C> decides
          whether a stroke is written at all, which means <C>borderColor</C> alone paints nothing, and{" "}
          <C>hoverBorderWidth</C> likewise gates the hovered border — so the hovered marker, with the kit&apos;s
          defaults, changes only its radius and its CSS brightness filter. That filter is an SVG-only answer:
          the canvas painter reads <C>hoverBrightness</C> and never applies it.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing in this chart is translated, because nothing in it has words of its own to translate:
          there is no <C>useTranslation</C>, no catalogue and no message id anywhere under the chart
          directory. What a cluster says out loud comes from four places, all of them the caller&apos;s:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {SCATTER_TRANSLATED_BY_CALLER.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          Four things are English in the kit and stay that way whatever the caller does:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {SCATTER_ENGLISH_ONLY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          The empty-state words are the sharpest of them: <C>{EMPTY_TEXT}</C> is written into the root as JSX
          text, not as a catalogue entry with a key and not as a default a caller can pass, so a product with
          a localised empty state elsewhere in it will find that this chart does not join in. The words this
          page puts on its own clusters — <C>{SCATTER_NEVER_IN_CATALOG.join(", ")}</C> — are all absent from
          the English catalogue, and the one loading word the kit does own, <C>{SPINNER_LOADING_KEY}</C>,{" "}
          <C>{SPINNER_LOADING_EN}</C> in English and <C>{SPINNER_LOADING_DE}</C> in German, belongs to the
          spinner rather than to the clusters and appears only on the two overlay loaders. The date names a
          time axis writes are the other half of the answer: the kit writes the weekday and the month itself,
          in English, into both the tick and the card&apos;s header, and only <C>format</C> and{" "}
          <C>headerFormat</C> can put them right.
        </p>
        <p>
          Direction is the remaining half, and a cluster does not respond to it: markers are placed by
          arithmetic against the scales, the rules are struck between those places, and the axes are drawn
          from a range the root computed left-to-right, so an ancestor <C>dir=&quot;rtl&quot;</C> leaves the
          painted plot exactly as it is — the first category still on the left. The HTML turns around,
          because it is HTML: the legend row and the card&apos;s rows are flex and text, so a right-to-left
          product gets a left-to-right plot with a right-to-left legend under it.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the root is handed, what it settles for the box, and the two defaults the interface leaves
        unstated:
      </p>
      <PropsTable title="Chart.Svg / Chart.Canvas" props={SCATTER_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the four things here that are easiest to get wrong, and proves them by measuring
        rather than by repeating. The ramp: with the two bounds at <C>6</C> and <C>30</C> the painted radii
        of a cluster run between exactly those two numbers, and the ratio between the smallest and largest
        painted <C>area</C> is the square of their ratio whatever the values say — a cluster whose sizes
        differ by six to one and a cluster whose sizes differ by two to one come out with the same areas,
        which is the claim the page header used to make and the stage now measures. The dead rows: a
        cluster of six can paint five, with no placeholder, no gap and no word, and the count the stage
        prints is what is left rather than what was handed over. The shape: the painter answers to six names
        and to a seventh by painting a circle, so <C>markerShape</C> set to the string <C>none</C> is not
        an invisible marker but a round one. The one shape with nothing to fill is the cross: its path is two
        straight lines, and the painter fills that path with the series colour like every other shape, which
        lands on no area at all because a straight line encloses none — so it is invisible until{" "}
        <C>borderWidth</C> is raised above zero, which is the only way it is ever given a stroke and can be
        seen, and it answers the pointer either way. And the size column that is not there: a name the rows
        do not hold is read as no size channel at all, so every marker paints at the floor of the range
        rather than at an error boundary.
      </p>
      <PropsTable title="Chart.Scatter" props={SCATTER_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the rest. A column of words on the horizontal side turns the axis into a band
        scale, where every row lands on the centre of its own column, the numbers behind it are gone and{" "}
        <C>tickCount</C> has nothing to say — while the vertical side, which has no band answer, leaves the
        series with no scale to be painted by and the clusters disappear out of the document. A log axis
        keeps equal ratios at equal distances and drops what is not positive before it starts. The card,
        proved by driving a pointer onto a bubble and reading it back, names the series and quotes the y
        column through the kit&apos;s own shorthand: the size the bubble was drawn from is nowhere in it
        unless <C>rows</C> puts it there, and its figure&apos;s <C>k</C> is lower-case at ten thousand where
        a caller writing their own unit would have used a capital one. <C>Chart.Hover</C> is the least
        glamorous and the most load-bearing: without its rectangle the clusters answer nothing, so the stage
        keeps both mounted and says so when either is switched off.
      </p>
      <PropsTable title="Chart.XAxis / Chart.YAxis / Chart.ReferenceLine / Chart.Tooltip" props={SCATTER_FEATURE_TABLE} />
    </section>

    <section className="flex flex-col gap-4">
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the series keeps of the caller&apos;s props, what the painter writes per marker, and the shape
        that has no area to fill:
      </p>
      {SCATTER_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — the ramp, the rows it throws away, what the hit test compares, and
        what the entrance interpolates:
      </p>
      {SCATTER_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles for the box, who is allowed to answer for a scatter, and the shorthand the
        card quotes through:
      </p>
      {SCATTER_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.from} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Two of those lines are worth naming outright. The radius the hovered marker is given comes from{" "}
        <C>hoverSize</C> when it is set and from the multiplier otherwise, so the documented{" "}
        <C>hoverRadiusMultiplier</C> is quietly overridden rather than combined; and the entry the hit test
        is run against is looked up by the descriptor&apos;s id with the hidden series skipped afterward, so a
        cluster whose group has been taken to opacity zero by a chip still has its settled geometry in the
        list the loop walks, and the skip is what keeps it from answering. Both are lines the stage reads
        back off the document instead of assuming.
      </p>
    </section>

    <ExampleCard
      title="Revenue risk portfolio"
      description="Adoption depth vs renewal pressure: bubble area carries ARR, shaded bands and dashed rules segment the playbooks, and annotation callouts name the two lanes worth acting on."
      code={scatterRiskCode}
      filename="ScatterRiskPortfolio.tsx"
    >
      <ScatterRiskPortfolio />
    </ExampleCard>
    <ExampleCard
      title="Moore's Law — transistor count, 1971–2024"
      description="A log y-axis flattens the 2×-per-2-years trend into a straight line. The dashed diagonal is a two-point reference line, and the callouts mark the 1M / 1B barrier chips and the latest silicon."
      code={scatterMooreCode}
      filename="ScatterMoore.tsx"
    >
      <ScatterMoore />
    </ExampleCard>
    <ExampleCard
      title="Blockbuster ROI — budget vs gross"
      description="Log-log axes collapse constant-ROI films into straight parallels, so the 5× and 10× reference lines read as a grid of performance. Bubble size is the franchise footprint."
      code={scatterRoiCode}
      filename="ScatterRoi.tsx"
    >
      <ScatterRoi />
    </ExampleCard>
    <ExampleCard
      title="US tech profitability by sub-industry"
      description="Revenue against net margin for four sub-industries. The teal band shades the high-margin zone and the dashed rule is the 19.4 % industry average; negative-margin players sit below the zero line."
      code={scatterTechCode}
      filename="ScatterTech.tsx"
    >
      <ScatterTech />
    </ExampleCard>
  </div>
);

export default ScatterChartPage;
