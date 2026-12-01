import { createElement } from "react";
import { Input, type MultiToggleOption } from "@cjlapao/ui-kit";
import {
  aiOrbPresetOptions,
  aiOrbQualityOptions,
  aiOrbStateOptions,
} from "../../shared/options";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
} from "../../shared/playground/schema";
import {
  FROM_PRESET,
  MICROPHONE_PROP_TYPE,
  UNSET_COLOR,
  VOICE_ANALYSER_NAME,
  VOICE_ANALYSER_NOTE,
  VOICE_ANALYSER_SOURCE,
  appearanceEntriesOf,
  hasAppearanceOverrides,
} from "./aiOrbFixture";

/**
 * The AI Orb playground: one field list that produces the controls column, the
 * stage's props and the source the Code view prints.
 *
 * Two things make this page unlike a chart page. First, the orb has no DOM to
 * inspect — it draws into one canvas — so the fields that matter most are the two
 * the kit reads *before* it draws anything: `label`, which decides whether the orb
 * exists to a screen reader at all, and `size`, which the renderer turns into the
 * `compact` factor that decides how much detail it can afford. Both are printed
 * from what the reader actually typed, including the values the kit then quietly
 * discards: an invalid colour reaches the snippet exactly as typed because that is
 * what the kit was handed, and what it paints instead is the page's to explain.
 *
 * Second, `appearance` is one prop with six members, so its fields are levers:
 * each holds the preset sentinel until the reader moves it, and none of them
 * reaches the Code view on its own. They are printed together, as the single
 * object the stage is really passing, by `aiOrbCode`.
 *
 * The audio lever is a borrowed resource, not a value. The playground state holds
 * only which resource the reader asked for; the stage goes and gets it, and says
 * out loud — in its own words, in an `role="alert"` paragraph — when the browser
 * will not hand it over.
 */

// ── Option lists ─────────────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
  }));

/** A 0–1 knob: the preset's own value, or one of five settings. */
const SCALE_OPTIONS: PlaygroundOption[] = [
  { label: "Preset", value: FROM_PRESET },
  { label: "Off", value: "0" },
  { label: "0.25", value: "0.25" },
  { label: "0.5", value: "0.5" },
  { label: "0.75", value: "0.75" },
  { label: "Full", value: "1" },
];

/** Which resource the demo should borrow. The orb never asks for one itself. */
export const AI_ORB_AUDIO_OPTIONS: PlaygroundOption[] = [
  { label: "None", value: "none" },
  { label: "Simulated voice", value: "analyser" },
  { label: "Microphone track", value: "stream" },
];

export const AI_ORB_AUDIO_NONE = "none";
export const AI_ORB_AUDIO_ANALYSER = "analyser";
export const AI_ORB_AUDIO_STREAM = "stream";

/** The uncontrolled box that was already in the column, kept as it was. */
export const INDEPENDENT_PLACEHOLDER =
  "Try typing while the orb animates — uncontrolled";

const scale = (id: string, label: string): PlaygroundField => ({
  id,
  label,
  group: "size",
  kind: "choice",
  prop: null,
  default: FROM_PRESET,
  options: SCALE_OPTIONS,
  valueType: "number",
});

const color = (id: string, label: string): PlaygroundField => ({
  id,
  label,
  group: "colors",
  kind: "text",
  prop: null,
  default: UNSET_COLOR,
  placeholder: "Blank keeps the preset colour",
});

// ── Groups and fields ────────────────────────────────────────────────────────

export const AI_ORB_GROUPS: PlaygroundGroup[] = [
  { id: "presence", title: "Presence", defaultOpen: true },
  { id: "size", title: "Size & motion" },
  { id: "colors", title: "Colors" },
  { id: "naming", title: "Naming" },
  { id: "audio", title: "Audio" },
  { id: "proof", title: "While it runs" },
];

