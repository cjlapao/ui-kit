/**
 * Guards for the ECG Monitor stage and the component it mounts.
 *
 * The component puts one node in the DOM and draws the rest into a canvas, so most
 * of what this page claims is only checkable through the instructions the kit gave a
 * 2D context: which colour it asked to stroke with, how thick, at what alpha, and how
 * many points the path it painted had. jsdom hands out `null` for a 2D context and
 * zero for `clientWidth`, which would otherwise make every drawing claim vacuous —
 * the harness installs both, plus the media query and the frame queue it then drives
 * itself with timestamps it chose.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { ECG_STATE_COLORS, EcgMonitor } from "@cjlapao/ui-kit";
import type { EcgMonitorState } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EcgMonitorPlayground } from "./EcgMonitorPlayground";
import EcgMonitorPage, { ECG_PROPS, KEYBOARD_BINDINGS } from "./EcgMonitorPage";
import {
  ECG_CONFIG,
  ECG_EMITTED_IDS,
  ECG_FIELDS,
  ECG_FIELD_IDS,
  ECG_LEVER_IDS,
  STATE_OPTIONS,
} from "./ecgMonitorPlayground";
import {
  AMPLITUDE_FACTOR,
  ECG_STATE_COLOR_TRUTH,
  GRID_MAJOR_ALPHA,
  GRID_MINOR_ALPHA,
  GRID_MINOR_DIVISOR,
  HALO_ALPHA_FACTOR,
  HALO_GLOW_FACTOR,
  LINE_WIDTH_MAX,
  LINE_WIDTH_MIN,
  MAX_BPM,
  MID_Y_FACTOR,
  MIN_BPM,
  PX_PER_SECOND,
  READOUT_ROWS,
  SAMPLE_RATE,
  SHADOW_GLOW_FACTOR,
  STAGE_CAPTION,
  STAGE_READOUT,
  STAGE_REMOUNT_NOTE,
  STAGE_RESTORE,
  RecordingContext,
  bufferSizeFor,
  clampBpm,
  clampGlow,
  clampLineWidth,
  windowSecondsFor,
  type CanvasCall,
} from "./ecgMonitorFixture";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const MONITOR_SOURCE = kitSource("../../../../../src/components/EcgMonitor.tsx");

afterEach(cleanup);

/* ── The animation's missing prerequisites ─────────────────────────────────── */

const contexts = new WeakMap<HTMLCanvasElement, RecordingContext>();
const surfaces: { canvas: HTMLCanvasElement; rec: RecordingContext }[] = [];

const contextOf = (canvas: HTMLCanvasElement): RecordingContext => {
  const known = contexts.get(canvas);
  if (known) return known;
  const created = new RecordingContext();
  contexts.set(canvas, created);
  surfaces.push({ canvas, rec: created });
  return created;
};

/** The CSS box jsdom reports for every canvas. Zero is the jsdom default. */
let box = { width: 0, height: 0 };
let reducedMotion = false;
let handsOutContext = true;

type Frame = { id: number; cb: FrameRequestCallback };
let queue: Frame[] = [];
let frameId = 1;
const cancelled: number[] = [];
let rafCalls = 0;
let clock = 0;

/** Observers the kit created, so a resize can be delivered to the right one. */
class FakeResizeObserver {
  static all: FakeResizeObserver[] = [];
  readonly observed: Element[] = [];
  disconnected = 0;
  private readonly callback: () => void;
  constructor(callback: () => void) {
    this.callback = callback;
    FakeResizeObserver.all.push(this);
  }
  observe(element: Element): void {
    this.observed.push(element);
  }
  unobserve(): void {}
  disconnect(): void {
    this.disconnected += 1;
  }
  resize(): void {
    this.callback();
  }
}

beforeAll(() => {
  Object.defineProperty(window, "devicePixelRatio", {
    configurable: true,
    writable: true,
    value: 1,
  });

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return handsOutContext ? contextOf(this).asContext() : null;
  });

  Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", {
    configurable: true,
    get: () => box.width,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, "clientHeight", {
    configurable: true,
    get: () => box.height,
  });

  (globalThis as Record<string, unknown>).ResizeObserver = FakeResizeObserver;

  globalThis.requestAnimationFrame = (callback: FrameRequestCallback) => {
    rafCalls += 1;
    const id = frameId++;
    queue.push({ id, cb: callback });
    return id;
  };
  globalThis.cancelAnimationFrame = (id: number) => {
    cancelled.push(id);
    queue = queue.filter((frame) => frame.id !== id);
  };

  window.matchMedia = ((query: string) => ({
    media: query,
    matches: reducedMotion && query.includes("prefers-reduced-motion"),
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  const error = console.error;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes("not wrapped in act")) return;
    error(...args);
  });
});

