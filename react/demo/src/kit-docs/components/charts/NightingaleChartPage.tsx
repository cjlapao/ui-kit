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
import { NightingaleChartPlayground } from "./NightingaleChartPlayground";
import NightingaleTornado from "./examples/NightingaleTornado";
import NightingalePrecipitation from "./examples/NightingalePrecipitation";
import tornadoCode from "./examples/NightingaleTornado.tsx?raw";
import precipCode from "./examples/NightingalePrecipitation.tsx?raw";
import {
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  NIGHTINGALE_CENTER_TABLE,
  NIGHTINGALE_ENGINE_EXCERPTS,
  NIGHTINGALE_FEATURES_TABLE,
  NIGHTINGALE_ENGLISH_ONLY,
  NIGHTINGALE_NEVER_IN_CATALOG,
  NIGHTINGALE_ROOT_EXCERPTS,
  NIGHTINGALE_ROOT_TABLE,
  NIGHTINGALE_SERIES_EXCERPTS,
  NIGHTINGALE_SERIES_TABLE,
  NIGHTINGALE_TRANSLATED_BY_CALLER,
  PEAK_WORD,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
} from "./nightingaleFixture";

/**
 * The only keys this chart answers to are the legend chip's, because the chip is the only element
 * in it that is not painted. The claim is guarded by a scan of every source file in this directory
 * for key handling of any kind — see the preview test.
 */
export const NIGHTINGALE_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chips, and nothing else. The petals, their leader spokes, the per-petal ticks, the group arcs and the peak word are all painted inside the image, the centre readout is a div the pointer is told to ignore, and no element in this chart carries a tabindex.",
  },
  {
    keys: ["Enter"],
    action:
      "On a chip, hides the rose. Every chip of the series carries that series' id, so the twelfth chip does exactly what the first does, and the group goes to zero opacity with all twelve paths still standing in the document.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter, because a chip is a button that reports itself with aria-pressed: the browser hands the key over and the kit wrote no handler of its own to intercept it.",
  },
];

