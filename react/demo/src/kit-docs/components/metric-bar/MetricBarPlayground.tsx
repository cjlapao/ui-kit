/**
 * The Metric Bar stage.
 *
 * The frame is the one the page had before it came onto the engine — a
 * `max-w-md` row captioned “Disk usage” with a reading derived from the fill —
 * with two additions underneath it: a line saying what the row currently is,
 * and a report read out of the rendered document. Both come from `barFactsOf`,
 * so neither can repeat a knob back to the reader.
 */
import { useEffect, useRef, useState } from "react";
import classNames from "classnames";
import { MetricBar } from "@cjlapao/ui-kit";
import type { MetricBarProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  BAR_ATTR,
  BAR_COPY,
  CAPTION_ATTR,
  FACT_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  barFactsOf,
  captionOf,
  factRowsOf,
  sameFacts,
  EMPTY_FACTS,
} from "./metricBarFixture";
import type { BarFacts } from "./metricBarFixture";
import {
  METRIC_BAR_CONFIG,
  hintFor,
  metricBarCode,
  metricBarPropsOf,
} from "./metricBarPlayground";

/** The colour actually on the bar, so the report can say whether it arrived. */
const tintOf = (state: PlaygroundPreviewProps["state"]): string => {
  const via = state.tintVia;
  const tint = state.tint;
  if (typeof via !== "string" || via === "neither") return "";
  return typeof tint === "string" ? tint : "blue";
};

const MetricBarStage = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [facts, setFacts] = useState<BarFacts>(EMPTY_FACTS);

  /* The report is a reading, not a computation: whatever the browser put on the
     screen last is what it says now. Re-read on every state change, and bail
     when nothing the reader could see actually moved. */
  useEffect(() => {
    const next = barFactsOf(rootRef.current, tintOf(state));
    setFacts((previous) => (sameFacts(previous, next) ? previous : next));
  }, [state]);

  const props = metricBarPropsOf(state);
  const tint = tintOf(state);
  const rows = factRowsOf(facts, tint);
  const indeterminate = state.indeterminate === true;

  return (
    <div
      ref={rootRef}
      className={classNames("flex w-full flex-col gap-5", STAGE_CLASS)}
      {...{ [ROOT_ATTR]: "true" }}
    >
      <p
        className="text-sm text-neutral-600 dark:text-neutral-400"
        {...{ [CAPTION_ATTR]: "true" }}
      >
        {STAGE_CAPTION} — {captionOf(facts)}
      </p>

      <div className={STAGE_CLASS} {...{ [STAGE_ATTR]: "true" }}>
        <div className="w-full max-w-md">
          <div {...{ [BAR_ATTR]: "true" }}>
            <MetricBar {...(props as unknown as MetricBarProps)} />
          </div>
        </div>
      </div>

      <dl
        className="grid grid-cols-1 gap-x-8 gap-y-1 text-xs sm:grid-cols-2"
        {...{ [REPORT_ATTR]: "true" }}
      >
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-3 border-b border-neutral-100 py-1 dark:border-neutral-800"
            {...{ [FACT_ATTR]: row.label }}
          >
            <dt className="text-neutral-500 dark:text-neutral-400">{row.label}</dt>
            <dd className="text-right font-medium text-neutral-800 dark:text-neutral-200">
              {row.read}
            </dd>
          </div>
        ))}
        <div
          className="flex items-baseline justify-between gap-3 border-b border-neutral-100 py-1 dark:border-neutral-800"
          {...{ [FACT_ATTR]: "The bar’s own words" }}
        >
          <dt className="text-neutral-500 dark:text-neutral-400">The bar’s own words</dt>
          <dd className="text-right font-medium text-neutral-800 dark:text-neutral-200">
            {indeterminate
              ? `the ellipsis “${BAR_COPY.indeterminate}”`
              : `the percent sign “${BAR_COPY.percentSuffix}” in what it announces`}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-neutral-500 dark:text-neutral-400">{STAGE_HINT}</p>
    </div>
  );
};

export const MetricBarPlayground = () => {
  const playground = usePlayground(METRIC_BAR_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={MetricBarStage}
      code={metricBarCode}
      filename="MetricBarExample.tsx"
      hint={hintFor}
    />
  );
};

export default MetricBarPlayground;