afterEach(() => {
  box = { width: 0, height: 0 };
  reducedMotion = false;
  handsOutContext = true;
  Object.defineProperty(window, "devicePixelRatio", {
    configurable: true,
    writable: true,
    value: 1,
  });
  queue = [];
  cancelled.length = 0;
  rafCalls = 0;
  clock = 0;
  FakeResizeObserver.all = [];
  surfaces.length = 0;
});

const setBox = (width: number, height: number): void => {
  box = { width, height };
};

const setPixelRatio = (value: number): void => {
  Object.defineProperty(window, "devicePixelRatio", {
    configurable: true,
    writable: true,
    value,
  });
};

/** Run the frame the kit last scheduled, with a timestamp this test chose. */
const runFrame = (ts: number): void => {
  const pending = queue;
  queue = [];
  act(() => {
    for (const frame of pending) frame.cb(ts);
  });
};

/**
 * The kit seeds its clock on the first frame and paints nothing: `frame()` records
 * the timestamp, computes a delta of zero and returns before drawing. A painted
 * picture therefore always costs two frames.
 */
const advance = (steps = 1, delta = 50): void => {
  for (let step = 0; step < steps; step++) {
    clock += delta;
    runFrame(clock);
  }
};

/** Mount the component directly, without painting anything. */
const mountRaw = (
  props: ComponentProps<typeof EcgMonitor>,
  measured = { width: 600, height: 160 },
): { canvas: HTMLCanvasElement; rec: RecordingContext } => {
  setBox(measured.width, measured.height);
  render(<EcgMonitor {...props} />);
  const canvas = document.querySelector("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("no canvas mounted");
  return { canvas, rec: contextOf(canvas) };
};

/** As `mountRaw`, but with the two frames it takes to get a picture on the canvas. */
const mountMonitor = (
  props: ComponentProps<typeof EcgMonitor>,
  measured = { width: 600, height: 160 },
): { canvas: HTMLCanvasElement; rec: RecordingContext } => {
  const mounted = mountRaw(props, measured);
  advance(2);
  return mounted;
};

const strokesOf = (rec: RecordingContext): CanvasCall[] => rec.strokesSince();

/* ── Stage helpers ─────────────────────────────────────────────────────────── */

type View = ReturnType<typeof render>;

const settle = async (rounds = 2): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

const fieldOf = (id: string) => {
  const field = ECG_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return [...seen];
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const open = async (): Promise<View> => {
  setBox(600, 160);
  const view = render(<EcgMonitorPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "lineColor")) break;
  }
  advance(2);
  return view;
};

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  if (field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  const option = (field.options ?? []).find((each) => each.value === wanted);
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch`);
  fireEvent.click(toggle);
};

const type = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id);
  const input = node.querySelector<HTMLInputElement>("input:not([type])");
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const slide = (view: View, id: string, value: number): void => {
  const node = fieldBox(view, id);
  const input = node.querySelector<HTMLInputElement>("input[type='number']");
  if (!input) throw new Error(`"${id}" has no number input`);
  fireEvent.change(input, { target: { value: String(value) } });
};

const stageCanvas = (view: View): HTMLCanvasElement => {
  const canvas = view.container.querySelector("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("no canvas on the plate");
  return canvas;
};

const readoutOf = (view: View, row: string): string => {
  const node = view.container.querySelector(`[data-readout="${row}"]`);
  if (!node) throw new Error(`no readout row "${row}"`);
  return (node.textContent ?? "").trim();
};

const flat = (text: string): string => text.replace(/\s+/g, " ").trim();

/* ── The node the component puts in the DOM ────────────────────────────────── */

describe("the canvas node", () => {
  it("is one canvas and nothing else", () => {
    setBox(0, 0);
    const { container } = render(<EcgMonitor />);
    expect(container.children).toHaveLength(1);
    expect(container.querySelector("canvas")?.parentElement).toBe(container);
    expect(container.textContent).toBe("");
  });

  it("carries no key or pointer handler of its own", () => {
    const { container } = render(<EcgMonitor />);
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("tabindex")).toBeNull();
    expect(canvas?.getAttribute("onkeydown")).toBeNull();
    const name = canvas?.getAttribute("aria-label");
    fireEvent.keyDown(canvas as HTMLElement, { key: "Enter" });
    fireEvent.click(canvas as HTMLElement);
    expect(canvas?.getAttribute("aria-label")).toBe(name);
    expect(canvas?.getAttribute("aria-live")).toBeNull();
  });

  it.each(STATE_OPTIONS.map((option) => option.value as EcgMonitorState))(
    "announces %s by its raw state token, not a translated word",
    (state) => {
      const { container } = render(<EcgMonitor state={state} />);
      const canvas = container.querySelector("canvas");
      expect(canvas?.getAttribute("role")).toBe("img");
      expect(canvas?.getAttribute("aria-label")).toBe(`ECG monitor, status: ${state}`);
      expect(canvas?.getAttribute("aria-hidden")).toBeNull();
    },
  );

  it("lets the caller replace the name and the role, because the rest spread lands last", () => {
    const { container } = render(
      <EcgMonitor aria-label="Dienst heartbeat" role="figure" />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("aria-label")).toBe("Dienst heartbeat");
    expect(canvas?.getAttribute("role")).toBe("figure");
  });

  it("always keeps block, and only adds w-full when stretching", () => {
    const plain = render(<EcgMonitor className="rounded-xl" />);
    expect(plain.container.querySelector("canvas")?.className).toBe("block rounded-xl");
    cleanup();
    const stretched = render(<EcgMonitor useFullWidth className="rounded-xl" />);
    expect(stretched.container.querySelector("canvas")?.className).toBe(
      "block w-full rounded-xl",
    );
  });

  it("writes the CSS box inline, and 100% never reaches the height", () => {
    const fixed = render(<EcgMonitor width={480} height={96} />);
    const fixedCanvas = fixed.container.querySelector("canvas") as HTMLCanvasElement;
    expect(fixedCanvas.style.width).toBe("480px");
    expect(fixedCanvas.style.height).toBe("96px");
    cleanup();
    const stretched = render(<EcgMonitor useFullWidth height={96} />);
    const stretchedCanvas = stretched.container.querySelector(
      "canvas",
    ) as HTMLCanvasElement;
    expect(stretchedCanvas.style.width).toBe("100%");
    expect(stretchedCanvas.style.height).toBe("96px");
  });

  it("hands an extra attribute straight through to the node", () => {
    const { container } = render(<EcgMonitor id="service-heart" dir="rtl" />);
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("id")).toBe("service-heart");
    expect(canvas?.getAttribute("dir")).toBe("rtl");
  });
});

/* ── What stops a frame ────────────────────────────────────────────────────── */

describe("the frame gate", () => {
  it("paints nothing at all while the canvas has no box", () => {
    setBox(0, 0);
    const { rec } = mountMonitor({ state: "healthy" }, { width: 0, height: 0 });
    runFrame(0);
    runFrame(16);
    expect(rec.calls).toHaveLength(0);
    expect(rec.frames()).toBe(0);
  });

  it("still names the canvas when the browser hands out no 2D context", () => {
    handsOutContext = false;
    const view = render(<EcgMonitor state="warning" />);
    const canvas = view.container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas.getAttribute("role")).toBe("img");
    expect(canvas.getAttribute("aria-label")).toBe("ECG monitor, status: warning");
    expect(() => advance(2)).not.toThrow();
  });

  it("never starts the frame loop under reduced motion, but paints one static frame", () => {
    reducedMotion = true;
    const { canvas, rec } = mountMonitor({ state: "healthy" });
    expect(rafCalls).toBe(0);
    expect(queue).toHaveLength(0);
    expect(rec.frames()).toBe(1);
    const before = rec.calls.length;
    runFrame(500);
    expect(rec.calls.length).toBe(before);
    expect(strokesOf(rec).length).toBeGreaterThan(0);
    expect(canvas.tagName).toBe("CANVAS");
  });

  it("cancels the frame and disconnects the observer on unmount", () => {
    const view = render(<EcgMonitor />);
    const observer = FakeResizeObserver.all[FakeResizeObserver.all.length - 1];
    expect(observer?.observed).toHaveLength(1);
    const before = cancelled.length;
    view.unmount();
    expect(cancelled.length).toBe(before + 1);
    expect(observer.disconnected).toBe(1);
  });
});

/* ── The box, the backing store and the ring ───────────────────────────────── */

describe("sizing", () => {
  it("sizes the backing store from the measured box and the device pixel ratio", () => {
    setPixelRatio(2);
    const { canvas } = mountMonitor({ state: "healthy" }, { width: 400, height: 120 });
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(240);
  });

  it("scales every drawn coordinate by that ratio before painting", () => {
    const { rec } = mountMonitor({ state: "healthy" }, { width: 400, height: 120 });
    setPixelRatio(3);
    const observer = FakeResizeObserver.all[FakeResizeObserver.all.length - 1];
    observer.resize();
    advance(2);
    const transform = rec.calls.filter((call) => call.method === "setTransform").pop();
    expect(transform?.args.slice(0, 4)).toEqual([3, 0, 0, 3]);
  });

  it("paints one point per sample, which is the width divided by the pixels per second", () => {
    const width = 600;
    const { rec } = mountMonitor({ state: "healthy" }, { width, height: 160 });
    const painted = strokesOf(rec)[strokesOf(rec).length - 1];
    expect(painted.points).toHaveLength(bufferSizeFor(width));
    expect(windowSecondsFor(width)).toBe(5);
    expect(bufferSizeFor(width)).toBe(Math.ceil(5 * SAMPLE_RATE) + 4);
  });

  it("keeps a two second window below 240px instead of shortening it", () => {
    expect(windowSecondsFor(120)).toBe(2);
    expect(bufferSizeFor(120)).toBe(bufferSizeFor(240));
    const { rec } = mountMonitor({ state: "healthy" }, { width: 120, height: 160 });
    const painted = strokesOf(rec)[strokesOf(rec).length - 1];
    expect(painted.points).toHaveLength(bufferSizeFor(120));
  });

  it("refills the ring and resizes the store when the box changes", () => {
    const { canvas, rec } = mountMonitor({ state: "healthy" }, { width: 300, height: 160 });
    const observer = FakeResizeObserver.all[FakeResizeObserver.all.length - 1];
    setBox(900, 160);
    observer.resize();
    expect(canvas.width).toBe(900);
    advance(2);
    const painted = strokesOf(rec)[strokesOf(rec).length - 1];
    expect(painted.points).toHaveLength(bufferSizeFor(900));
  });

  it("leaves the ring alone when the measured box collapses to zero", () => {
    const { canvas, rec } = mountMonitor({ state: "healthy" }, { width: 600, height: 160 });
    const observer = FakeResizeObserver.all[FakeResizeObserver.all.length - 1];
    const before = rec.calls.length;
    setBox(0, 0);
    observer.resize();
    expect(rec.calls.length).toBe(before);
    expect(canvas.width).toBe(600);
  });
});

/* ── The trace itself ──────────────────────────────────────────────────────── */

describe("the trace", () => {
  it.each(STATE_OPTIONS.map((option) => option.value as EcgMonitorState))(
    "strokes %s in the colour the component exports for it",
    (state) => {
      const { rec } = mountMonitor({ state });
      const core = strokesOf(rec)[strokesOf(rec).length - 1];
      expect(core.strokeStyle).toBe(ECG_STATE_COLORS[state]);
      expect(core.strokeStyle).toBe(ECG_STATE_COLOR_TRUTH[state]);
    },
  );

  it("hands lineColor to the canvas untouched, for the core and the grid alike", () => {
    const { rec } = mountMonitor({
      state: "healthy",
      lineColor: "#22d3ee",
      showGrid: true,
    });
    const painted = strokesOf(rec);
    expect(painted.every((call) => call.strokeStyle === "#22d3ee")).toBe(true);
    expect(painted.slice(-1)[0]?.strokeStyle).not.toBe(ECG_STATE_COLORS.healthy);
  });

  it("draws the trace about the baseline the component chose", () => {
    const height = 200;
    const { rec } = mountMonitor({ state: "healthy" }, { width: 600, height });
    const ys = strokesOf(rec).slice(-1)[0]?.points.map((point) => point.y) ?? [];
    const midY = height * MID_Y_FACTOR;
    const amplitude = height * AMPLITUDE_FACTOR;
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(midY - amplitude - 1e-9);
    expect(Math.max(...ys)).toBeLessThanOrEqual(midY + amplitude + 1e-9);
    expect(Math.max(...ys)).toBeLessThan(height);
  });

  it("flattens unhealthy into a straight line at the baseline, still in red", () => {
    const height = 160;
    const { rec } = mountMonitor({ state: "unhealthy" }, { width: 600, height });
    const core = strokesOf(rec).slice(-1)[0];
    const ys = core?.points.map((point) => point.y) ?? [];
    expect(new Set(ys).size).toBe(1);
    expect(ys[0]).toBeCloseTo(height * MID_Y_FACTOR, 6);
    expect(core?.strokeStyle).toBe(ECG_STATE_COLORS.unhealthy);
  });

  it("wanders only in warning, which is where the baseline noise is added", () => {
    const steady = new Set(
      mountMonitor({ state: "healthy" }).rec.traceY().slice(0, 40),
    );
    cleanup();
    const jittered = new Set(
      mountMonitor({ state: "warning" }).rec.traceY().slice(0, 40),
    );
    expect(steady.size).toBeGreaterThan(1);
    expect(jittered.size).toBeGreaterThan(1);
    expect([...jittered].sort()).not.toEqual([...steady].sort());
  });

  it("maps the first and last sample across the full width", () => {
    const width = 500;
    const { rec } = mountMonitor({ state: "healthy" }, { width, height: 160 });
    const points = strokesOf(rec).slice(-1)[0]?.points ?? [];
    expect(points[0]?.x).toBe(0);
    expect(points.slice(-1)[0]?.x).toBeCloseTo((points.length - 1) * (width / points.length), 6);
  });

  it("paints a halo under the core when the glow is above zero", () => {
    const glow = 0.6;
    const lineWidth = 2;
    const { rec } = mountMonitor({ state: "healthy", lineGlowIntensity: glow, lineWidth });
    const painted = strokesOf(rec);
    expect(painted).toHaveLength(2);
    expect(painted[0]?.globalAlpha).toBeCloseTo(HALO_ALPHA_FACTOR * clampGlow(glow), 6);
    expect(painted[0]?.lineWidth).toBeCloseTo(
      clampLineWidth(lineWidth) + clampGlow(glow) * HALO_GLOW_FACTOR,
      6,
    );
    expect(painted[1]?.globalAlpha).toBe(1);
    expect(painted[1]?.shadowBlur).toBeCloseTo(clampGlow(glow) * SHADOW_GLOW_FACTOR, 6);
  });

  it("skips the halo pass entirely at zero glow", () => {
    const { rec } = mountMonitor({ state: "healthy", lineGlowIntensity: 0 });
    const painted = strokesOf(rec);
    expect(painted).toHaveLength(1);
    expect(painted[0]?.shadowBlur).toBe(0);
    expect(painted[0]?.globalAlpha).toBe(1);
  });

  it("clamps a glow past one instead of making it brighter", () => {
    const { rec } = mountMonitor({ state: "healthy", lineGlowIntensity: 2 });
    const painted = strokesOf(rec);
    expect(painted[0]?.globalAlpha).toBeCloseTo(HALO_ALPHA_FACTOR * clampGlow(2), 6);
    expect(painted[1]?.shadowBlur).toBeCloseTo(clampGlow(2) * SHADOW_GLOW_FACTOR, 6);
    cleanup();
    const same = mountMonitor({ state: "healthy", lineGlowIntensity: 1 }).rec;
    expect(painted[1]?.shadowBlur).toBe(same.strokesSince().slice(-1)[0]?.shadowBlur);
  });

  it("clamps the stroke weight into the component's range", () => {
    expect(clampLineWidth(0)).toBe(0.5);
    expect(clampLineWidth(12)).toBe(8);
    const thin = mountMonitor({ state: "healthy", lineWidth: 0, lineGlowIntensity: 0 });
    expect(strokesOf(thin.rec).slice(-1)[0]?.lineWidth).toBe(LINE_WIDTH_MIN);
    cleanup();
    const fat = mountMonitor({ state: "healthy", lineWidth: 12, lineGlowIntensity: 0 });
    expect(strokesOf(fat.rec).slice(-1)[0]?.lineWidth).toBe(LINE_WIDTH_MAX);
  });

  it("rounds the joins and caps of every path it paints", () => {
    const { rec } = mountMonitor({ state: "healthy" });
    for (const call of strokesOf(rec)) {
      expect(call.lineJoin).toBe("round");
      expect(call.lineCap).toBe("round");
    }
  });
});

/* ── The grid ──────────────────────────────────────────────────────────────── */

describe("the ECG paper", () => {
  it("paints nothing for the grid until the prop is on", () => {
    const { rec } = mountMonitor({
      state: "healthy",
      showGrid: false,
      lineGlowIntensity: 0,
    });
    expect(strokesOf(rec)).toHaveLength(1);
    expect(rec.countOf("save")).toBe(0);
  });

  it("paints two grid passes under the trace, each at its own alpha", () => {
    const { rec } = mountMonitor({
      state: "warning",
      showGrid: true,
      lineGlowIntensity: 0,
    });
    const painted = strokesOf(rec);
    expect(painted).toHaveLength(3);
    expect(painted[0]?.globalAlpha).toBe(GRID_MINOR_ALPHA);
    expect(painted[1]?.globalAlpha).toBe(GRID_MAJOR_ALPHA);
    expect(painted[2]?.globalAlpha).toBe(1);
    expect(rec.countOf("save")).toBe(1);
    expect(rec.countOf("restore")).toBe(1);
  });

  it("strokes the paper in the trace colour, not in a grey of its own", () => {
    const { rec } = mountMonitor({ state: "unhealthy", showGrid: true });
    const painted = strokesOf(rec);
    expect(painted[0]?.strokeStyle).toBe(ECG_STATE_COLORS.unhealthy);
    expect(painted[1]?.strokeStyle).toBe(ECG_STATE_COLORS.unhealthy);
  });

  it("spaces the minor lines at a quarter of the major spacing", () => {
    const { rec } = mountMonitor({ state: "healthy", showGrid: true }, { width: 600, height: 160 });
    const minor = strokesOf(rec)[0]?.points ?? [];
    const major = strokesOf(rec)[1]?.points ?? [];
    const firstMinorX = minor[0]?.x ?? 0;
    const firstMajorX = major[0]?.x ?? 0;
    expect(firstMinorX).toBeCloseTo(PX_PER_SECOND / GRID_MINOR_DIVISOR, 6);
    expect(firstMajorX).toBeCloseTo((PX_PER_SECOND / GRID_MINOR_DIVISOR) * 5, 6);
    expect(minor.length).toBeGreaterThan(major.length);
  });
});

/* ── The simulation ────────────────────────────────────────────────────────── */

describe("the simulation", () => {
  it("refuses to run the rate past the component's ceiling", () => {
    const fast = mountMonitor({ state: "healthy", bpm: 300 }).rec.traceY();
    cleanup();
    const capped = mountMonitor({ state: "healthy", bpm: MAX_BPM }).rec.traceY();
    expect(fast).toEqual(capped);
    expect(clampBpm(300)).toBe(MAX_BPM);
  });

  it("refuses to run it below the floor either", () => {
    const slow = mountMonitor({ state: "healthy", bpm: 0 }).rec.traceY();
    cleanup();
    const floored = mountMonitor({ state: "healthy", bpm: MIN_BPM }).rec.traceY();
    expect(slow).toEqual(floored);
    expect(clampBpm(0)).toBe(MIN_BPM);
  });

  it("paces the trace by the rate: a faster heart packs more beats into the same width", () => {
    const slow = mountMonitor({ state: "healthy", bpm: 30 }, { width: 600, height: 160 });
    const slowPeaks = peaks(slow.rec.traceY());
    cleanup();
    const fast = mountMonitor({ state: "healthy", bpm: 120 }, { width: 600, height: 160 });
    const fastPeaks = peaks(fast.rec.traceY());
    expect(fastPeaks).toBeGreaterThan(slowPeaks);
  });

  it("advances the trace when a frame arrives, so the picture is not the opening one", () => {
    const { rec } = mountMonitor({ state: "healthy", bpm: 60 });
    const opening = rec.traceY().slice(0, 60);
    advance(1);
    const later = rec.traceY().slice(0, 60);
    expect(later).not.toEqual(opening);
    expect(rec.frames()).toBe(2);
  });

  it("never advances the simulation by more than the cap a frame is worth", () => {
    const { rec } = mountMonitor({ state: "healthy", bpm: 60 });
    const before = rec.traceY();
    // A ten second stall, which the kit must still treat as one capped frame.
    runFrame(clock + 10_000);
    const moved = ringShift(before, rec.traceY());
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThanOrEqual(Math.floor((100 / 1000) * SAMPLE_RATE));
  });

  it("keeps painting on a canvas that outlived a prop change, without restarting", () => {
    setBox(600, 160);
    const view = render(<EcgMonitor state="healthy" />);
    const canvas = view.container.querySelector("canvas") as HTMLCanvasElement;
    const rec = contextOf(canvas);
    const firstFrames = rec.frames();
    view.rerender(<EcgMonitor state="unhealthy" />);
    advance(2);
    expect(view.container.querySelector("canvas")).toBe(canvas);
    expect(rec.frames()).toBeGreaterThan(firstFrames);
    expect(strokesOf(rec).slice(-1)[0]?.strokeStyle).toBe(ECG_STATE_COLORS.unhealthy);
  });

  it("observes the canvas so a stretched box re-sizes the store", () => {
    setBox(600, 160);
    const view = render(<EcgMonitor useFullWidth />);
    const canvas = view.container.querySelector("canvas") as HTMLCanvasElement;
    const observer = FakeResizeObserver.all[FakeResizeObserver.all.length - 1];
    expect(observer.observed).toContain(canvas);
    setBox(320, 160);
    act(() => observer.resize());
    expect(canvas.width).toBe(320);
  });
});

/**
 * How far the ring moved between two painted frames: the newest trace is the older
 * one rotated left by that many samples, because the ring only gains at the head.
 * Returns -1 when no shift within `limit` explains the change.
 */
function ringShift(before: number[], after: number[], limit = 200): number {
  if (!before.length || before.length !== after.length) return -1;
  for (let shift = 1; shift <= limit; shift++) {
    let matches = true;
    for (let i = 0; i < before.length - shift && matches; i++) {
      if (Math.abs(after[i] - before[i + shift]) > 1e-9) matches = false;
    }
    if (matches) return shift;
  }
  return -1;
}

/** A beat is a run of samples below the baseline; count the excursions. */
function peaks(ys: number[]): number {
  const mean = ys.reduce((total, value) => total + value, 0) / (ys.length || 1);
  let above = 0;
  let counting = false;
  for (const y of ys) {
    if (y < mean) {
      if (!counting) {
        above += 1;
        counting = true;
      }
    } else {
      counting = false;
    }
  }
  return above;
}

/* ── The stage ─────────────────────────────────────────────────────────────── */

describe("the stage", () => {
  it("keeps the plate and names what it is showing", async () => {
    const view = await open();
    expect(view.container.querySelector("[data-ecg-stage]")).toBeTruthy();
    expect(flat(view.container.textContent ?? "")).toContain(STAGE_CAPTION);
    expect(flat(view.container.textContent ?? "")).toContain(STAGE_READOUT);
    expect(flat(view.container.textContent ?? "")).toContain(STAGE_RESTORE);
    expect(flat(view.container.textContent ?? "")).toContain(flat(STAGE_REMOUNT_NOTE));
  });

  it("prints the schema's own labels, none of them carrying a citation", async () => {
    const view = await open();
    for (const field of ECG_FIELDS) {
      expect(has(view, field.id)).toBe(true);
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const option of STATE_OPTIONS) {
      expect(hasCitation(option.label)).toBe(false);
    }
    expect(flat(view.container.textContent ?? "")).not.toMatch(/:\d{2,}/);
  });

  it("measures the readout off the canvas node rather than reciting the state", async () => {
    const view = await open();
    const canvas = stageCanvas(view);
    expect(readoutOf(view, "role")).toBe("img");
    expect(readoutOf(view, "announced as")).toBe(canvas.getAttribute("aria-label"));
    expect(readoutOf(view, "css box")).toBe(
      `${canvas.style.width} × ${canvas.style.height}`,
    );
    expect(readoutOf(view, "backing store")).toBe(
      `${canvas.width} × ${canvas.height}`,
    );
    expect(readoutOf(view, "classes")).toBe(canvas.className);
    expect(READOUT_ROWS).toHaveLength(5);
  });

  it("moves the picture when the state moves, and names the new state in the caption", async () => {
    const view = await open();
    const canvas = stageCanvas(view);
    const rec = contextOf(canvas);
    const before = strokesOf(rec).slice(-1)[0]?.strokeStyle;
    choose(view, "state", "unhealthy");
    await settle(2);
    advance(2);
    expect(strokesOf(rec).slice(-1)[0]?.strokeStyle).toBe(ECG_STATE_COLORS.unhealthy);
    expect(before).toBe(ECG_STATE_COLORS.healthy);
    expect(flat(view.container.textContent ?? "")).toContain(`${STAGE_CAPTION} · unhealthy`);
  });

  it("paints the grid only once the switch is on", async () => {
    const view = await open();
    const rec = contextOf(stageCanvas(view));
    choose(view, "state", "warning");
    expect(strokesOf(rec).length).toBeLessThan(3);
    flip(view, "showGrid");
    await settle(2);
    advance(2);
    expect(strokesOf(rec).length).toBeGreaterThanOrEqual(3);
  });

  it("hands the typed trace colour to the canvas instead of the state colour", async () => {
    const view = await open();
    type(view, "lineColor", "#123456");
    await settle(2);
    advance(2);
    const rec = contextOf(stageCanvas(view));
    expect(strokesOf(rec).slice(-1)[0]?.strokeStyle).toBe("#123456");
  });

  it("falls back to the state colour when the box is emptied again", async () => {
    const view = await open();
    type(view, "lineColor", "#123456");
    await settle(2);
    type(view, "lineColor", "");
    await settle(2);
    advance(2);
    const rec = contextOf(stageCanvas(view));
    expect(strokesOf(rec).slice(-1)[0]?.strokeStyle).toBe(ECG_STATE_COLORS.healthy);
  });

  it("stretches the canvas when the width switch is on and hides the width control with it", async () => {
    const view = await open();
    expect(has(view, "width")).toBe(true);
    flip(view, "useFullWidth");
    await settle(2);
    expect(has(view, "width")).toBe(false);
    const canvas = stageCanvas(view);
    expect(canvas.style.width).toBe("100%");
    expect(canvas.className).toContain("w-full");
  });

  it("lets the reader ask for a rate the component will refuse", async () => {
    const view = await open();
    slide(view, "bpm", 300);
    await settle(2);
    advance(2);
    const fast = contextOf(stageCanvas(view)).traceY();
    slide(view, "bpm", MAX_BPM);
    await settle(2);
    advance(2);
    const capped = contextOf(stageCanvas(view)).traceY();
    expect(fast.length).toBe(capped.length);
  });

  it("gives the trace a new canvas when the reader asks to run it again", async () => {
    const view = await open();
    const before = stageCanvas(view);
    const button = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === STAGE_RESTORE,
    );
    if (!button) throw new Error("no remount button");
    fireEvent.click(button);
    await settle(2);
    const after = stageCanvas(view);
    expect(after).not.toBe(before);
    expect(after.getAttribute("aria-label")).toBe(before.getAttribute("aria-label"));
  });

  it("declares no lever fields, because every field on this page is a prop", () => {
    expect(ECG_LEVER_IDS).toEqual([]);
    expect(ECG_EMITTED_IDS).toEqual([]);
    expect(ECG_FIELD_IDS).toEqual(ECG_FIELDS.map((field) => field.id));
    expect(ECG_CONFIG.fields).toHaveLength(9);
  });
});

/* ── The page itself ───────────────────────────────────────────────────────── */

describe("the page around the playground", () => {
  it("renders, with the playground between the header and the examples", () => {
    setBox(600, 160);
    const { container } = render(<EcgMonitorPage />);
    expect(container.querySelector("canvas")).toBeTruthy();
    expect(container.querySelector("[data-ecg-stage]")).toBeTruthy();
    const headings = [...container.querySelectorAll("h2")].map(
      (node) => (node.textContent ?? "").trim(),
    );
    expect(headings).toContain("Examples");
    expect(headings).toContain("How a frame gets painted");
    // `PropsTable` supplies the API heading itself, naming the interface.
    expect(headings).toContain("API — EcgMonitorProps");
  });

  it("prints one API row per documented prop, in the table's own order", () => {
    const { container } = render(<EcgMonitorPage />);
    const cells = [...container.querySelectorAll("code, td, th")].map((node) =>
      (node.textContent ?? "").trim(),
    );
    for (const row of ECG_PROPS) expect(cells).toContain(row.name);
    const rowOf = (name: string): Element | undefined =>
      [...container.querySelectorAll("tbody tr")].find(
        (tr) => tr.querySelector("code")?.textContent?.trim() === name,
      );
    const defaultOf = (name: string): string => {
      const tr = rowOf(name);
      if (!tr) throw new Error(`no API row for "${name}"`);
      return (tr.querySelectorAll("td")[2]?.textContent ?? "").trim();
    };
    // A documented default is the component's own value; the prop it never
    // defaults shows the placeholder rather than a made-up one.
    expect(defaultOf("bpm")).toBe("60");
    expect(defaultOf("width")).toBe("600");
    expect(defaultOf("lineGlowIntensity")).toBe("0.6");
    expect(defaultOf("showGrid")).toBe("false");
    expect(defaultOf("lineColor")).toBe("—");
  });

  it("prints a keyboard row for each binding the table is given", () => {
    const { container } = render(<EcgMonitorPage />);
    for (const binding of KEYBOARD_BINDINGS) {
      for (const key of binding.keys) {
        expect(
          [...container.querySelectorAll("kbd")].some(
            (node) => (node.textContent ?? "").trim() === key,
          ),
          key,
        ).toBe(true);
      }
    }
  });

  it("shows the three examples, each with its own title", () => {
    const { container } = render(<EcgMonitorPage />);
    const text = flat(container.textContent ?? "");
    expect(text).toContain("Full width with grid");
    expect(text).toContain("Custom line");
    expect(text.match(/The three health states side by side/g)).toHaveLength(1);
  });
});

/* ── The kit's own constants, so the mirrors cannot drift ──────────────────── */

describe("the mirrors against the component", () => {
  it("copies the geometry the component declares", () => {
    expect(MONITOR_SOURCE).toContain(`const SAMPLE_RATE = ${SAMPLE_RATE};`);
    expect(MONITOR_SOURCE).toContain(`const PX_PER_SECOND = ${PX_PER_SECOND};`);
    expect(MONITOR_SOURCE).toContain(`const MIN_BPM = ${MIN_BPM};`);
    expect(MONITOR_SOURCE).toContain(`const MAX_BPM = ${MAX_BPM};`);
    expect(MONITOR_SOURCE).toContain(`heightCss * ${MID_Y_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`heightCss * ${AMPLITUDE_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`PX_PER_SECOND / ${GRID_MINOR_DIVISOR}`);
    expect(MONITOR_SOURCE).toContain(`0.28 * glow`);
    expect(MONITOR_SOURCE).toContain(`glow * ${SHADOW_GLOW_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`globalAlpha = ${GRID_MINOR_ALPHA}`);
    expect(MONITOR_SOURCE).toContain(`globalAlpha = ${GRID_MAJOR_ALPHA}`);
  });

  it("installs no key, focus or translation surface at all", () => {
    expect(MONITOR_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|addEventListener/);
    expect(MONITOR_SOURCE).not.toMatch(/tabIndex/);
    expect(MONITOR_SOURCE).not.toMatch(/\.focus\(/);
    expect(MONITOR_SOURCE).not.toMatch(/useTranslation|translate\(/);
  });
});
