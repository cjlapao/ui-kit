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
import { ComboChartPlayground } from "./ComboChartPlayground";
import ComboRevenue from "./examples/ComboRevenue";
import ComboDualAxis from "./examples/ComboDualAxis";
import ComboOrders from "./examples/ComboOrders";
import ComboCloud from "./examples/ComboCloud";
import ComboRegression from "./examples/ComboRegression";
import ComboTargetActual from "./examples/ComboTargetActual";
import revenueCode from "./examples/ComboRevenue.tsx?raw";
import dualAxisCode from "./examples/ComboDualAxis.tsx?raw";
import ordersCode from "./examples/ComboOrders.tsx?raw";
import cloudCode from "./examples/ComboCloud.tsx?raw";
import regressionCode from "./examples/ComboRegression.tsx?raw";
import targetCode from "./examples/ComboTargetActual.tsx?raw";
import {
  CHART_TITLE,
  COMBO_A11Y_EXCERPTS,
  COMBO_AXIS_EXCERPTS,
  COMBO_BAR_TABLE,
  COMBO_CARD_EXCERPTS,
  COMBO_FEATURES_TABLE,
  COMBO_LINE_TABLE,
  COMBO_ROOT_TABLE,
  COMBO_SCATTER_TABLE,
  CROSSHAIR_STROKE,
  GAP_INDEX,
  KNOWN_TONE,
  KNOWN_TONE_HEX,
  KIT_DURATION,
  KIT_OBJECT_EASING,
  KIT_TICK_COUNT,
  KIT_UNSET_EASING,
  PALETTE_FIRST,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  UNKNOWN_TONE,
} from "./comboFixture";

/**
 * The Combo page.
 *
 * There is no combo component in the kit, so this page documents the root plus every series kind a
 * combo can be built out of, and the playground prints a list of children rather than a made-up tag.
 * Every sentence below was written against something the stage can be made to show, and the six
 * shipped examples are exactly as they shipped.
 */

/**
 * There is no key handler anywhere under the chart directory: the only focusable thing a combo puts in
 * the document is its legend chip, and a chip is a real <button>, so the keys that work on it are the
 * ones the browser gives a button for nothing.
 */
export const COMBO_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chips, and nothing else. The columns, the stroke and the markers are painted rather than focusable, the card is a plain div that comes and goes with the pointer, and no element this chart writes carries a tabindex.",
  },
  {
    keys: ["Enter"],
    action:
      "On a chip, hides that one series and brings it back. The chip reports itself with aria-pressed; the series' own group stays in the tree, painted at zero opacity with its pointer events switched off, and it leaves the card, the axis and every scale, so what is left is measured as if it had never been written.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter, because a chip is a button: the browser hands this key to it and the kit wrote no handler of its own to thank.",
  },
];

