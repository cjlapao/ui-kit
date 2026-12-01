/**
 * Guards for the AI Orb stage.
 *
 * `AiOrb` puts almost nothing in the DOM: a wrapper, a CSS gradient and a canvas
 * the kit paints into. So the claims here come from three places. The wrapper's
 * attributes are read directly — they are the whole accessibility story, and the
 * only part of the orb a screen reader receives. The colours are read out of the
 * gradient string the kit itself wrote, which is the only way to check what
 * `resolveAppearance` decided rather than what this file assumes. And the picture
 * is read out of the instructions the kit gave a recording 2D context: how many
 * rings it closed, how many flares it rotated, how large a square it drew the core
 * into, how thick it asked the strokes to be.
 *
 * jsdom supplies none of the animation's prerequisites, which turns out to be
 * useful: with no `IntersectionObserver` the kit would never animate at all, so the
 * test installs the observers, the media query and the frame queue it then drives
 * itself. Every timestamp handed to `run` is one the test chose, and what comes
 * back is the kit's own behaviour — the frame-rate ladder, the four reasons the
 * loop declines, the quarter-second ease that only exists while a clock advances.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { AI_ORB_PRESETS, AI_ORB_QUALITY } from "@cjlapao/ui-kit";
import { AiOrbPlayground } from "./AiOrbPlayground";
import {
  AI_ORB_AUDIO_ANALYSER,
  AI_ORB_AUDIO_NONE,
  AI_ORB_AUDIO_OPTIONS,
  AI_ORB_AUDIO_STREAM,
  AI_ORB_CONFIG,
  AI_ORB_FIELDS,
  AI_ORB_FIELD_IDS,
  AI_ORB_LEVER_IDS,
  INDEPENDENT_PLACEHOLDER,
  audioSourceOf,
} from "./aiOrbPlayground";
import {
  COMPACT_THRESHOLD_PX,
  DRAW_UNITS,
  KIT_NO_WEB_AUDIO,
  MODE_AMBIENT,
  MODE_MICROPHONE,
  MODE_SIMULATED,
  RecordingContext,
  SOURCE_PREFIX,
  STAGE_CAPTION,
  STAGE_PAUSED,
  STROKE_FLOOR,
  UNSET_COLOR,
  VOICE_ANALYSER_NOTE,
  backingOf,
  captionColorOf,
  compactOf,
  frameIntervalOf,
  flaresFor,
  particlesFor,
  resolvedColorsOf,
  ringsFor,
  safeSizeOf,
  surfaceLoopsFor,
  type CanvasCall,
} from "./aiOrbFixture";

/** The kit's own source, read the way the other page tests read theirs. */
const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const AUDIO_SOURCE = kitSource("../../../../../../common/aiOrb/audio.ts");

afterEach(cleanup);

afterEach(() => {
  /*
   * A test that failed mid-flight would otherwise hand the next one a reduced
   * motion preference or a hidden document, and every orb after it would refuse
   * to animate — which reads as "the kit never draws" rather than as what it is.
   * The frame queue is emptied too, so a loop left over from a previous render
   * cannot be flushed into a later test.
   */
  reducedMotion = false;
  setHidden(false);
  setDevicePixelRatio(1);
  queue.length = 0;
});

// ── The animation's missing prerequisites ────────────────────────────────────

const contexts = new WeakMap<HTMLCanvasElement, RecordingContext>();

/** Every canvas the kit asked a context for, in creation order. */
const surfaces: { canvas: HTMLCanvasElement; rec: RecordingContext }[] = [];

const contextOf = (canvas: HTMLCanvasElement): RecordingContext => {
  const known = contexts.get(canvas);
  if (known) return known;
  const created = new RecordingContext();
  contexts.set(canvas, created);
  surfaces.push({ canvas, rec: created });
  return created;
};

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return contextOf(this).asContext();
  });

  (globalThis as Record<string, unknown>).IntersectionObserver = FakeIntersectionObserver;
  (globalThis as Record<string, unknown>).ResizeObserver = FakeResizeObserver;
  globalThis.requestAnimationFrame = (callback: FrameRequestCallback) => {
    queue.push({ id: frameId++, cb: callback });
    return frameId;
  };
  globalThis.cancelAnimationFrame = (id: number) => {
    const at = queue.findIndex((frame) => frame.id === id);
    if (at >= 0) queue.splice(at, 1);
  };
  mediaHandlers.length = 0;
  window.matchMedia = ((query: string) => {
    const list = {
      media: query,
      /*
       * A real MediaQueryList reports the page's current preference, not the one
       * it had when someone asked. The kit reads `matches` when the change event
       * arrives rather than trusting the event, so a snapshot would freeze the
       * answer at "no preference" and the test would never see the orb stop.
       */
      get matches(): boolean {
        return reducedMotion;
      },
      onchange: null,
      addEventListener: (_: string, handler: (event: { matches: boolean }) => void) => {
        mediaHandlers.push(() => handler({ matches: reducedMotion }));
      },
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
    return list;
  }) as unknown as typeof window.matchMedia;

  const error = console.error;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes("render method")) return;
    error(...args);
  });
});

/**
 * Both fakes keep the elements they were told to watch. The playground mounts
 * several kit components that observe too, so "the most recently created
 * observer" is not the orb's — a layout change has to be delivered to the
 * observer that was handed this canvas, or the test measures a repaint that never
 * happened.
 */
