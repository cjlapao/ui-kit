import { useEffect, useRef, useState } from "react";
import { MultiProgressBar } from "@cjlapao/ui-kit";
import type { MultiProgressBarProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  APP_COPY,
  CAPTION_ATTR,
  CUSTOM_ATTR,
  CUSTOM_COPY,
  EMPTY_FACTS,
  FACT_ATTR,
  METER_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  captionOf,
  factRowsOf,
  meterFactsOf,
  sameFacts,
} from "./multiProgressBarFixture";
import type { MeterFacts } from "./multiProgressBarFixture";
import {
  MULTI_PROGRESS_BAR_CONFIG,
  hintFor,
  multiProgressBarCode,
  multiProgressBarPropsOf,
} from "./multiProgressBarPlayground";

/**
 * The stage.
 *
 * It is the frame the page opened with before this page moved onto the engine —
 * the capsule breakdown, four states against a ceiling of 20, a heading block and
 * a `max-w-lg` — and it renders the component exactly once, from the props the
 * playground module derives. Everything the report says is read back out of that
 * rendered document, so the page cannot claim a figure the meter did not publish.
 */
function MultiProgressBarStage({ state }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [facts, setFacts] = useState<MeterFacts>(EMPTY_FACTS);

  useEffect(() => {
    const next = meterFactsOf(rootRef.current);
    setFacts((previous) => (sameFacts(previous, next) ? previous : next));
  }, [state]);

  const props = multiProgressBarPropsOf(state);
  const custom =
    state.customFallback === true ? (
      <p
        {...{ [CUSTOM_ATTR]: "true" }}
        className="text-xs italic text-neutral-500 dark:text-neutral-400"
      >
        {CUSTOM_COPY}
      </p>
    ) : null;
  const customProp =
    custom === null
      ? null
      : state.dataState === "loading"
        ? { loadingState: custom }
        : state.dataState === "error"
          ? { errorState: custom }
          : state.dataState === "empty"
            ? { emptyState: custom }
            : null;

  return (
    <div
      ref={rootRef}
      className="flex w-full flex-col gap-4"
      {...{ [ROOT_ATTR]: "true" }}
    >
      <p className="text-xs text-neutral-500 dark:text-neutral-400" {...{ [CAPTION_ATTR]: "true" }}>
        {captionOf(facts)}
      </p>

      <div className="flex w-full justify-center" {...{ [STAGE_ATTR]: "true" }}>
        <div className={`w-full max-w-lg ${STAGE_CLASS}`}>
          <div {...{ [METER_ATTR]: "true" }}>
            <MultiProgressBar
              {...({ ...props, ...(customProp ?? {}) } as unknown as MultiProgressBarProps)}
            />
          </div>
        </div>
      </div>

      <dl
        className="grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-lg border border-neutral-200 bg-white p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900 sm:grid-cols-2"
        {...{ [REPORT_ATTR]: "true" }}
      >
        {factRowsOf(facts).map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-3"
            {...{ [FACT_ATTR]: row.label }}
          >
            <dt className="shrink-0 text-neutral-500 dark:text-neutral-400">{row.label}</dt>
            <dd className="text-right font-medium text-neutral-800 dark:text-neutral-200">
              {row.read}
            </dd>
          </div>
        ))}
      </dl>

      <p className="text-xs text-neutral-500 dark:text-neutral-400">{APP_COPY.tooltipHint}</p>
    </div>
  );
}

export const MultiProgressBarPlayground = () => {
  const playground = usePlayground(MULTI_PROGRESS_BAR_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={MultiProgressBarStage}
      code={multiProgressBarCode}
      filename="CapsuleBreakdown.tsx"
      hint={hintFor}
    />
  );
};

export default MultiProgressBarPlayground;
