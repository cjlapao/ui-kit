/**
 * The API Error State playground's one description.
 *
 * `ApiErrorState` is a thin wrapper over `EmptyState`: it owns `kind`, `onRetry`,
 * `retrying`, `buttonText` and `isError`, and resolves the other four things a
 * failure screen needs — tone, glyph, title and subtitle — out of
 * `API_ERROR_KIND_CONFIG` for whatever the caller left unset. The fields below
 * mirror that split, and every `default` is the value the component itself
 * destructures or documents, not the value this panel happens to open at.
 *
 * Three fields are preview levers (`prop: null`) because there is no prop that
 * says them: the retry handler's presence, and the caller's own action row. They
 * still change the plate, and the Code view says so in the two lines they are
 * allowed to write.
 */
import type {
  EmitHelpers,
  PlaygroundOption,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { defaultDeclarations } from "../../shared/playground";
import {
  apiErrorKindOptions,
  controlSizeOptions,
  surfaceVariantOptions,
  panelCornerOptions,
  panelPaddingOptions,
  trueColorOptions,
} from "../../shared/options";
import {
  CUSTOM_ACTIONS_CONST,
  CUSTOM_ACTIONS_ID,
  NOOP,
  customActions,
  KIT_ACTION_ICON,
  KIT_BUTTON_TEXT,
  UNSET,
  isOn,
  textOf,
} from "./apiErrorStateFixture";
import { Button } from "@cjlapao/ui-kit";

export const API_ERROR_STATE_FILENAME = "ApiErrorState.tsx";

export const API_ERROR_STATE_GROUPS: PlaygroundGroup[] = [
  { id: "failure", title: "What went wrong", defaultOpen: true },
  { id: "surface", title: "The card", defaultOpen: true },
  { id: "copy", title: "The copy" },
  { id: "glyph", title: "The glyph" },
  { id: "action", title: "The retry" },
];

const UNSET_TONE_OPTION = { label: "From the kind", value: UNSET };
const UNSET_ICON_COLOR_OPTION = { label: "From the tone", value: UNSET };

/** The card surfaces plus `plain`, the one the wrapper's own docstring pushes. */
const VARIANT_OPTIONS: PlaygroundOption[] = [
  { label: "Plain (no card)", value: "plain" },
  ...surfaceVariantOptions,
];

/** True while the generated button is the one on screen. */
const generatedButton = (state: Record<string, unknown>): boolean =>
  isOn(state.showRetry) && !isOn(state.customActions);

export const API_ERROR_STATE_FIELDS: PlaygroundField[] = [
  // ── What went wrong ────────────────────────────────────────────────────────
  {
    id: "kind",
    kind: "choice",
    group: "failure",
    label: "Kind",
    default: "unknown",
    options: apiErrorKindOptions,
    control: "select",
  },
  {
    id: "isError",
    kind: "toggle",
    group: "failure",
    label: "Is error",
    default: true,
  },

  // ── The card ───────────────────────────────────────────────────────────────
  {
    id: "variant",
    kind: "choice",
    group: "surface",
    label: "Variant",
    // The card's own default, which is what an untouched panel must print nothing
    // for. `default` is a real variant, but not this component's starting point.
    default: "outlined",
    options: VARIANT_OPTIONS,
    control: "select",
  },
  {
    id: "size",
    kind: "choice",
    group: "surface",
    label: "Size",
    default: "md",
    options: controlSizeOptions,
    control: "select",
  },
  {
    id: "tone",
    kind: "choice",
    group: "surface",
    label: "Tone",
    default: UNSET,
    options: [UNSET_TONE_OPTION, ...trueColorOptions],
    control: "select",
  },
  {
    id: "corner",
    kind: "choice",
    group: "surface",
    label: "Corner",
    default: "rounded-md",
    options: panelCornerOptions,
    control: "select",
  },
  {
    id: "padding",
    kind: "choice",
    group: "surface",
    label: "Padding",
    default: "lg",
    options: panelPaddingOptions,
    control: "select",
  },
  {
    id: "dashed",
    kind: "toggle",
    group: "surface",
    label: "Dashed rule",
    default: true,
  },
  {
    id: "raisedSurface",
    kind: "toggle",
    group: "surface",
    label: "Raised surface",
    default: false,
  },
  {
    id: "fullWidth",
    kind: "toggle",
    group: "surface",
    label: "Full width",
    default: false,
  },
  {
    id: "fullHeight",
    kind: "toggle",
    group: "surface",
    label: "Full height",
    default: false,
  },

  // ── The copy ───────────────────────────────────────────────────────────────
  {
    id: "title",
    kind: "text",
    group: "copy",
    label: "Title",
    default: UNSET,
    placeholder: "Leave empty to let the kind choose",
    when: (state) => !isOn(state.blankTitle),
  },
  {
    // Not a typo of the field above: `"" ?? config.title` keeps the empty string,
    // so a blank title is a real third state the text box cannot express — the
    // heading goes away *and* with it the card's only accessible name.
    id: "blankTitle",
    kind: "toggle",
    group: "copy",
    label: "Blank the title",
    default: false,
    prop: null,
    emit: (value) => (isOn(value) ? 'title=""' : null),
  },
  {
    id: "subtitle",
    kind: "text",
    group: "copy",
    label: "Subtitle",
    default: UNSET,
    placeholder: "Leave empty to let the kind choose",
  },

  // ── The glyph ──────────────────────────────────────────────────────────────
  {
    id: "icon",
    kind: "text",
    group: "glyph",
    label: "Icon name",
    default: UNSET,
    placeholder: "A registry name, or empty for the kind's",
  },
  {
    id: "showIcon",
    kind: "toggle",
    group: "glyph",
    label: "Show icon",
    default: true,
  },
  {
    id: "iconBackground",
    kind: "toggle",
    group: "glyph",
    label: "Tinted disc",
    default: true,
  },
  {
    id: "iconColor",
    kind: "choice",
    group: "glyph",
    label: "Glyph colour",
    default: UNSET,
    options: [UNSET_ICON_COLOR_OPTION, ...trueColorOptions],
    control: "select",
  },

  // ── The retry ──────────────────────────────────────────────────────────────
  {
    id: "showRetry",
    kind: "toggle",
    group: "action",
    label: "Offer the retry",
    default: true,
    prop: null,
    // A handler the plate cannot use is a line the Code view must not print: once
    // the caller's own row is on screen, `actions` replaces the button, so the
    // handler is not what draws it any more.
    when: (state) => !isOn(state.customActions),
    emit: (value, state) =>
      isOn(value) && !isOn(state.customActions)
        ? `onRetry={${NOOP}}`
        : null,
  },
  {
    id: "retrying",
    kind: "toggle",
    group: "action",
    label: "Retrying",
    default: false,
    when: generatedButton,
  },
  {
    id: "actionLabel",
    kind: "text",
    group: "action",
    label: "Action label",
    default: UNSET,
    placeholder: "A name without a handler still draws the button",
    when: (state) => !isOn(state.customActions),
  },
  {
    id: "buttonText",
    kind: "text",
    group: "action",
    label: "Button text",
    default: KIT_BUTTON_TEXT,
    when: (state) => generatedButton(state) && textOf(state.actionLabel) === UNSET,
  },
  {
    id: "actionLeadingIcon",
    kind: "text",
    group: "action",
    label: "Button icon",
    default: KIT_ACTION_ICON,
    when: (state) => generatedButton(state) && textOf(state.actionLabel) === UNSET,
  },
  {
    id: "actionDisabled",
    kind: "toggle",
    group: "action",
    label: "Disable the action",
    default: false,
    when: (state) =>
      generatedButton(state) || textOf(state.actionLabel) !== UNSET,
  },
  {
    id: "customActions",
    kind: "toggle",
    group: "action",
    label: "Caller's own actions",
    default: false,
    prop: null,
  },
];

export const API_ERROR_STATE_CONFIG: PlaygroundConfig = {
  groups: API_ERROR_STATE_GROUPS,
  fields: API_ERROR_STATE_FIELDS,
  data: [
    {
      id: CUSTOM_ACTIONS_ID,
      constName: CUSTOM_ACTIONS_CONST,
      prop: "actions",
      label: "The caller's own action row",
      note: "written for this demo, not generated; its handlers are the demo's own",
      // One description, two readers: the plate mounts this element and the Code
      // view prints it, so a snippet cannot describe a button the stage lacks. The
      // handlers are real no-ops because the printer only rewrites a prop it can
      // see; `replace` says what to print in place of the function.
      value: () => customActions(),
      emit: "source",
      source: (_state, h) =>
        h.jsx(customActions(), {
          names: { Button },
          replace: { onClick: `onClick={${NOOP}}` },
        }),
      when: (state) => isOn(state.customActions),
    },
  ],
};

/** Every field id, in control order — the tests read this rather than retyping it. */
export const API_ERROR_STATE_FIELD_IDS: string[] = API_ERROR_STATE_FIELDS.map(
  (field) => field.id,
);

/** The preview-only levers: they move the plate and must never reach the source. */
export const API_ERROR_STATE_LEVER_IDS: string[] = API_ERROR_STATE_FIELDS.filter(
  (field) => field.prop === null && !field.emit,
).map((field) => field.id);

/** Fields whose `emit` writes a line the engine could not have derived. */
export const API_ERROR_STATE_EMITTED_IDS: string[] = API_ERROR_STATE_FIELDS.filter(
  (field) => Boolean(field.emit),
).map((field) => field.id);

/**
 * The Code view.
 *
 * One element, printed from the same state the plate mounts, with two rules the
 * default emission could not honour. `Button` joins the import line only while the
 * caller's own action row is on screen — an unused import is a line the reader
 * would ship. And the action row's `const` comes from
 * `defaultDeclarations`, which is what keeps `actions={ERROR_ACTIONS}` and its
 * declaration appearing together or not at all.
 */
export const apiErrorStateCode = ({
  state,
  h,
}: {
  state: PlaygroundState;
  h: EmitHelpers;
}): string => {
  const imports = ["ApiErrorState"];
  if (isOn(state.customActions)) imports.push("Button");
  return h.snippet({
    imports,
    decls: defaultDeclarations(API_ERROR_STATE_CONFIG, state, h),
    body: h.demo(h.element("ApiErrorState", h.props(), 2)),
  });
};
