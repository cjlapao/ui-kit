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
import { PolarChartPlayground } from "./PolarChartPlayground";
import PolarStacked from "./examples/PolarStacked";
import PolarGrouped from "./examples/PolarGrouped";
import polarStackedCode from "./examples/PolarStacked.tsx?raw";
import polarGroupedCode from "./examples/PolarGrouped.tsx?raw";
import {
  AUTONOMOUS_NAME,
  CHART_TITLE,
  HEAVIEST_SECTOR,
  POLAR_AXIS_TABLE,
  POLAR_CENTER_TABLE,
  POLAR_ENGLISH_ONLY,
  POLAR_ENGINE_EXCERPTS,
  POLAR_NEVER_IN_CATALOG,
  POLAR_ROOT_EXCERPTS,
  POLAR_ROOT_TABLE,
  POLAR_SERIES_EXCERPTS,
  POLAR_SERIES_TABLE,
  POLAR_TRANSLATED_BY_CALLER,
  SPINNER_LOADING_KEY,
} from "./polarFixture";

/**
 * The Polar page.
 *
 * The playground is the schema-driven one, so the controls, the stage and the Code view all
 * come out of the same field list, and every sentence below was written against something the
 * stage can be made to show. The two shipped examples stay exactly as they shipped: twelve
 * sectors stacked with the autonomous share in the middle, and the eight-sector grouped set
 * with the dashed polygon grid and rounded corners.
 */

const POLAR_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chips, one at a time, in the order the rings were declared. Nothing else in the chart can be reached: the wedges, the spokes and the readout are painted, not focusable.",
  },
  {
    keys: ["Enter"],
    action:
      "On a chip, hides that ring and shows it again. The chip reports itself with aria-pressed, and the ring it belongs to takes its figures out of the shared scale and out of the card — but not the sector names, which the first ring owns.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter: a chip is a real button, so the browser hands this key to it for nothing and the kit wrote no handler of its own anywhere in the chart.",
  },
];

