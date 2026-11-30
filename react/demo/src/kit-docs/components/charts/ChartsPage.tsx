import React from "react";
import { Link } from "react-router-dom";
import { Panel } from "@cjlapao/ui-kit";
import { PageHeader } from "../../shared/PageHeader";

const TYPE_LINKS: { slug: string; label: string; blurb: string }[] = [
  {
    slug: "charts-line",
    label: "Line",
    blurb: "curves, styles, markers, area fills, dual y-axes",
  },
  {
    slug: "charts-bar",
    label: "Bar",
    blurb: "grouped, stacked and percent modes",
  },
  {
    slug: "charts-pie",
    label: "Pie & Donut",
    blurb: "donut cutouts, partial sweeps, slice gaps, in-slice percent labels",
  },
  {
    slug: "charts-candlestick",
    label: "Candlestick",
    blurb: "OHLC data; candle, hollow and OHLC bars; hovered candle with a close-price pill",
  },
  {
    slug: "charts-range-area",
    label: "Range Area",
    blurb: "min–max corridors, gradient or flat band fills",
  },
  {
    slug: "charts-radar",
    label: "Radar",
    blurb: "spider polygons, dashed outlines, radial fills, a goal marker on the first axis",
  },
  {
    slug: "charts-polar",
    label: "Polar",
    blurb: "rose segments, stacked radially or grouped per slot",
  },
  {
    slug: "charts-gauge",
    label: "Gauge",
    blurb: "arc reads, zone ramps, ticks, target markers",
  },
  {
    slug: "charts-nightingale",
    label: "Nightingale",
    blurb: "rose petals, equal angles, value radii",
  },
  {
    slug: "charts-combo",
    label: "Combo",
    blurb: "bars + lines + points in one plot, dual axes, stacked overlays",
  },
  {
    slug: "charts-synced",
    label: "Synced charts",
    blurb: "one hover across charts: Chart.Group + sync by category",
  },
  {
    slug: "charts-treemap",
    label: "Treemap",
    blurb: "squarified tiles: palette fills, delta pills, grouped headers",
  },
  {
    slug: "charts-funnel",
    label: "Funnel",
    blurb: "up to six stages, conversion % between them, log or linear widths, dotted leaders",
  },
  {
    slug: "charts-heatmap",
    label: "Heatmap",
    blurb: "value grids: multi-stop scales, null cells, tier labels, pills",
  },
  {
    slug: "charts-waterfall",
    label: "Waterfall",
    blurb: "bridges: deltas, totals, connectors, stacked layers",
  },
  {
    slug: "charts-scatter",
    label: "Scatter & Bubble",
    blurb: "bubbles, log axes, sloped reference lines, grow-on-hover",
  },
  {
    slug: "charts-annotations",
    label: "Reference & Callouts",
    blurb: "bands, rules, annotation callouts",
  },
];

export const ChartsPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Charts"
      description="PrimeUI-style charting system — one set of children on matching SVG and Canvas renderers, with entrance and update animations, dual axes and shared hover chrome. Pick a type below; each type page carries the playground."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        How it works
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel variant="outlined" padding="sm">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
            One composition, two renderers
          </h3>
          <p className="mt-1 text-sm leading-5 text-neutral-500 dark:text-neutral-400">
            Compose the same children — a series, <code className="font-mono">&lt;Chart.XAxis&gt;</code>,{" "}
            <code className="font-mono">&lt;Chart.YAxis&gt;</code>,{" "}
            <code className="font-mono">&lt;Chart.Legend&gt;</code>,{" "}
            <code className="font-mono">&lt;Chart.Tooltip&gt;</code>,{" "}
            <code className="font-mono">&lt;Chart.Hover&gt;</code>, reference marks
            — inside <code className="font-mono">&lt;Chart.Svg&gt;</code> or{" "}
            <code className="font-mono">&lt;Chart.Canvas&gt;</code>. They are the
            same root component with the renderer switched: the scales, the
            geometry and the animation clock are computed once, in a
            framework-free engine beside the DOM, and the renderer only paints
            what it is handed.
          </p>
        </Panel>
        <Panel variant="outlined" padding="sm">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
            Real-time by design
          </h3>
          <p className="mt-1 text-sm leading-5 text-neutral-500 dark:text-neutral-400">
            The entrance style is <code className="font-mono">grow</code> unless a
            page says otherwise, and what{" "}
            <code className="font-mono">grow</code> means belongs to the series
            type: bars grow from the baseline, lines draw in, pie slices sweep,
            polar and radar grow radially. The alternatives are{" "}
            <code className="font-mono">radial</code> — every section grows from
            the inner radius at once —{" "}
            <code className="font-mono">sweep</code> — clockwise from 12
            o&apos;clock on polar and pie, a left-to-right wipe on a cartesian
            series, and radar falls back to{" "}
            <code className="font-mono">radial</code> — and{" "}
            <code className="font-mono">fade</code>, a plain opacity in at full
            geometry; the config around it is{" "}
            <code className="font-mono">{"animation={{ duration, easing, type }}"}</code>{" "}
            — milliseconds, an easing preset name, the style. The style shapes
            the entrance only: a data change always
            morphs between the previous and the new geometry, and{" "}
            <code className="font-mono">{"animation={false}"}</code> takes
            entrance, update and exit off together. Hover snaps to the nearest
            category or value and drives the tooltip, the crosshair and the axis
            badges; the shared playground on the type pages streams a new point in
            every five seconds, so the update morph can be watched rather than
            read about.
          </p>
        </Panel>
      </div>
    </section>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Chart types
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TYPE_LINKS.map((t) => (
          <Link
            key={t.slug}
            to={`/${t.slug}`}
            className="block rounded-lg border border-neutral-200 bg-white p-4 transition-colors hover:border-blue-400/60 dark:border-neutral-800 dark:bg-slate-900 dark:hover:border-blue-500/50"
          >
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
              {t.label}
            </h3>
            <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
              {t.blurb}
            </p>
          </Link>
        ))}
      </div>
    </section>
  </div>
);

export default ChartsPage;
