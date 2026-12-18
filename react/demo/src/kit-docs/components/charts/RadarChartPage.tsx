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
import { RadarChartPlayground } from "./RadarChartPlayground";
import Radar from "./examples/Radar";
import radarCode from "./examples/Radar.tsx?raw";
import {
  RADAR_AXIS_TABLE,
  RADAR_ENGLISH_ONLY,
  RADAR_ENGINE_EXCERPTS,
  RADAR_NEVER_IN_CATALOG,
  RADAR_ROOT_EXCERPTS,
  RADAR_ROOT_TABLE,
  RADAR_SERIES_EXCERPTS,
  RADAR_SERIES_TABLE,
  RADAR_TRANSLATED_BY_CALLER,
  SPINNER_LOADING_KEY,
} from "./radarFixture";

export const RadarChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Radar"
      description="One polygon per series on a set of axes everyone shares. The axes are the rows of the first polygon and nobody else's; the rings, the spokes and both sets of labels are painted by the root once for the whole chart; and a set of two axes is not a polygon, which the kit answers by drawing nothing at all."
    />

    <RadarChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Enterprise readiness gaps"
        description="Launch build, target bar, and buyer benchmark expose the gates that still block enterprise rollout — three polygons, a dashed target, unit-labeled rings, and a launch-ready goal marker."
        code={radarCode}
        filename="Radar.tsx"
      >
        <Radar />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The shipped example is the case this chart type was built for, and the playground
        above is drawn from the same eight rows so the two can be compared line by line.{" "}
        <C>Chart.RadarAxis</C> is given <C>{'rings={4} domainMax={100}'}</C> and a{" "}
        <C>tickFormat</C> that writes the unit, which are the three things the kit will not
        do for you: it will divide the ring it settled on into four, label each ring with its
        own bare number, and put no unit anywhere. Note that the example passes{" "}
        <C>fillOpacity</C> to each polygon rather than leaving it — at the kit&apos;s own{" "}
        <C>0.18</C> three overlapping washes read as one muddy shape, which is why a radar
        that means to be read needs its opacities chosen, not defaulted.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The chart is one image. The painter — <C>Chart.Svg</C> or <C>Chart.Canvas</C> —
          carries <C>role=&quot;img&quot;</C> with a single accessible name, resolved as{" "}
          <C>summary.title ?? ariaLabel ?? &quot;Chart&quot;</C>. A{" "}
          <C>&lt;Chart.Title&gt;</C> wins that order, so <C>ariaLabel</C> is only ever heard
          on a chart that has no title, and a reader who puts a title on a radar and a careful{" "}
          <C>ariaLabel</C> beside it has written one string nobody reads. Everything else in
          the plot is decoration: the rings and spokes are <C>&lt;path&gt;</C> and{" "}
          <C>&lt;line&gt;</C> elements, the polygon is two paths sharing one{" "}
          <C>d</C>, the vertices are <C>&lt;circle&gt;</C>s, and none of them carries a{" "}
          <C>title</C>, a <C>desc</C>, an <C>aria-</C> attribute or a <C>role=</C>. The eight
          axis names really are <C>&lt;text&gt;</C> elements, but they sit inside the element
          whose role is <C>img</C>, so the accessibility tree gets one node with one name and
          not eight words. The grid layer as a whole is{" "}
          <C>pointer-events: none</C>, and so is the group holding the goal dot and its label.
        </p>
        <p>
          The one control is the legend chip, and it is a real button:{" "}
          <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C> whose label
          is <C>d.name ?? d.id</C>. That fallback is the reason a radar should always name its
          polygons: leave <C>name</C> out and the chip a screen reader announces is{" "}
          <C>series-0</C>, the id the registry synthesises from the position, which tells a
          listener nothing about which of the three answers they are being asked to hide. The
          chip reports state through <C>aria-pressed</C>; what it does not report is the strike
          through its own label, because hiding a polygon restyles the label to{" "}
          <C>line-through</C> at the subtle text colour and the button to <C>opacity: 0.55</C>{" "}
          — three visual signals and no announcement.
        </p>
        <p>
          Hiding a polygon is also not removing it. Its group stays in the tree at{" "}
          <C>opacity: 0</C> and <C>pointer-events: none</C> behind a <C>250ms</C> transition,{" "}
          <em>and</em> it goes on setting the outer ring, because the root scans every
          registered radar series for its maximum before anyone is asked who is hidden. That is
          the sharp edge of this chart for a reader: switching the tallest polygon off leaves
          the rings exactly where they were, so the two remaining polygons do not grow into the
          space and the numbers keep the scale the hidden one chose. The stage says so plainly
          — hide the benchmark with one answer past the ring and the outer ring stays where it
          was. And <C>loading</C> is the other story: under the skeleton kind the plot, the
          grid and the chips are all replaced by one block carrying <C>aria-hidden</C>, so
          there is nothing left to announce at all; the spinner and progress kinds overlay
          instead, and only the spinner arrives carrying a word of its own.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>, <C>onKeyPress</C>,{" "}
          <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C> returns nothing — not in the radar
          series, not in the grid, not in the root, not in the legend, the tooltip or the
          hover. There is no key handling in this component and nothing is made focusable: the
          plot is a picture. The single exception is the legend, and it is not the
          chart&apos;s invention — each entry is a native button, so the browser gives it a tab
          stop and activates it on Enter and Space. With three polygons that is exactly three
          stops, and they are the only keyboard surface this chart has.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the three legend chips. The plot, the rings, the spokes, the polygons, the vertex dots and the goal marker are all passed over — none of them can be focused.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend chip: hides that polygon. The browser's own button behaviour, not the chart's — the kit has no key handler to call.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend chip: the same activation as Enter. aria-pressed is what reports which polygons are currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around. Every readout a radar has is pointer-only: the snap to
          the nearest axis, the card naming that axis with one row per polygon, and the pop dot
          each polygon leaves on the snapped spoke. A keyboard reader cannot ask what{" "}
          <C>Key rotation</C> or <C>RPO drills</C> scored, which is the entire figure this chart
          type exists to show, and there is no arrow key that moves the snap because there is no
          snap to move. If the numbers matter, print them: the stage above reads them out of the
          DOM into ordinary text, and that is the pattern to copy rather than the chart itself.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer does not find a point, it finds an <em>axis</em>. The root takes the
          pointer&apos;s distance from the centre, throws the readout away past{" "}
          <C>R * 1.15</C> — fifteen per cent beyond the outer ring, so a cursor in the corner of
          the box reports nothing at all — and otherwise snaps to whichever spoke the angle
          falls nearest, at the same angle the geometry uses, starting at twelve o&apos;clock and
          going clockwise. Every visible polygon is then read at that one axis and handed to the
          card as one row each, which has a consequence nobody expects:{" "}
          <C>hoverDim</C> cannot dim anything on a radar, because the dimming helper keeps full
          opacity for every series present in the hover&apos;s own items, and a radar&apos;s
          hover contains all of them. The stage measures it rather than claiming it — the number
          of polygons that stepped back is printed with the card&apos;s contents.
        </p>
        <p>
          Two things arm the pointer, and only one of them is a component. The interaction
          surface is a transparent <C>&lt;rect&gt;</C> the root lays over the plot in the svg
          painter; <C>&lt;Chart.Hover&gt;</C> renders nothing and installs nothing, and its{" "}
          <C>onHover</C> is a subscription to the hover the root already computed. And the radar
          branch of that computation is refused the moment a cartesian series is registered
          alongside it — the check is that no cartesian series is visible — so a radar sharing a
          chart with a line loses its readout to the line rather than sharing it.
        </p>
        <p>
          Two shapes the kit declines to draw, and says nothing about. A polygon left with one
          answer has no line to make: the engine closes a polygon only when every axis was
          answered, and a run of a single point is not a run, so what is left on screen is one
          vertex the kit plots and draws no path for. And an axis list that stops at two is not
          a radar at all — the root&apos;s layout gives up below three axes, which takes the
          rings, the spokes and all three polygons with it. There is no <C>console.warn</C>{" "}
          anywhere in this tree, so the empty chart is the only message the developer gets.
        </p>
        <p>
          The entrance has one flag and two shapes. A radar&apos;s progress scales every vertex
          out from the centre toward the rim, so a half-finished polygon is a <em>small</em>{" "}
          polygon; the exception is <C>fade</C>, which draws the finished polygon and rides the
          group&apos;s opacity instead. That is why three of the four entrance names look alike
          mid-flight: <C>grow</C>, <C>sweep</C> and <C>radial</C> all take the scaling path, and
          only <C>fade</C> is a different mechanism. Both branches read{" "}
          <C>animationsDisabled</C>, which the root sets from the operating system&apos;s
          reduced-motion preference, so a reader who asked for less motion gets the finished
          chart on the first frame. The grid never animates at all: the rings, the spokes and
          both sets of labels are painted once and shared by every polygon, which is also why
          they are polygons rather than circles — each ring is a closed path joining the spokes.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no <C>toLocaleString</C> and no
          catalog lookup anywhere in the radar path — {RADAR_NEVER_IN_CATALOG} What appears on
          screen comes from one of two places. Either you supplied it, in which case it is your
          string and you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {RADAR_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch behind it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {RADAR_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Numbers are the part to look at, because a radar writes two kinds of them itself. The
          ring labels are <C>String(Math.round(v * 10) / 10)</C> — the value of each ring,
          rounded to one decimal, with no unit and no thousands separator anyone gets to choose
          — and the card&apos;s values are <C>formatSI</C>, which is compact and equally
          unlocalised. Both have exactly one hook: <C>tickFormat</C> on{" "}
          <C>&lt;Chart.RadarAxis&gt;</C> replaces the ring labels wholesale, which is why the
          example above passes a formatter that says <C>pts</C>, and <C>itemFormat</C> on the
          card receives the value and the polygon name and its return value replaces the
          formatted text. Everything else — the axis names, the chip labels, the goal word —
          already came from you. The two lines the root really does write, the empty state and
          the error boundary, are hard-coded English with no key to translate.
        </p>
        <p>
          The one word the chart can be made to say by itself is the spinner&apos;s: under{" "}
          <C>loaderType=&quot;spinner&quot;</C> the ring is labelled <C>{SPINNER_LOADING_KEY}</C>,
          a key of the built-in catalog and the only string here a locale changes — the German
          build reads <C>Wird geladen</C>. The skeleton kind does not even reach it, because it
          replaces the chart with an <C>aria-hidden</C> block of bars and never reads the loader
          props at all.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no
          mirroring in this tree. The axis order is the order your rows arrive in, mapped
          through <C>-Math.PI / 2 + i * 2 * Math.PI / n</C>: the first row is at twelve
          o&apos;clock and the rest follow clockwise whatever the direction, so a right-to-left
          product gets a clockwise chart. The ring labels are pinned seven pixels to the{" "}
          <em>left</em> of the top spoke with a <C>textAnchor=&quot;end&quot;</C>, and the axis
          names are anchored <C>start</C> or <C>end</C> by the sign of the cosine of their own
          angle — both are geometry doing the work, not typography, and neither turns around.
          What does turn around is the chrome that is HTML rather than SVG: the legend row and
          the card&apos;s label-and-value rows are flex rows, so they reverse on their own under
          an ancestor <C>dir=&quot;rtl&quot;</C>, which is the browser and not the chart.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={RADAR_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props and the same children; which one you pick changes
        what is in the document rather than what is on screen, because the canvas painter keeps
        no shapes to count and the legend is HTML either way. <C>height</C> is the one to
        understand before you tune anything else: the radius is half the shorter side of what is
        left of the box once the title and the padding have taken their share, less a margin of{" "}
        <C>48</C>, so a radar is sized by its height and a wide box buys nothing except room for
        the axis names that stick out beyond the rim. <C>axes</C> is the prop that surprises
        people: it is the switch for the cartesian chrome, which a radar does not have, so
        switching it off removes nothing visible and changes nothing measurable either — the
        rings, the spokes and their labels come out identical either way, because the polar grid
        is the root&apos;s own layer and does not consult that switch. <C>hoverDim</C> is the
        other one to know: on a chart whose hover contains every polygon, it has nothing to act
        on.
      </p>
      <PropsTable title="Chart.Radar" props={RADAR_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Two props do the naming and one of them is a lie worth knowing about: the declaration
        calls <C>valueYField</C> required, and the registry reads a column called{" "}
        <C>value</C> when it is absent, so a polygon with the wrong field name does not throw —
        it comes back with no finite answers, no geometry, and no group in the tree at all, since
        the component leaves before the svg branch. <C>axisField</C> is read from the first
        polygon only, so the second and third polygons&apos; own row names are never consulted:
        their values are read <em>by index</em> against the axes the first one laid out. That is
        why all three polygons in an example are given the same rows. <C>fillOpacity</C> is the
        prop with the widest reach — zero removes the wash entirely while the outline and the
        dots are still drawn, and the legend notices, because a chip&apos;s swatch is chosen from{" "}
        <C>d.fillOpacity</C> rather than from the kind of chart it belongs to. <C>goal</C> is
        pinned to the twelve o&apos;clock spoke whatever the data says, and clamped inside the
        outer ring, so a goal nobody can reach is a dot on the rim rather than one outside it.
        A tone the theme has never heard of is not an error either: the kit takes the palette
        entry for that polygon&apos;s place, so three polygons all asked to be periwinkle come
        back <C>#8b5cf6</C>, <C>#60a5fa</C> and <C>#34d399</C> — one colour per position, of
        which the first is the violet the launch polygon was already wearing, so the one control
        that looks like it worked is the one that did nothing at all.
      </p>
      <PropsTable title="Chart.RadarAxis" props={RADAR_AXIS_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        This element renders nothing: it is a bag of configuration the root reads through the
        children summary, and the grid is painted by the root&apos;s own layer. That is why the
        whole set is shared — one ring count, one outer value, one grid style for the rings and
        the spokes alike. <C>domainMax</C> is the prop to be careful with, because leaving it out
        means the kit takes the biggest answer of <em>any</em> registered polygon, hidden ones
        included, and rounds it up to the first step whose multiple of the ring count covers it:{" "}
        <C>97</C> over four rings becomes <C>100</C>, and one stray answer of <C>130</C> becomes{" "}
        <C>200</C> for every polygon in the chart. <C>gridStyle</C> is drawn from a table the
        rings and the spokes read together, so they always agree — and the spokes are then
        multiplied by a fixed <C>0.55</C> that no prop touches, which is the difference between a
        grid that reads as structure and one that reads as noise.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The lines that decide what a polygon is painted with, how large it is allowed to be, and
        what its chip is called:
      </p>
      {RADAR_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — where the first axis points, what happens to an answer
        past the ring, and when a polygon is allowed to close:
      </p>
      {RADAR_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the six the root settles above the series, plus the element that configures the grid
        and paints none of it:
      </p>
      {RADAR_ROOT_EXCERPTS.map((excerpt) => (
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

export default RadarChartPage;
