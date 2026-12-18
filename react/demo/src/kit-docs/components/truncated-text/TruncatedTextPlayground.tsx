import { useEffect, useRef, useState } from "react";
import { TruncatedText } from "@cjlapao/ui-kit";
import type { TruncatedTextProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  APP_COPY,
  CAPTION_ATTR,
  EMPTY_FACTS,
  FACT_ATTR,
  FRAME_ATTR,
  HINT_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  SIBLING_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  captionOf,
  factRowsOf,
  sameFacts,
  textFactsOf,
} from "./truncatedTextFixture";
import type { TextFacts } from "./truncatedTextFixture";
import {
  TRUNCATED_TEXT_CONFIG,
  frameWidthOf,
  hintFor,
  inRow,
  truncatedTextCode,
  truncatedTextPropsOf,
  withNeighbour,
} from "./truncatedTextPlayground";

/**
 * The stage.
 *
 * The frame is the one this page had before the engine: a bordered box at a
 * width the reader sets, holding a digest long enough to be cut. The width is
 * the page's own, and so is the row — whether the box lays its children out as a
 * flex row, and whether a neighbour is competing for the space, are the two
 * questions the `min-w-0` wrapper and the truncation verdict actually turn on.
 *
 * The component is rendered exactly once, from the props the playground module
 * derives, and every fact below is read back out of that document. Nothing here
 * can make a label look cut off: only the browser's measurement can.
 */
function TruncatedTextStage({ state }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [facts, setFacts] = useState<TextFacts>(EMPTY_FACTS);

  useEffect(() => {
    const next = textFactsOf(rootRef.current);
    setFacts((previous) => (sameFacts(previous, next) ? previous : next));
  }, [state]);

  /* The reading follows the document rather than the knobs. The tooltip is
     portalled to document.body and appears on a timer, so its arrival and
     departure are DOM mutations and not state changes — a row that could not see
     them would go on saying nothing is on screen while the tip is open. */
  useEffect(() => {
    const read = () => {
      const next = textFactsOf(rootRef.current);
      setFacts((previous) => (sameFacts(previous, next) ? previous : next));
    };
    const observer = new MutationObserver(read);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  }, [state]);

  const props = truncatedTextPropsOf(state);
  const width = frameWidthOf(state);
  const row = inRow(state);
  const neighbour = withNeighbour(state);

  return (
    <div
      ref={rootRef}
      className="flex w-full flex-col gap-4"
      {...{ [ROOT_ATTR]: "true" }}
    >
      <p
        className="text-xs text-neutral-500 dark:text-neutral-400"
        {...{ [CAPTION_ATTR]: "true" }}
      >
        {captionOf(facts)}
      </p>

      <div className="flex w-full justify-center" {...{ [STAGE_ATTR]: "true" }}>
        <div
          className={`${STAGE_CLASS} rounded-lg border border-neutral-200 p-3 dark:border-neutral-700 ${
            row ? "flex items-center gap-3" : ""
          }`}
          style={{ width }}
          {...{ [FRAME_ATTR]: "true" }}
        >
          {row ? (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              {APP_COPY.frameLabel}
            </span>
          ) : null}

          <TruncatedText {...({ ...props } as unknown as TruncatedTextProps)} />

          {neighbour ? (
            <span
              className={
                state.siblingShrink === false
                  ? "text-xs text-neutral-500 dark:text-neutral-400"
                  : "shrink-0 text-xs text-neutral-500 dark:text-neutral-400"
              }
              {...{ [SIBLING_ATTR]: "true" }}
            >
              {APP_COPY.sibling}
            </span>
          ) : null}
        </div>
      </div>

      <dl
        className="grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-lg border border-neutral-200 bg-white p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900 sm:grid-cols-2"
        {...{ [REPORT_ATTR]: "true" }}
      >
        {factRowsOf(facts).map((entry) => (
          <div
            key={entry.label}
            className="flex items-baseline justify-between gap-3"
            {...{ [FACT_ATTR]: entry.label }}
          >
            <dt className="shrink-0 text-neutral-500 dark:text-neutral-400">{entry.label}</dt>
            <dd className="text-right font-medium text-neutral-800 dark:text-neutral-200">
              {entry.read}
            </dd>
          </div>
        ))}
      </dl>

      <p
        className="text-xs text-neutral-500 dark:text-neutral-400"
        {...{ [HINT_ATTR]: "true" }}
      >
        {APP_COPY.frameHint}
      </p>
    </div>
  );
}

export const TruncatedTextPlayground = () => {
  const playground = usePlayground(TRUNCATED_TEXT_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={TruncatedTextStage}
      code={truncatedTextCode}
      filename="RowLabel.tsx"
      hint={hintFor}
    />
  );
};

export default TruncatedTextPlayground;
