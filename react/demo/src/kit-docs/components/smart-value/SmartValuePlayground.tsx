/**
 * The Smart Value page's playground, driven by the schema in
 * `smartValuePlayground.ts`.
 *
 * The value is the whole stage, so the stage reads it back: how many badges the
 * string produced, how many runs of literal text sit between them, which of them
 * wear the dashed rim, whether the secret arrived masked, what the eye is
 * currently called and whether it is sitting at `opacity-0` waiting for a
 * pointer. Every one of those lines is read out of the document rather than
 * derived from the knobs, which is the only way the four outcomes can be told
 * apart on screen — a control that said "this one is amber" would be a claim, and
 * the badge either is or it is not.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SmartValue } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  CAPTION_ATTR,
  EMPTY_VALUE_FACTS,
  FACT_ATTR,
  HINT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  VALUE_ATTR,
  captionOf,
  factRowsOf,
  factsOf,
  sameFacts,
  type ValueFacts,
} from "./smartValueFixture";
import {
  SMART_VALUE_CONFIG,
  smartValueCode,
  smartValueHintFor,
  smartValuePropsOf,
  stageKeyOf,
} from "./smartValuePlayground";

function Stage({ state, data }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<ValueFacts>(() => EMPTY_VALUE_FACTS);

  const props = useMemo(() => smartValuePropsOf(state, data), [state, data]);

  const read = useCallback(() => {
    const node = rootRef.current;
    if (!node) return;
    const next = factsOf(node);
    setFacts((previous) => (sameFacts(previous, next) ? previous : next));
  }, []);

  // The knobs change the value; the eye changes it from inside. Both end here.
  useEffect(() => {
    read();
  }, [read, state, data]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new MutationObserver(read);
    observer.observe(node, { childList: true, subtree: true, characterData: true, attributes: true });
    return () => observer.disconnect();
  }, [read]);

  return (
    <div
      {...{ [ROOT_ATTR]: "true" }}
      ref={rootRef}
      className="flex w-full flex-col gap-4"
    >
      <div
        {...{ [STAGE_ATTR]: "true" }}
        className={`${STAGE_CLASS} w-full max-w-2xl rounded-lg border border-dashed border-neutral-300 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900`}
      >
        <p className="mb-3 text-[0.7rem] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          What the app saved
        </p>
        <div
          {...{ [VALUE_ATTR]: "true" }}
          className="max-w-xl text-sm leading-7 text-neutral-800 dark:text-neutral-200"
        >
          <SmartValue key={stageKeyOf(state)} {...props} />
        </div>
      </div>

      <p
        {...{ [CAPTION_ATTR]: "true" }}
        className="text-sm leading-6 text-neutral-700 dark:text-neutral-300"
      >
        The document underneath is {captionOf(facts)}
      </p>

      <dl
        className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2"
        aria-label="What the value rendered"
      >
        {factRowsOf(facts).map((row) => (
          <div
            key={row.label}
            {...{ [FACT_ATTR]: row.label }}
            className="flex items-baseline justify-between gap-3 border-b border-dashed border-neutral-200 py-1 last:border-0 dark:border-neutral-800"
          >
            <dt className="text-neutral-500 dark:text-neutral-400">{row.label}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>

      <p
        {...{ [HINT_ATTR]: "true" }}
        className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {STAGE_HINT}
      </p>
    </div>
  );
}

export const SmartValuePlayground = () => {
  const playground = usePlayground(SMART_VALUE_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={smartValueCode}
      filename="DeployNote.tsx"
      hint={(current) => (
        <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
          {smartValueHintFor(current)}
        </p>
      )}
    />
  );
};

export default SmartValuePlayground;
