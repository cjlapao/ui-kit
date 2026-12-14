import { useEffect, useRef, useState } from "react";
import {
  InputMask,
  maskDefinitionsKey,
  type InputMaskValueDetail,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import { inputMaskConfig } from "./inputMaskPlayground";
import {
  MODEL_REPORT,
  SHOWN_REPORT,
  ENTRY_NONE,
  STAGE_CLASS,
  autoClearOf,
  caseSensitiveOf,
  definitionsOf,
  disabledOf,
  entryOf,
  inputMaskCaption,
  maskOf,
  modelSentence,
  readOnlyOf,
  sizeOf,
  slotCharOf,
  toneOf,
  unmaskOf,
  variantOf,
} from "./inputMaskFixture";

/**
 * The stage holds the field exactly as a form would: an uncontrolled InputMask,
 * seeded once, whose value the only way to change is the way the component lets
 * anyone change it — type into it, paste into it, delete in it. The controls
 * above decide what the field *is* — the pattern, the surface, the state — and
 * never touch the value.
 *
 * The two reports under the field are read off what the kit drew and what the
 * component emitted, not off strings this page keeps: the shown value is quoted
 * from the DOM `value` after every commit, and the model line is the last
 * `onValueChange` detail. `key` remounts the field when the pattern, the slot
 * char, the dictionary or the seed move — those are read once at mount,
 * exactly as the reader's own `<InputMask defaultValue={…} />` would be.
 */
const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const mask = maskOf(state);
  const slotChar = slotCharOf(state);
  const definitions = definitionsOf(state);
  const caseSensitive = caseSensitiveOf(state);
  const seed =
    entryOf(state) === ENTRY_NONE ? undefined : (data.seed as string | undefined);
  const key = `${mask}|${slotChar}|${seed ?? ""}|${maskDefinitionsKey(definitions, caseSensitive)}`;

  const [detail, setDetail] = useState<InputMaskValueDetail | null>(null);
  const [tick, setTick] = useState(0);
  const held = useRef(key);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const shownRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (held.current === key) return;
    held.current = key;
    setDetail(null);
  }, [key]);

  // Run after every render: the value on screen is the component's own state,
  // and the input the kit drew is the only honest source for it.
  useEffect(() => {
    void tick;
    const node = shownRef.current;
    if (!node) return;
    const shown = inputRef.current?.value ?? "";
    node.textContent =
      shown === ""
        ? "the field shows nothing at all"
        : `the field shows ${JSON.stringify(shown)}`;
  });

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <form
        className="w-full py-2"
        onSubmit={(event) => event.preventDefault()}
        onFocus={() => setTick((value) => value + 1)}
        onBlur={() => setTick((value) => value + 1)}
        data-stage-form
      >
        <InputMask
          ref={inputRef}
          key={key}
          mask={mask}
          slotChar={slotChar}
          definitions={definitions}
          caseSensitive={caseSensitive}
          defaultValue={seed}
          autoClear={autoClearOf(state)}
          unmask={unmaskOf(state)}
          disabled={disabledOf(state)}
          readOnly={readOnlyOf(state)}
          size={sizeOf(state)}
          tone={toneOf(state)}
          variant={variantOf(state)}
          aria-label="Masked entry"
          onValueChange={setDetail}
        />
      </form>

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={MODEL_REPORT} className="font-medium">
          {modelSentence(detail)}
        </span>
        {" · "}
        <span data-report={SHOWN_REPORT} ref={shownRef} />
      </p>

      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs dark:border-white/10">
        {detail ? JSON.stringify(detail.value) : '""'}
      </pre>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {inputMaskCaption(state)}
      </p>
    </div>
  );
};

export function InputMaskPlayground() {
  const playground = usePlayground(inputMaskConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      component={{ tag: "InputMask", imports: ["InputMask"] }}
      filename="InputMask.tsx"
      hint={
        <p>
          One <C>mask</C> decides everything the field accepts: <C>9</C> takes a
          digit, <C>a</C> a letter, <C>*</C> either, every other character is a
          literal the field paints and steps over, and a <C>?</C> makes the tail
          optional. The example picker writes a known shape — a phone number, a
          licence key, a hex colour code — into the <C>mask</C> box, which stays
          yours to edit. The lines under the field are read off the kit itself — what{" "}
          <C>onValueChange</C> reported and what the input actually shows. Switch
          the stage to Code for the <C>&lt;InputMask /&gt;</C> these settings
          make.
        </p>
      }
    />
  );
}

export default InputMaskPlayground;