class FakeIntersectionObserver {
  static all: FakeIntersectionObserver[] = [];
  readonly observed: Element[] = [];
  private readonly callback: (entries: { isIntersecting: boolean }[]) => void;
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    this.callback = callback;
    FakeIntersectionObserver.all.push(this);
  }
  observe(element: Element): void {
    this.observed.push(element);
  }
  unobserve(): void {}
  disconnect(): void {}
  /** The kit reads `entries[0]`, so that is the shape it gets. */
  setVisible(isIntersecting: boolean): void {
    this.callback([{ isIntersecting }]);
  }
}

class FakeResizeObserver {
  static all: FakeResizeObserver[] = [];
  readonly observed: Element[] = [];
  private readonly callback: () => void;
  constructor(callback: () => void) {
    this.callback = callback;
    FakeResizeObserver.all.push(this);
  }
  observe(element: Element): void {
    this.observed.push(element);
  }
  unobserve(): void {}
  disconnect(): void {}
  /** A layout change: the kit re-measures the canvas and repaints. */
  resize(): void {
    this.callback();
  }
}

/** The observers watching this very canvas — which is to say, the orb's own. */
const watching = <T extends { observed: Element[] }>(
  all: T[],
  element: Element,
): T[] => all.filter((observer) => observer.observed.includes(element));

let reducedMotion = false;
const mediaHandlers: (() => void)[] = [];
const queue: { id: number; cb: (time: number) => void }[] = [];
let frameId = 1;

/** Hand the kit these timestamps, one frame each, in order. */
const run = async (timestamps: number[]): Promise<void> => {
  await act(async () => {
    for (const time of timestamps) {
      const batch = queue.splice(0, queue.length);
      for (const frame of batch) frame.cb(time);
    }
  });
};

const settle = async (rounds = 3): Promise<void> => {
  for (let round = 0; round < rounds; round++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 30));
    });
  }
};

/** Ten milliseconds apart, two hundred milliseconds long. */
const LADDER = Array.from({ length: 21 }, (_, index) => index * 10);

// ── Fakes for the resource the application lends ─────────────────────────────

class FakeAnalyser {
  fftSize = 256;
  level = 128;
  samples = 0;
  throws = false;
  context = { state: "running" as string };
  getByteTimeDomainData(buffer: Uint8Array): void {
    this.samples++;
    if (this.throws) throw new Error("the analyser threw");
    buffer.fill(this.level);
  }
  connect(target: unknown): unknown {
    return target;
  }
  disconnect(): void {}
}

class FakeNode {
  gain = { value: 0 };
  frequency = { value: 0 };
  connect(target: unknown): unknown {
    return target;
  }
  disconnect(): void {}
  start(): void {}
}

class FakeAudioContext {
  static built: FakeAudioContext[] = [];
  state = "running";
  destination = new FakeNode();
  analyser: FakeAnalyser | undefined;
  constructor() {
    FakeAudioContext.built.push(this);
  }
  createAnalyser(): FakeAnalyser {
    this.analyser = new FakeAnalyser();
    return this.analyser;
  }
  createOscillator(): FakeNode {
    return new FakeNode();
  }
  createGain(): FakeNode {
    return new FakeNode();
  }
  createMediaStreamSource(): FakeNode {
    return new FakeNode();
  }
  resume(): Promise<void> {
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = "closed";
    return Promise.resolve();
  }
}

const installWebAudio = (): void => {
  FakeAudioContext.built = [];
  (globalThis as Record<string, unknown>).AudioContext = FakeAudioContext;
};

const removeWebAudio = (): void => {
  delete (globalThis as Record<string, unknown>).AudioContext;
};

const latestAnalyser = (): FakeAnalyser => {
  for (let i = FakeAudioContext.built.length - 1; i >= 0; i--) {
    const analyser = FakeAudioContext.built[i].analyser;
    if (analyser) return analyser;
  }
  throw new Error("no analyser had been built");
};

// ── The controls column ──────────────────────────────────────────────────────

type View = ReturnType<typeof render>;

const fieldOf = (id: string) => {
  const field = AI_ORB_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box && !seen.has(box)) seen.add(box);
  }
  return [...seen];
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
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
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input");
  if (!node) throw new Error(`"${id}" has no box to type into`);
  fireEvent.change(node, { target: { value } });
};

const open = async (): Promise<View> => {
  const view = render(<AiOrbPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "definition")) break;
  }
  return view;
};

/** Stop the loop so a picture can be counted without the clock moving. */
const freeze = async (view: View): Promise<void> => {
  flip(view, "paused");
  await settle();
};

// ── Reading the stage back ────────────────────────────────────────────────────

const canvasOf = (view: View): HTMLCanvasElement => {
  const node = view.container.querySelector("canvas");
  if (!node) throw new Error("the stage drew no canvas");
  return node;
};

const recorderOf = (view: View): RecordingContext => contextOf(canvasOf(view));

const wrapperOf = (view: View): HTMLElement => {
  const parent = canvasOf(view).parentElement;
  if (!parent) throw new Error("the canvas has no wrapper");
  return parent;
};

const styleOf = (node: Element | null): string => node?.getAttribute("style") ?? "";

