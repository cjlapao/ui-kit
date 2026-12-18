import React, { useEffect, useRef, useState } from "react";
import { Panel, Progress } from "@cjlapao/ui-kit";
import type {
  ProgressCorner,
  ProgressMotion,
  ProgressMotionDirection,
  ProgressMotionSpeed,
  ProgressSize,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  PROGRESS_CONFIG,
  PROGRESS_FILENAME,
  progressCode,
} from "./progressPlayground";
import {
  ANIMATE_INTERVAL_MS,
  ANIMATE_STEP,
  FORMAT_ID,
  OPENING,
  READOUT_ATTR,
  STAGE_ATTR,
  STAGE_CAPTION,
  isOn,
  numOf,
  optionalText,
  textOf,
} from "./progressFixture";

/**
 * The stage's readout, in order. Each row is read off the mounted node after the
 * paint, never from the state that produced it — which is the whole point: the
 * two most consequential behaviours here are invisible. `aria-valuenow` is
 * *absent* while indeterminate, and the same props the reader sets land either on
 * the track or on a wrapper, depending on whether a caption exists at all.
 */
const READOUT_ROWS = [
  "host",
  "role",
  "name",
  "now",
  "text",
  "range",
  "fill",
  "overlays",
  "readout",
  "duration",
  "direction",
] as const;

type ReadoutRow = (typeof READOUT_ROWS)[number];

type Readout = Record<ReadoutRow, string>;

const EMPTY_READOUT: Readout = {
  host: "—",
  role: "—",
  name: "—",
  now: "—",
  text: "—",
  range: "—",
  fill: "—",
  overlays: "—",
  readout: "—",
  duration: "—",
  direction: "—",
};

/** Two readings are the same reading when every row agrees. */
const sameReadout = (a: Readout, b: Readout): boolean =>
  READOUT_ROWS.every((row) => a[row] === b[row]);

/** An inline custom property, read from wherever jsdom left it. */
const customProperty = (node: Element | null, name: string): string => {
  if (!node) return "not set";
  const inline = node.getAttribute("style") ?? "";
  const fromAttribute = inline.match(
    new RegExp(`${name}:\\s*([^;]+)`),
  )?.[1];
  const fromStyle =
    node instanceof HTMLElement ? node.style.getPropertyValue(name) : "";
  const value = (fromStyle || fromAttribute || "").trim();
  return value === "" ? "not set" : value;
};

