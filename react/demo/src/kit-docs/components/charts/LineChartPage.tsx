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
import { LineChartPlayground } from "./LineChartPlayground";
import LineReference from "./examples/LineReference";
import lineReferenceCode from "./examples/LineReference.tsx?raw";
import LineCurves from "./examples/LineCurves";
import lineCurvesCode from "./examples/LineCurves.tsx?raw";
import DualAxis from "./examples/DualAxis";
import dualAxisCode from "./examples/DualAxis.tsx?raw";
import {
  LINE_CHROME_TABLE,
  LINE_ENGLISH_ONLY,
  LINE_EXCERPTS,
  LINE_NEVER_IN_CATALOG,
  LINE_RENDERER_EXCERPTS,
  LINE_ROOT_TABLE,
  LINE_SERIES_TABLE,
  LINE_TRANSLATED_BY_CALLER,
} from "./lineChartFixture";

export const LineChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Line"
      description="Line series: interpolation, dash patterns, markers and area fills over a time or numeric x scale, drawn by either renderer, with the axes, legend, tooltip and crosshair attached as children."
    />

    <LineChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Growth metrics"
        description="The reference chart: four indexed series, three phase windows, an indexed baseline, the pricing-lift crosshair, two callouts and end-of-series badges."
        code={lineReferenceCode}
        filename="LineReference.tsx"
      >
        <LineReference />
      </ExampleCard>
      <ExampleCard
        title="Curves, dashes & markers"
        description="Linear, smooth and step interpolation plus dashed/dotted styles and square markers."
        code={lineCurvesCode}
        filename="LineCurves.tsx"
      >
        <LineCurves />
      </ExampleCard>
      <ExampleCard
        title="Dual y-axes"
        description="The same data set on an index scale (left) and a dollar scale (right) — series opt in with yFieldAxis."
        code={dualAxisCode}
        filename="DualAxis.tsx"
      >
        <DualAxis />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A line chart is one image to a screen reader, and the kit says so: the
          plot element carries <C>role=&quot;img&quot;</C> and a single accessible
          name, resolved as <C>summary.title ?? ariaLabel ?? &quot;Chart&quot;</C>.
          That order is worth reading twice. A <C>&lt;Chart.Title&gt;</C> wins, so
          <C>ariaLabel</C> is only consulted when you leave the title out. The stage
          passes both, so that a chart printed without a title still has a name; the
          Code view prints the title only, because behind a{" "}
          <C>&lt;Chart.Title&gt;</C> the <C>ariaLabel</C> is doing nothing and an
          example should not print a prop that changes nothing. Nothing else in the
          chart is announced. The subtitle, the caption, the legend text, the
          tooltip and the axis labels are all plain elements: no{" "}
          <C>aria-labelledby</C>, no <C>&lt;title&gt;</C> or <C>&lt;desc&gt;</C>{" "}
          inside the SVG, no live region.
        </p>
        <p>
          The three states behave differently from each other. Boolean{" "}
          <C>loading</C> sets <C>aria-busy</C> on the wrapper; with the skeleton
          kind the plot is not in the DOM at all — the placeholder is{" "}
          <C>aria-hidden=&quot;true&quot;</C>, so a reader hears a gap. The
          spinner and progress kinds go through the kit <C>Loader</C>, which does
          have <C>role=&quot;status&quot;</C>, with the chart still painted beneath
          it. <C>error</C> and the empty state are unstyled spans in an overlay:
          the built-in strings are there, and they are not announced. Say the
          chart&apos;s state yourself, or pass a node of your own that does.
        </p>
        <p>
          One more thing to know before you reach for a ref:{" "}
          <C>ChartHandle</C> has exactly one method,{" "}
          <C>redraw(): void</C>. There is no export, no snapshot, no programmatic
          focus. A line chart cannot be operated by keyboard, so it cannot be a
          keyboard destination either.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the whole chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>,{" "}
          <C>onKeyPress</C>, <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C>{" "}
          returns nothing. There is no key handling in this component and no
          element is made focusable — the plot is a picture. The one exception is
          the legend, which is not the chart&apos;s invention: each entry is a
          native <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C>,
          so the browser gives it a tab stop and activates it on Enter and Space.
          That is the entire keyboard surface, and it is worth having, because
          hiding a series is the only mutation a reader can otherwise make.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the legend entries. Nothing else in the chart is focusable, so the plot itself is passed over.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend entry: hides that series and fires the onToggle — the browser's own button behaviour, not the chart's.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend entry: the same activation as Enter. aria-pressed reports which series are currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around: the tooltip, the crosshair and hover sync
          are pointer-only, so a keyboard user cannot reach the values a line
          chart exists to show. Print them, label them, or add a table beside the
          chart.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hover is not automatic. <C>&lt;Chart.Hover&gt;</C> renders{" "}
          <C>null</C>; its only job is to flip <C>summary.hoverEnabled</C>, which
          is what makes the root attach <C>onPointerMove</C> and{" "}
          <C>onPointerLeave</C> at all. Take it out and the tooltip, the badges and
          the crosshair all go quiet. The playground&apos;s Code view always prints
          it for that reason — and it prints <C>&lt;Chart.Hover /&gt;</C> with no{" "}
          <C>onHover</C>, while the live stage passes one: the callback only copies
          what the kit already computed into the readout under the chart, and it
          would change no pixel.
        </p>
        <p>
          The renderers are not interchangeable where the pointer is concerned.
          Both pop the hovered point — the same circle at{" "}
          <C>markerSize + 2.5</C>, stroked with the theme&apos;s crosshair colour.
          But the dashed vertical line is drawn by the SVG branch only; switch to
          canvas and the crosshair disappears while the tooltip card stays. The
          tooltip itself has <C>pointerEvents: &quot;none&quot;</C>, so it can never
          be clicked into — hover is a transient state, not an interface.
        </p>
        <p>
          Motion obeys the system. Every entrance and update animation is skipped
          when <C>animation === false</C> or when the platform reports{" "}
          <C>prefers-reduced-motion: reduce</C>, and the kit injects a matching CSS
          rule that cancels the loading animations too. When motion does run,{" "}
          <C>duration</C> defaults to 1000 ms, <C>easing</C> to{" "}
          <C>&quot;easeOutQuart&quot;</C> and <C>type</C> to{" "}
          <C>&quot;grow&quot;</C> — which is why the playground prints nothing at
          all for <C>animation</C> until you move one of those three.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no{" "}
          <C>toLocaleString</C>, no catalog lookup anywhere under the chart tree —
          {LINE_NEVER_IN_CATALOG} What you see in a line chart comes from one of
          two places. Either you supplied it, in which case it is your string and
          you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {LINE_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {LINE_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          All of it is replaceable, but only by you: <C>format</C> on each axis,
          the tooltip&apos;s <C>headerFormat</C> and <C>itemFormat</C>, the
          loader&apos;s <C>loaderTitle</C> and <C>loaderMessage</C>, an{" "}
          <C>error</C> node. There is a second consequence people miss: a time
          axis builds those dates through the local <C>getHours</C>,{" "}
          <C>getMonth</C> and <C>getFullYear</C>, so a chart of UTC timestamps
          prints different tick labels in Lisbon and in Tokyo from identical
          bytes. Pin the zone yourself inside <C>format</C> if the axis has to
          agree with something.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property
          and no mirroring in this tree: the x scale always runs left to right, the
          y axis always reserves the physical left, a vertical legend is pinned to
          the physical right, and the tooltip only flips when it would overflow the
          right edge. Under an ancestor <C>dir=&quot;rtl&quot;</C> the flex rows —
          legend chips, tooltip label-and-value rows — reverse on their own, which
          is the browser, not the chart. A line chart in an RTL product reads
          backwards through its axis unless you reverse the data yourself.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={LINE_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props — <C>Chart.Svg</C> and <C>Chart.Canvas</C>{" "}
        are thin wrappers that fix <C>renderer</C> and forward the ref. Height is
        the number you pass, or 400; width is measured from the container, so the
        chart needs a sized parent rather than a width prop.
      </p>
      <PropsTable title="Chart.Line" props={LINE_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>LineSeriesProps</C> is one of the thirty-five names the chart barrel
        re-exports from its props module — <C>ChartRootProps</C> and{" "}
        <C>ChartHandle</C> among them — so a page can type its data and its ref
        against the kit instead of against copies of its own. Interpolation takes six values in the type —{" "}
        <C>linear</C>, <C>smooth</C>, <C>spline</C>, <C>step</C>,{" "}
        <C>step-before</C>, <C>step-after</C> — and the playground offers the three
        the examples on this page use. <C>areaGradient</C> still works and is
        deprecated: <C>fillStyle=&quot;gradient&quot;</C> is the current spelling,
        and it is what the Code view prints.
      </p>
      <PropsTable title="Axes, legend, tooltip, hover" props={LINE_CHROME_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Children of the root, not props on it. Each is a <C>null</C>-rendering
        registrar except the legend, and each is switched off by its own{" "}
        <C>false</C> rather than by a shared knob — gridlines, the axis line and
        the tick labels are three separate opt-outs, and horizontal gridlines come
        from the left y axis alone.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      {LINE_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.title}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the four that settle the renderer and empty-state questions above:
      </p>
      {LINE_RENDERER_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.title}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
    </section>
  </div>
);

export default LineChartPage;
