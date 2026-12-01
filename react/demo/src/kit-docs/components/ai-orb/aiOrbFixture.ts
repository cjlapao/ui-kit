import type { ReactNode } from "react";
import { AI_ORB_PRESETS, AI_ORB_QUALITY } from "@cjlapao/ui-kit";
import type { AiOrbAppearance, AiOrbPreset, AiOrbQuality } from "@cjlapao/ui-kit";

/**
 * The AI Orb page's fixture: the numbers the kit keeps to itself, the two API
 * tables, and the few strings the stage and the Code view share.
 *
 * `AiOrb` is not a chart. It draws into one `<canvas>` through
 * `common/aiOrb/renderer.ts` and puts nothing in the DOM except a wrapper, a CSS
 * gradient and that canvas — so there are no `g[data-chart-series]` groups here
 * to read the picture out of. What *is* readable is the wrapper's accessibility
 * attributes, the gradient the kit paints with the resolved colours, and the
 * canvas backing store the kit sizes itself. Everything else about the picture is
 * an instruction the renderer was given, and the only honest way to test an
 * instruction is to count the calls the kit makes while obeying it. That is what
 * `RecordingContext` does: the preview test hands the kit a recording 2D context
 * and reads its behaviour back out of the calls, never out of a restatement here.
 *
 * Everything below that *mirrors* kit logic is small, named after the line it
 * mirrors, and cross-checked against the kit in `aiOrbPreview.test.tsx` — the
 * colour rule against the gradient the kit itself wrote into the DOM, the backing
 * size against `canvas.width`, the detail thresholds against the strokes the kit
 * actually issued. A mirror that drifts fails a test; that is the whole point of
 * keeping them here instead of in the assertions.
 */

// ── The kit's own numbers, read from the exported tables ─────────────────────

/** `AI_ORB_PRESETS` keys, in the kit's declaration order. */
export const AI_ORB_PRESET_IDS = Object.keys(AI_ORB_PRESETS) as AiOrbPreset[];

/** `AI_ORB_QUALITY` keys, in the kit's declaration order. */
export const AI_ORB_QUALITY_IDS = Object.keys(AI_ORB_QUALITY) as AiOrbQuality[];

export const AI_ORB_STATE_IDS = ["idle", "listening", "thinking", "speaking"] as const;

/** The sentinel a 0–1 field holds when the reader has not overridden the preset. */
export const FROM_PRESET = "preset";

/** Sentinel for a colour field the reader has not touched. */
export const UNSET_COLOR = "";

// ── The tables the API section prints ────────────────────────────────────────

export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: ReactNode;
}

