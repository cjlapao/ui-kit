import type { PlaygroundState } from "../../shared/playground/schema";
import {
  CATALOG,
  CUSTOM_VALUES,
  PICKER,
  UNRESOLVED_NAME,
  ariaLabelOf,
  autocompleteOf,
  customResolverOf,
  disabledOf,
  fillToneOf,
  flagMissingOf,
  glassOpacityOf,
  hostOf,
  isGlassHost,
  missingSentence,
  multilineOf,
  panelCornerOf,
  panelToneOf,
  panelVariantOf,
  placeholderOf,
  rowsOf,
  sizeOf,
  specularOf,
  tokensSentence,
  toneOf,
  variantOf,
  vibrancyOf,
  viewOf,
  viewSentence,
} from "./smartInputFixture";

/* -------------------------------------------------------------------------- *
 * The stage says in prose what the control claims in attributes. jsdom lays no
 * card out, opens no portal and types no keystroke, so no sentence here claims
 * to have watched one: each states what the DOM was asked to do, and quotes a
 * name or a class only where that string is the contract.
 * -------------------------------------------------------------------------- */

const sentence = (clause: string): string =>
  clause === ""
    ? ""
    : `${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, "")}.`;

const quoted = (value: unknown): string => `“${String(value)}”`;

/** What the preview is called: the label, then the prompt, then the catalogue. */
const nameClause = (state: PlaygroundState): string => {
  const label = ariaLabelOf(state);
  const placeholder = placeholderOf(state);
  const chain = label
    ? `named ${quoted(label)}`
    : placeholder
      ? `with no aria-label, so it falls back to the prompt ${quoted(placeholder)}`
      : `with neither aria-label nor prompt, so it falls back to the catalogue’s ${quoted(CATALOG.editValue)}`;
  return (
    `at rest the whole control is one role="button" preview, ${chain}, and the ` +
    `${quoted(CATALOG.insertVariable)} button beside it publishes aria-expanded and aria-controls while the picker is open`
  );
};

const valueClause = (state: PlaygroundState, value: string): string =>
  `the value holds ${tokensSentence(value)}, and ${missingSentence(
    value,
    flagMissingOf(state),
    customResolverOf(state),
  )}`;

const viewClause = (state: PlaygroundState): string => {
  const mode = viewOf(state);
  const toggle = mode === "token" ? CATALOG.showValues : CATALOG.showTokens;
  return `${viewSentence(mode)}; the eye button reads ${quoted(toggle)} and carries the token’s own hue`;
};

const fieldClause = (state: PlaygroundState): string => {
  const size = sizeOf(state);
  if (multilineOf(state)) {
    return (
      `the field is a textarea ${rowsOf(state)} lines tall, ` +
      `at the ${quoted(size)} step of the shared control scale`
    );
  }
  return `the field is a single-line input at the ${quoted(size)} step, the same padding table the Input beside it reads`;
};

const editingClause = (state: PlaygroundState): string => {
  if (disabledOf(state)) {
    return (
      "disabled takes the tab order away — tabIndex is -1, the preview answers no click, " +
      "no button opens the picker and the whole box drops to 60% opacity"
    );
  }
  if (autocompleteOf(state)) {
    return (
      "typing the two opening braces opens the picker filtered to what you type next, " +
      "and choosing a row replaces that partial token rather than stacking a second pair of braces"
    );
  }
  return (
    "autocomplete is off, so the two opening braces are ordinary text and the picker " +
    "only ever opens from the button"
  );
};

const surfaceClause = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const tone = toneOf(state);
  const fill = fillToneOf(state);
  const hue =
    fill && fill !== tone
      ? `while the fill wears ${quoted(fill)} and focus, the icons and the trigger keep ${quoted(tone)}`
      : `card, focus ring, icons and both buttons all follow ${quoted(tone)}`;
  if (variant === "gradient") {
    return (
      `the variant is ${quoted(variant)}, so the box is wrapped in a span with a two-lobe ` +
      `box-shadow behind it — ${hue} — and that glow is aria-hidden`
    );
  }
  if (variant === "glass") {
    return (
      `the variant is ${quoted(variant)}, a blurring surface, and the picker card follows it ` +
      `through SURFACE_VARIANT_FOR_FIELD unless panelVariant says otherwise — ${hue}`
    );
  }
  return `the variant is ${quoted(variant)}; ${hue}`;
};

const pickerClause = (state: PlaygroundState): string => {
  const variant = panelVariantOf(state);
  const tone = panelToneOf(state);
  const corner = panelCornerOf(state);
  const surface =
    variant === "auto"
      ? "panelVariant is auto, so the card takes the surface the field’s variant maps to"
      : `panelVariant is ${quoted(variant)}, which overrules that mapping`;
  const tint =
    tone === "auto"
      ? `panelTone is auto, which resolves to ${quoted("none")} — a toneless card, not a neutral one`
      : `panelTone is ${quoted(tone)}`;
  const radius =
    corner === "auto"
      ? "and panelCorner is auto, the container corner, one step tighter than the field"
      : `and panelCorner is pinned to ${quoted(corner)}`;
  return (
    `the picker is a Panel on document.body with a real h3 reading ${quoted(PICKER.title)}, ` +
    `a labelled search box, one tab per declared group and rows that are plain buttons — ${surface}, ${tint}${radius}`
  );
};

const resolverClause = (state: PlaygroundState): string => {
  if (!customResolverOf(state)) {
    return (
      `the resolver is the kit’s own lookup over the groups — value, then defaultValue, then nothing — ` +
      `so ${quoted(UNRESOLVED_NAME)} is flagged`
    );
  }
  const added = Object.entries(CUSTOM_VALUES)
    .map(([name, value]) => `${name} → ${value}`)
    .join(", ");
  return (
    `the demo hands over its own resolver, which answers ${added}; ` +
    `${quoted(UNRESOLVED_NAME)} names no declared variable, so it stays missing under this resolver too`
  );
};

const hostClause = (state: PlaygroundState): string => {
  const host = hostOf(state);
  if (host === "none") {
    return "the field sits on the page with nothing around it — no card of the demo’s is in the printed call";
  }
  if (isGlassHost(state)) {
    return (
      `the card around it is the demo’s own Panel, glass at ${quoted(glassOpacityOf(state))} opacity, ` +
      `${quoted(vibrancyOf(state))} vibrancy and ${quoted(specularOf(state))} sheen — none of it a SmartInput prop`
    );
  }
  return "the card around it is the demo’s own Panel, not a prop of the component";
};

export const smartInputCaption = (
  state: PlaygroundState,
  value: string,
): string =>
  [
    (each: PlaygroundState) => nameClause(each),
    (each: PlaygroundState) => valueClause(each, value),
    (each: PlaygroundState) => viewClause(each),
    (each: PlaygroundState) => fieldClause(each),
    (each: PlaygroundState) => editingClause(each),
    (each: PlaygroundState) => surfaceClause(each),
    (each: PlaygroundState) => pickerClause(each),
    (each: PlaygroundState) => resolverClause(each),
    (each: PlaygroundState) => hostClause(each),
  ]
    .map((clause) => clause(state))
    .filter((clause) => clause !== "")
    .map(sentence)
    .join(" ");