/**
 * The colour strings the kit handed to `addColorStop` when it built a texture —
 * the only place its resolved colours survive exactly as written. jsdom rewrites
 * every hex in a style attribute to `rgb(…)`, so the DOM cannot answer "what did
 * the kit decide", only "what did it put where".
 */
const textureStops = (side: "core" | "halo"): string[] => {
  const width = side === "core" ? 256 : 480;
  for (let index = surfaces.length - 1; index >= 0; index--) {
    const surface = surfaces[index];
    if (surface.canvas.width !== width) continue;
    // Each rebuild starts by clearing the texture, so this is the latest one.
    let start = 0;
    surface.rec.calls.forEach((call, at) => {
      if (call.method === "clearRect") start = at;
    });
    return surface.rec.calls
      .slice(start)
      .filter((call) => call.method === "addColorStop")
      .map((call) => String(call.args[1]));
  }
  throw new Error(`the kit never built the ${side} texture`);
};

/** jsdom's own normalisation of a colour, asked of jsdom rather than computed here. */
const cssColor = (color: string): string => {
  const probe = document.createElement("div");
  probe.style.color = color;
  return probe.style.color === "" ? color : probe.style.color;
};

/** The CSS core span — the wrapper's first child, painted before the canvas. */
const coreSpanOf = (view: View): HTMLElement => {
  const span = Array.from(wrapperOf(view).querySelectorAll("span")).find((node) =>
    (node.getAttribute("style") ?? "").includes("radial-gradient"),
  );
  if (!span) throw new Error("the wrapper carries no CSS core");
  return span;
};

/** The stage's own line naming the orb's state, tinted with the orb's accent. */
const captionOf = (view: View): HTMLElement => {
  const node = Array.from(view.container.querySelectorAll("div")).find((each) =>
    (each.getAttribute("style") ?? "").includes("color:"),
  );
  if (!node) throw new Error("the stage printed no state caption");
  return node;
};

/** Make the kit believe the canvas is being displayed `width` CSS pixels wide. */
const measureAs = (view: View, width: number): void => {
  Object.defineProperty(canvasOf(view), "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      width,
      height: width,
      top: 0,
      left: 0,
      right: width,
      bottom: width,
      x: 0,
      y: 0,
    }),
  });
};

/** Re-measure and repaint, which is what a layout change does in a real browser. */
const relayout = async (view: View): Promise<void> => {
  const canvas = canvasOf(view);
  const observers = watching(FakeResizeObserver.all, canvas);
  if (observers.length === 0) throw new Error("the orb's canvas is not being observed");
  await act(async () => {
    observers.forEach((observer) => observer.resize());
  });
  await settle(1);
};

/** Scroll the orb out of, or back into, the viewport. */
const setInView = async (view: View, isIntersecting: boolean): Promise<void> => {
  const observers = watching(FakeIntersectionObserver.all, canvasOf(view));
  if (observers.length === 0) throw new Error("the orb's canvas is not being observed");
  await act(async () => {
    observers.forEach((observer) => observer.setVisible(isIntersecting));
  });
  await settle(1);
};

/** Everything the kit asked for since the last `setTransform`, in order. */
const lastFrame = (rec: RecordingContext): CanvasCall[] => {
  let start = 0;
  rec.calls.forEach((call, index) => {
    if (call.method === "setTransform") start = index;
  });
  return rec.calls.slice(start);
};

const countIn = (frame: CanvasCall[], method: string): number =>
  frame.filter((call) => call.method === method).length;

const strokesIn = (frame: CanvasCall[]): number[] =>
  frame.filter((call) => call.method === "stroke").map((call) => call.lineWidth);

/** The renderer draws the halo first and the core last, both with `drawImage`. */
const haloAlphaOf = (frame: CanvasCall[]): number => {
  const halo = frame.find((call) => call.method === "drawImage");
  if (!halo) throw new Error("the kit never drew the halo");
  return halo.globalAlpha;
};

const coreSquareOf = (rec: RecordingContext): number => {
  const square = rec.lastCoreSquare();
  if (!square) throw new Error("the kit never drew the core");
  return square.size;
};

const setDevicePixelRatio = (value: number): void => {
  Object.defineProperty(window, "devicePixelRatio", { configurable: true, value });
};

const setHidden = (value: boolean): void => {
  Object.defineProperty(document, "hidden", { configurable: true, value });
};

const setReducedMotion = async (value: boolean): Promise<void> => {
  reducedMotion = value;
  await act(async () => {
    mediaHandlers.slice().forEach((handler) => handler());
  });
  await settle(1);
};

// ── The stage the page has always had ────────────────────────────────────────

