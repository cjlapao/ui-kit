import { useEffect, useRef, useState } from "react";
import { InputOtp } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CELLS_REPORT,
  DONE_REPORT,
  GROUP_CLASS,
  STAGE_CLASS,
  SUBMIT_REPORT,
  ariaLabelOf,
  codeOf,
  cornerOf,
  disabledOf,
  doneString,
  fillToneOf,
  glowOf,
  gradientFromOf,
  gradientToOf,
  integerOnlyOf,
  invalidOf,
  lengthOf,
  maskOf,
  nameOf,
  readOnlyOf,
  sizeOf,
  submitString,
  toneOf,
  variantOf,
} from "./inputOtpFixture";
import { inputOtpCode, inputOtpConfig } from "./inputOtpPlayground";
import { inputOtpCaption } from "./inputOtpStage";

/**
 * The stage holds the code exactly as a sign-in screen would: one string, one
 * `onChange`, and the cells are ordinary inputs writing into it. The controls
 * above decide what the group *is* — how many cells, which surface, which state
 * — and never touch the value, so the only way to change the code is the way the
 * component lets anyone change it: type in it, paste into it, or let the platform
 * hand over the code it received.
 *
 * The cell name in the report is quoted from the DOM the kit drew rather than
 * from a string this page wrote, so what it says a screen reader hears is what is
 * really sitting in those `aria-label` attributes.
 */
const Stage = ({ state }: PlaygroundPreviewProps) => {
  const seed = codeOf(state);
  const key = `${lengthOf(state)}|${seed}`;
  const [code, setCode] = useState(seed);
  const [fired, setFired] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const held = useRef(key);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const cellsRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (held.current === key) return;
    held.current = key;
    setCode(seed);
    setFired(null);
  }, [key, seed]);

  // Run after every render: the focus a reader moves is the whole reason this
  // report exists, and the form below nudges a re-render when it changes.
  useEffect(() => {
    const node = cellsRef.current;
    if (!node) return;
    const inputs = groupRef.current
      ? Array.from(groupRef.current.querySelectorAll("input"))
      : [];
    const active = document.activeElement as HTMLInputElement | null;
    const shown = active && inputs.includes(active) ? active : inputs[0];
    void tick;
    node.textContent = shown
      ? `the cell ${shown === active ? "holding focus" : "at the start"} names itself “${
          shown.getAttribute("aria-label") ?? "nothing at all"
        }”`
      : "no cells are drawn";
  });

  const cells = (
    <InputOtp
      ref={groupRef}
      className={GROUP_CLASS}
      length={lengthOf(state)}
      value={code}
      onChange={setCode}
      onComplete={setFired}
      variant={variantOf(state)}
      size={sizeOf(state)}
      corner={cornerOf(state)}
      tone={toneOf(state)}
      fillTone={fillToneOf(state)}
      glowIntensity={glowOf(state)}
      gradientFrom={gradientFromOf(state)}
      gradientTo={gradientToOf(state)}
      mask={maskOf(state)}
      integerOnly={integerOnlyOf(state)}
      invalid={invalidOf(state)}
      disabled={disabledOf(state)}
      readOnly={readOnlyOf(state)}
      name={nameOf(state) || undefined}
      ariaLabel={ariaLabelOf(state) || undefined}
    />
  );

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <form
        className="w-full py-2"
        onSubmit={(event) => event.preventDefault()}
        onFocus={() => setTick((value) => value + 1)}
        onBlur={() => setTick((value) => value + 1)}
        data-stage-form
      >
        {cells}
      </form>

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} className="font-medium">
          {submitString(state, code)}
        </span>
        {" · "}
        <span data-report={CELLS_REPORT} ref={cellsRef} />
        {" · "}
        <span data-report={DONE_REPORT}>
          {fired === null
            ? doneString(state, code)
            : `onComplete fired with "${fired}"`}
        </span>
      </p>

      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs dark:border-white/10">
        {code.length > 0 ? JSON.stringify(code) : '""'}
      </pre>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {inputOtpCaption(state, code)}
      </p>
    </div>
  );
};

export function InputOtpPlayground() {
  const playground = usePlayground(inputOtpConfig);
  return (
    <Playground
      playground={playground}
      code={inputOtpCode}
      preview={Stage}
      filename="VerifyCode.tsx"
      hint={
        <p>
          Every cell is a real <C>input</C>, so the code is typed, pasted and
          autocompleted by the browser rather than by the kit. The three lines
          under the field are read off what the kit drew: what a submit would
          post, the name a cell gives itself out of the catalog, and whether{" "}
          <C>onComplete</C> has fired.
        </p>
      }
    />
  );
}

export default InputOtpPlayground;
