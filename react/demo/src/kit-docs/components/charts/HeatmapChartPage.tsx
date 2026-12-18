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
import { HeatmapChartPlayground } from "./HeatmapChartPlayground";
import HeatmapCorrelation from "./examples/HeatmapCorrelation";
import HeatmapOlympics from "./examples/HeatmapOlympics";
import HeatmapCohort from "./examples/HeatmapCohort";
import HeatmapCommute from "./examples/HeatmapCommute";
import correlationCode from "./examples/HeatmapCorrelation.tsx?raw";
import olympicsCode from "./examples/HeatmapOlympics.tsx?raw";
import cohortCode from "./examples/HeatmapCohort.tsx?raw";
import commuteCode from "./examples/HeatmapCommute.tsx?raw";
import {
  CHART_ARIA,
  CHART_TITLE,
  HEATMAP_ENGINE_EXCERPTS,
  HEATMAP_FEATURES_TABLE,
  HEATMAP_ENGLISH_ONLY,
  HEATMAP_KEYBOARD,
  HEATMAP_NEVER_IN_CATALOG,
  HEATMAP_ROOT_EXCERPTS,
  HEATMAP_ROOT_TABLE,
  HEATMAP_SERIES_EXCERPTS,
  HEATMAP_SERIES_TABLE,
  HEATMAP_TRANSLATED_BY_CALLER,
  NO_DATA_TEXT,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
} from "./heatmapFixture";