describe("the stage's frame", () => {
  it("keeps the dark plate and the caption above the orb", async () => {
    const view = await open();
    const plate = view.container.querySelector('[class*="radial-gradient"]');
    expect(plate).not.toBeNull();
    expect(plate?.textContent ?? "").toContain(STAGE_CAPTION);
  });

  it("still shows the CSS core when the canvas never gets a 2D context", async () => {
    // A headless browser or an exhausted context limit costs the animation, not the
    // sphere: `createOrbRenderer` returns null and the component never paints.
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
    try {
      const view = await open();
      expect(styleOf(coreSpanOf(view))).toContain(cssColor(AI_ORB_PRESETS.solar.coreColor));
      expect(recorderOf(view).calls).toEqual([]);
    } finally {
      // Restore the recording stub itself, not jsdom's stub: this is the same spy the
      // suite installed, and restoring "the original" would take it from every later test.
      spy.mockImplementation(function (this: HTMLCanvasElement) {
        return contextOf(this).asContext();
      });
    }
  });

  it("names the state under the orb, in the orb's own accent", async () => {
    const view = await open();
    expect(captionOf(view).textContent).toBe("idle");
    expect(styleOf(captionOf(view))).toContain(
      cssColor(AI_ORB_PRESETS.solar.accentColor),
    );
  });

  it("says Paused rather than the state once the loop is stopped", async () => {
    const view = await open();
    await freeze(view);
    expect(captionOf(view).textContent).toBe(STAGE_PAUSED);
  });

  it("names whose resource it is borrowing, and updates the name", async () => {
    const view = await open();
    expect(view.container.textContent ?? "").toContain(`${SOURCE_PREFIX} ${MODE_AMBIENT}`);
    installWebAudio();
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    expect(view.container.textContent ?? "").toContain(`${SOURCE_PREFIX} ${MODE_SIMULATED}`);
    removeWebAudio();
  });

  it("keeps every control of the schema on screen once the groups are open", async () => {
    const view = await open();
    for (const id of AI_ORB_FIELD_IDS) {
      expect(has(view, id)).toBe(true);
    }
  });

  it("shows each lever as a choice over the preset's own value", async () => {
    const view = await open();
    for (const id of ["glow", "motionIntensity", "definition"] as const) {
      const options = Array.from(fieldBox(view, id).querySelectorAll("option")).map(
        (node) => node.getAttribute("value"),
      );
      expect(options).toEqual(["preset", "0", "0.25", "0.5", "0.75", "1"]);
    }
  });

  it("leaves the uncontrolled box alone while the animation runs", async () => {
    const view = await open();
    const box = fieldBox(view, "independent").querySelector("input");
    expect(box).not.toBeNull();
    fireEvent.change(box as HTMLInputElement, { target: { value: "still here" } });
    await run(LADDER);
    expect((box as HTMLInputElement).value).toBe("still here");
    expect(fieldOf("independent").kind).toBe("custom");
    expect(box?.getAttribute("placeholder")).toBe(INDEPENDENT_PLACEHOLDER);
  });

  it("borrows the same field list the Code view prints from", () => {
    expect(AI_ORB_CONFIG.fields).toBe(AI_ORB_FIELDS);
    expect(AI_ORB_FIELD_IDS).toHaveLength(AI_ORB_FIELDS.length);
    expect(AI_ORB_LEVER_IDS).toEqual(
      AI_ORB_FIELDS.filter((field) => field.prop === null).map((field) => field.id),
    );
    const appearance = Object.keys(AI_ORB_PRESETS.solar);
    for (const lever of ["glow", "motionIntensity", "definition", "coreColor", "accentColor", "glowColor"]) {
      expect(appearance).toContain(lever);
      expect(AI_ORB_LEVER_IDS).toContain(lever);
    }
    expect(AI_ORB_LEVER_IDS).toContain("audioSource");
    expect(AI_ORB_LEVER_IDS).toContain("independent");
  });

  it("prints no reader-facing citation in a label, option, placeholder or caption", () => {
    const printed: string[] = [];
    for (const field of AI_ORB_FIELDS) {
      printed.push(field.label);
      if ("placeholder" in field && field.placeholder) printed.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options ?? []) printed.push(option.label);
      }
    }
    for (const group of AI_ORB_CONFIG.groups) printed.push(group.title);
    printed.push(
      STAGE_CAPTION,
      STAGE_PAUSED,
      SOURCE_PREFIX,
      VOICE_ANALYSER_NOTE,
      INDEPENDENT_PLACEHOLDER,
      ...AI_ORB_AUDIO_OPTIONS.map((option) => option.label),
    );
    expect(printed.filter((text) => hasCitation(text))).toEqual([]);
  });
});

// ── What a screen reader gets ────────────────────────────────────────────────

