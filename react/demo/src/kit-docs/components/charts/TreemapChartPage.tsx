import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import type { KeyboardBinding } from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { TreemapChartPlayground } from "./TreemapChartPlayground";
import TreemapContinents from "./examples/TreemapContinents";
import TreemapRegions from "./examples/TreemapRegions";
import TreemapStocks from "./examples/TreemapStocks";
import TreemapTeams from "./examples/TreemapTeams";
import continentsCode from "./examples/TreemapContinents.tsx?raw";
import regionsCode from "./examples/TreemapRegions.tsx?raw";
import stocksCode from "./examples/TreemapStocks.tsx?raw";
import teamsCode from "./examples/TreemapTeams.tsx?raw";
import {
  CHART_ARIA,
  CHART_TITLE,
  CORNER_MIN_HEIGHT,
  CORNER_MIN_WIDTH,
  DEFAULT_HEADER_HEIGHT,
  LABEL_MIN_HEIGHT,
  LABEL_MIN_WIDTH,
  NO_DATA_TEXT,
  PALETTE_FIRST,
  PALETTE_SECOND,
  PILL_UP_FILL,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TILE_COLOURS,
  TREEMAP_ENGINE_EXCERPTS,
  TREEMAP_FEATURES_TABLE,
  TREEMAP_ENGLISH_ONLY,
  TREEMAP_NEVER_IN_CATALOG,
  TREEMAP_ROOT_EXCERPTS,
  TREEMAP_ROOT_TABLE,
  TREEMAP_SERIES_EXCERPTS,
  TREEMAP_SERIES_TABLE,
  TREEMAP_TRANSLATED_BY_CALLER,
} from "./treemapFixture";

/**
 * The only keys this chart answers to are the legend chip's, because the chip is the only element in
 * it that is not painted. The claim is guarded by a scan of the chart's own sources for key handling
 * of any kind — see the preview test, which fails if a handler appears and this table does not grow.
 */
export const TREEMAP_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chip, and nothing else. The tiles, the names inside them, the corner figures, the pills and the group bands are all painted inside the image; the card is HTML the pointer is told to ignore; and no element this chart paints carries a tabindex.",
  },
  {
    keys: ["Enter"],
    action:
      "On the chip, hides every tile at once. A treemap is one series, so the chip is the series: pressing it takes the whole grid to zero opacity while the tiles, their names and their bands all stay standing in the document.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter, because the chip is a button that reports itself with aria-pressed — the browser hands the key over, and there is no key handler anywhere in this chart's sources to intercept it.",
  },
];

