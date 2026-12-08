import { createElement } from "react";
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundConfig,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  checkboxValidationOptions,
  controlSizeOptions,
  inputVariantOptions,
  trueColorOptions,
} from "../../shared/options";
import {
  activeHue,
  DESCRIPTION_EXAMPLE,
  FIRST_OPTION,
  LABEL_DEFAULT,
  MESSAGE_EXAMPLE,
  SIZE_DEFAULT,
  TONE_DEFAULT,
  VALIDATION_DEFAULT,
  VARIANT_DEFAULT,
  DIRECTION_DEFAULT,
  hoverHue,
  flag,
  hasDescription,
  hasValidation,
  isControlled,
  startsSelected,
  textValue,
  usesLegacyColor,
} from "./radioStage";

/** The chrome wants required `label`/`value`, which `MultiToggleOption` only offers. */
const plain = (options: MultiToggleOption[]): PlaygroundOption[] =>
  options.map(({ label, value }) => ({ label: String(label), value: String(value) }));

/** The 21 accents `TrueColor` accepts — the same list the component types (Radio.tsx:76). */
export const TONE_OPTIONS = trueColorOptions;

/** The group's own `direction` scale (RadioGroup.tsx:17) — a page-local pair. */
const directionOptions: PlaygroundOption[] = [
  { label: "vertical", value: "vertical" },
  { label: "horizontal", value: "horizontal" },
];

const renderSwatches = (
  value: string,
  onSelect: (next: string) => void,
): ReturnType<typeof createElement> =>
  createElement(ColorSwatches, {
    selectable: true,
    size: "sm",
    defaultExpanded: true,
    value: value as TrueColor,
    onSelect: (next: TrueColor) => onSelect(next),
  });

/** The same swatch row for an *optional* hue: empty means the prop is absent
 *  and the state follows the accent, so nothing is preselected. */
const renderOptionalSwatches = (
  value: string,
  onSelect: (next: string) => void,
): ReturnType<typeof createElement> =>
  createElement(ColorSwatches, {
    selectable: true,
    size: "sm",
    defaultExpanded: true,
    value: (value === "" ? undefined : value) as TrueColor | undefined,
    onSelect: (next: TrueColor) => onSelect(next),
  });

/**
 * The RadioGroup config. The order of `fields` *is* the order the attributes
 * print in, so it follows the order the props are declared in
 * `RadioGroupProps` (RadioGroup.tsx:52-121) as far as it can, then puts the
 * state levers last.
 */