describe("the orb as the accessibility tree sees it", () => {
  it("opens unlabelled, and unlabelled means not there at all", async () => {
    const view = await open();
    const wrapper = wrapperOf(view);
    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    expect(wrapper.getAttribute("role")).toBeNull();
    expect(wrapper.getAttribute("aria-label")).toBeNull();
  });

  it("becomes one named image the moment the reader supplies a name", async () => {
    const view = await open();
    typeInto(view, "label", "Assistant listening");
    await settle();
    const wrapper = wrapperOf(view);
    expect(wrapper.getAttribute("role")).toBe("img");
    expect(wrapper.getAttribute("aria-label")).toBe("Assistant listening");
    expect(wrapper.getAttribute("aria-hidden")).toBeNull();
  });

  it("clearing the name makes it decorative rather than an unnamed image", async () => {
    const view = await open();
    typeInto(view, "label", "Voice assistant");
    await settle();
    typeInto(view, "label", UNSET_COLOR);
    await settle();
    const wrapper = wrapperOf(view);
    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    expect(wrapper.getAttribute("role")).toBeNull();
  });

  it("hides the canvas and the CSS core whatever the name says", async () => {
    const view = await open();
    typeInto(view, "label", "Voice assistant");
    await settle();
    expect(canvasOf(view).getAttribute("aria-hidden")).toBe("true");
    expect(coreSpanOf(view).getAttribute("aria-hidden")).toBe("true");
  });

  it("is never a tab stop, and focusable only by script", async () => {
    const view = await open();
    expect(canvasOf(view).getAttribute("tabindex")).toBe("-1");
    expect(view.container.querySelector('canvas[tabindex="0"]')).toBeNull();
    const wrapper = wrapperOf(view);
    expect(wrapper.querySelector('button, a[href], input, select, [role="button"]')).toBeNull();
  });

  it("draws no text of its own inside the wrapper", async () => {
    const view = await open();
    expect(wrapperOf(view).textContent).toBe("");
    expect(wrapperOf(view).children).toHaveLength(2);
  });

  it("takes its box from size, with the square ratio and the shrink the page claims", async () => {
    const view = await open();
    const style = styleOf(wrapperOf(view));
    expect(style).toContain("aspect-ratio: 1");
    expect(style).toContain("max-width: 100%");
    expect(style).toContain(`width: ${safeSizeOf({ size: 240 })}px`);
    typeInto(view, "size", "160");
    await settle();
    expect(styleOf(wrapperOf(view))).toContain("width: 160px");
  });

  it("renders a nonsense size at 240 while the prop still says what was asked", async () => {
    const view = await open();
    typeInto(view, "size", "0");
    await settle();
    expect(styleOf(wrapperOf(view))).toContain("width: 240px");
    expect(safeSizeOf({ size: 0 })).toBe(240);
    expect(safeSizeOf({ size: -40 })).toBe(240);
    expect(safeSizeOf({ size: Number.NaN })).toBe(240);
    expect(safeSizeOf({ size: Number.POSITIVE_INFINITY })).toBe(240);
  });
});

// ── Colours: what the kit decided to paint with ──────────────────────────────

describe("the colours the kit resolves", () => {
  it("paints the CSS core from the preset it was given", async () => {
    const view = await open();
    choose(view, "preset", "ember");
    await settle();
    const background = styleOf(coreSpanOf(view));
    const base = AI_ORB_PRESETS.ember;
    expect(background).toContain(cssColor(base.coreColor));
    expect(background).toContain(cssColor(base.glowColor));
    expect(background).toContain(cssColor(base.accentColor));
    // And what the kit itself resolved, as it wrote it into the core texture —
    // against the mirror the API table's prose is written from, not against text.
    const resolved = resolvedColorsOf({ preset: "ember" });
    expect(textureStops("core")).toEqual([
      resolved.coreColor,
      resolved.coreColor,
      resolved.glowColor,
      resolved.accentColor,
    ]);
  });

  it("widens a shorthand override exactly as the validator widens it", async () => {
    const view = await open();
    typeInto(view, "coreColor", "#abc");
    await settle();
    expect(textureStops("core")[0]).toBe("#aabbcc");
    expect(styleOf(coreSpanOf(view))).toContain(cssColor("#aabbcc"));
  });

  it("discards a colour that is not a hex, and says nothing about it", async () => {
    const view = await open();
    typeInto(view, "coreColor", "rgba(255, 0, 0, 0.5)");
    await settle();
    const stops = textureStops("core");
    expect(stops.some((stop) => stop.includes("rgba"))).toBe(false);
    expect(stops[0]).toBe(AI_ORB_PRESETS.solar.coreColor);
    expect(styleOf(coreSpanOf(view))).toContain(cssColor(AI_ORB_PRESETS.solar.coreColor));
  });

  it("does not let a colour the kit would reject reach the caption either", async () => {
    const view = await open();
    typeInto(view, "accentColor", "#641b18");
    await settle();
    // The caption follows the field, so a caption stuck at the preset is a claim,
    // not an accident.
    expect(styleOf(captionOf(view))).toContain(cssColor("#641b18"));
    typeInto(view, "accentColor", "crimson");
    await settle();
    expect(styleOf(captionOf(view))).toContain(
      cssColor(AI_ORB_PRESETS.solar.accentColor),
    );
    expect(captionColorOf({ accentColor: "crimson", preset: "solar" })).toBe(
      AI_ORB_PRESETS.solar.accentColor,
    );
  });

  it("leaves the CSS core burning when glow goes to nothing", async () => {
    const view = await open();
    const before = styleOf(coreSpanOf(view));
    await freeze(view);
    choose(view, "glow", "0");
    await settle();
    expect(styleOf(coreSpanOf(view))).toBe(before);
    expect(haloAlphaOf(lastFrame(recorderOf(view)))).toBe(0);
  });

  it("dims the halo on the canvas in proportion to what glow says", async () => {
    const view = await open();
    await freeze(view);
    choose(view, "glow", "0.5");
    await settle();
    const dimmed = haloAlphaOf(lastFrame(recorderOf(view)));
    choose(view, "glow", "1");
    await settle();
    const full = haloAlphaOf(lastFrame(recorderOf(view)));
    expect(dimmed).toBeGreaterThan(0);
    expect(dimmed).toBeLessThan(full);
  });
});

// ── The canvas the kit sizes itself ──────────────────────────────────────────

