import { useEffect, useRef, useState } from "react";
import { Slider } from "@cjlapao/ui-kit";
import type { SliderProps, SliderValue } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  FILL_REPORT,
  HANDLES_REPORT,
  MOVE_REPORT,
  SLIDER_CLASS,
  STAGE_CLASS,
  VALUE_REPORT,
  ariaLabelOf,
  axisOf,
  disabledOf,
  formatValue,
  invalidOf,
  isUncontrolled,
  isVertical,
  jumpOf,
  maxHandleFrozen,
  maxOf,
  minHandleFrozen,
  minOf,
  minStepsOf,
  orientationOf,
  presetOf,
  rangeOf,
  readOnlyOf,
  seedOf,
  sliderCaption,
  stepOf,
  toneOf,
  variantOf,
} from "./sliderFixture";
import { sliderCode, sliderConfig } from "./sliderPlayground";

/**
 * The stage hands the slider the same props the Code view prints, and then
 * refuses to describe them from memory: every line under the track is read off
 * the elements the kit drew — the handles' `aria-valuenow` and `aria-label`,
 * their `tabindex`, the fill's inline geometry, the `data-variant` the root
 * carries. A slider is arithmetic, and arithmetic is exactly what a page tends to
 * document from intuition and get wrong.
 *
 * One preset exists to make the stage say less rather than more: *nothing passed
 * at all*, where the component is left to seed itself and the readout has to come
 * from the DOM because the page holds no value to print.
 */

