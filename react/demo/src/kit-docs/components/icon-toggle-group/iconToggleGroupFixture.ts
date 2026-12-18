import type { IconToggleGroupOption } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The option set the Icon Toggle Group page mounts, and the readers both the
 * stage and the Code view share.
 *
 * The four shapes differ in *naming*, not in membership: every shape hands over
 * the same five values, so the `value` control can always name a button that
 * exists. What each shape tests is the accessible-name contract — `label` names
 * the button and doubles as its tooltip, dropping `label` altogether is what
 * shows the fallback to `value`, and a `tooltip` is what takes the native
 * `title` off the button.
 */

export const STAGE_CLASS = "kit-docs-icon-toggle-group-stage";
export const TRACK_CLASS = "kit-docs-track";

/** The stage's self-reports, each keyed so a test can ask for one by name. */
export const SELECTION_REPORT = "selection";
export const VARIANTS_REPORT = "variants";
export const NAMES_REPORT = "names";
export const TRACK_REPORT = "track";

export const VALUES = ["grid", "rows", "board", "list", "calendar"] as const;
export type FixtureValue = (typeof VALUES)[number];

export const DEFAULT_VALUE: FixtureValue = "rows";
/** The one the page can switch off, to prove the arrow keys step over it. */
export const DISABLED_VALUE: FixtureValue = "board";

export const SHAPES = ["views", "named", "unnamed", "wide"] as const;
export type FixtureShape = (typeof SHAPES)[number];

export const SHAPE_LABELS: Record<FixtureShape, string> = {
  views: "Five view buttons, each with a name",
  named: "A tooltip on every button",
  unnamed: "Options carrying no label at all",
  wide: "Long names, stretched edge to edge",
};

export const DEFAULT_SHAPE: FixtureShape = "views";

const ICONS: Record<FixtureValue, string> = {
  grid: "ViewGrid",
  rows: "ViewRows",
  board: "Dashboard",
  list: "List",
  calendar: "Calendar",
};

const LABELS: Record<FixtureShape, Record<FixtureValue, string>> = {
  views: {
    grid: "Grid",
    rows: "Rows",
    board: "Board",
    list: "List",
    calendar: "Calendar",
  },
  named: {
    grid: "Grid",
    rows: "Rows",
    board: "Board",
    list: "List",
    calendar: "Calendar",
  },
  unnamed: {
    grid: "",
    rows: "",
    board: "",
    list: "",
    calendar: "",
  },
  wide: {
    grid: "Grid view",
    rows: "Row view",
    board: "Board view",
    list: "List view",
    calendar: "Calendar view",
  },
};

const TOOLTIPS: Record<FixtureValue, string> = {
  grid: "Switch to the grid",
  rows: "Switch to rows",
  board: "Open the board",
  list: "Open the list",
  calendar: "Jump to the calendar",
};

// ── Readers. ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

const flag = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

export const shapeOf = (state: PlaygroundState): FixtureShape => {
  const raw = text(state, "shape");
  return (SHAPES as readonly string[]).includes(raw)
    ? (raw as FixtureShape)
    : DEFAULT_SHAPE;
};

export const valueOf = (state: PlaygroundState): FixtureValue => {
  const raw = text(state, "value");
  return (VALUES as readonly string[]).includes(raw)
    ? (raw as FixtureValue)
    : DEFAULT_VALUE;
};

export const disablesOne = (state: PlaygroundState): boolean =>
  flag(state, "disableBoard");

/** Only the shape with tooltips has a tooltip position to hand over. */
export const hasTooltips = (state: PlaygroundState): boolean =>
  shapeOf(state) === "named";

export const optionsOf = (state: PlaygroundState): IconToggleGroupOption[] => {
  const shape = shapeOf(state);
  const tooltips = hasTooltips(state);
  const position = tooltipPositionOf(state);
  return VALUES.map((value) => {
    const option: IconToggleGroupOption = { value, icon: ICONS[value] };
    const label = LABELS[shape][value];
    if (label) option.label = label;
    if (tooltips) {
      option.tooltip = TOOLTIPS[value];
      option.tooltipPosition =
        position as NonNullable<IconToggleGroupOption["tooltipPosition"]>;
    }
    if (value === DISABLED_VALUE && disablesOne(state)) option.disabled = true;
    return option;
  });
};

// ── Prop readers, all defaulted to what the component itself defaults to. ───

export const variantOf = (state: PlaygroundState): string =>
  text(state, "variant") || "subtle";

export const buttonVariantOf = (state: PlaygroundState): string =>
  text(state, "buttonVariant") || "ghost";

export const roundedOf = (state: PlaygroundState): string =>
  text(state, "rounded") || "lg";

export const sizeOf = (state: PlaygroundState): string =>
  text(state, "size") || "md";

export const fullWidthOf = (state: PlaygroundState): boolean =>
  flag(state, "fullWidth");

export const disabledOf = (state: PlaygroundState): boolean =>
  flag(state, "disabled");

export const toneOf = (state: PlaygroundState): string | undefined => {
  const raw = text(state, "tone");
  return raw === "" ? undefined : raw;
};

export const accentToneOf = (state: PlaygroundState): string | undefined => {
  const raw = text(state, "accentTone");
  return raw === "" ? undefined : raw;
};

export const tooltipPositionOf = (state: PlaygroundState): string =>
  text(state, "tooltipPosition") || "top";

/** Raw, so an emptied control really does leave the group unnamed — in the DOM
 * and in the Code view alike. The control starts at "View mode" on its own. */
export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

export const classOf = (state: PlaygroundState): string =>
  text(state, "className");

// ── The caption. ─────────────────────────────────────────────────────────────

/**
 * Four sentences, each one a claim the stage then has to back up from the DOM:
 * who is in the row and what is checked, how the buttons are painting
 * themselves, how each one is named, and what the track is wearing.
 */
export function iconToggleGroupCaption(state: PlaygroundState): string {
  const shape = shapeOf(state);
  const asked = VALUES.length;
  const checked = valueOf(state);
  const label = `“${LABELS[shape][checked] || checked}”`;

  const who =
    `${asked} buttons are handed over and every one of them is a radio; ` +
    `${label} is the one carrying aria-checked.`;

  const paints =
    `The selected button is an IconButton painting its own on-state, while the ` +
    `resting ones render as the ${buttonVariantOf(state)} variant${
      buttonVariantOf(state) === "icon"
        ? " — which is the very variant the selection wears, so nothing stands out"
        : ""
    }.`;

  const names =
    shape === "unnamed"
      ? "No option carries a label, so each button is named by the value it was " +
        "given, and the native title comes back because there is no styled " +
        "tooltip to replace it."
      : hasTooltips(state)
        ? "Each option names itself twice — a label for the accessible name, a " +
          "tooltip for the eye — and the styled tooltip replaces the native " +
          "title, so the name is not announced twice."
        : "An option’s label is both its accessible name and its tooltip, which " +
          "is why the button carries no native title of its own.";

  const track =
    variantOf(state) === "none"
      ? "The track has been set to none, so the buttons sit directly on the page."
      : `The track is one of the Panel family’s ${variantOf(state)} surfaces at the ${sizeOf(state)} scale${
          fullWidthOf(state) ? ", stretched across the parent" : ""
        }.`;

  return [who, paints, names, track].join(" ");
}