export const radioConfig: PlaygroundConfig = {
  groups: [
    { id: "shape", title: "Shape", defaultOpen: true },
    { id: "content", title: "Content", defaultOpen: true },
    { id: "validation", title: "Validation" },
    { id: "states", title: "States" },
  ],
  data: [
    {
      // The same fixed array the preview maps over — one resolution, printed
      // twice (schema rule: the preview consumes the value the snippet prints).
      id: "options",
      constName: "OPTIONS",
      prop: null,
      label: "The ladder",
      note: "Fixed list, same array the stage renders",
      value: () => [...["Monthly", "Quarterly", "Annual"]],
      emit: "literal",
      hoist: true,
    },
  ],
  fields: [
    // ── Shape ────────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "variant",
      prop: "variant",
      label: "Variant",
      group: "shape",
      default: VARIANT_DEFAULT,
      docDefault: VARIANT_DEFAULT,
      options: inputVariantOptions,
    },
    {
      kind: "choice",
      id: "size",
      prop: "size",
      label: "Size",
      group: "shape",
      default: SIZE_DEFAULT,
      docDefault: SIZE_DEFAULT,
      options: controlSizeOptions,
    },
    {
      kind: "choice",
      id: "direction",
      prop: "direction",
      label: "Direction",
      group: "shape",
      default: DIRECTION_DEFAULT,
      docDefault: DIRECTION_DEFAULT,
      options: directionOptions,
    },
    {
      kind: "toggle",
      id: "fullWidth",
      prop: "fullWidth",
      label: "Full width",
      group: "shape",
      default: false,
    },
    {
      kind: "custom",
      id: "tone",
      prop: "tone",
      label: "Tone",
      group: "shape",
      default: TONE_DEFAULT,
      // `tone ?? color ?? group?.tone ?? "blue"` (Radio.tsx:228): the shared
      // name prints as `tone`, the legacy one as `color`, and the blue
      // fallback prints as neither.
      emit: (value, state, h) => {
        const name = usesLegacyColor(state as PlaygroundState) ? "color" : "tone";
        return String(value) === TONE_DEFAULT ? null : `${name}=${h.lit(value)}`;
      },
      render: ({ state, set }) =>
        renderSwatches(String(state.tone ?? TONE_DEFAULT), (next) =>
          set("tone", next),
        ),
    },
    {
      kind: "toggle",
      id: "legacyColor",
      prop: null,
      label: "Use the deprecated `color`",
      group: "shape",
      default: false,
      emit: () => null,
    },
    {
      kind: "custom",
      id: "activeColor",
      prop: "activeColor",
      label: "Active colour",
      group: "shape",
      default: "",
      // Unset = the checked ring, dot and focus ring keep the accent's hue
      // (Radio.tsx, `getRadioControlTokens(active)`).
      emit: (value, _state, h) =>
        String(value) === "" ? null : `activeColor=${h.lit(value)}`,
      render: ({ state, set }) =>
        renderOptionalSwatches(String(state.activeColor ?? ""), (next) =>
          set("activeColor", next),
        ),
    },
    {
      kind: "custom",
      id: "hoverColor",
      prop: "hoverColor",
      label: "Hover colour",
      group: "shape",
      default: "",
      // Unset = the guarded hover rim keeps the accent's hue
      // (Radio.tsx, `getRadioHoverTokens(hover)`).
      emit: (value, _state, h) =>
        String(value) === "" ? null : `hoverColor=${h.lit(value)}`,
      render: ({ state, set }) =>
        renderOptionalSwatches(String(state.hoverColor ?? ""), (next) =>
          set("hoverColor", next),
        ),
    },

    // ── Content ──────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "label",
      prop: null,
      label: "Heading",
      group: "content",
      default: LABEL_DEFAULT,
      placeholder: LABEL_DEFAULT,
      // The heading is the radiogroup's accessible name (:146,:210), so it
      // prints even at its example value — an unnamed group is what the dev
      // warning is for.
      emit: (value) =>
        String(value).trim() === "" ? null : `label=${JSON.stringify(value)}`,
    },
    {
      kind: "text",
      id: "description",
      prop: null,
      label: "Description",
      group: "content",
      default: "",
      placeholder: DESCRIPTION_EXAMPLE,
      emit: (value) =>
        String(value).trim() === "" ? null : `description=${JSON.stringify(value)}`,
    },
    {
      kind: "text",
      id: "ariaLabel",
      prop: null,
      label: "aria-label",
      group: "content",
      default: "",
      placeholder: "Billing cycle",
      // The fallback name when there is no visible heading (:146,:214).
      emit: (value) =>
        String(value).trim() === "" ? null : `aria-label=${JSON.stringify(value)}`,
    },

    // ── Validation ───────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "validationStatus",
      prop: "validationStatus",
      label: "Validation",
      group: "validation",
      default: VALIDATION_DEFAULT,
      docDefault: VALIDATION_DEFAULT,
      options: plain(checkboxValidationOptions),
    },
    {
      kind: "text",
      id: "validationMessage",
      prop: null,
      label: "Message",
      group: "validation",
      default: MESSAGE_EXAMPLE,
      placeholder: MESSAGE_EXAMPLE,
      when: hasValidation,
      emit: (value) =>
        String(value).trim() === ""
          ? null
          : `validationMessage=${JSON.stringify(value)}`,
    },

    // ── States ───────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "required",
      prop: "required",
      label: "Required",
      group: "states",
      default: false,
    },
    {
      kind: "toggle",
      id: "disabled",
      prop: "disabled",
      label: "Disabled",
      group: "states",
      default: false,
    },
    {
      kind: "toggle",
      id: "startsSelected",
      prop: null,
      label: "Starts selected",
      group: "states",
      default: false,
      // A controlled group ignores the seed, so the tag must not claim both
      // (RadioGroup.tsx:154-158).
      emit: (value, state) =>
        isControlled(state as PlaygroundState) || value !== true
          ? null
          : `defaultValue=${JSON.stringify(FIRST_OPTION)}`,
    },
    {
      kind: "toggle",
      id: "controlled",
      prop: null,
      label: "Controlled by state",
      group: "states",
      default: false,
      emit: (value) =>
        value === true
          ? "value={plan}\nonValueChange={setPlan}"
          : null,
    },
    {
      // Scratch state, not a prop: it holds the last value the app saw so the
      // stage can show that a click left evidence (RadioGroup.tsx:164-170).
      kind: "text",
      id: "report",
      prop: null,
      label: "Last change",
      group: "states",
      default: "",
      when: () => false,
      emit: () => null,
    },
  ],
};

/** Which spelling of the colour the reader sees, for the hint's copy. */
export const toneSpelling = (state: PlaygroundState): string =>
  usesLegacyColor(state) ? "color" : "tone";

/**
 * The host state a copied snippet needs. Printed, not quietly added: a
 * controlled group without its `useState` is a group that never moves
 * (RadioGroup.tsx:154-158).
 */
export const hostStateLines = (state: PlaygroundState): string[] =>
  isControlled(state)
    ? [`const [plan, setPlan] = useState(${JSON.stringify(FIRST_OPTION)});`]
    : [];

/** The text the stage prints under the options, so a click leaves evidence. */
export const stageCaption = (state: PlaygroundState): string => {
  const value = textValue(state, "report");
  // When the states leave the accent's hue, say so — the whole point of the
  // knobs is that the picture no longer matches the tone swatch.
  const hues: string[] = [];
  if (activeHue(state) !== "") hues.push(`checks in ${activeHue(state)}`);
  if (hoverHue(state) !== "") hues.push(`hovers to ${hoverHue(state)}`);
  const divergence =
    hues.length === 0
      ? ""
      : ` The states leave the tone: the circle ${hues.join(" and ")} while the rest surface keeps the accent.`;
  const base =
    value !== ""
      ? `Selected: ${value} — reported by onValueChange (:164-170).`
      : flag(state, "disabled")
        ? "Disabled: every option carries the real attribute, so nothing fires (:317)."
        : startsSelected(state)
          ? `Opens on ${FIRST_OPTION} — the uncontrolled seed (:73,:156).`
          : "Nothing selected yet — arrows and clicks move the selection through the shared name (Radio.tsx:267,:309).";
  return base + divergence;
};