export const TreemapChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Treemap"
      description="A self-contained grid of squarified tiles. There is no scale, no axis and no category list behind it: the engine adds the readings up and divides the plot box by that sum, so a tile's painted area is its share of the total and the aspect of every tile is what the cut could do with what was left. Fills come from the palette by data order or from a colour the caller hands over untouched; a name is printed inside a tile only when the tile is big enough to hold it; and a grouping field cuts the box into regions first, by division total, with a band above each one shouting the caller's group value."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The grid below is one <C>Chart.Treemap</C> in a root of its own. Its area is the reading and
        nothing else, so the sentences under the stage are measurements rather than descriptions: the
        tiles&apos; own <C>rect</C>s are read back out of the document and set against what the
        engine&apos;s division asks for, the bands are weighed against the height they were asked
        for, and the chip and the card are read from the HTML the kit puts over the image. Where the
        two disagree — a band struck at fourteen pixels when eighteen were asked, a prop named for a
        per-tile fill that nothing reads — the stage says so in as many words.
      </p>
      <TreemapChartPlayground />
    </section>

    <ExampleCard
      title="Continent land area"
      description="The classic flat treemap: one squarified tile per category on a uniform color, largest value top-left."
      code={continentsCode}
      filename="TreemapContinents.tsx"
    >
      <TreemapContinents />
    </ExampleCard>
    <ExampleCard
      title="Palette colors"
      description="Same data, one hue per tile from the series palette — drop `color` and every category stays distinct."
      code={regionsCode}
      filename="TreemapRegions.tsx"
    >
      <TreemapRegions />
    </ExampleCard>
    <ExampleCard
      title="Big-cap market cap"
      description="Stock-tile layout: title top-left, ▲/▼ day-move pill, and the corner value — `deltaField` + `valueLabels`."
      code={stocksCode}
      filename="TreemapStocks.tsx"
    >
      <TreemapStocks />
    </ExampleCard>
    <ExampleCard
      title="Headcount by department"
      description="`groupField` clusters tiles into regions with uppercase headers; hovering a header shows the group total."
      code={teamsCode}
      filename="TreemapTeams.tsx"
    >
      <TreemapTeams />
    </ExampleCard>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the four shipped examples actually differ by
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        They are one series written four times. <C>data</C> is the only prop all four hand over; the
        ten others are spread between them, and each one asks a different question about the same
        grid.{" "}
        <C>TreemapContinents</C> writes <C>{'height={440}'}</C>, a title,{" "}
        <C>{'color="#7dd3fc"'}</C> and <C>{'gap={2}'}</C>. That colour is handed to the painter
        untouched, which is why all six tiles wear the same sky — the tile fill is never run through
        the theme&apos;s tone table, so a plain hex is exactly as good as a plain word. Its card is
        written by hand out of <C>{'item.item'}</C> and quotes the continent and its share of the{" "}
        <C>120</C> the six readings make.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>TreemapRegions</C> is the same six rows with <C>color</C> dropped, and its own file comment
        promises <C>one hue per tile from the series palette</C> — the claim worth checking, because
        the fill is not chosen per category. With no uniform colour and no list the
        tile falls through to the palette at its own index in the data and cycles there, so the
        distinctness comes from position: reorder <C>treemapContinents</C> and the hues move with the
        rows rather than staying with the continents. That is also what happens to a seventh category
        — it wears <C>{PALETTE_FIRST}</C> again, the same tile as the first.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>TreemapStocks</C> is the stock-tile layout, and it is the only one of the four that asks
        for anything beyond the grid: <C>categoryField=&quot;symbol&quot;</C> so the tiles are named
        from the ticker rather than a <C>name</C> column, <C>valueLabels</C> to move that name to the
        top-left and put the figure in the bottom-left corner,{" "}
        <C>{'valueLabelFormat={(v) => `$${v}T`}'}</C> to write it,{" "}
        <C>deltaField=&quot;delta&quot;</C> with its own formatter, six explicit <C>colors</C> and{" "}
        <C>{'gap={3}'}</C>. The six deltas in the data are <C>1.2</C>, <C>2.1</C>, <C>-1.5</C>,{" "}
        <C>-0.8</C>, <C>3.4</C> and <C>0.6</C> — none of them nought, which matters: a row recorded
        at exactly nought gets no pill at all, because the painter drops the delta before the
        formatter is ever called. The formatter itself strips the sign, so the arrow is the only
        thing saying which way the day went.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>TreemapTeams</C> sets <C>groupField=&quot;group&quot;</C> and <C>{'gap={3}'}</C> and
        nothing else, and its subtitle quotes the department that sums to <C>123</C> — a true figure,{" "}
        <C>42 + 34 + 28 + 19</C>, and not the interesting one. Marketing&apos;s six teams add to{" "}
        <C>130</C>, and the regions themselves are squarified by division total, so Marketing owns
        the corner the algorithm starts at even though Engineering&apos;s four teams are the first
        four rows. Within a region the tiles are cut in descending order and then handed back in the
        order the rows arrived, which is why the DOM order of the tiles is not the order of their
        sizes. Hovering a band answers with the division and its total rather than with a team, which
        is the hit test saying it landed in the band rather than on a tile; the band itself is painted{" "}
        <C>14</C> px tall on the painter&apos;s own ruler whatever was asked for — the engine cuts the
        strip at the figure the series hands it, <C>18</C> px when nothing sets{" "}
        <C>groupHeaderHeight</C>, and then clamps a band to half the height of the region it is cut
        from — and the words in it are <C>ENGINEERING</C> because the series calls{" "}
        <C>toUpperCase()</C> with no locale argument.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        None of the four passes <C>name</C>, <C>id</C>, <C>showLabels</C>, <C>cornerRadius</C> or{" "}
        <C>animation</C> — and the last of those is the one the reader should notice, because the
        series-level <C>animation</C> is read by nobody in the kit: it is copied onto the descriptor
        and never asked about again, so the entrance of a treemap is decided entirely by the root.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A reader is handed one element per painter: a{" "}
          <C>&lt;svg role=&quot;img&quot;&gt;</C> or a <C>&lt;canvas role=&quot;img&quot;&gt;</C>{" "}
          whose accessible name is the title above it — <C>{CHART_TITLE}</C> on the stage — and only
          when there is no title does the <C>ariaLabel</C> get its turn, which on the stage is{" "}
          <C>{CHART_ARIA}</C>. Everything the series paints under that image is decoration to the
          reader: the tiles, their names, the corner figures, the pills and the group bands are
          rectangles and text inside the image, none of which carries a role, a label or a
          description of its own.
        </p>
        <p>
          The words that survive are the ones the kit writes as HTML over the top of the image: the
          title block, the card once a pointer has raised it, and one legend chip. That is where this
          chart is worse off than the rose beside it. The legend expands a pie into one chip per
          slice and stops there, so a treemap — one series, however many tiles — gets a single chip,
          struck as a thin line because that is the swatch for a series with no fill, and coloured
          with the series&apos; resolved colour rather than any of the fills the tiles are wearing.
          Turn that chip off and the grid has no accessible content at all beyond its name: there is
          no list of the categories anywhere in the tree, and no table, because the categories only
          ever existed as painted text.
        </p>
        <p>
          The card is the one place the data reaches HTML, and it is written by the caller when they
          ask for <C>rows</C> — all four shipped examples do — or otherwise by the kit&apos;s default
          row, which pairs the answered tile&apos;s label with the reading formatted by the
          engine&apos;s own <C>formatSI</C> and dots it with the series colour. The card is positioned
          over the plot with the pointer told to ignore it, and it exists only while a pointer is
          over a tile: there is no way to raise it by any other route, so for a reader without a
          pointer the numbers in this chart are unreachable.
        </p>
        <KeyboardSupportTable bindings={TREEMAP_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          The chip is the whole of it. There is no way to move between tiles with the keyboard, no way
          to raise the card without a pointer, and no way to make the root answer for a band without
          one either: the answered tile comes out of a hit test handed pointer coordinates, and
          nothing in this chart&apos;s sources reads a key. Hiding the grid is the one interaction,
          and it is absolute — one chip, one series, so the grid goes to zero opacity with every tile,
          name and band still standing in the document.
        </p>
        <p>
          Because the chip is the series and not the tile, there is no keyboard route to a category
          either: a reader cannot walk the six continents, only remove them. That asymmetry is the
          reason the flat examples all ship a <C>Chart.Tooltip</C> with hand-written <C>rows</C> —
          the caller putting the numbers into HTML, since the kit does not.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered by a point, and the answer is a rect test with three quirks. The
          rects it tests are the layout&apos;s, not the paint&apos;s: <C>gap</C> is shaved off the
          tile only when it is drawn, so the gutter between two tiles lies inside one of them and
          answers for it whatever the eye says about a pointer sitting in the gap. A tile whose rect
          has no area is stepped over — a reading of nought is laid out, given nothing, and cannot be
          hit. And a point in the band above a region is answered with the division and its total
          rather than with a tile, which is what the fourth example&apos;s card is built on. The
          root will not ask the treemap anything at all while a cartesian series shares the box: the
          hit test is guarded on there being nothing else to ask, so a line beside a treemap silently
          takes the pointer.
        </p>
        <p>
          <C>Chart.Hover</C> is not decoration either: without that element the root never mounts the
          transparent rect over the plot, and with no rect nothing is hovered, no card stands and the
          answered tile never takes its stroke. That rect is also the only thing in the document
          witnessing the box the grid was cut inside, which is why turning the hover layer off leaves
          the stage with nothing to measure against.
        </p>
        <p>
          The entrance is one clock, handed to the series as a single <C>progress</C> and then spread
          across the tiles by their position in the layout — a tile waits{" "}
          <C>40</C> ms per index behind the one before it and takes <C>900</C> ms of its own, drawn
          from sixty per cent of its size up. Two things follow, and the stage states both. A grid
          with more tiles than the clock can cover has tiles still arriving when the clock stops, and
          a tile that has not started at all is left out of the document rather than drawn invisible,
          so mid-entrance the number of tiles is a fact about timing rather than about the data. And
          the prop on the series that offers to control all of this is inert: the root&apos;s{" "}
          <C>animation</C> is the only one asked about, so switching the series&apos; off changes
          nothing and switching the root&apos;s off is the only honest way to get a settled first
          frame. Asking for no entrance also drops the easing to <C>linear</C>, because the kit picks
          its ease-out quart only once an animation has been named. The same clock is stopped by the
          reader&apos;s own preference rather than by the caller: the root treats{" "}
          <C>prefers-reduced-motion</C> exactly as it treats <C>{'animation={false}'}</C>, so a settled
          picture is what a reader who asked for less motion is handed, whatever the props say.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>{TREEMAP_TRANSLATED_BY_CALLER[0]}</p>
        <p>{TREEMAP_TRANSLATED_BY_CALLER[1]}</p>
        <p>
          {TREEMAP_ENGLISH_ONLY[0]} The one string the kit does translate is not the chart&apos;s:{" "}
          <C>{SPINNER_LOADING_KEY}</C> is <C>{SPINNER_LOADING_EN}</C> in the English catalogue and{" "}
          <C>{SPINNER_LOADING_DE}</C> in the German one, and it belongs to the shared spinner that
          the loader hands out.
        </p>
        <p>
          {TREEMAP_ENGLISH_ONLY[1]} The stage asks for a <C>deltaField</C> with a formatter for
          exactly that reason, and the stock example does the same in its own words: without one the
          pill reads <C>1.2%</C> whatever the reading was counting.
        </p>
        <p>{TREEMAP_ENGLISH_ONLY[2]}</p>
        <p>{TREEMAP_NEVER_IN_CATALOG[0]}</p>
        <p>
          {TREEMAP_NEVER_IN_CATALOG[1]} The literal <C>{NO_DATA_TEXT}</C> the root writes for a chart
          with no rows is not in that table either — and it is worth knowing which treemaps never
          reach it: a set whose readings are all nought has rows, so it is not empty, and the chart
          paints nothing while saying nothing at all.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        API
      </h2>
      <PropsTable title="Chart.Svg / Chart.Canvas" props={TREEMAP_ROOT_TABLE} />
      <PropsTable title="Chart.Treemap" props={TREEMAP_SERIES_TABLE} />
      <PropsTable
        title="Chart.Legend / Chart.Tooltip / Chart.Hover"
        props={TREEMAP_FEATURES_TABLE}
      />
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own arithmetic — how the box is divided, when a band is cut, and what the
        hit test steps over:
      </p>
      {TREEMAP_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the painter adds on top of that layout — the inset the gap becomes, the size a tile has
        to be before it is allowed a name, and the stagger the root&apos;s one clock is spread over:
      </p>
      {TREEMAP_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the three places the root and the plumbing decide what the reader can reach — who is asked
        for a hit, what the card is told, which prop the per-tile fill really comes from, and what
        shape the chip takes:
      </p>
      {TREEMAP_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The numbers the stage quotes its thresholds from: a name needs a tile over{" "}
        <C>{LABEL_MIN_WIDTH}</C> by <C>{LABEL_MIN_HEIGHT}</C> px and the corner cluster over{" "}
        <C>{CORNER_MIN_WIDTH}</C> by <C>{CORNER_MIN_HEIGHT}</C> px; a band is asked for at{" "}
        <C>{DEFAULT_HEADER_HEIGHT}</C> px and struck at fourteen; a tile fill is asked of{" "}
        <C>color</C>, which is also the only way to hand the kit a per-tile callback; the palette
        starts at <C>{PALETTE_FIRST}</C> and <C>{PALETTE_SECOND}</C> and cycles by data index, the
        way <C>{TILE_COLOURS.length}</C> explicit fills do; and a pill is{" "}
        <C>{PILL_UP_FILL}</C> over the tile or its red twin.
      </p>
    </section>
  </div>
);

export default TreemapChartPage;