const readHandles = (root: HTMLElement | null): HTMLElement[] =>
  root ? Array.from(root.querySelectorAll<HTMLElement>('[role="slider"]')) : [];

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const seed = seedOf(state);
  const key = [
    presetOf(state),
    String(rangeOf(state)),
    String(isVertical(state)),
    String(stepOf(state)),
  ].join("|");

  const [held, setHeld] = useState<SliderValue | undefined>(seed);
  const [released, setReleased] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const seeded = useRef(key);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<HTMLSpanElement | null>(null);
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const moveRef = useRef<HTMLSpanElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (seeded.current === key) return;
    seeded.current = key;
    setHeld(seed);
    setReleased(null);
  }, [key, seed]);

  // A pointer or a key is what moves a slider, so those are the moments the
  // readout has to be recomputed — from the DOM, not from what the stage thinks
  // it asked for.
  const bump = () => setTick((n) => n + 1);

  useEffect(() => {
    const handles = readHandles(rootRef.current);
    const axis = axisOf(state);
    const read = handles.map((node) => Number(node.getAttribute("aria-valuenow")));

    if (valueRef.current) {
      valueRef.current.textContent = `the handles say ${formatValue(
        rangeOf(state) ? ([read[0], read[1]] as [number, number]) : read[0],
      )} of ${axis.min} to ${axis.max}${
        isUncontrolled(state)
          ? " — the page holds nothing, because nothing was passed"
          : ""
      }`;
    }
    const frozen = handles.filter((node) => node.getAttribute("tabindex") === "-1");
    const named = handles.map((node) => {
      const label = node.getAttribute("aria-label") ?? "nothing at all";
      return `“${label}” at ${node.getAttribute("aria-valuenow") ?? "no value"}`;
    });

    if (handlesRef.current) {
      handlesRef.current.textContent = handles.length
        ? `${
            handles.length === 1
              ? "one handle"
              : handles.length === 2
                ? "two handles"
                : `${handles.length} handles`
          } — ${named.join(
            " and ",
          )}${
            frozen.length
              ? `, ${frozen.length === 1 ? "one of them out" : "both out"} of the tab order and marked aria-disabled`
              : ", every one of them a tab stop"
          }${
            readOnlyOf(state)
              ? ", and aria-readonly is what says they will not move"
              : ""
          }`
        : "no handles are drawn";
    }

    const fill = rootRef.current?.querySelector<HTMLElement>(
      '[aria-hidden="true"]',
    );
    const root = rootRef.current;
    if (fillRef.current) {
      const style = fill?.getAttribute("style") ?? "";
      const from = /(?:left|bottom):\s*([^;]+)/.exec(style)?.[1]?.trim() ?? "nowhere";
      const size = /(?:width|height):\s*([^;]+)/.exec(style)?.[1]?.trim() ?? "nothing";
      const paint = invalidOf(state)
        ? "wearing the error colour"
        : `wearing the ${variantOf(state)} recipe`;
      fillRef.current.textContent = root
        ? `the painted run starts at ${from} and covers ${size} of the track, ${paint}; the root itself says data-variant="${
            root.getAttribute("data-variant") ?? "?"
          }" data-color="${root.getAttribute("data-color") ?? "?"}"`
        : "no track is drawn";
    }

    if (moveRef.current) {
      const guards = axis.notes.length ? ` (${axis.notes.join(", and ")})` : "";
      moveRef.current.textContent = `one arrow key moves ${axis.step}${guards}, PageUp and PageDown move ${jumpOf(
        state,
      )}, Home goes to ${axis.min} and End to ${axis.max} — ${
        released === null
          ? "no pointer release has happened yet, and a key never fires onSlideEnd anyway"
          : `the last release reported ${released}`
      }`;
    }
  });

  const uncontrolled = isUncontrolled(state);
  const props: SliderProps = {
    min: minOf(state),
    max: maxOf(state),
    step: stepOf(state),
    range: rangeOf(state),
    orientation: orientationOf(state),
    variant: variantOf(state),
    tone: toneOf(state),
    invalid: invalidOf(state),
    disabled: disabledOf(state),
    readOnly: readOnlyOf(state),
    ariaLabel: ariaLabelOf(state) || undefined,
    className: isVertical(state)
      ? `${SLIDER_CLASS} h-64`
      : SLIDER_CLASS,
  };
  if (rangeOf(state)) {
    props.minStepsBetweenHandles = minStepsOf(state);
    props.disabledMinHandle = minHandleFrozen(state);
    props.disabledMaxHandle = maxHandleFrozen(state);
  }
  if (!uncontrolled) {
    props.value = held;
    props.onChange = (next) => {
      setHeld(next);
      bump();
    };
  }
  props.onSlideEnd = (next) => setReleased(formatValue(next));

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <div
        className={`flex w-full flex-col items-center gap-4 py-4 ${
          isVertical(state) ? "flex-row justify-center" : ""
        }`}
        onPointerDown={bump}
        onPointerMove={bump}
        onPointerUp={bump}
        onKeyDown={bump}
      >
        <Slider
          ref={rootRef}
          key={key}
          {...props}
        />
      </div>

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span
          data-report={VALUE_REPORT}
          ref={valueRef}
          className="font-medium"
        />
      </p>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={HANDLES_REPORT} ref={handlesRef} className="font-medium" />
        <span data-report={FILL_REPORT} ref={fillRef} />
        <span data-report={MOVE_REPORT} ref={moveRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {sliderCaption(state)}
        {isVertical(state)
          ? " The stage gives the root a class of its own, so it brings its own height: the kit's h-64 arrives only for a slider that was given no className at all, because every part of a slider is absolutely positioned and the root has no size of its own."
          : ""}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Press the track and the nearest handle comes with it, focus parked on that
        handle so the keyboard carries on from where the pointer left off. A real
        <C>div</C> with <C>role=&quot;slider&quot;</C> on it, not a styled{" "}
        <C>input</C>.
      </p>
    </div>
  );
};

export function SliderPlayground() {
  const playground = usePlayground(sliderConfig);
  return (
    <Playground
      playground={playground}
      code={sliderCode}
      preview={Stage}
      filename="VolumeSlider.tsx"
      hint={
        <p>
          The three lines under the track are read off what the kit drew: the
          handles&rsquo; own values and names, the geometry of the painted run, and
          what one keypress is worth on this axis. Put a bound outside the other, or
          a step of 0, and the lines say what the component decided.
        </p>
      }
    />
  );
}

export default SliderPlayground;
