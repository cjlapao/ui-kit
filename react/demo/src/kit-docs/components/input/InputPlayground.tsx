import { useState } from "react";
import { FieldRow, Input, type InputProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type {
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { inputCode, inputConfig } from "./inputPlayground";
import { stageCaption } from "./inputStage";
import {
  READOUT_ACTION,
  READOUT_TYPED,
  STAGE_CLASS,
  UNTYPED,
  actionWord,
  defaultValueOf,
  fillToneOf,
  glowOf,
  hasTrailingAction,
  isDisabled,
  isFullHeight,
  isInRow,
  isReadOnly,
  isRequired,
  isUnstyled,
  leadingIconOf,
  linesOf,
  maxLengthOf,
  resetKeyOf,
  sizeOf,
  statusOf,
  textOf,
  toneOf,
  trailingIconOf,
  trailingLabelOf,
  typeOf,
  variantOf,
} from "./inputFixture";

/**
 * The Input playground.
 *
 * One field, mounted the way the snippet mounts it: seeded with `defaultValue` and
 * uncontrolled, so the reader can actually type in it and the two readouts below
 * report what the browser handed back — the text the field holds, and whether the
 * trailing glyph was pressed. Nothing here validates, submits or uploads: the field
 * is the control, and everything above it in a form belongs to the caller.
 */

interface SpecimenProps {
  state: PlaygroundState;
}

const on = (value: boolean): boolean | undefined => (value ? true : undefined);

/** One specimen: the field plus the two readouts that report what it handed back. */
function Specimen({ state }: SpecimenProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<string | null>(null);
  const inRow = isInRow(state);

  const field = (
    <Input
      defaultValue={defaultValueOf(state)}
      type={typeOf(state)}
      placeholder={textOf(state, "placeholder")}
      name={textOf(state, "name")}
      maxLength={maxLengthOf(state)}
      readOnly={on(isReadOnly(state))}
      required={on(isRequired(state))}
      disabled={on(isDisabled(state))}
      size={sizeOf(state) as InputProps["size"]}
      lines={linesOf(state)}
      variant={variantOf(state) as InputProps["variant"]}
      tone={toneOf(state) as InputProps["tone"]}
      fillTone={fillToneOf(state) as InputProps["fillTone"]}
      glowIntensity={glowOf(state) as InputProps["glowIntensity"]}
      gradientFrom={textOf(state, "gradientFrom")}
      gradientTo={textOf(state, "gradientTo")}
      validationStatus={statusOf(state) as InputProps["validationStatus"]}
      leadingIcon={leadingIconOf(state)}
      trailingIcon={trailingIconOf(state)}
      onTrailingIconClick={
        hasTrailingAction(state) ? () => setLastAction(actionWord(state)) : undefined
      }
      trailingIconLabel={trailingLabelOf(state)}
      unstyled={on(isUnstyled(state))}
      fullHeight={on(isFullHeight(state))}
      className={textOf(state, "className")}
      inputClassName={textOf(state, "inputClassName")}
      aria-label={textOf(state, "ariaLabel")}
      onChange={(event) => setTyped(event.target.value)}
    />
  );

  return (
    <>
      {inRow ? <FieldRow gap="md">{field}</FieldRow> : field}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          onChange last heard:{" "}
        </span>
        <span data-report={READOUT_TYPED}>
          {typed === null ? UNTYPED : `“${typed}”`}
        </span>
      </p>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          onTrailingIconClick last heard:{" "}
        </span>
        <span data-report={READOUT_ACTION}>
          {lastAction === null
            ? hasTrailingAction(state)
              ? "nothing yet — the button has not been pressed"
              : "there is no trailing button to press"
            : lastAction}
        </span>
      </p>
    </>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  return (
    <div className={`${STAGE_CLASS} w-full max-w-xl`}>
      <Specimen key={resetKeyOf(state)} state={state} />
      <p
        data-stage-caption
        className="mt-3 max-w-3xl text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {stageCaption(state)}
      </p>
    </div>
  );
}

export function InputPlayground() {
  const playground = usePlayground(inputConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={inputCode}
      filename="Input.tsx"
      hint={
        <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
          The field is a real <code>&lt;input&gt;</code>, so type in it: <Kbd>Tab</Kbd>{" "}
          reaches it, every other key belongs to the browser’s own editing, and the
          trailing glyph is a button only when it was given something to do. The
          specimen is uncontrolled — what you type stays in the browser, which is why
          changing the text it opens with starts a new field.
        </p>
      }
    />
  );
}

export default InputPlayground;