export const ComboChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Combo"
      description="Bar, line and scatter children in one root: shared or second scales, stacked columns with a total line, moving averages, reference lines, and markers standing on the same band centres the line's vertices stand on. There is no combo component to reach for — the root works the positions, the scales and the chip list out of whichever children it was handed, and the children never talk to each other."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <ComboChartPlayground />
    </section>

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Revenue vs budget"
        description="The simplest combo: bars with a dashed target line on the shared axis."
        code={revenueCode}
        filename="ComboRevenue.tsx"
      >
        <ComboRevenue />
      </ExampleCard>
      <ExampleCard
        title="Dual y-axes"
        description="Bars in TWh on the left axis with the temperature line on a second, formatted right axis."
        code={dualAxisCode}
        filename="ComboDualAxis.tsx"
      >
        <ComboDualAxis />
      </ExampleCard>
      <ExampleCard
        title="Orders with 3-month average"
        description="A trailing moving average over the bars with a soft area fill; hovering one series dims the other."
        code={ordersCode}
        filename="ComboOrders.tsx"
      >
        <ComboOrders />
      </ExampleCard>
      <ExampleCard
        title="Stacked bars with total line"
        description="Three stacked services per quarter with the quarterly total drawn as a line overlay."
        code={cloudCode}
        filename="ComboCloud.tsx"
      >
        <ComboCloud />
      </ExampleCard>
      <ExampleCard
        title="Scatter with regression line"
        description="Points on numeric axes with a dashed two-point reference line as the linear fit."
        code={regressionCode}
        filename="ComboRegression.tsx"
      >
        <ComboRegression />
      </ExampleCard>
      <ExampleCard
        title="Target line with actual markers"
        description="A target line and scatter markers on the same band months — markers land on the band centers, exactly on the line's vertices."
        code={targetCode}
        filename="ComboTargetActual.tsx"
      >
        <ComboTargetActual />
      </ExampleCard>

      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The six cards look like six recipes and are really six different answers about the axis, which is
        the one thing a combo has to settle before anything is drawn. The revenue card is the easy case:
        two series, one scale, and a dashed line written with <C>lineStyle=&quot;dashed&quot;</C> and{" "}
        <C>showMarkers=&#123;false&#125;</C> so the stroke stays behind the columns. The demand card is the
        only one of the six that needs a second scale, and it earns it by writing <C>yFieldAxis=&quot;right&quot;</C>{" "}
        on the temperature line and a second <C>Chart.YAxis</C> to stand in the room that reservation buys.
        The orders card, the cloud card and the target card are all one scale, and the regression card has
        no categories at all.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Two of those descriptions promise something the kit does not do, and it is worth knowing which.
        The orders card says hovering one series dims the other; it does not. That example writes no{" "}
        <C>hoverDim</C>, the root reads a missing one as <C>1</C>, and the dimming routine returns full
        opacity the moment it sees a value of one or more — so nothing on that chart ever steps back. It
        would not if the prop were written either: the bars and the line answer for every month, and a
        series with an answer at the hovered position is in the card, and a series in the card is never
        dimmed. The stage keeps the lever anyway and says out loud, while the card is up, that every series
        in it is lit by definition. The other promise is smaller: the revenue card&apos;s <C>itemFormat</C>{" "}
        is handed the series name and answers the same way whatever it is, so the branch is decoration.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the cards do prove, they prove by hand. The cloud card&apos;s subtitle says the orange line
        tracks the quarterly total, and it does — because the example adds the three columns up itself, in
        the file, before the chart is written. The kit is never asked to sum a stack, and a stack&apos;s
        total is not something the line can read off the axis. The regression card&apos;s line is likewise
        not a fit the kit computed: it is a <C>Chart.ReferenceLine</C> struck between two numbers somebody
        typed, and the card is honest about calling it a reference line. That card is also the one where the
        scatter&apos;s x column holds numbers, which is what makes its axes numeric — and it has no columns
        in it for that to break. The target card is where the marker claim is true: the line and the
        markers read the same month column, so a marker lands on the centre of the band that month owns,
        which is exactly where the vertex over it stands, and the stage measures the pair against each other
        rather than asking you to trust the sentence.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="One image, and the name it is announced under">
        <p>
          The whole chart is a single image to a screen reader: the painter carries <C>role=&quot;img&quot;</C>{" "}
          and one <C>aria-label</C>, and everything inside it — columns, stroke, markers, chips&apos; swatches,
          the card — is decoration to the tree. The name is picked in a fixed order, and the order is the
          opposite of what the prop name suggests: a title written on the chart wins, the label written on the
          root is the fallback, and with neither the tree falls back to one fixed word that this kit uses for
          charts of every kind. So a combo whose meaning is &quot;revenue against budget against the plan&quot;
          and which writes no title is announced as that one word. The stage writes{" "}
          <C>{CHART_TITLE}</C> when the title lever is on, and you can watch the image&apos;s name change when
          you turn it off with a label of your own in the field.
        </p>
        <p>
          Nothing inside the image can be read out. There is no table, no list, no per-mark text: a listener
          gets the name and, if the chart has a legend, the chips — which live outside the image, in HTML, and
          are the only part of this chart a keyboard reaches. The numbers are in the card, which is summoned by
          a pointer and not by a focus, so a combo is a chart a sighted reader inspects and a non-sighted reader
          is told the title of. If the figures matter, they have to be in the document as text, which the kit
          does not offer and this page does not pretend otherwise.
        </p>
      </A11yTopic>

      <A11yTopic title="The chips are the only thing you can tab to">
        <p>
          A legend chip is a real <C>&lt;button type=&quot;button&quot;&gt;</C> carrying the series name and{" "}
          <C>aria-pressed</C>, which is what lets it answer &quot;is this series showing&quot; as well as
          &quot;click me&quot;. Pressing one does more than hide a series: it takes it out of the domain the
          scales were built from, so the other series are redrawn against a rescaled axis. Hiding the only
          column series on a chart also lifts the floor the columns forced into that domain, which is the
          kind of consequence a reader cannot predict from the chip&apos;s label.
        </p>
        <p>
          A chip&apos;s swatch is drawn from the same resolved colour as its series, so the legend is where a
          colour is checkable: name a tone the kit knows, such as <C>{KNOWN_TONE}</C>, and the chip and its
          series move to <C>{KNOWN_TONE_HEX}</C> together; name <C>{UNKNOWN_TONE}</C>, which the kit has never
          heard of, and both move to the palette entry for that series&apos; position — <C>{PALETTE_FIRST}</C>{" "}
          for the first — because an unknown tone is a fall-through rather than an error. A dashed line is
          dashed in its swatch too, and a line given any fill at all gets the half-covered band that an area
          series is given, so a soft fill is visible in the legend before it is noticed on the plot.
        </p>
        <KeyboardSupportTable bindings={COMBO_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="What the pointer actually dims">
        <p>
          Dimming is one root prop, <C>hoverDim</C>, clamped into the range and handed to every series, and the
          rule each series applies to it is three lines long: with no hover, or with the value at one or above,
          nothing changes; a series with an item in the card stays at full opacity; every other series goes to
          the value. That middle line is the one people forget. The card collects one answer from every series
          that has a value at the hovered position, so on a combo whose series share their positions — which is
          the entire point of a combo — the set of series in the card is the set of series in the chart, and the
          set of things dimming can reach is empty. The honest use of the lever is a chart with a gap: put a
          hole in one series&apos; list and that series drops out of the card at that position, and now it is
          the one that goes quiet.
        </p>
        <p>
          The card&apos;s rows arrive in the order the series were written, not sorted by value and not in the
          order of the axis, and each row is its series&apos; own colour. The header is the hovered position
          itself — the month, the quarter — because one pointer answers for every series at once. The dashed
          vertical, stroked in <C>{CROSSHAIR_STROKE}</C> with a <C>3 3</C> dash, is not the card&apos;s doing: it
          is struck whenever there is a hover at all, in every card mode, so turning the card off leaves it
          standing and the named mode that sounds like it would bring it brings nothing that was not already
          there.
        </p>
        <p>
          Of the three names the card&apos;s <C>mode</C> takes, two are the same setting — <C>shared</C> and{" "}
          <C>crosshair</C> both keep every row — and the third cannot be put on the page at all. Told to keep only
          the row nearest the pointer, the element picks that row by reducing over the rows the pointer is holding
          before it has asked whether the pointer is holding anything; the list is empty while the mouse is outside
          the plot, and reducing an empty list with no starting value throws, taking the chart down with it. So the
          stage never mounts it and says why, while the Code view goes on printing the name the lever was left on.
        </p>
      </A11yTopic>

      <A11yTopic title="The clock the entrance is keyed on">
        <p>
          The entrance is run by an effect that watches one string: for each series, its id, how many rows it
          has, its first row and its last row, joined together, plus the sorted list of hidden series. That is
          the whole trigger. It means a value in the middle of a list can be rewritten and nothing replays —
          the geometry is recomputed and the marks simply move — while clicking a chip restarts the entrance
          even though not one row changed. It also means a combo fed by a live feed shows its new figures with
          no motion at all, unless the first or the last row happens to be among those that moved.
        </p>
        <p>
          The clock itself is <C>{KIT_DURATION}</C> ms and eases with <C>{KIT_OBJECT_EASING}</C> when an
          animation object is written; written as <C>false</C> there is no clock and the chart arrives finished,
          which is what the stage does when it needs a measurement nobody is mid-way through. With no{" "}
          <C>animation</C> prop at all the easing is not the object&apos;s <C>{KIT_OBJECT_EASING}</C> but the
          engine&apos;s own unset value, <C>{KIT_UNSET_EASING}</C> — the two ways of asking for motion do not
          run the same curve.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing in this chart is translated, and there is nothing to translate: every word a combo shows is
          one the caller wrote. The series names, the title and subtitle, the axis labels, the card&apos;s
          header and its per-row figures, and the tick figures are either supplied or they are the output of a
          formatter the caller passed. The kit keeps no dictionary of chart words and no component in this tree
          asks a translation function for anything — there is no such call anywhere under the chart directory.
        </p>
        <p>
          There is one sentence the kit says for itself, and it is the one state with no prop of its own. The
          loading cover and the error cover both accept a node to render in place of the built-in one, but the
          empty state is a fixed English string painted over the plot with no escape hatch and no key, so a
          product in any other language reads English there. It is also easy to miss: emptiness is decided by
          the rows, so a series of all-null values is not empty and never shows it.
        </p>
        <p>
          The loader is a different component, and its text is not translated by the chart either:{" "}
          <C>loaderTitle</C> and <C>loaderMessage</C> are passed straight through and have no defaults, so a
          spinner combo with neither says nothing at all. What the kit does translate belongs to the shared
          spinner, at key <C>{SPINNER_LOADING_KEY}</C>: the English catalogue reads <C>{SPINNER_LOADING_EN}</C>{" "}
          and the German build reads it as <C>{SPINNER_LOADING_DE}</C>. That string is the spinner&apos;s own
          accessible label, and the chart never reaches it — the skeleton kind replaces the plot outright, and
          the spinner and progress kinds are the loader&apos;s own words over a chart that is still painted
          underneath.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no mirroring anywhere in
          this tree: the columns are laid out left to right from the band scale, the stroke follows the row
          order rather than any direction, and the second scale is put on the right because that is where the
          margin is reserved. What does turn around is whatever is HTML rather than SVG — the legend row and the
          card are flex and text, so they reverse under an ancestor <C>dir=&quot;rtl&quot;</C> on their own,
          which is the browser and not the chart. A right-to-left product therefore gets a left-to-right plot
          with a right-to-left card, and the two never meet.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={COMBO_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters take the same props and the same children, and which one is picked changes what is in the
        document rather than what is on screen: on canvas the series registers a draw function and hands nothing
        back to the tree, so the stage stops being able to count columns, stroke vertices or markers and keeps
        talking about the chips and the card, which are HTML either way. <C>axes</C> is the prop to distrust: it
        is one switch for both value axes, and because the room for the second scale is only reserved while it is
        on, a chart with a series on the second scale and the axes off keeps scaling that series to a scale
        nobody drew and keeps no room for its numbers. <C>hoverDim</C> is the lever this page keeps on display
        even though a combo usually cannot use it, and the stage says so rather than hiding it.
      </p>
      <PropsTable title="Chart.Bar" props={COMBO_BAR_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The columns are the series with the most say over the chart they are in. One column anywhere is enough
        to pull the left domain down to include nought, so every column stands on one line — and hide that
        series from the legend and the floor moves, because the domain is rebuilt from the series that are
        showing. Grouped columns divide the band between the series that are showing, and the line and the
        markers take no slot, which is why the column under a vertex stays centred on it rather than sliding
        aside. A bar has no second-scale prop at all, which is worth saying plainly: a combo whose right-hand
        series is a column is a combo with one scale and an axis element standing in an empty margin.
      </p>
      <PropsTable title="Chart.Line" props={COMBO_LINE_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the two claims here that are easiest to get wrong. The first is what a second scale
        needs: <C>yFieldAxis=&quot;right&quot;</C> is what makes the second scale exist, and the axis element
        only stands in the room — write the element with nothing measured against it and it draws no ticks,
        move a series across with no element and it gets a scale against nothing. The second is the gap: a row
        with no value takes that series out of the card at that position while the position itself stays on the
        axis, which is the difference between a chart with a missing month and a chart with a shorter list. The
        cap on plotted points thins what is drawn and not the rows, so the card goes on answering for positions
        whose vertices were stride-decimated away.
      </p>
      <PropsTable title="Chart.Scatter" props={COMBO_SCATTER_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        A scatter is the series that can break a combo, and the stage demonstrates it: hand one of the series a
        numeric x column and the whole chart stops being a band chart, because the kit only builds bands when
        every x every cartesian series produced was a string. Nothing then arrives, in two different ways: the
        columns&apos; group is never written at all, because a column is laid out inside a band and there is no
        band to lay one out in, while the markers&apos; group is written and strikes no path, and the strip under
        the plot keeps its domain line and loses every label it was about to print. That is the regression
        card&apos;s situation, and it is harmless there for one reason only — that card has no columns in it, and
        its markers are placed by numbers like its line is. Markers on a band chart sit at the
        centre of the band their own x names, which is the same centre the line above them uses, and the size
        bound matters more than it looks: a series whose size column never varies is rendered at the small
        bound, not somewhere in the middle of the two.
      </p>
      <PropsTable title="Chart.Legend / Chart.Tooltip / Chart.Hover / axes" props={COMBO_FEATURES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The elements that draw no geometry of their own decide what the chart can be asked about, and two of
        them are worth their price here. The strip under the plot and the ticks on the left are drawn by two
        elements and by nothing else, so this stage always writes both: leave them out and the chart keeps the
        room they would have stood in and shows neither line nor labels. Written, the strip ignores the tick
        count on a band chart because it prints one label per category rather than sampling; the left scale is the opposite,
        and its tick count does bite, defaulting to <C>{KIT_TICK_COUNT}</C>. The right scale never gets
        gridlines, because they are asked for on the left alone. The card is proved by driving a pointer onto a
        position and reading its rows back in the order the series were written, and <C>Chart.Hover</C> is proved
        by its absence: switch it off and the rect over the plot disappears, the card never comes up, and the
        dimming has no hover to work from.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        How the positions every series shares are built, and the order they come out in:
      </p>
      {COMBO_AXIS_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the card collects, where it is anchored, and the one mode its element answers:
      </p>
      {COMBO_CARD_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the two pieces that decide what a keyboard reaches and what a pointer leaves in the dark — a hole
        such as the stage&apos;s is punched at index <C>{GAP_INDEX}</C> of one list:
      </p>
      {COMBO_A11Y_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
    </section>
  </div>
);

export default ComboChartPage;
