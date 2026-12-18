/**
 * The Progress playground's fixture.
 *
 * Two rules shape this file. Everything the reader can type or toggle lives in
 * the config, so nothing here is a control; and the one prop whose value cannot
 * be typed into a field at all — `formatValue`, a function — is declared once
 * here and reaches both the plate and the Code view, so the snippet can never
 * print a formatter the stage is not mounting.
 *
 * The strings the kit authors itself are deliberately not copied here. The
 * `KIT_*` constants only name them; `progressSnippet.test.ts` reads them out of
 * `Progress.tsx`, so this file cannot drift from the code it documents.
 */

/** An unset choice on a picker whose absence is the interesting state. */
export const UNSET = "";

export const isOn = (value: unknown): boolean => value === true;

export const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

/** A number field keeps real numbers; a `choice` with `valueType: "number"` would not. */
export const numOf = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/**
 * The three numbers `Progress` is destructured with, named once. The plate reads
 * its number fields through these — a state value is `PlaygroundValue`, and a
 * fallback has to come from somewhere a reader of the config can see.
 */
export const OPENING = { value: 0, min: 0, max: 100 } as const;

/** An unset choice read as `undefined`, so the component's own resolution runs. */
export const optionalText = (value: unknown): string | undefined => {
  const text = textOf(value);
  return text === "" ? undefined : text;
};

/**
 * The copy the panel has always shown. A field's `default` is the component's
 * own default — an unnamed bar — so this lives on the control as its
 * placeholder: the reader sees what to type, and the snippet still prints
 * nothing until they do.
 */
export const SAMPLE_LABEL = "Restoring image";

/** The unit the demo's formatter talks in, so the copy and the range agree. */
export const SAMPLE_CAPACITY_GB = 100;

/**
 * The formatter the plate mounts when the reader turns it on.
 *
 * It is written to be *worse* than the kit's default in a way the reader can
 * only hear about: `Progress` feeds `aria-valuetext` the same string it paints
 * beside the label, so a verbose formatter is verbose to a screen reader too.
 */
export const formatStorage = (value: number, percent: number): string =>
  `${value} GB of ${SAMPLE_CAPACITY_GB} GB (${Math.round(percent)}%)`;

/**
 * The same function as verbatim TypeScript, for the Code view.
 *
 * Written so the printed line is standalone TypeScript: the capacity is
 * interpolated to the number the plate actually runs on, while the two `${…}`
 * holes stay holes for the reader's own `value` and `percent`. The snippet test
 * evaluates this text and compares it against `formatStorage` itself, which is
 * what stops the two from drifting apart.
 */
export const FORMAT_STORAGE_SOURCE = [
  "(value: number, percent: number) =>",
  `  \`\${value} GB of ${SAMPLE_CAPACITY_GB} GB (\${Math.round(percent)}%)\``,
].join("\n");

/** Data-source identity, shared by the config, the stage and the tests. */
export const FORMAT_ID = "format";
export const FORMAT_CONST = "formatStorage";

/** The demo-only animation: a bar that never moves hides every timing bug. */
export const ANIMATE_STEP = 7;
export const ANIMATE_INTERVAL_MS = 600;

/**
 * The line under the plate. The playground opens on the component's own
 * defaults, which is an unnamed track at zero — a bare rail with nothing to
 * explain it, so the frame says what it is.
 */
export const STAGE_CAPTION =
  "One bar, mounted with exactly what the controls column says.";

/** Hooks the preview tests read the stage through. */
export const STAGE_ATTR = "data-progress-stage";
export const READOUT_ATTR = "data-readout";

/**
 * What the kit itself writes, named here rather than re-typed. A test reads
 * each one out of `Progress.tsx` and fails when the kit changes one, because
 * every one of them is a claim this page makes in prose.
 */
export const KIT_PERCENT_SUFFIX = "%";
export const KIT_INDETERMINATE_READOUT = "…";
export const KIT_FALLBACK_COLOR = "blue";
export const KIT_TRACK_BASE_CLASSES =
  "relative w-full overflow-hidden shadow-inner";
export const KIT_INDETERMINATE_CLASSES = "progress-indeterminate absolute inset-y-0";