describe("the canvas the kit sizes", () => {
  it("gives all three quality tiers the same backing store on a 1× display", async () => {
    setDevicePixelRatio(1);
    const view = await open();
    measureAs(view, 240);
    for (const quality of ["low", "balanced", "high"] as const) {
      choose(view, "quality", quality);
      await settle();
      await relayout(view);
      expect(canvasOf(view).width).toBe(240);
      expect(canvasOf(view).width).toBe(backingOf(240, 1, quality));
    }
  });

  it("splits the tiers by the device pixel ratio once the display is 2×", async () => {
    setDevicePixelRatio(2);
    const view = await open();
    measureAs(view, 240);
    const widths: Record<string, number> = {};
    for (const quality of ["low", "balanced", "high"] as const) {
      choose(view, "quality", quality);
      await settle();
      await relayout(view);
      widths[quality] = canvasOf(view).width;
      expect(widths[quality]).toBe(backingOf(240, 2, quality));
    }
    expect(widths.low).toBeLessThan(widths.balanced);
    expect(widths.balanced).toBeLessThan(widths.high);
    setDevicePixelRatio(1);
  });

  it("caps the backing store rather than the requested size", async () => {
    setDevicePixelRatio(2);
    const view = await open();
    typeInto(view, "size", "640");
    measureAs(view, 640);
    choose(view, "quality", "high");
    await settle();
    await relayout(view);
    expect(canvasOf(view).width).toBe(1024);
    setDevicePixelRatio(1);
  });

  it("sizes the canvas by measurement, not by the size prop", async () => {
    const view = await open();
    typeInto(view, "size", "96");
    await settle();
    expect(canvasOf(view).width).toBe(240);
    measureAs(view, 300);
    await relayout(view);
    expect(canvasOf(view).width).toBe(300);
    // The drawing space stays 480 units square whatever the backing store is: the
    // whole picture is one scale of it, which is why the strokes need their floors.
    const transform = lastFrame(recorderOf(view))[0];
    expect(transform.method).toBe("setTransform");
    expect(transform.args[0]).toBe(300 / DRAW_UNITS);
    expect(transform.args[3]).toBe(300 / DRAW_UNITS);
  });

  it("falls back to 240 when the box measures nothing", async () => {
    const view = await open();
    measureAs(view, 400);
    await relayout(view);
    expect(canvasOf(view).width).toBe(400);
    measureAs(view, 0);
    await relayout(view);
    expect(canvasOf(view).width).toBe(240);
  });
});

// ── The loop, and the four reasons it declines ───────────────────────────────

describe("the animation loop", () => {
  it("throttles itself to the frame rate the quality tier publishes", async () => {
    const view = await open();
    const counts: number[] = [];
    for (const quality of ["low", "balanced", "high"] as const) {
      choose(view, "quality", quality);
      await settle();
      const rec = recorderOf(view);
      const before = rec.frames();
      await run(LADDER);
      counts.push(rec.frames() - before);
    }
    const [low, balanced, high] = counts;
    /*
     * The tiers publish 24, 30 and 60 fps, and the loop accepts a frame once
     * `1000/fps` has passed since the one before — so over the 200 ms the ladder
     * spans each count should sit at the frame rate's own quotient. One frame of
     * slack, because the loop's clock carries over from the run before it and a
     * tier can therefore start part-way into its own window.
     */
    const framesFor = (quality: "low" | "balanced" | "high"): number =>
      Math.round(((LADDER.length - 1) * 10) / frameIntervalOf(quality));
    expect(Math.abs(low - framesFor("low"))).toBeLessThanOrEqual(1);
    expect(Math.abs(balanced - framesFor("balanced"))).toBeLessThanOrEqual(1);
    expect(Math.abs(high - framesFor("high"))).toBeLessThanOrEqual(1);
    expect(low).toBeLessThan(balanced);
    expect(balanced).toBeLessThan(high);
  });

  it("stops the moment Pause animation is on", async () => {
    const view = await open();
    const rec = recorderOf(view);
    await run([0, 100]);
    flip(view, "paused");
    await settle();
    // Flipping the switch repaints once — that static frame is the point of the
    // next test — and only what follows it could have been the loop.
    const before = rec.frames();
    await run([200, 300, 400]);
    expect(rec.frames() - before).toBe(0);
  });

  it("still draws a state-specific frame while stopped", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    await freeze(view);
    expect(countIn(lastFrame(recorderOf(view)), "rotate")).toBeGreaterThan(0);
  });

  it("renders thinking through the existing state control, including planets while paused", async () => {
    const view = await open();
    choose(view, "state", "thinking");
    await freeze(view);
    const frame = lastFrame(recorderOf(view));
    expect(countIn(frame, "closePath")).toBe(3);
    expect(countIn(frame, "arc")).toBe(7);
    expect(countIn(frame, "rotate")).toBe(0);
  });

  it("stops when the orb leaves the viewport and starts again when it returns", async () => {
    const view = await open();
    const rec = recorderOf(view);
    await setInView(view, false);
    const before = rec.frames();
    await run([500, 600, 700]);
    expect(rec.frames() - before).toBe(0);
    await setInView(view, true);
    const resumed = rec.frames();
    await run([800, 900]);
    expect(rec.frames()).toBeGreaterThan(resumed);
  });

  it("stops while the tab is hidden", async () => {
    const view = await open();
    const rec = recorderOf(view);
    setHidden(true);
    await relayout(view);
    const before = rec.frames();
    await run([1000, 1100, 1200]);
    setHidden(false);
    expect(rec.frames() - before).toBe(0);
  });

  it("renders a static picture for a reader who prefers reduced motion", async () => {
    const view = await open();
    const rec = recorderOf(view);
    await setReducedMotion(true);
    const before = rec.frames();
    await run([1000, 1100, 1200]);
    expect(rec.frames() - before).toBe(0);
    expect(rec.frames()).toBeGreaterThan(0);
    await setReducedMotion(false);
  });

  it("advances its clock by motion intensity, and freezes it at zero", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "motionIntensity", "0");
    await settle();
    const rec = recorderOf(view);
    await run([0, 100]);
    const still = coreSquareOf(rec);
    await run([200, 300]);
    expect(coreSquareOf(rec)).toBe(still);
  });

  it("moves the core once that clock is allowed to run", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    await settle();
    const rec = recorderOf(view);
    await run([0]);
    const first = coreSquareOf(rec);
    await run([120]);
    expect(coreSquareOf(rec)).not.toBe(first);
  });
});

