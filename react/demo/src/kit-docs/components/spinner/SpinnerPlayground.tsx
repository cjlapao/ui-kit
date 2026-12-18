import { useEffect, useRef, useState } from "react";
import { Panel, Spinner } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  SPINNER_CONFIG,
  SPINNER_FILENAME,
  colorOf,
  isOnGlass,
  labelOf,
  sizeOf,
  spinnerCode,
  thicknessOf,
  variantOf,
} from "./spinnerPlayground";
import {
  READOUT_ROWS,
  STAGE_CAPTION,
  STAGE_LABEL_NOTE,
  STAGE_READOUT,
  STAGE_SILENT_NOTE,
  STAGE_UNMEASURED,
  measureOf,
  readoutValueOf,
  type ReadoutRow,
  type SpinnerMeasure,
} from "./spinnerFixture";

/**
 * The Spinner playground: the schema in `spinnerPlayground.ts` in, the controls
 * column, the plate and the Code view out.
 *
 * The plate is the frame the page has always had — a full-width `Panel` holding a
 * `max-w-md` column, on a solid surface or a glass one — plus a readout whose eight
 * rows are measured off the two spans the kit just rendered. Everything interesting
 * about a spinner is in its `class` attribute, and a readout that printed the
 * playground state back would prove nothing.
 */
export const SpinnerPlayground: React.FC = () => {
  const playground = usePlayground(SPINNER_CONFIG);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={spinnerCode}
      filename={SPINNER_FILENAME}
      hint={<Hint />}
      previewClassName="w-full"
    />
  );
};

/** The sentence under the controls, every clause of it measured by the preview test. */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The ring and the words are two spans inside one <code>role=&quot;status&quot;</code>{" "}
      wrapper. The ring is decoration: it carries no text and no role of its own, so
      everything a screen reader hears comes from the second span.
    </p>
    <p>
      <strong>Visible label</strong> opens with the copy this demo has always shown, and
      the Code view leaves it out — a value documented as the default is not something you
      changed. Empty
      the box and the second span holds the kit&rsquo;s own loading phrase; type over it
      and your words become the announcement — no duplicate copy is left beside them.
    </p>
    <p>
      <strong>Solid</strong> paints one edge of the ring, the top one, in the colour
      you chose; <strong>Segments</strong> paints all four, each in its own shade. The
      readout below shows which edges actually got a class.
    </p>
    <p>
      There is no speed to set. Both variants turn once a second, linearly, forever.
      The reduced-motion setting stops that turn — and only that turn: the short
      transition on the ring is not an animation, so it survives.
    </p>
  </div>
);

const Stage: React.FC<PlaygroundPreviewProps> = ({ state }) => {
  const plateRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<SpinnerMeasure | null>(null);

  useEffect(() => {
    const next = measureOf(plateRef.current);
    setMeasured((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  });

  const glass = isOnGlass(state);
  const color = colorOf(state);
  const variant = variantOf(state);
  const size = sizeOf(state);
  const label = labelOf(state);

  return (
    <div className="w-full" data-spinner-stage="true">
      <Panel
        variant={glass ? "liquid-glass" : "outlined"}
        tone={glass ? color : "neutral"}
        padding="md"
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
              {STAGE_CAPTION} · {variant} · {size}
            </span>
            <span className="text-[10px] uppercase tracking-widest opacity-60">
              {glass ? "on glass" : "on a solid surface"}
            </span>
          </div>

          <div ref={plateRef} data-spinner-plate="true">
            <Spinner
              size={size}
              color={color}
              variant={variant}
              thickness={thicknessOf(state)}
              label={label}
            />
          </div>

          <p className="text-[11px] opacity-70">
            {label === undefined ? STAGE_SILENT_NOTE : STAGE_LABEL_NOTE}
          </p>

          <dl
            className="grid grid-cols-1 gap-x-6 gap-y-1 text-[11px] sm:grid-cols-2"
            data-spinner-readout="true"
          >
            <div className="col-span-full text-[10px] uppercase tracking-widest opacity-60">
              {STAGE_READOUT}
            </div>
            {READOUT_ROWS.map((row: ReadoutRow) => (
              <div key={row} className="flex items-baseline justify-between gap-3">
                <dt className="opacity-60">{row}</dt>
                <dd data-readout={row} className="font-mono break-all text-right">
                  {measured === null
                    ? STAGE_UNMEASURED
                    : readoutValueOf(row, measured)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Panel>
    </div>
  );
};
