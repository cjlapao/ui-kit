import { useEffect, useRef, useState } from "react";
import { KeyValueArrayField } from "@cjlapao/ui-kit";
import type { KeyValuePair } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  DUPLICATE_REPORT,
  FIELD_CLASS,
  LIMIT_REPORT,
  ROWS_REPORT,
  STAGE_CLASS,
  addLabelOf,
  capOf,
  cornerOf,
  disabledOf,
  duplicateSentence,
  emptyStateOf,
  errorOf,
  fillToneOf,
  flagOf,
  glassOpacityOf,
  helpOf,
  hintOf,
  inputToneOf,
  inputVariantOf,
  keyLabelOf,
  labelOf,
  limitSentence,
  paddingOf,
  raisedOf,
  rowsOf,
  rowsSentence,
  sizeOf,
  specularOf,
  toneOf,
  valueLabelOf,
  variantOf,
  vibrancyOf,
  visibleOf,
} from "./keyValueArrayFieldFixture";
import { keyValueArrayFieldCode, keyValueArrayFieldConfig } from "./keyValueArrayFieldPlayground";
import { keyValueArrayFieldCaption } from "./keyValueArrayFieldStage";

/**
 * The stage owns the array, exactly as a page would: the fixture seeds it, the
 * reader edits it with the kit’s own buttons, and every change goes out through
 * `onChange` as a whole new array. The controls above it decide what the field
 * is, not what it holds.
 */
const Stage = ({ state }: PlaygroundPreviewProps) => {
  const seed = rowsOf(state);
  const signature = JSON.stringify(seed);
  const [pairs, setPairs] = useState<KeyValuePair[]>(seed);
  const held = useRef(signature);

  useEffect(() => {
    if (held.current === signature) return;
    held.current = signature;
    setPairs(rowsOf(state));
  }, [signature, state]);

  return (
    <div data-stage={STAGE_CLASS} className="w-full">
      <div className="w-full py-2">
        <KeyValueArrayField
          label={labelOf(state)}
          hint={hintOf(state)}
          help={helpOf(state)}
          error={errorOf(state)}
          value={pairs}
          onChange={setPairs}
          isVisible={visibleOf(state)}
          addLabel={addLabelOf(state)}
          keyLabel={keyLabelOf(state)}
          valueLabel={valueLabelOf(state)}
          emptyState={emptyStateOf(state)}
          maxRows={capOf(state)}
          disabled={disabledOf(state)}
          flagDuplicateKeys={flagOf(state)}
          variant={variantOf(state)}
          tone={toneOf(state)}
          corner={cornerOf(state)}
          padding={paddingOf(state)}
          glassOpacity={glassOpacityOf(state)}
          vibrancy={vibrancyOf(state)}
          specularMode={specularOf(state)}
          raisedSurface={raisedOf(state)}
          inputVariant={inputVariantOf(state)}
          inputFillTone={fillToneOf(state)}
          inputTone={inputToneOf(state)}
          size={sizeOf(state)}
          className={FIELD_CLASS}
        />
      </div>
      <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={ROWS_REPORT} className="font-medium">
          {rowsSentence(pairs)}
        </span>
        {" · "}
        <span data-report={DUPLICATE_REPORT}>
          {duplicateSentence(pairs, flagOf(state))}
        </span>
        {" · "}
        <span data-report={LIMIT_REPORT}>{limitSentence(capOf(state))}</span>
      </p>
      <p
        data-stage-caption
        className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {keyValueArrayFieldCaption(state)}
      </p>
    </div>
  );
};

export function KeyValueArrayFieldPlayground() {
  const playground = usePlayground(keyValueArrayFieldConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={keyValueArrayFieldCode}
      filename="Metadata.tsx"
      hint={
        <p>
          The array is the value, so the field is always controlled: add, edit
          and remove each hand a whole new array to <C>onChange</C>, and the
          rows keep stable internal ids so typing in a key never remounts the
          input under the caret. The two inputs are named by the column words
          and a row number, the headings above them are decorative, and the
          remove control is an icon button whose accessible name is the row, not
          the word <em>Remove</em>.
        </p>
      }
    />
  );
}

export default KeyValueArrayFieldPlayground;