/** What the bar actually publishes and paints, read once per paint. */
const measure = (
  plate: HTMLElement | null,
  root: HTMLElement | null,
): Readout => {
  const bar = root?.querySelector<HTMLElement>('[role="progressbar"]') ?? null;
  if (!bar || !root) return { ...EMPTY_READOUT, host: "unmounted" };

  const fill = bar.firstElementChild as HTMLElement | null;
  const fillClass = fill?.getAttribute("class") ?? "";
  const marks: string[] = [];
  if (fillClass.includes("progress-indeterminate")) marks.push("sweep");
  if (fillClass.includes("animate-pulse")) marks.push("pulse");
  if (fill?.querySelector('[class*="progress-shimmer"]')) marks.push("shimmer");
  if (fill?.querySelector('[class*="progress-stripes"]')) marks.push("stripes");

  const labelledBy = bar.getAttribute("aria-labelledby");
  const labelNode = labelledBy ? document.getElementById(labelledBy) : null;
  const wrapper = bar.parentElement;

  // The header row is a `div` sibling of the bar; with no caption and no readout
  // the component returns the bare track, so the plate is its only child.
  const header =
    wrapper && wrapper !== plate
      ? (wrapper.firstElementChild as HTMLElement | null)
      : null;
  // The caption carries the `useId()` id and the readout carries none, which is
  // the only way to tell a row holding both from a row holding just the caption.
  const valueSpan = header
    ? (Array.from(header.querySelectorAll("span")).find(
        (span) => !span.hasAttribute("id"),
      ) ?? null)
    : null;

  return {
    host: header ? "wrapper · row + bar" : "track only",
    role: bar.getAttribute("role") ?? "missing",
    name: !labelledBy
      ? "no name"
      : labelNode === null
        ? "aria-labelledby → missing id"
        : (labelNode.textContent ?? "") === ""
          ? "aria-labelledby → empty"
          : labelNode.textContent ?? "",
    now: bar.getAttribute("aria-valuenow") ?? "omitted",
    text: bar.getAttribute("aria-valuetext") ?? "omitted",
    range:
      bar.getAttribute("aria-valuemin") === null ||
      bar.getAttribute("aria-valuemax") === null
        ? "not published"
        : `${bar.getAttribute("aria-valuemin")} … ${bar.getAttribute("aria-valuemax")}`,
    fill:
      (fill?.getAttribute("style") ?? "").match(/width:\s*([^;]+)/)?.[1] ??
      "no width style",
    overlays: marks.length > 0 ? marks.join(" + ") : "none",
    readout:
      header === null
        ? "no header row"
        : valueSpan === null
          ? "no readout"
          : (valueSpan.textContent ?? ""),
    duration: customProperty(bar, "--progress-duration"),
    direction: customProperty(bar, "--progress-direction"),
  };
};

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data, set }) => {
  const value = numOf(state.value, OPENING.value);
  const max = numOf(state.max, OPENING.max);
  const onGlass = isOn(state.onGlass);
  const useFormatter = isOn(state.useFormatter);
  // The plate and the snippet name one function: this comes from the config's
  // data source, not from a second copy of the formatter.
  const formatter = useFormatter
    ? (data[FORMAT_ID] as ((value: number, percent: number) => string) | undefined)
    : undefined;
  // The panel's tone is the demo's own surface, so it follows the tone the bar
  // resolves to rather than a colour the reader may never have chosen.
  const resolvedColor = (optionalText(state.color) ??
    optionalText(state.tone) ??
    "blue") as TrueColor;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [readout, setReadout] = useState<Readout>(EMPTY_READOUT);
  const signature = JSON.stringify(state);

  /*
   * A bar that never moves hides every timing bug in the 300 ms width
   * transition, so the demo can drive it. The interval writes into the
   * playground's state rather than its own, which is what keeps the Code view
   * describing the bar on screen; it exists only while the lever is on, and it
   * is off by default, so no test ever has a timer to wait for.
   */
  useEffect(() => {
    if (!isOn(state.animate)) return;
    const id = window.setInterval(() => {
      const next = valueRef.current >= max ? 0 : valueRef.current + ANIMATE_STEP;
      set("value", next);
    }, ANIMATE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [state.animate, max, set]);

  /*
   * A live view of the DOM rather than a summary of the state: the caption row
   * and the attribute targets are chosen inside the component, so a read taken
   * on the first pass can precede the node it describes. The observer re-reads
   * on every mutation, and the equality guard is what stops its own writes from
   * being a mutation worth reacting to.
   */
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const read = () => {
      const next = measure(plateRef.current, node);
      setReadout((current) => (sameReadout(current, next) ? current : next));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  }, [signature, data]);

  return (
    <div
      className="w-full"
      ref={stageRef}
      {...{ [STAGE_ATTR]: "true" }}
    >
      <Panel
        variant={onGlass ? "liquid-glass" : "outlined"}
        tone={onGlass ? resolvedColor : "neutral"}
        padding="md"
      >
        <div className="flex w-full max-w-md flex-col gap-4" ref={plateRef}>
          <Progress
            value={value}
            min={numOf(state.min, OPENING.min)}
            max={max}
            indeterminate={isOn(state.indeterminate)}
            size={textOf(state.size) as ProgressSize}
            corner={textOf(state.corner) as ProgressCorner}
            color={optionalText(state.color) as TrueColor | undefined}
            tone={optionalText(state.tone) as TrueColor | undefined}
            motion={optionalText(state.motion) as ProgressMotion | undefined}
            motionSpeed={textOf(state.motionSpeed) as ProgressMotionSpeed}
            motionDirection={
              textOf(state.motionDirection) as ProgressMotionDirection
            }
            showShimmer={isOn(state.showShimmer)}
            label={optionalText(state.label)}
            showValue={isOn(state.showValue)}
            formatValue={formatter}
          />
        </div>
      </Panel>

      <p className="mt-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
        {STAGE_CAPTION}
      </p>

      <dl
        className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-[11px] sm:grid-cols-2"
        data-stage-readout="true"
      >
        {READOUT_ROWS.map((row) => (
          <div key={row} className="flex justify-between gap-3">
            <dt className="opacity-60">{row}</dt>
            <dd className="text-right font-mono" {...{ [READOUT_ATTR]: row }}>
              {readout[row]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export const ProgressPlayground: React.FC = () => {
  const playground = usePlayground(PROGRESS_CONFIG);

  return (
    <Playground
      playground={playground}
      code={progressCode}
      filename={PROGRESS_FILENAME}
      preview={Stage}
      hint={
        <>
          <strong>Indeterminate</strong> drops <code>aria-valuenow</code> and{" "}
          <code>aria-valuetext</code> entirely — that absence is what tells a
          screen reader the extent is unknown, and it is why the readout row
          above still says <code>omitted</code> while the caption beside the bar
          shows a lone ellipsis. A <strong>label</strong> is also the
          bar&apos;s accessible name, via <code>aria-labelledby</code>; type
          nothing into it and the readout says <strong>no name</strong>, which is
          exactly what a reader hears: &ldquo;progress bar&rdquo;, nothing more.
          <strong>Color</strong> and <strong>Tone</strong> both open unset
          because neither prop has a default — the component resolves{" "}
          <code>color ?? tone ?? &quot;blue&quot;</code>, so setting both leaves
          the second one permanently unheard of.
        </>
      }
    />
  );
};