/** Every member of `AiOrbProps` in `react/src/components/AiOrb/AiOrb.tsx`. */
export const AI_ORB_PROPS_TABLE: PropDoc[] = [
  {
    name: "state",
    type: '"idle" | "listening" | "thinking" | "speaking"',
    default: '"idle"',
    description:
      "What the orb looks like it is doing. Listening adds waveform rings; thinking smooths them into orbital paths that tilt left and right, with faster inner planets; speaking adds flares and particles. Idle draws the core and halo alone. Idle and thinking never sample borrowed audio.",
  },
  {
    name: "preset",
    type: '"solar" | "ion" | "ember"',
    default: '"solar"',
    description:
      "One entry of the exported AI_ORB_PRESETS map: the three colours plus glow, motionIntensity and definition. A preset is a whole look — appearance overrides sit on top of it, they do not merge with the previous preset.",
  },
  {
    name: "appearance",
    type: "AiOrbAppearance",
    description:
      "Per-property overrides over the preset. Colours must be #RGB or #RRGGBB; anything else is discarded and the preset's own colour is used. The 0–1 numbers are clamped, and a non-finite one falls back to the preset. See the table below.",
  },
  {
    name: "audioSource",
    type: "AnalyserNode | MediaStream | null",
    description:
      "A resource the application owns. The orb never calls getUserMedia and never plays audio. A MediaStream gets its own AudioContext, which the orb closes; a borrowed AnalyserNode is left connected and untouched. Sampling is silent while the orb is idle, thinking, paused, or not animating.",
  },
  {
    name: "size",
    type: "number",
    default: "240",
    description:
      "The wrapper's width in CSS pixels; height follows from aspect-ratio: 1 and maxWidth: 100% shrinks it to the container. Zero, a negative number, NaN or Infinity all render at 240 — the guard is in the render, so the prop still says what was asked.",
  },
  {
    name: "quality",
    type: '"low" | "balanced" | "high"',
    default: '"balanced"',
    description:
      "The entry of the exported AI_ORB_QUALITY table the renderer budgets itself against: 24/30/60 fps, a 1/1.5/2 cap on the device pixel ratio, and 8/16/24 particles, 6/10/14 flares, 2/3/3 rings. The cap only bites above dpr 1 — on a 1× display all three tiers give the same backing store, and only the frame rate and the detail counts differ.",
  },
  {
    name: "paused",
    type: "boolean",
    default: "false",
    description:
      "Stops the animation loop and the audio sampling. The orb still draws one frame per prop change, and that frame still shows state — the rings and flares snap on rather than easing in — but with no energy behind them and the motion clock frozen.",
  },
  {
    name: "label",
    type: "string",
    description:
      "The accessible name. With one, the wrapper is role=\"img\" and gets this aria-label; without one the whole orb is aria-hidden, so the surrounding text has to carry the status. An empty string counts as without.",
  },
  {
    name: "onAudioError",
    type: "(error: Error) => void",
    description:
      "Called at most once per source when the adapter cannot be built or the analyser throws — including the kit's own Error(\"Web Audio is unavailable in this browser.\"). A suspended context is not an error: sampling just returns silence. The visual keeps its ambient motion either way.",
  },
  {
    name: "className",
    type: "string",
    description: "Extra classes on the wrapper span.",
  },
  {
    name: "style",
    type: "CSSProperties",
    description:
      "Merged last over the wrapper's own display: inline-block, width, maxWidth: 100%, aspect-ratio: 1, position: relative and vertical-align: middle. Overriding width or aspect-ratio distorts the sphere, and a new style object re-renders the animation effect.",
  },
];

/** One preset's value for a key of the appearance it defines. */
const perPreset = (key: "coreColor" | "accentColor" | "glowColor" | "glow" | "motionIntensity"): string =>
  AI_ORB_PRESET_IDS.map((preset) => `${preset} ${AI_ORB_PRESETS[preset][key]}`).join(", ");

/**
 * Every member of `AiOrbAppearance` in `common/aiOrb/model.ts`. The preset values
 * in the prose are interpolated from `AI_ORB_PRESETS` rather than typed out, so
 * re-tinting a preset cannot leave this table describing colours that no longer
 * exist.
 */
export const AI_ORB_APPEARANCE_TABLE: PropDoc[] = [
  {
    name: "coreColor",
    type: "string",
    description: `The centre of the core gradient and the fill of the speaking particles. ${perPreset("coreColor")}.`,
  },
  {
    name: "accentColor",
    type: "string",
    description: `The listening rings, the speaking flares and the surface loops. ${perPreset("accentColor")}.`,
  },
  {
    name: "glowColor",
    type: "string",
    description: `The halo, painted at three stops with 70/30/00 alpha appended to it — so it must be a bare hex, not an rgba() or a named colour, which the validator drops. ${perPreset("glowColor")}.`,
  },
  {
    name: "glow",
    type: "number",
    description: `0–1. Scales the halo's alpha together with the current audio energy. ${perPreset("glow")}. The CSS gradient behind the canvas ignores it — that core is painted at full strength whatever this says.`,
  },
  {
    name: "motionIntensity",
    type: "number",
    description: `0–1. How far the clock advances per frame and the amplitude of every wave, flare and particle orbit. ${perPreset("motionIntensity")}. At 0 the orb is still: the clock stops and the detail amplitudes collapse, but the halo and the core keep drawing.`,
  },
  {
    name: "definition",
    type: "number",
    default: "1 in every preset",
    description:
      "Scales the compact factor, which is how much smaller than 240 CSS pixels the orb is actually being drawn at. It buys thicker strokes, a bigger core, brighter flares and fewer, heavier details. At 0 every stroke keeps its 1.4-unit hairline floor and scales with the canvas, so a 48-pixel orb draws rings a fifth of a device pixel wide.",
  },
];