export const PolarChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Polar"
      description="A rose / nightingale chart: one annular segment per category per series, fanned out from the center. The hole, the layout and the wedge spacing are decided by the first ring and shared by all of them, the rim is named from its rows alone, and a chart whose rows describe a single sector is not drawn at all."
    />

    <PolarChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="AI workflow adoption map"
        description="Twelve product-workflow sectors stacked radially by how much of the work a person did — the center callout surfaces the 59 % autonomous share while the perimeter labels name every sector."
        code={polarStackedCode}
        filename="PolarStacked.tsx"
      >
        <PolarStacked />
      </ExampleCard>
      <ExampleCard
        title="Monaco Grand Prix — sector performance by team"
        description="Eight sectors with three teams side-by-side: rounded segment corners, a dashed polygon grid, second-formatted ticks, and a GP-branded center."
        code={polarGroupedCode}
        filename="PolarGrouped.tsx"
      >
        <PolarGrouped />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The two shipped examples are the two modes, and neither of them leaves the ask to one
        ring: <C>mode</C>, <C>innerRadius</C>, <C>segmentRadius</C> and{" "}
        <C>borderWidth</C> are repeated on all three rings, because the chart settles its
        numbers off the first ring and then lets each ring draw its own wedges by its own
        answers. The adoption map piles outward from a hole and is scaled by the busiest sector
        once everything is added together; the race map puts the rings side by side in each
        sector and is scaled by the tallest single answer. The playground opens on the first and
        reaches the second by one control, and its rows are written out rather than generated so
        that every wedge, ring and label can be checked against a row. Ask the mode of the last
        ring only and the stage shows what the kit heard: a chart that says it piles and stands
        side by side anyway.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          What the screen reader is told to trust is one element per painter: an{" "}
          <C>&lt;svg role=&quot;img&quot;&gt;</C> or a <C>&lt;canvas role=&quot;img&quot;&gt;</C>{" "}
          whose accessible name is <C>{CHART_TITLE}</C> — the title, failing that the{" "}
          <C>ariaLabel</C>, failing that the word <C>Chart</C>. Everything painted inside it is
          decoration: a wedge is a <C>&lt;path&gt;</C> with a fill and nothing else, no title, no
          description, no text a reader can walk, so a rose chart is announced as one image
          whatever it is showing.
        </p>
        <p>
          The centre readout is the exception, and an exception worth understanding before you
          rely on it. <C>Chart.PolarCenter</C> is HTML absolutely positioned over the middle of
          the box, which puts it <em>outside</em> the element the reader was told to trust, so its
          three lines are read as ordinary text after the chart rather than as part of it — the
          figure arrives with nothing saying it belongs to the picture above. It is also the only
          part of the chart that answers the pointer for a reader that cannot see the pointer:
          while a wedge is under it, the line above the figure becomes that wedge&apos;s ring and
          the figure becomes that wedge&apos;s own answer, while the line underneath keeps saying
          what it was written to say.
        </p>
        <p>
          The legend chips are real <C>&lt;button type=&quot;button&quot;&gt;</C> elements and the
          only thing in the chart you can reach with the keyboard. They report{" "}
          <C>aria-pressed</C> honestly, which is more than their appearance does: a hidden ring is
          marked by a <C>line-through</C> and a lowered opacity on the chip alone. What hiding a ring
          really changes is bigger than that styling suggests — its wedges go, its figures leave
          the shared scale, and the card stops listing it — while the sector names round the rim
          stay exactly where they were, because those belong to the first ring and it is still
          mounted.
        </p>
        <p>
          The grid layer carries <C>pointer-events: none</C>, so a spoke never wins against a
          wedge, and the pointer surface is one transparent <C>&lt;rect&gt;</C> over the plot. A
          chart whose rings were all handed empty rows says <C>No data</C> in text a reader can
          find; a chart whose rows describe fewer than two sectors says nothing at all and draws
          nothing at all, which is the failure mode to know about, because it looks like a data
          problem rather than a configuration one.
        </p>
        <KeyboardSupportTable bindings={POLAR_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          There is no keyboard interaction with the chart itself. A search across this component
          tree for a key handler, a focusable index or a call to focus returns nothing: no arrow
          key walks the sectors, no key raises the card, and no key moves the pointer from wedge
          to wedge. The three rows above are the complete honest set — reaching the chips and
          operating them — and a pointer is the only way to anything else. Anything else would be
          a binding the kit does not have.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hovering is where a rose chart does something a radar cannot. The wedge under the
          pointer slides outward by its ring&apos;s own <C>hoverOffset</C> and takes a
          <C>hoverBrightness</C> filter —
          both are style, not geometry, so the wedge&apos;s own <C>d</C> is untouched — while every
          other ring in the chart drops to the root&apos;s <C>hoverDim</C>, including the one whose
          figures settled the scale. That last part is worth watching in the stage: the ring you
          are not looking at is the one that decided how far the ring you are looking at reaches.
          The card lists one line per ring that answered for that sector, with the sector&apos;s
          name as its header, and it is HTML placed by the box the wedge occupies. A pointer farther
          from the middle than one and fifteen twentieths of the radius is refused before any of
          that happens, so the band outside the rim belongs to the sector names and not to the
          wedges.
        </p>
        <p>
          The entrance runs on a clock rather than on layout, and what it grows depends on the
          kind: <C>grow</C> sweeps every wedge outward from the hole, <C>fade</C> lifts the whole
          ring&apos;s opacity from near nothing, and the two kinds a rose chart accepts beyond
          those borrow the shapes of other charts. A wedge mid-growth is a real wedge at a smaller
          radius, not a placeholder, and its hit area is the finished one — so a pointer can hit a
          wedge the eye has not seen arrive. Turning the entrance off is the honest way to inspect
          any of this, and it is the first control the playground flips for its tests.
        </p>
        <p>
          Loading replaces the chart rather than decorating it: under the skeleton kind the rings,
          the spokes, the wedges, the names and the chips all leave the document and an{" "}
          <C>aria-hidden</C> block of bars arrives, while the centre readout — being HTML outside
          the chart&apos;s own state machine — stays and keeps quoting the figure it was given.
          The progress kind is quieter and kinder: the bars go, a spinner arrives carrying the
          kit&apos;s own translated word, and the chart underneath is simply not there to be read.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          {POLAR_TRANSLATED_BY_CALLER[0]} {POLAR_TRANSLATED_BY_CALLER[1]}
        </p>
        <ul className="ml-4 flex list-disc flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-400">
          {POLAR_ENGLISH_ONLY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          {POLAR_NEVER_IN_CATALOG[0]} {POLAR_NEVER_IN_CATALOG[1]}
        </p>
        <p>
          The one string that does come from the catalog is the spinner&apos;s own label, key{" "}
          <C>{SPINNER_LOADING_KEY}</C>; the German build reads it as <C>Wird geladen</C>, and it
          belongs to the shared loader rather than to the rose chart. The skeleton kind never
          reaches it.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no mirroring
          anywhere in this tree. The sectors go round in the order your rows arrive in, mapped
          through <C>-Math.PI / 2 + i * 2 * Math.PI / n</C>, so the first sector is at twelve
          o&apos;clock and the rest follow clockwise whatever the direction; a right-to-left
          product gets a clockwise rose chart. The numbers beside the rings are pinned seven
          pixels to the <em>left</em> of the top spoke with a <C>textAnchor=&quot;end&quot;</C>,
          and the sector names are anchored <C>start</C> or <C>end</C> by the sign of the cosine of
          their own angle — both geometry, not typography, and neither turns around. What does turn
          around is whatever is HTML rather than SVG: the legend row, the card&apos;s rows and the
          centre readout are flex rows, so they reverse on their own under an ancestor{" "}
          <C>dir=&quot;rtl&quot;</C>, which is the browser and not the chart.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={POLAR_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters take the same props and the same children, and which one you pick changes
        what is in the document rather than what is on screen: the canvas branch keeps no rings,
        spokes or wedges in the tree to inspect or count, while the chips and the centre readout
        are HTML either way. <C>height</C> is the prop to understand before tuning anything else,
        because a rose chart is sized by it and by little else — the radius is half the shorter
        side of what the title and the padding leave, less a margin of <C>56</C>, so a taller box
        is the only way to buy a bigger chart and a wider one buys room for the sector names that
        stick past the rim. <C>hoverDim</C> is the prop a rose chart has that a radar cannot use:
        on a radar the hover contains every polygon, so there is nothing to step back, while here
        the rings that were not hit really do drop to it. <C>axes</C> is the switch people reach
        for and should not: it turns the cartesian chrome off, and a rose chart has none, so
        switching it changes nothing you can measure — the rings and the spokes come from the
        root&apos;s own polar layer and never consult it.
      </p>
      <PropsTable title="Chart.Polar" props={POLAR_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        One ring decides more than it should, and the playground makes that visible on purpose:
        the ruler, the hole and the gaps between sectors are read off the <em>first</em>
        registered ring and shared by every ring after it, so a second ring&apos;s answer to any
        of those changes nothing. Each ring then draws its own wedges by its own answers though,
        which is why the shipped examples repeat <C>mode</C> and{" "}
        <C>innerRadius</C> on every one of them: a ring nobody asked falls back to the
        kit&apos;s own answer and draws three wedges to a sector inside a chart whose numbers were
        settled as though it piled. The same is true of the sector names — the rim is labelled from the first
        ring&apos;s rows and its rows alone, and the rings behind it are read <em>by position</em>{" "}
        against those sectors. The stage has a row set that makes the point: the first ring calls
        its seventh sector one thing and the other two call the same row something else, and every
        wedge still lands where the first ring said, because nobody compares names.{" "}
        <C>innerRadius</C> is clamped at <C>0.95</C> and the largest answer wins for all of them,
        so one greedy ring opens a hole the polite rings cannot close. <C>segmentGap</C> is
        documented as auto-defaulting to three and carries no fallback of its own. A figure below
        zero is not refused either: a wedge that cannot be drawn becomes a half-pixel sliver at the
        same radius, still painted and still hit by the pointer, which is how a rose chart turns a
        bad number into a quiet one. <C>color</C> is a tone the theme either knows or does not,
        and an unknown one is neither an error nor a blank: it becomes the palette entry for that
        ring&apos;s place, which is why a mistyped tone paints a colour nobody chose instead of
        breaking the chart.
      </p>
      <PropsTable title="Chart.PolarAxis" props={POLAR_AXIS_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        This element paints nothing: it is a bag of configuration the root reads through the
        children summary, and the grid is drawn by the root&apos;s own layer, which is why one ring
        count, one outer value and one stroke serve the rings and the spokes together — the spokes
        then take a fixed fraction of that stroke for themselves, which no prop touches.{" "}
        <C>gridLines</C> is both the ring count and the ruler: the outer ring is the outer value,
        the rings are its even divisions, and a ring that falls inside the hole is not drawn
        faintly but not drawn at all, its number going with it. Left to itself the scale is settled
        by the first ring&apos;s own answer about layout — the tallest figure of all when it claims
        to group, the busiest sector when it claims to pile — so a chart whose first ring lies about
        its mode gets numbers no wedge agrees with, and the stage shows exactly that when you ask
        it to label the rings. <C>domainMax</C> is the safety valve: name it and the ruler is
        yours, whatever the rows say.
      </p>
      <PropsTable title="Chart.PolarCenter" props={POLAR_CENTER_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Three lines, one figure, and no opinion about what any of them mean: the kit draws the
        title, the value and the footnote and nothing else, so the arithmetic behind the number is
        the caller&apos;s — including which rows were counted, since a ring hidden through the
        legend still feeds the scale behind it. The readout is sized from the hole and never from
        the text: the box is one and nine tenths times the hole&apos;s radius, with a floor of{" "}
        <C>160</C> pixels, which is why a small hole gives you a box wider than the hole it is
        supposed to sit in and a figure that wraps. It has no loading state and no empty state of
        its own: over a skeleton it keeps quoting the last thing it was given, and on a chart the
        root refused to draw there is no polar space for it to occupy, so it leaves without a word.
      </p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The busiest sector of the set the stage opens on is {HEAVIEST_SECTOR}&apos;s, and the
        middle of the chart quotes the share {AUTONOMOUS_NAME.toLowerCase()} takes of everything
        the three rings answered; both are added up out of the rows the Code view prints rather
        than typed in, so the figure in the centre cannot drift away from the data beside it.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The lines that decide what a wedge is painted with, what it does under the pointer, and
        when a ring is allowed to appear at all:
      </p>
      {POLAR_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — where the rings are put, what an absent figure does to its
        neighbours, and where a pile starts:
      </p>
      {POLAR_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles once for every ring in the chart, above the series:
      </p>
      {POLAR_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
    </section>
  </div>
);

export default PolarChartPage;
