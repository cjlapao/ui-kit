/**
 * Shared fixture for the ECG Monitor stage and its two test files.
 *
 * The component draws into a canvas and puts one sentence in the DOM, so most of
 * what this page claims can only be checked through the instructions the kit gave a
 * 2D context. `RecordingContext` keeps those instructions, with the styles that were
 * in force at the time, which is the difference between "the trace is green" and
 * "the kit asked for `#4ade80` at alpha 0.28 with a 8px halo".
 *
 * The geometry constants here are mirrors of private constants in the component.
 * `ecgMonitorSnippet.test.ts` reads them out of `EcgMonitor.tsx` and fails if a
 * mirror drifts, so they cannot quietly become folklore.
 */

import type { EcgMonitorState } from "@cjlapao/ui-kit";

/* ── Mirrors of the component's private geometry ───────────────────────────── */

/** Samples pushed into the ring per simulated second. */
export const SAMPLE_RATE = 500;
/** CSS pixels one simulated second occupies. */
export const PX_PER_SECOND = 120;
/** Below this many pixels wide the buffer still holds a whole two seconds. */
export const DISPLAY_SECONDS_FLOOR = 2;
export const MIN_BPM = 20;
export const MAX_BPM = 240;
/** `draw()` clamps the glow into this range before using it. */
export const GLOW_MAX = 1;
/** `draw()` clamps the stroke weight into this range before using it. */
export const LINE_WIDTH_MIN = 0.5;
export const LINE_WIDTH_MAX = 8;
/** The baseline sits at this fraction of the CSS height. */
export const MID_Y_FACTOR = 0.55;
/** One unit of signal is this fraction of the CSS height. */
export const AMPLITUDE_FACTOR = 0.34;
/** Grid lines: minor every `PX_PER_SECOND / 25` px, major every fifth. */
export const GRID_MINOR_DIVISOR = 25;
export const GRID_MAJOR_FACTOR = 5;
export const GRID_MINOR_ALPHA = 0.05;
export const GRID_MAJOR_ALPHA = 0.12;
/** Halo width and core shadow are both expressed through the clamped glow. */
export const HALO_GLOW_FACTOR = 6;
export const HALO_ALPHA_FACTOR = 0.28;
export const SHADOW_GLOW_FACTOR = 20;
/** `frame()` refuses to advance the simulation by more than this per frame. */
export const FRAME_DT_CAP_MS = 100;

/** Samples held in the ring for a canvas this wide, exactly as `resize()` sizes it. */
export function bufferSizeFor(widthCss: number): number {
  const displaySeconds = Math.max(DISPLAY_SECONDS_FLOOR, widthCss / PX_PER_SECOND);
  return Math.ceil(displaySeconds * SAMPLE_RATE) + 4;
}

/** Seconds of history the buffer holds at this width. */
export function windowSecondsFor(widthCss: number): number {
  return Math.max(DISPLAY_SECONDS_FLOOR, widthCss / PX_PER_SECOND);
}

export function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
}

export function clampGlow(glow: number): number {
  return Math.min(GLOW_MAX, Math.max(0, glow));
}

export function clampLineWidth(width: number): number {
  return Math.min(LINE_WIDTH_MAX, Math.max(LINE_WIDTH_MIN, width));
}

/* ── The strings the stage owns ────────────────────────────────────────────── */

export const STAGE_CAPTION = "Live monitor";
export const STAGE_UNMEASURED = "—";
export const STAGE_READOUT = "Read from the canvas node";
export const STAGE_RESTORE = "Run it again";
export const STAGE_REMOUNT_NOTE =
    "The trace only ever begins when the canvas mounts, so this button gives it a new one.";

/** The announced name the component authors for itself, before any override. */
export const announcedName = (state: EcgMonitorState): string =>
  `ECG monitor, status: ${state}`;

/** The state colour as the component exports it, for the readout and the tests. */
export const STAGE_STATES: readonly EcgMonitorState[] = [
  "healthy",
  "warning",
  "unhealthy",
];

/**
 * An independent copy of the colours the component exports, so a test can compare
 * the two rather than letting the export agree with itself.
 */
export const ECG_STATE_COLOR_TRUTH: Record<EcgMonitorState, string> = {
  healthy: "#4ade80",
  warning: "#fbbf24",
  unhealthy: "#ef4444",
};

/* ── The recording 2D context ──────────────────────────────────────────────── */

export interface CanvasCall {
  method: string;
  args: unknown[];
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
  shadowBlur: number;
  shadowColor: string;
  lineJoin: string;
  lineCap: string;
  /** Points accumulated since the last `beginPath`; only carried on `stroke`. */
  points: { x: number; y: number }[];
}