/**
 * `resolveAppearance`'s colour rule: only #RGB and #RRGGBB survive, and a
 * shorthand is widened. Mirrored so the page can print the hex the kit will
 * really use; the preview test checks this against the gradient the kit wrote
 * into the DOM itself.
 */
const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

export const hexOf = (value: string, fallback: string): string => {
  if (!HEX.test(value)) return fallback;
  if (value.length !== 4) return value;
  return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
};

/** `unit()` from the model: finite only, clamped to 0–1. */
export const unitOf = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;

// ── What the stage and the Code view agree on ────────────────────────────────

type Reader = (id: string) => string;

const read = (state: Record<string, unknown>): Reader => (id) => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

/** `Number` of a choice value, or undefined when it is the preset sentinel. */
const numberOr = (raw: string): number | undefined => {
  if (raw === FROM_PRESET || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
};

/**
 * The overrides the reader has made, as the object the kit will be handed. The
 * stage passes this and the Code view prints it, so an untouched field is absent
 * from both — which is what lets the preset supply it rather than the playground
 * restating it.
 */
export const appearanceOf = (state: Record<string, unknown>): AiOrbAppearance => {
  const at = read(state);
  const appearance: AiOrbAppearance = {};
  const core = at("coreColor");
  const accent = at("accentColor");
  const glowColor = at("glowColor");
  if (core !== UNSET_COLOR) appearance.coreColor = core;
  if (accent !== UNSET_COLOR) appearance.accentColor = accent;
  if (glowColor !== UNSET_COLOR) appearance.glowColor = glowColor;
  const glow = numberOr(at("glow"));
  if (glow !== undefined) appearance.glow = glow;
  const motion = numberOr(at("motionIntensity"));
  if (motion !== undefined) appearance.motionIntensity = motion;
  const definition = numberOr(at("definition"));
  if (definition !== undefined) appearance.definition = definition;
  return appearance;
};

export const hasAppearanceOverrides = (state: Record<string, unknown>): boolean =>
  Object.keys(appearanceOf(state)).length > 0;

/** `name: value` entries for the printed `appearance={{ … }}`. */
export const appearanceEntriesOf = (state: Record<string, unknown>): string[] => {
  const appearance = appearanceOf(state);
  const entries: string[] = [];
  for (const key of ["coreColor", "accentColor", "glowColor"] as const) {
    const value = appearance[key];
    if (value !== undefined) entries.push(`${key}: ${JSON.stringify(value)}`);
  }
  for (const key of ["glow", "motionIntensity", "definition"] as const) {
    const value = appearance[key];
    if (value !== undefined) entries.push(`${key}: ${value}`);
  }
  return entries;
};

/** The preset the reader is looking at right now. */
export const presetOf = (state: Record<string, unknown>): AiOrbPreset => {
  const raw = String(state.preset ?? "solar");
  return (AI_ORB_PRESET_IDS as string[]).includes(raw)
    ? (raw as AiOrbPreset)
    : AI_ORB_PRESET_IDS[0];
};

/**
 * The colour a stage caption should use: the override if it validates, the
 * preset's own otherwise. Chrome only — the orb itself is handed the raw string
 * and lets `resolveAppearance` decide, which is the point the preview test makes
 * by comparing the two.
 */
export const captionColorOf = (state: Record<string, unknown>): string => {
  const base = AI_ORB_PRESETS[presetOf(state)];
  const raw = read(state)("accentColor");
  return raw === UNSET_COLOR ? base.accentColor : hexOf(raw, base.accentColor);
};

/** The three colours the kit will actually paint with, for the test's cross-check. */
export const resolvedColorsOf = (state: Record<string, unknown>) => {
  const base = AI_ORB_PRESETS[presetOf(state)];
  const appearance = appearanceOf(state);
  return {
    coreColor: hexOf(appearance.coreColor ?? base.coreColor, base.coreColor),
    accentColor: hexOf(appearance.accentColor ?? base.accentColor, base.accentColor),
    glowColor: hexOf(appearance.glowColor ?? base.glowColor, base.glowColor),
    glow: unitOf(appearance.glow, base.glow),
    motionIntensity: unitOf(appearance.motionIntensity, base.motionIntensity),
    definition: unitOf(appearance.definition, base.definition),
  };
};

/** The wrapper's width, after the render's own guard. */
export const safeSizeOf = (state: Record<string, unknown>): number => {
  const size = Number(state.size ?? 240);
  return Number.isFinite(size) && size > 0 ? size : 240;
};

// ── Mirrors of the renderer's arithmetic, checked against its calls ──────────

/** The renderer draws into a 480-unit square and scales it to the CSS size. */
export const DRAW_UNITS = 480;

/** `compact` reaches 1 at this CSS size and 0 at this one — `renderer.ts:27`. */
export const COMPACT_FULL_PX = 240;
export const COMPACT_SPAN_PX = 176;

/** The renderer's `compact > 0.5` test: below this CSS size the detail steps down. */
export const COMPACT_THRESHOLD_PX = COMPACT_FULL_PX - COMPACT_SPAN_PX * 0.5;

/** `backingSize()` from the model, capped at 1024 a side. */
export const backingOf = (cssSize: number, dpr: number, quality: AiOrbQuality): number =>
  Math.max(1, Math.min(1024, Math.round(cssSize * Math.min(dpr || 1, AI_ORB_QUALITY[quality].dpr))));

/** `updateDefinition()`'s factor. */
export const compactOf = (cssSize: number, definition: number): number =>
  Math.max(0, Math.min(1, (COMPACT_FULL_PX - cssSize) / COMPACT_SPAN_PX)) * definition;

/** `renderer.ts:89` — a compact orb draws at most two rings however quality says. */
export const ringsFor = (quality: AiOrbQuality, compact: number): number =>
  compact > 0.5 ? Math.min(2, AI_ORB_QUALITY[quality].rings) : AI_ORB_QUALITY[quality].rings;

/** `renderer.ts:128` — and only four surface loops. */
export const surfaceLoopsFor = (compact: number): number => (compact > 0.5 ? 4 : 10);

/** `renderer.ts:106` and `:115` — the flare and particle floors. */
export const flaresFor = (quality: AiOrbQuality, compact: number): number =>
  Math.max(6, Math.round(AI_ORB_QUALITY[quality].flares * (1 - compact * 0.45)));

export const particlesFor = (quality: AiOrbQuality, compact: number): number =>
  Math.max(4, Math.round(AI_ORB_QUALITY[quality].particles * (1 - compact * 0.5)));

/** The `Math.max(1.4, …)` floor every stroke in the renderer carries. */
export const STROKE_FLOOR = 1.4;

/** `AI_ORB_QUALITY[q].fps` → the interval the loop throttles itself to. */
export const frameIntervalOf = (quality: AiOrbQuality): number => 1000 / AI_ORB_QUALITY[quality].fps;

// ── The stage's own words ────────────────────────────────────────────────────

/** The caption above the orb. Demo chrome, not kit output — the orb draws no text. */
export const STAGE_CAPTION = "A presence inside the machine";

/** What the caption under the orb says while the loop is stopped. */
export const STAGE_PAUSED = "Paused";

/** The readout naming whose resource is currently borrowed. */
export const SOURCE_PREFIX = "Active source:";
export const MODE_AMBIENT = "Ambient only";
export const MODE_SIMULATED = "Simulated audio · inaudible";
export const MODE_MICROPHONE = "Live microphone";

/** The kit's own sentence, from `common/aiOrb/audio.ts` — English, uncatalogued. */
export const KIT_NO_WEB_AUDIO = "Web Audio is unavailable in this browser.";

// ── The hoisted resource the Code view prints for a simulated voice ──────────

/** Identifier the snippet gives the borrowed analyser. */
export const VOICE_ANALYSER_NAME = "voiceAnalyser";

/**
 * Verbatim TypeScript, and deliberately the same graph `useDemoAudio` builds in
 * this very folder — oscillator into a gain into an analyser, a slow modulator on
 * the envelope, a muted sink so the demo is inaudible while it processes. The
 * snippet test compares these literals against the hook's source, so the printed
 * resource and the resource on screen cannot drift apart.
 */
export const VOICE_ANALYSER_SOURCE = `(function () {
  const context = new AudioContext();
  const voiceAnalyser = context.createAnalyser();
  voiceAnalyser.fftSize = 256;
  const voice = context.createOscillator();
  voice.frequency.value = 170;
  const envelope = context.createGain();
  envelope.gain.value = 0.13;
  const modulation = context.createOscillator();
  modulation.frequency.value = 2.7;
  const depth = context.createGain();
  depth.gain.value = 0.12;
  modulation.connect(depth).connect(envelope.gain);
  voice.connect(envelope).connect(voiceAnalyser);
  const mute = context.createGain();
  mute.gain.value = 0;
  voiceAnalyser.connect(mute).connect(context.destination);
  voice.start();
  modulation.start();
  return voiceAnalyser;
})()`;

/** The comment above it. The reader must know the orb did not ask for this. */
export const VOICE_ANALYSER_NOTE =
  "the application built this graph; the orb only reads the analyser it was handed";

/** How the microphone path prints: the stream comes in from the caller. */
export const MICROPHONE_PROP_TYPE = "{ stream }: { stream: MediaStream }";

// ── The recording 2D context the preview test hands the kit ──────────────────

/** One call the kit made to the canvas, with the arguments it passed. */
export interface CanvasCall {
  method: string;
  args: unknown[];
  /** The context's stroke/fill settings at the moment of the call. */
  lineWidth: number;
  globalAlpha: number;
  strokeStyle: string;
  fillStyle: unknown;
}

/**
 * A 2D context that remembers. jsdom gives every canvas a null context, which
 * makes `createOrbRenderer` bail before it paints anything — so the preview test
 * substitutes this and reads the picture back out of the calls the kit made.
 * Only the handful of properties the renderer sets are tracked; everything else
 * is a no-op, exactly as the chart pages stub their contexts.
 */
export class RecordingContext {
  readonly calls: CanvasCall[] = [];
  lineWidth = 1;
  globalAlpha = 1;
  strokeStyle = "";
  fillStyle: unknown = "";

  /** One instruction the kit gave the canvas, with the styles in force at the time. */
  record(method: string, args: unknown[]): void {
    this.calls.push({
      method,
      args,
      lineWidth: this.lineWidth,
      globalAlpha: this.globalAlpha,
      strokeStyle: String(this.strokeStyle),
      fillStyle: this.fillStyle,
    });
  }

  /**
   * The object to hand to `getContext("2d")`. Every method the kit calls is
   * recorded with the styles in force; the one method whose return value the kit
   * actually uses — `createRadialGradient`, for the core and halo textures — owes
   * it a gradient it can hand colour stops to, and everything else is a no-op.
   */
  asContext(): CanvasRenderingContext2D {
    const recorder = this;
    return new Proxy(this, {
      get(target, prop: string) {
        if (prop === "createRadialGradient") {
          // The one method whose return value the kit uses: the core and halo
          // textures are built from colour stops, and those stops are the kit's
          // own resolved colour strings — the only place they survive as written.
          return () => ({
            addColorStop: (offset: unknown, color: unknown) =>
              recorder.record("addColorStop", [offset, color]),
          });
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

  /** `draw()` calls `setTransform` once, so its length is the number of frames. */
  frames(): number {
    return this.calls.filter((call) => call.method === "setTransform").length;
  }

  countOf(method: string): number {
    return this.calls.filter((call) => call.method === method).length;
  }

  /** Every `stroke` since the last frame boundary, in the order they were issued. */
  strokesSince(index: number): CanvasCall[] {
    return this.calls.slice(index).filter((call) => call.method === "stroke");
  }

  /** The `drawImage(core, x, y, w, h)` of the last frame — the core's square. */
  lastCoreSquare(): { x: number; y: number; size: number } | undefined {
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const call = this.calls[i];
      if (call.method !== "drawImage" || call.args.length !== 5) continue;
      const [, x, y, width] = call.args as number[];
      return { x, y, size: width };
    }
    return undefined;
  }
}
