import { useCallback, useEffect, useRef, useState } from "react";
import { EcgMonitor } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  ECG_CONFIG,
  ECG_FILENAME,
  ecgMonitorCode,
  isFullWidth,
  lineColorOf,
  stateOf,
} from "./ecgMonitorPlayground";
import {
  READOUT_ROWS,
  STAGE_CAPTION,
  STAGE_READOUT,
  STAGE_REMOUNT_NOTE,
  STAGE_RESTORE,
  STAGE_UNMEASURED,
  measureOf,
  type EcgMeasure,
} from "./ecgMonitorFixture";

/**
 * The ECG Monitor playground: the schema in `ecgMonitorPlayground.ts` in, the
 * controls column, the plate and the Code view out.
 *
 * The plate is the frame the page has always had — a full-width column holding the
 * canvas with rounded corners — plus a readout that is measured off the canvas node
 * rather than recited from the state, and a button that remounts it. The button is
 * demo chrome, not a prop: the component starts its trace the moment it mounts and
 * offers no way to restart one, so a reader who wants the opening sweep again has to
 * be given a new canvas.
 */
export const EcgMonitorPlayground: React.FC = () => {
  const playground = usePlayground(ECG_CONFIG);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={ecgMonitorCode}
      filename={ECG_FILENAME}
      hint={<Hint />}
    />
  );
};

/** The sentence under the controls, every clause of it measured by the preview test. */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The canvas is the whole component: one node, no wrapper, no text. What a screen
      reader receives is the name in the readout below it.
    </p>
    <p>
      Width is also the time window. The trace is drawn at a fixed number of pixels
      per second, so a narrow canvas shows a shorter slice of the rhythm rather than
      squeezing the same slice.
    </p>
    <p>
      Beats per minute, glow and stroke weight are all clamped by the component, and
      the controls deliberately reach past the clamps so the refusal is visible.
    </p>
    <p>
      A frame is only painted once the canvas has a box: with zero width nothing is
      drawn at all, which is why the plate gives it one.
    </p>
  </div>
);

const Stage: React.FC<PlaygroundPreviewProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [measured, setMeasured] = useState<EcgMeasure | null>(null);
  const [generation, setGeneration] = useState(0);

  const remount = useCallback(() => setGeneration((value) => value + 1), []);

  useEffect(() => {
    const next = measureOf(canvasRef.current);
    setMeasured((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  });

  const stretched = isFullWidth(state);
  return (
    <div className="flex w-full flex-col gap-6" data-ecg-stage="true">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
          {STAGE_CAPTION} · {String(state.state)}
        </span>
        <button
          type="button"
          onClick={remount}
          className="rounded-md border border-neutral-300 px-2 py-1 text-[11px] text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
        >
          {STAGE_RESTORE}
        </button>
      </div>
      <div className="flex w-full flex-col gap-6">
        <EcgMonitor
          key={generation}
          ref={canvasRef}
          state={stateOf(state)}
          width={Number(state.width)}
          height={Number(state.height)}
          bpm={Number(state.bpm)}
          lineWidth={Number(state.lineWidth)}
          lineGlowIntensity={Number(state.lineGlowIntensity)}
          useFullWidth={stretched}
          showGrid={state.showGrid === true}
          lineColor={lineColorOf(state) ?? undefined}
          className="rounded-xl"
        />
      </div>
      <p className="text-[11px] opacity-70">{STAGE_REMOUNT_NOTE}</p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-[11px] sm:grid-cols-2" data-ecg-readout="true">
        <div className="col-span-full text-[10px] uppercase tracking-widest opacity-60">
          {STAGE_READOUT}
        </div>
        {READOUT_ROWS.map((row) => (
          <div key={row} className="flex items-baseline justify-between gap-3">
            <dt className="opacity-60">{row}</dt>
            <dd
              data-readout={row}
              className="font-mono break-all text-right"
            >
              {measured === null
                ? STAGE_UNMEASURED
                : readoutValueOf(row, measured)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

function readoutValueOf(row: string, measured: EcgMeasure): string {
  switch (row) {
    case "role":
      return measured.role;
    case "announced as":
      return measured.name;
    case "css box":
      return `${measured.cssWidth} × ${measured.cssHeight}`;
    case "backing store":
      return `${measured.backingWidth} × ${measured.backingHeight}`;
    default:
      return measured.classes;
  }
}