// ── What each state and tier costs the renderer ──────────────────────────────

describe("states, tiers and the compact factor", () => {
  it("draws neither rings nor flares when idle", async () => {
    const view = await open();
    await freeze(view);
    const frame = lastFrame(recorderOf(view));
    expect(countIn(frame, "closePath")).toBe(0);
    expect(countIn(frame, "rotate")).toBe(0);
  });

  it("closes one path per listening ring, and no flares", async () => {
    const view = await open();
    choose(view, "state", "listening");
    await settle();
    await run([0, 100]);
    const frame = lastFrame(recorderOf(view));
    expect(countIn(frame, "closePath")).toBe(ringsFor("balanced", compactOf(240, 1)));
    expect(countIn(frame, "rotate")).toBe(0);
  });

  it("rotates one flare and fills one particle each when speaking", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    await settle();
    await run([0, 100]);
    const frame = lastFrame(recorderOf(view));
    const compact = compactOf(240, AI_ORB_PRESETS.solar.definition);
    expect(countIn(frame, "rotate")).toBe(flaresFor("balanced", compact));
    expect(countIn(frame, "fill")).toBe(particlesFor("balanced", compact));
  });

  it("lets a bigger tier draw more particles at full size", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    await settle();
    await run([0, 100]);
    const rec = recorderOf(view);
    const balanced = countIn(lastFrame(rec), "fill");
    choose(view, "quality", "high");
    await settle();
    await run([200, 300]);
    const high = countIn(lastFrame(rec), "fill");
    expect(high).toBeGreaterThan(balanced);
    expect(high).toBe(AI_ORB_QUALITY.high.particles);
    expect(balanced).toBe(AI_ORB_QUALITY.balanced.particles);
  });

  it("trades detail for weight below the halfway point of the compact range", async () => {
    const view = await open();
    choose(view, "state", "listening");
    typeInto(view, "size", "96");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const compact = compactOf(96, AI_ORB_PRESETS.solar.definition);
    expect(compact).toBeGreaterThan(0.5);
    expect(countIn(lastFrame(recorderOf(view)), "closePath")).toBe(2);
  });

  it("keeps the tier's full detail at that size when definition is off", async () => {
    const view = await open();
    choose(view, "state", "listening");
    typeInto(view, "size", "96");
    choose(view, "definition", "0");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const frame = lastFrame(recorderOf(view));
    expect(countIn(frame, "closePath")).toBe(AI_ORB_QUALITY.balanced.rings);
    expect(countIn(frame, "ellipse")).toBe(surfaceLoopsFor(0));
  });

  it("lifts the ring strokes off their floor when definition is spent", async () => {
    const view = await open();
    choose(view, "state", "listening");
    typeInto(view, "size", "96");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const widths = strokesIn(lastFrame(recorderOf(view)));
    expect(Math.max(...widths)).toBeGreaterThan(STROKE_FLOOR);
  });

  it("pins every stroke to a floor, and only to its floor, when definition is zero", async () => {
    const view = await open();
    choose(view, "state", "listening");
    typeInto(view, "size", "96");
    choose(view, "definition", "0");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const widths = strokesIn(lastFrame(recorderOf(view)));
    expect(widths).toHaveLength(AI_ORB_QUALITY.balanced.rings + surfaceLoopsFor(0));
    expect([...new Set(widths)].sort()).toEqual([1, STROKE_FLOOR]);
  });

  it("gives flares a floor of their own, one tenth below the ring's", async () => {
    const view = await open();
    choose(view, "state", "speaking");
    typeInto(view, "size", "96");
    choose(view, "definition", "0");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const widths = strokesIn(lastFrame(recorderOf(view)));
    expect(Math.min(...widths)).toBe(1);
    expect(widths.filter((width) => width === 1.3)).toHaveLength(
      flaresFor("balanced", 0),
    );
  });

  it("enlarges the core at small sizes, which is what the example card claims", async () => {
    const view = await open();
    typeInto(view, "size", "96");
    choose(view, "definition", "0");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    const rec = recorderOf(view);
    const plain = coreSquareOf(rec);
    choose(view, "definition", "1");
    await settle();
    measureAs(view, 96);
    await relayout(view);
    await run([0, 100]);
    expect(coreSquareOf(rec)).toBeGreaterThan(plain);
  });

  it("lets a hairline stroke fall under a device pixel at 48px", async () => {
    const view = await open();
    choose(view, "state", "listening");
    typeInto(view, "size", "48");
    choose(view, "definition", "0");
    await settle();
    measureAs(view, 48);
    await relayout(view);
    await run([0, 100]);
    const scale = canvasOf(view).width / 480;
    const widths = strokesIn(lastFrame(recorderOf(view)));
    // The renderer's own transform is `canvas.width / 480`, so a stroke of the
    // 1.4-unit floor costs 1.4 × that in device pixels.
    expect(canvasOf(view).width).toBe(48);
    expect(STROKE_FLOOR * scale).toBeLessThan(0.2);
    expect(widths.filter((width) => width === STROKE_FLOOR)).toHaveLength(
      ringsFor("balanced", 0),
    );
  });

  it("measures the compact step against the threshold it is supposed to sit at", () => {
    expect(COMPACT_THRESHOLD_PX).toBe(152);
    expect(compactOf(COMPACT_THRESHOLD_PX, 1)).toBeCloseTo(0.5, 10);
    expect(compactOf(240, 1)).toBe(0);
    expect(compactOf(64, 1)).toBe(1);
    expect(compactOf(64, 0)).toBe(0);
    expect(compactOf(96, 1)).toBeGreaterThan(0.5);
    expect(compactOf(160, 1)).toBeLessThan(0.5);
  });
});