export const NightingaleChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Nightingale"
      description="A rose where the angles are equal and the radii carry the value: every wedge is handed the same share of the sweep by d3, and its reading decides only how far out it is filled, between the hub you gave it and the ring the plot allows. It is a mode of the pie rather than a series of its own — set nightingale on Chart.Pie and the colours, the gaps, the corners, the labels, the ticks, the group arcs and the card all carry over. What does not carry over is the pie's way of resolving a pointer by value, and the middle readout, which gives up when there is no hub to write into."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The rose below is one <C>Chart.Pie</C> with the mode on. Its twelve wedges are the same
        angle whatever the readings say, so the only number in the picture is distance from the
        middle — which is why the readouts under the stage measure the petals, the spokes and the
        ticks out of the painted document instead of quoting this page.
      </p>
      <NightingaleChartPlayground />
    </section>

    <ExampleCard
      title="US tornado climatology by month"
      description="Twelve equal 30° wedges whose depths map the 1991–2020 monthly averages — the Apr–Jun peak bulges to the outer ring while quiet months hug the hub. Outside labels name each month with its average count."
      code={tornadoCode}
      filename="NightingaleTornado.tsx"
    >
      <NightingaleTornado />
    </ExampleCard>
    <ExampleCard
      title="US average monthly precipitation"
      description="January anchored at 12 o'clock (startAngle −π/12), seasonal hues across the year, and the annual average in the center. Each petal's depth is the month's inches."
      code={precipCode}
      filename="NightingalePrecipitation.tsx"
    >
      <NightingalePrecipitation />
    </ExampleCard>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the two shipped examples actually differ by
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        They are the same twelve months drawn twice, and they differ by six props and three
        children. The tornado rose sits at <C>{'innerRadius={0.18}'}</C> inside a ring of{" "}
        <C>{'outerRadius={0.8}'}</C>: its shortest petal — December, at <C>{'value={8.5}'}</C>{" "}
        against a tallest of <C>{'value={144.4}'}</C> — earns six hundredths of the span between the
        two, and the hub is added underneath it, so the petal still stands a little over a fifth of
        the way out instead of vanishing. It ships no <C>Chart.PieCenter</C>, and its card could not
        be raised anyway: there is no <C>Chart.Hover</C> in the file, so the root never gets the rect
        that catches a pointer. The precipitation rose takes the hub to <C>{'innerRadius={0.32}'}</C>{" "}
        and pulls the ring back to <C>{'outerRadius={0.78}'}</C>, and its narrow range —{" "}
        <C>2.07</C> to <C>3.44</C> — means the shortest petal still stands six tenths of the way out,
        so it reads as a pie with a slightly uneven edge rather than as a rose. That hub is what buys
        its centre: <C>Chart.PieCenter</C> gives up at once when <C>innerRadius</C> is nought, so a
        rose without a hub has no middle readout whatever the caller writes into it. Both set{" "}
        <C>{'startAngle={-Math.PI / 12}'}</C>, and that is not a rounding flourish: the first wedge
        begins fifteen degrees before twelve and spans thirty, so January is centred on the top
        rather than starting there. And the wet month is the one carrying the extras: per-petal ticks,
        four season arcs, a peak word, a rounded corner, a centre figure written by hand, a tooltip
        with its own rows and a <C>Chart.Hover</C> to answer the pointer. Neither example passes{" "}
        <C>showLabels</C>, and neither needs to — for a rose the React layer defaults it to the mode,
        which is why both cards can promise names outside the ring.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A screen reader is handed one element per painter: an <C>&lt;svg role=&quot;img&quot;&gt;</C>{" "}
          or a <C>&lt;canvas role=&quot;img&quot;&gt;</C> whose accessible name is the title above
          it — <C>{CHART_TITLE}</C> on the stage — and only when there is no title does the{" "}
          <C>ariaLabel</C> get its turn. Everything painted under that image is decoration to the
          reader: twelve filled paths, twelve leader spokes, twelve tick marks, the group arcs and
          the peak word, none of which carries a role, a label or a description of its own.
        </p>
        <p>
          The words that do survive are the ones the kit writes as HTML over the top of the image.
          The centre readout is three <C>div</C>s positioned on the middle with{" "}
          <C>{'pointerEvents: "none"'}</C>, and they are siblings of the image rather than children
          of it, so a reader walks straight into them: <C>{CENTER_TITLE}</C>, the figure, and{" "}
          <C>{CENTER_SUBTITLE}</C>. That figure is the sum of the readings unless the caller wrote
          one, which on a rose is the least informative number available — the twelve months of
          tornadoes add up to 584.9 while the picture is about which month is largest.
        </p>
        <p>
          The rest of the data reaches the reader through the legend, which for a pie is expanded
          into one chip per wedge: twelve real buttons, each labelled with its month and each
          reporting <C>aria-pressed</C>. That is the closest thing this chart has to a table, and it
          is only there because the legend was asked for. Turn it off and the rose has no accessible
          content beyond its name and whatever the centre happens to be saying.
        </p>
        <KeyboardSupportTable bindings={NIGHTINGALE_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          The chips are the whole of it. There is no way to move between wedges with the keyboard, no
          way to raise the card without a pointer, and no way to make the centre quote a month
          without one either: the hovered wedge comes out of a hit test that runs on pointer
          coordinates, and nothing in this directory reads a key. Hiding the rose is the one
          interaction, and it is absolute — all twelve chips belong to the same series id, so the
          first of them takes the whole picture away and the group goes to zero opacity with every
          path still in the tree.
        </p>
        <p>
          The chip&apos;s swatch is a circle, which is what the legend gives a pie; a dial, by
          contrast, is given the line-and-dot swatch a line chart uses. The shape is chosen by chart
          kind, and a rose is a pie under the hood.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered by the root, and the root does not ask the series anything. It
          takes the middle of the plot box, computes a distance, and lets anything inside{" "}
          <C>{'Math.min(width, height) / 2 - 8'}</C> be a hit — which is the whole plot radius, not
          the ring the series settled on after it applied <C>outerRadius</C>, and not the petal
          either. Aim at the empty space beside a short petal and a wedge still answers; shrink the
          ring to half the plot and the pointer keeps reaching past it. That is also why{" "}
          <C>Chart.Hover</C> is not decoration: without that element there is no transparent rect
          over the plot, and with no rect nothing is hovered, no card appears and the centre never
          changes.
        </p>
        <p>
          A rose resolves the angle by wedge count rather than by value — one twelfth of the sweep
          per month, the same arithmetic the layout used — which is the fix for the obvious bug, and
          it means the wedge you hit is decided by direction alone. Outside the sweep the answer is
          nothing at all: on a half rose, the missing half cannot be pointed at.
        </p>
        <p>
          The entrance is where a rose lies most convincingly, and it does not stop lying when the
          chart settles. <C>grow</C> and <C>sweep</C> are one generator in the SVG painter: it cuts
          every wedge at the ring&apos;s full radius and reveals it by angle, so the reading a petal
          carries never reaches its own path — the preview test measures all twelve petals on the rim
          in the settled picture, not just mid-growth.
          <C>radial</C> is the honest one by the time it lands: it grows every wedge together out
          from the hub, so the depths are flat while it arrives, and only in its last frame does it
          hand back the paths the engine cut. <C>fade</C> paints those finished, correctly-sized
          paths from the first frame. A rose whose whole point is the depth of each month therefore
          ships with two entrances that hide the depths permanently, one that hides them only while
          it is arriving, and one that never hides them at all; asking for no entrance (<C>animation=&quot;false&quot;</C>)
          keeps the chart on the generator that hides them — <C>grow</C> being the kit's own
          default, which is why the stage is wired to say so rather than to look pretty.
          The root decides whether to animate at all from a signature built out of each
          series&apos; rows and their hidden ids, so changing the readings replays the entrance while
          changing a colour does not — and the stage remounts the chart on its own key, which is why
          every lever here replays it.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>{NIGHTINGALE_TRANSLATED_BY_CALLER[0]}</p>
        <p>{NIGHTINGALE_TRANSLATED_BY_CALLER[1]}</p>
        <p>
          {NIGHTINGALE_ENGLISH_ONLY[0]} The word beside it, <C>{SPINNER_LOADING_KEY}</C>, is{" "}
          <C>{SPINNER_LOADING_EN}</C> in the English catalogue and <C>{SPINNER_LOADING_DE}</C> in
          the German one — the only pair in this chart that a translation table can reach.
        </p>
        <p>{NIGHTINGALE_ENGLISH_ONLY[1]}</p>
        <p>
          {NIGHTINGALE_ENGLISH_ONLY[2]} The stage asks for <C>peakLabel=&quot;{PEAK_WORD}&quot;</C>{" "}
          for exactly that reason, and the shipped examples do the same in their own words; leave the
          prop out and nothing marks the tallest petal.
        </p>
        <p>{NIGHTINGALE_NEVER_IN_CATALOG[0]}</p>
        <p>{NIGHTINGALE_NEVER_IN_CATALOG[1]}</p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        API
      </h2>
      <PropsTable title="Chart.Svg / Chart.Canvas" props={NIGHTINGALE_ROOT_TABLE} />
      <PropsTable title="Chart.Pie" props={NIGHTINGALE_SERIES_TABLE} />
      <PropsTable title="Chart.PieCenter" props={NIGHTINGALE_CENTER_TABLE} />
      <PropsTable
        title="Chart.Legend / Chart.Tooltip / Chart.Hover"
        props={NIGHTINGALE_FEATURES_TABLE}
      />
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The lines that decide how big the ring is, where the names stand, what the ticks are struck
        against and which arcs survive their own bounds:
      </p>
      {NIGHTINGALE_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — what buys the equal angles, what a rose with no total gets,
        and which clamp a corner passes through:
      </p>
      {NIGHTINGALE_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles for the pointer, plus the two features that turn a pie into twelve
        chips over a box nobody can click through:
      </p>
      {NIGHTINGALE_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{excerpt.from}:</p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
    </section>
  </div>
);

export default NightingaleChartPage;