export const HeatmapChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Heatmap"
      description="A self-contained grid of value-coloured cells. There is no scale, no axis and no category list behind it: the kit indexes the pairs it is handed into a rows × cols grid, works out the two ends of the ramp from the cells that survived that indexing, and paints one rect per pair — including the pairs with nothing behind them, which stay in the grid as slots. The gutter, the two bands of words, the gradient strip and the pills are all cut out of the same box by this series, and the card and the chip are HTML laid over it."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The grid below is one <C>Chart.Heatmap</C> in a root of its own, and every sentence under the
        stage is a measurement rather than a description. The cell rects are read back out of the
        document and set against what the layout&apos;s division asks for; the centre words are
        counted against the size gate that allows them; the gradient&apos;s own stops are compared
        with the same function that filled the cells; and the pill, the chip and the card are read
        from where the kit actually put them. Where the two disagree — a ramp whose palest colour
        belongs to a reading the matrix never had, a tier that vanishes when the readings are switched
        off, a pill pushed under the grid because its row is the last one — the stage says so in as
        many words.
      </p>
      <HeatmapChartPlayground />
    </section>

    <ExampleCard
      title="Sector correlation matrix"
      description="9×9 diverging matrix with per-cell value + strength tier (INDEP / WEAK / MOD / STRONG) and a 0–1 legend."
      code={correlationCode}
      filename="HeatmapCorrelation.tsx"
    >
      <HeatmapCorrelation />
    </ExampleCard>
    <ExampleCard
      title="Olympic medal table"
      description="10 sports × 10 nations on a sequential pale-yellow → orange scale; combinations without medals are null cells."
      code={olympicsCode}
      filename="HeatmapOlympics.tsx"
    >
      <HeatmapOlympics />
    </ExampleCard>
    <ExampleCard
      title="Cohort retention"
      description="11 cohorts × M0–M11 on a triangular null grid, red → yellow → teal, with a red annotation pill on the M0 → M1 activation cliff."
      code={cohortCode}
      filename="HeatmapCohort.tsx"
    >
      <HeatmapCohort />
    </ExampleCard>
    <ExampleCard
      title="Commute intensity"
      description="Weekday vs weekend hour-band intensity on a warm sequential scale — legend off, the grid tells the story."
      code={commuteCode}
      filename="HeatmapCommute.tsx"
    >
      <HeatmapCommute />
    </ExampleCard>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the four shipped examples actually differ by
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        They are one series written four times, and the list of props they share is longer than the
        list that separates them. All four are a <C>Chart.Svg</C> root — none of them asks the canvas
        painter to draw a matrix — all four hand over <C>data</C>, an explicit <C>rows</C> list, an
        explicit <C>cols</C> list, an explicit <C>domain</C>, <C>colorStops</C>, <C>valueLabels</C>{" "}
        with a <C>valueLabelFormat</C> of their own, a <C>rowLabelWidth</C>, a <C>Chart.Tooltip</C>{" "}
        whose <C>rows</C> callback writes the card by hand, and a <C>Chart.Hover</C> to catch the
        pointer. None of the four passes <C>name</C>, <C>id</C>, <C>color</C>, <C>animation</C>,{" "}
        <C>rowLabels</C> or <C>colLabels</C>. So the four questions the kit is actually asked here are
        only these: what a four-stop ramp looks like against three, what a named empty slot is worth,
        what a pill does when its row is the last one, and what a grid says with its legend taken away.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>HeatmapCorrelation</C> is the only one that hands four stops — white, cyan, blue, purple —
        over a domain of <C>{'[0, 1]'}</C>, which happens to be the true spread of the matrix: the
        diagonal is <C>1</C> and the weakest off-diagonal is <C>0.19</C>, so nothing is clamped at either
        end — and yet no cell wears the white the strip starts on, because a reading would have to be
        exactly <C>0</C> to land there and this matrix holds none. It is
        also the only one that asks for a tier, and the tier is where its own file comment outruns the
        code: the comment lists <C>INDEP / WEAK / MOD / STRONG</C>, but the callback it passes has a
        fifth answer for the diagonal — <C>SELF</C> — which is what a reader sees nine times down the
        main diagonal and what no card description mentions. Its formatter writes two decimals,{" "}
        <C>0.19</C> and <C>1.00</C>, while the strip beneath the grid is worded by the kit&apos;s own
        ruler, which writes <C>0</C>, <C>0.5</C> and <C>1</C> — the cells and the legend are worded by
        two different rules in the same picture.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>HeatmapOlympics</C> is the example that teaches what an empty slot is, and its comment
        describes it two ways round. The grid is <C>10</C> sports by <C>10</C> nations and the data is
        a flat list of the pairs that actually won medals: <C>51</C> of the hundred, Athletics alone
        accounting for ten of them, and <C>JAM</C>, <C>KEN</C> and <C>ETH</C> named by no sport but
        Athletics. So the empty cells are not written <C>null</C>: they are pairs the caller never
        mentioned, which the index answers with <C>null</C> when it walks the grid it was given. The
        comment says those cells are &quot;left dark&quot;; what the code says is{" "}
        <C>{'nullColor="rgba(100, 116, 139, 0.14)"'}</C>, a slate at fourteen percent over whatever the
        theme put behind it, which in the light theme is a washed grey rather than anything dark. The
        other half of the comment is true, and for a reason the example does not show: a cell with no
        reading is dropped by the hit test before the card is built, so those rects — which are real
        rects, painted, with a fill and a corner radius — answer nothing whatever the pointer does over
        them. Its domain is <C>{'[0, 18]'}</C>, which is the largest reading in the table (Athletics
        and China, <C>18</C>), so the deepest stop is reached exactly once.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>HeatmapCohort</C> is triangular by omission — <C>Nov 2024</C> has one entry, <C>Oct 2024</C>{" "}
        has two, and the newest of them, <C>Jan 2024</C>, stops at eleven: the generator never writes an{" "}
        <C>M11</C> for anybody, so <C>66</C> of the <C>132</C> cells the grid indexes are slots the caller
        never mentioned. It is also the only example that asks for a pill. The pill is anchored by a row word and a column word, not by a coordinate: the
        painter looks its row and column up in the two lists and drops the annotation without a word
        if either is missing. Both are found here, and that is exactly what makes the example worth
        reading carefully, because <C>Nov 2024</C> is the <C>last</C> row of the list — and an
        annotation on the last row is not drawn over its cell: it is pushed into the band below the
        grid, at <C>22</C> px under the grid&apos;s bottom edge when the column words are on, over the
        words themselves. The comment calls it &quot;the M0 → M1 activation cliff on the newest
        cohort&quot;; what the reader sees is a red pill under the column band, and the cell it names,{" "}
        <C>Nov 2024 × M1</C>, is one of the slots this example never filled. Its formatter writes a
        percent sign that the legend never gets: the cells say <C>52%</C>, the strip says <C>0</C>,{" "}
        <C>50</C>, <C>100</C>.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>HeatmapCommute</C> is the only one that takes the legend away, and the consequence is
        arithmetic rather than taste: the <C>40</C> px the strip and its words were going to occupy
        goes back to the rows, so on its <C>{'height={440}'}</C> box the cells are noticeably taller
        than the same matrix with the strip on — and the ramp the reader might have consulted is gone,
        leaving the printed numbers as the only scale in the picture. Its domain is <C>{'[0, 46]'}</C>{" "}
        against a smallest reading of <C>7</C>, so the palest colour on the ramp is a colour no cell in
        the grid wears: the ramp is stretched over the range the caller named, not over the readings
        that exist.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What none of the four exercises is most of what the series does. None lets the kit derive the
        row or column list from the data, so the order the pairs were first seen in — which is the
        order a caller gets when they pass nothing — is demonstrated only in the playground. None
        leaves <C>domain</C> out, so the rule that takes the ends from the matrix, and the part of it
        that pins the low end to nought when every reading is positive, is nowhere in the shipped
        pages; nor is the case where every reading in the matrix is the same number above nought, which
        pins the floor to nought, paints the whole grid in the single colour the strip only reaches at
        its right end, and words the strip <C>0</C> to that number anyway. None draws on the canvas. None presses the legend chip, which is the only
        control in this chart&apos;s tree. And none finds out what happens to a duplicated pair — the
        first one wins and nothing is said about it — or to a second <C>Chart.Heatmap</C> in the same
        root, which paints the first one&apos;s grid a second time.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A reader is handed one element per painter: an <C>&lt;svg role=&quot;img&quot;&gt;</C> or a{" "}
          <C>&lt;canvas role=&quot;img&quot;&gt;</C> whose accessible name is the title mounted above
          it — <C>{CHART_TITLE}</C> on the stage — and only when there is no title does the{" "}
          <C>ariaLabel</C> get its turn, which on the stage is <C>{CHART_ARIA}</C>. There is no{" "}
          <C>aria-label</C> prop on this chart to pass; the name is taken from the title, then from{" "}
          <C>ariaLabel</C>, and falls back to the word <C>Chart</C>. Everything the series paints inside that image is decoration to the reader: the
          cells, the gutter words, the column words, the gradient strip and the pills are rectangles and
          text with no role, no label and no description of their own, so a matrix of ninety cells
          announces itself as one named picture.
        </p>
        <p>
          The one part of the chart a reader can actually reach is HTML sitting over the image: the
          legend chip, a button that reports itself with <C>aria-pressed</C>. Its name is the
          series&apos; name, and a series with no <C>name</C> falls back to its id — which the kit
          makes up as <C>series-0</C> when nobody passes one. That is the whole of the argument for
          naming a heatmap series: not the card, which falls back to the row word and reads well
          enough, but the chip, which otherwise announces the chart as its own row in the registry.
        </p>
        <p>
          The empty state is the honest limit of this design. A heatmap handed no rows at all is
          answered by the literal <C>{NO_DATA_TEXT}</C> written into the root, and the loading states
          differ by how much they take away: with <C>loaderType=&quot;skeleton&quot;</C> the root is
          replaced outright, so the image, its name, the grid, the words and the strip are all absent
          together, while the spinner and the progress bar are laid over a grid that keeps painting
          underneath and add nothing but the busy state on the box around the whole thing.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          One control in this chart answers to the keyboard, and it is the one control that is not
          painted: the legend chip. It is a <C>{"<button>"}</C> with <C>{'type="button"'}</C>, written by the
          root&apos;s legend, and none of the four files this chart mounts carries a key handler of its
          own — what answers Enter and Space is the browser pressing a focused button, which is why the
          two rows below say the same thing. The table is guarded by a scan of the chart&apos;s own
          sources for key handling of any kind — see the snippet test — so it has to grow the moment a
          real binding appears, and it has no row that does not exist.
        </p>
        <KeyboardSupportTable bindings={HEATMAP_KEYBOARD} />
        <p>
          There is no arrow-key walk of the grid, no way to reach a cell, no focus ring on a pill and no
          keyboard route to the card, because there is nothing focusable to route to: the cells are{" "}
          <C>&lt;g&gt;</C> elements inside the image, and the hit test that raises the card is driven by
          pointer coordinates, not by focus. Hiding the grid with the chip puts the whole matrix at
          opacity <C>0</C> and stops it taking the pointer, while every cell stays in the document —
          which is also why a hidden heatmap answers no hover: the root only hit-tests series that are
          not hidden.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The grid is hit by arithmetic, not by its rects. The root asks which cell contains the
          pointer&apos;s coordinates, dividing the offset by the cell size and only catching the quotient
          onto the last row and column when the point lands exactly on the far edge, so the gap a caller
          paints between two cells lies inside one of them and answers for it, while a point outside the
          box the grid was cut in is refused before any of that arithmetic runs. Two conditions gate the whole thing: at least one heatmap has to be
          visible, and no cartesian series may be visible in the same root — which is why adding a line
          to a heatmap takes the pointer away from the matrix entirely, chip and dimming still
          working. A cell with no reading is dropped after the index is found, so an empty slot is a
          hole in the pointer&apos;s map rather than a cell that says nothing.
        </p>
        <p>
          The answered cell is the one the painter rings, and the ring is a stroke on the cell&apos;s
          own rect — <C>rgba(17,24,39,0.6)</C> in the light theme, the near-white in the dark one, at{" "}
          <C>1.5</C> px — while the card beside it is HTML. The card&apos;s dot is the series colour and
          never the colour of the cell being described, which is the single most misleading thing about
          a heatmap card: the swatch beside a deep purple reading is whatever <C>color</C> resolves to
          for the series, and if a <C>name</C> was passed, the row word the card would otherwise fall
          back to never appears at all.
        </p>
        <p>
          <C>hoverDim</C> has nothing to bite on until a second series arrives: dimming is decided by
          whether the hover carries an item of the series in question, and a lone heatmap is the only
          series there is, so its own hover always spares it. The entrance is a different story. The
          root owns one clock and the series spreads it row-major — a cell&apos;s own progress is the
          clock&apos;s, stretched over a window the column count sets and shifted later by an offset that
          weighs its row at 0.35 and its column at 0.12 — and below a
          floor of a hundredth the cell is left out of the document entirely rather than drawn
          transparent, so an early snapshot holds fewer cells than the finished grid. The pointer is
          answered from the index built before the first frame, so an early hover can raise a card for
          a cell that is not yet painted. A cell that has arrived partway is scaled about its own centre
          from <C>0.55</C> and faded at once: this series has one entrance and it does both, and the{" "}
          <C>grow</C> and <C>fade</C> words the root is handed decide nothing about that. The series
          also accepts an <C>animation</C> prop of its own, which is copied onto the descriptor and
          never read by anyone.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>{HEATMAP_TRANSLATED_BY_CALLER[0]}</p>
        <p>{HEATMAP_TRANSLATED_BY_CALLER[1]}</p>
        <p>
          {HEATMAP_ENGLISH_ONLY[0]} The stage asks for a formatter and a tier callback for exactly that
          reason: without them the centre of a cell reads <C>12.00</C> whatever the reading was
          counting, and the tier underneath is the demo&apos;s own English.
        </p>
        <p>{HEATMAP_ENGLISH_ONLY[1]}</p>
        <p>{HEATMAP_ENGLISH_ONLY[2]}</p>
        <p>{HEATMAP_NEVER_IN_CATALOG[0]}</p>
        <p>
          {HEATMAP_NEVER_IN_CATALOG[1]} The one string that is translated in the neighbourhood is the
          loader&apos;s — <C>{SPINNER_LOADING_KEY}</C>, <C>{SPINNER_LOADING_EN}</C> in English and{" "}
          <C>{SPINNER_LOADING_DE}</C> in German — and it belongs to the shared spinner, not to this
          chart.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        API
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The tables below are the props the two components actually read, with the defaults the kit
        applies when a prop is absent — which is where the interesting numbers are: a gap of{" "}
        <C>3</C>, a corner radius of <C>3</C>, three words under the ramp, a gutter guessed at{" "}
        <C>6.4</C> px per character of the longest row word plus <C>10</C>, and a box <C>400</C> px
        tall.
      </p>
      <PropsTable title="Chart.Svg / Chart.Canvas" props={HEATMAP_ROOT_TABLE} />
      <PropsTable title="Chart.Heatmap" props={HEATMAP_SERIES_TABLE} />
      <PropsTable
        title="What the root and the plumbing add"
        props={HEATMAP_FEATURES_TABLE}
      />
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        The lines that decide what the reader sees
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The index first: which pairs exist at all, which of two competing readings of one pair is kept,
        and what the two ends of the scale are told to be.
      </p>
      {HEATMAP_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Then the painter: the inset a gap becomes, the size a cell has to be before it is allowed a
        word, the ruler the strip is worded with, and the anchor a pill is given when its row is the
        last one.
      </p>
      {HEATMAP_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the three places outside the series decide what can be reached at all: who is asked for a
        hit, what the card is handed, and which of the two ends of the ramp the cells are actually
        stretched over.
      </p>
      {HEATMAP_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
    </section>
  </div>
);

export default HeatmapChartPage;