// ── The resource the application lends ───────────────────────────────────────

describe("the borrowed audio", () => {
  afterEach(() => {
    removeWebAudio();
    delete (navigator as unknown as Record<string, unknown>).mediaDevices;
  });

  it("asks the analyser nothing at all while the orb is idle", async () => {
    installWebAudio();
    const view = await open();
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    await run(LADDER);
    expect(latestAnalyser().samples).toBe(0);
  });

  it("samples the analyser once the orb is speaking", async () => {
    installWebAudio();
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    const analyser = latestAnalyser();
    const before = analyser.samples;
    await run([0, 100, 200]);
    expect(analyser.samples).toBeGreaterThan(before);
  });

  it("draws a bigger core from a loud source than from silence", async () => {
    installWebAudio();
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    const analyser = latestAnalyser();
    analyser.level = 128;
    const rec = recorderOf(view);
    await run([0, 100, 200]);
    const quiet = coreSquareOf(rec);
    analyser.level = 200;
    await run([300, 400, 500]);
    expect(coreSquareOf(rec)).toBeGreaterThan(quiet);
  });

  it("does not call an analyser whose context is suspended, and calls it no error", async () => {
    installWebAudio();
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    const analyser = latestAnalyser();
    analyser.context.state = "suspended";
    const before = analyser.samples;
    await run([0, 100, 200]);
    expect(analyser.samples).toBe(before);
    expect(view.container.querySelector('[role="alert"]')).toBeNull();
  });

  it("reports a throwing analyser once, then stops asking it", async () => {
    installWebAudio();
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    const analyser = latestAnalyser();
    analyser.throws = true;
    await run([0, 100]);
    expect(view.container.querySelector('[role="alert"]')?.textContent).toBe(
      "the analyser threw",
    );
    const reported = analyser.samples;
    await run([200, 300, 400, 500]);
    expect(analyser.samples).toBe(reported);
  });

  it("says so in an alert when the browser has no Web Audio at all", async () => {
    removeWebAudio();
    const view = await open();
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    expect(view.container.querySelector('[role="alert"]')).not.toBeNull();
    expect(AUDIO_SOURCE).toContain(KIT_NO_WEB_AUDIO);
  });

  it("says so in an alert when there is no microphone to ask for", async () => {
    const view = await open();
    choose(view, "audioSource", AI_ORB_AUDIO_STREAM);
    await settle(4);
    expect(view.container.querySelector('[role="alert"]')).not.toBeNull();
    expect(view.container.textContent ?? "").toContain(`${SOURCE_PREFIX} ${MODE_AMBIENT}`);
  });

  it("closes the AudioContext it built for a stream when the source is taken back", async () => {
    installWebAudio();
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: () =>
          Promise.resolve({ getTracks: () => [] as unknown[] } as unknown as MediaStream),
      },
    });
    const view = await open();
    choose(view, "audioSource", AI_ORB_AUDIO_STREAM);
    await settle(4);
    expect(FakeAudioContext.built).toHaveLength(1);
    expect(view.container.textContent ?? "").toContain(`${SOURCE_PREFIX} ${MODE_MICROPHONE}`);
    choose(view, "audioSource", AI_ORB_AUDIO_NONE);
    await settle(4);
    expect(FakeAudioContext.built[0].state).toBe("closed");
  });

  it("hands the analyser over without ever asking for the microphone itself", async () => {
    installWebAudio();
    const requested: unknown[] = [];
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: (constraints: unknown) => {
          requested.push(constraints);
          return Promise.resolve({ getTracks: () => [] as unknown[] } as unknown as MediaStream);
        },
      },
    });
    const view = await open();
    choose(view, "state", "speaking");
    choose(view, "audioSource", AI_ORB_AUDIO_ANALYSER);
    await settle(4);
    await run([0, 100]);
    expect(requested).toHaveLength(0);
    expect(audioSourceOf({ audioSource: AI_ORB_AUDIO_ANALYSER })).toBe(AI_ORB_AUDIO_ANALYSER);
    expect(audioSourceOf({})).toBe(AI_ORB_AUDIO_NONE);
  });
});