/**
 * A stand-in for `CanvasRenderingContext2D`. jsdom hands out `null` for a 2D
 * context, so without this the component would silently draw nothing and every
 * drawing claim would be vacuous.
 */
export class RecordingContext {
  readonly calls: CanvasCall[] = [];
  strokeStyle = "";
  fillStyle = "";
  lineWidth = 1;
  globalAlpha = 1;
  shadowBlur = 0;
  shadowColor = "transparent";
  lineJoin = "miter";
  lineCap = "butt";

  /** Points of the path currently being built. */
  private pending: { x: number; y: number }[] = [];

  /** Style snapshots behind `save()`, so `restore()` puts them back. */
  private readonly stack: Record<string, unknown>[] = [];

  /**
   * The kit leans on `save()`/`restore()` to drop the grid's alpha before the core
   * stroke, so a recorder that only stored assignments would report the core as
   * painted at the grid's transparency. These two make the styles honest.
   */
  save(): void {
    this.stack.push({
      strokeStyle: this.strokeStyle,
      fillStyle: this.fillStyle,
      lineWidth: this.lineWidth,
      globalAlpha: this.globalAlpha,
      shadowBlur: this.shadowBlur,
      shadowColor: this.shadowColor,
      lineJoin: this.lineJoin,
      lineCap: this.lineCap,
    });
    this.record("save", []);
  }

  restore(): void {
    const snapshot = this.stack.pop();
    if (snapshot) Object.assign(this, snapshot);
    this.record("restore", []);
  }

  record(method: string, args: unknown[], points = false): void {
    this.calls.push({
      method,
      args,
      strokeStyle: String(this.strokeStyle),
      lineWidth: this.lineWidth,
      globalAlpha: this.globalAlpha,
      shadowBlur: this.shadowBlur,
      shadowColor: String(this.shadowColor),
      lineJoin: this.lineJoin,
      lineCap: this.lineCap,
      points: points ? this.pending.slice() : [],
    });
  }

  /** The object to hand to `getContext("2d")`. */
  asContext(): CanvasRenderingContext2D {
    const recorder = this;
    return new Proxy(this, {
      get(target, prop: string) {
        if (prop === "beginPath") {
          return () => {
            recorder.pending = [];
            recorder.record("beginPath", []);
          };
        }
        if (prop === "moveTo" || prop === "lineTo") {
          return (x: number, y: number) => {
            recorder.pending.push({ x, y });
            recorder.record(prop, [x, y]);
          };
        }
        if (prop === "stroke") {
          return () => recorder.record("stroke", [], true);
        }
        const own = (target as unknown as Record<string, unknown>)[prop];
        if (typeof own === "function") return (own as () => unknown).bind(target);
        if (own !== undefined) return own;
        return (...args: unknown[]) => recorder.record(prop, args);
      },
      set(target, prop: string, value: unknown) {
        (target as unknown as Record<string, unknown>)[prop] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
  }

  /** `draw()` sets the transform once, so its length is the number of repaints. */
  frames(): number {
    return this.calls.filter((call) => call.method === "setTransform").length;
  }

  countOf(method: string): number {
    return this.calls.filter((call) => call.method === method).length;
  }

  /** Every painted path since `index`, in the order the kit issued them. */
  strokesSince(index = 0): CanvasCall[] {
    return this.calls.slice(index).filter((call) => call.method === "stroke");
  }

  /** The last painted path — the core stroke of the newest frame. */
  lastStroke(): CanvasCall | undefined {
    const strokes = this.strokesSince();
    return strokes[strokes.length - 1];
  }

  /** Y coordinates of the last painted path, which is where the trace lives. */
  traceY(): number[] {
    return (this.lastStroke()?.points ?? []).map((point) => point.y);
  }
}

/* ── DOM measurements ──────────────────────────────────────────────────────── */

/** What a screen reader and a stylesheet get from the canvas node. */
export interface EcgMeasure {
  role: string;
  name: string;
  /** The CSS box the component asked for, straight off the inline style. */
  cssWidth: string;
  cssHeight: string;
  /** The backing store the kit sized the canvas to. */
  backingWidth: number;
  backingHeight: number;
  classes: string;
}

export function measureOf(canvas: HTMLCanvasElement | null): EcgMeasure | null {
  if (!canvas) return null;
  return {
    role: canvas.getAttribute("role") ?? "none",
    name: canvas.getAttribute("aria-label") ?? "none",
    cssWidth: canvas.style.width || "none",
    cssHeight: canvas.style.height || "none",
    backingWidth: canvas.width,
    backingHeight: canvas.height,
    classes: canvas.className,
  };
}

/**
 * The measurement the stage's readout prints. Every entry is read off the node, so
 * the table under the picture cannot drift from the picture.
 */
export const READOUT_ROWS = [
  "role",
  "announced as",
  "css box",
  "backing store",
  "classes",
] as const;