export const AI_ORB_FIELDS: PlaygroundField[] = [
  {
    id: "state",
    label: "Conversation state",
    group: "presence",
    kind: "choice",
    prop: "state",
    default: "idle",
    options: choices(aiOrbStateOptions),
  },
  {
    id: "preset",
    label: "Preset",
    group: "presence",
    kind: "choice",
    prop: "preset",
    default: "solar",
    options: choices(aiOrbPresetOptions),
  },
  {
    id: "quality",
    label: "Quality",
    group: "presence",
    kind: "choice",
    prop: "quality",
    default: "balanced",
    options: choices(aiOrbQualityOptions),
  },
  {
    id: "paused",
    label: "Pause animation",
    group: "presence",
    kind: "toggle",
    prop: "paused",
    default: false,
  },
  {
    id: "size",
    label: "Size in CSS pixels",
    group: "size",
    kind: "number",
    prop: "size",
    default: 240,
    min: 48,
    max: 640,
    step: 8,
  },
  scale("glow", "Glow"),
  scale("motionIntensity", "Motion intensity"),
  scale("definition", "Compact definition"),
  color("coreColor", "Core colour"),
  color("accentColor", "Accent colour"),
  color("glowColor", "Halo colour"),
  {
    id: "label",
    label: "Accessible name",
    group: "naming",
    kind: "text",
    prop: "label",
    default: UNSET_COLOR,
    placeholder: "Blank leaves the orb decorative",
  },
  {
    id: "audioSource",
    label: "Borrowed audio",
    group: "audio",
    kind: "choice",
    prop: null,
    default: AI_ORB_AUDIO_NONE,
    options: AI_ORB_AUDIO_OPTIONS,
  },
  {
    id: "independent",
    label: "Independent input",
    group: "proof",
    kind: "custom",
    prop: null,
    render: () =>
      createElement(Input, {
        size: "sm",
        placeholder: INDEPENDENT_PLACEHOLDER,
      }),
  },
];

export const AI_ORB_CONFIG: PlaygroundConfig = {
  groups: AI_ORB_GROUPS,
  fields: AI_ORB_FIELDS,
};

/** Dumped from the field list — never hand-written. */
export const AI_ORB_FIELD_IDS: readonly string[] = AI_ORB_FIELDS.map((field) => field.id);

/** Fields that shape the picture but are not attributes of their own. */
export const AI_ORB_LEVER_IDS: readonly string[] = AI_ORB_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── Reading the state ────────────────────────────────────────────────────────

export const audioSourceOf = (state: Record<string, unknown>): string => {
  const value = state.audioSource;
  return typeof value === "string" && value !== "" ? value : AI_ORB_AUDIO_NONE;
};

export const audioOnOf = (state: Record<string, unknown>): boolean =>
  audioSourceOf(state) !== AI_ORB_AUDIO_NONE;

// ── The Code view ────────────────────────────────────────────────────────────

export const AI_ORB_FILENAME = "AiOrb.tsx";

/**
 * The printed `<AiOrb />`.
 *
 * The attribute list is the engine's own: a field on its documented default is
 * absent, which for this page means the default state of the playground prints
 * almost nothing — the component's defaults are the honest opening values. On top
 * of that the page places the two things no field can be: the `appearance` object,
 * assembled from the levers, and the borrowed audio resource with the graph that
 * made it.
 */
export const aiOrbCode = ({ state, h }: PlaygroundCodeContext): string => {
  const attributes = h.props();

  if (hasAppearanceOverrides(state)) {
    attributes.push(`appearance={{ ${appearanceEntriesOf(state).join(", ")} }}`);
  }

  const decls: string[] = [];
  const audio = audioSourceOf(state);
  if (audio === AI_ORB_AUDIO_ANALYSER) {
    decls.push(
      h.const(VOICE_ANALYSER_NAME, {
        source: VOICE_ANALYSER_SOURCE,
        note: VOICE_ANALYSER_NOTE,
      }),
    );
    attributes.push(`audioSource={${VOICE_ANALYSER_NAME}}`);
    attributes.push("onAudioError={(error) => setAudioWarning(error.message)}");
  } else if (audio === AI_ORB_AUDIO_STREAM) {
    attributes.push("audioSource={stream}");
    attributes.push("onAudioError={(error) => setAudioWarning(error.message)}");
  }

  const orb = h.element("AiOrb", attributes, 2);
  const body =
    audio === AI_ORB_AUDIO_STREAM
      ? `export default function Demo(${MICROPHONE_PROP_TYPE}) {\n  return (\n${h.indent(orb, 2)}\n  );\n}`
      : h.demo(orb);

  return h.snippet({ imports: ["AiOrb"], decls, body });
};
