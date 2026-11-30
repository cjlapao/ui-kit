import { createElement, Fragment } from "react";
import {
  Badge,
  Button,
  IconButton,
  type ActionPanelProps,
  type TrueColor,
} from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";

/**
 * The words and nodes the stage renders, and the two API tables the page prints.
 *
 * Everything here is a value the *stage* mounts, not a description of it: the
 * title badge in the Code view and the badge on screen are the same element
 * object, walked by `h.jsx`, so they cannot drift the way a hand-typed snippet
 * drifts from the JSX beside it.
 *
 * No string in this file carries a source citation. Citations belong in the
 * tables and in the page prose, where a reader is checking a claim; on a control
 * or in a caption they are noise.
 */

// ── The copy on screen ───────────────────────────────────────────────────────

/** Plain-text fallback: what the three lines say when nothing composes them. */
export const TITLE_TEXT = "Gate awaiting signoff";
export const SUBTITLE_TEXT = "Review required before dispatch";
export const DESCRIPTION_TEXT =
  "Agent surveyor proposed 18 added lines in SURVEY.md.";

/** The composed title's three pieces, in reading order. */
export const RICH_BADGE = "Gate awaiting signoff";
export const RICH_BRANCH = "qa-regression-v2";
export const RICH_STEP = "· Step 3/4";

/** A blank text field means the prop is absent, so "unset" is the empty string. */
export const UNSET = "";

/** What the stage says about itself, above and below the panel. */
export const STAGE_CAPTION = "Live preview";
export const REPORT_PREFIX = "Section reports";

// ── Choice vocabularies the engine cannot get from the kit ───────────────────

/** `icon` accepts a registry name or a node, so one field carries both. */
export const ICON_NONE = "none";
export const ICON_CUSTOM = "custom";
export const ICON_OPTIONS = [
  { label: "Warning", value: "Warning" },
  { label: "Blueprint", value: "Blueprint" },
  { label: "Custom node", value: ICON_CUSTOM },
  { label: "No icon", value: ICON_NONE },
];

/** The name `h.jsx` prints for the custom element. */
export const GLYPH_NAME = "StatusGlyph";

/**
 * The attributes the custom icon carries, in one place because the printed
 * source and the mounted element have to agree — the snippet test reads them
 * back out of the string below and compares.
 */
export const GLYPH_ATTRS = {
  viewBox: "0 0 16 16",
  className: "h-4 w-4",
  role: "img",
  "aria-label": "Build status",
} as const;

/**
 * The right-hand side the emitter prints for the custom icon. It is an expression,
 * not a statement: `h.const` writes the `const Name = …;` around it, and a source
 * that spelled the declaration too would print the keyword twice.
 */
export const GLYPH_SOURCE = `() => (
  <svg viewBox="${GLYPH_ATTRS.viewBox}" className="${GLYPH_ATTRS.className}" role="${GLYPH_ATTRS.role}" aria-label="${GLYPH_ATTRS["aria-label"]}">
    <circle cx="8" cy="8" r="6" fill="currentColor" />
  </svg>
)`;

/** The element the stage mounts for `icon={<StatusGlyph />}`. */
export const StatusGlyph = () =>
  createElement("svg", GLYPH_ATTRS, createElement("circle", { cx: 8, cy: 8, r: 6, fill: "currentColor" }));

/**
 * `clickable` is three-state in the kit: `auto` leaves it undefined so it
 * follows `onClick`, and the two explicit values answer the question either way.
 */
export const CLICKABLE_AUTO = "auto";
export const CLICKABLE_YES = "yes";
export const CLICKABLE_NO = "no";
export const CLICKABLE_OPTIONS = [
  { label: "Auto", value: CLICKABLE_AUTO },
  { label: "Always", value: CLICKABLE_YES },
  { label: "Never", value: CLICKABLE_NO },
];
export const CLICKABLE_VALUE: Record<string, string | undefined> = {
  [CLICKABLE_AUTO]: undefined,
  [CLICKABLE_YES]: "true",
  [CLICKABLE_NO]: "false",
};

// ── Reading the playground state ─────────────────────────────────────────────

const text = (state: Record<string, unknown>, id: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : "";

const flag = (state: Record<string, unknown>, id: string): boolean =>
  state[id] === true;

/** A hue control whose blank means "the prop is absent". */
export const hueOf = (state: Record<string, unknown>, id: string): string => {
  const value = text(state, id);
  return value === "" || value === "none" ? "" : value;
};

export const toneOf = (state: Record<string, unknown>): string =>
  text(state, "tone") === "none" ? "" : text(state, "tone");

export const iconChoiceOf = (state: Record<string, unknown>): string =>
  text(state, "icon") || ICON_NONE;

export const isRichTitle = (state: Record<string, unknown>): boolean =>
  flag(state, "richTitle");

export const showActionsOf = (state: Record<string, unknown>): boolean =>
  state.showActions !== false;

export const actionCountOf = (state: Record<string, unknown>): number => {
  const raw = Number(text(state, "actionCount") || "2");
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 2;
};

export const onClickOn = (state: Record<string, unknown>): boolean =>
  flag(state, "onClick");

export const clickableOf = (state: Record<string, unknown>): string =>
  text(state, "clickable") || CLICKABLE_AUTO;

/** What the kit will decide: `clickable ?? Boolean(onClick)`. */
export const isClickablePanel = (state: Record<string, unknown>): boolean => {
  const explicit = clickableOf(state);
  if (explicit === CLICKABLE_YES) return true;
  if (explicit === CLICKABLE_NO) return false;
  return onClickOn(state);
};

export const loadingOf = (state: Record<string, unknown>): boolean =>
  flag(state, "loading");

export const skeletonLinesOf = (state: Record<string, unknown>): number => {
  const raw = Number(state.skeletonLines);
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 3;
};

// ── The nodes themselves ─────────────────────────────────────────────────────

/**
 * The composed title: a badge, a branch and a mono step counter beside it. This
 * is the proof that `title` takes a node and not a string — the same object is
 * mounted by the stage and printed by the Code view, badge tone and all.
 */
export const richTitleNode = (accent: string) =>
  createElement(
    Fragment,
    null,
    createElement(Badge, { size: "sm", tone: accent as never }, RICH_BADGE),
    createElement("span", null, ` ${RICH_BRANCH}`),
    createElement(
      "span",
      { className: "font-mono text-xs font-normal text-neutral-500" },
      ` ${RICH_STEP}`,
    ),
  );

/** Every component `h.jsx` may be asked to name, keyed by what it prints. */
export const FIXTURE_NAMES: Record<string, unknown> = {
  Badge,
  Button,
  IconButton,
};

/**
 * The consumer-owned action column. Two buttons at the panel's own size, and a
 * third control when the reader asks for three — an icon button, which is the
 * shape that needs its own accessible name.
 */
export const actionsOf = (state: Record<string, unknown>): unknown[] => {
  const size = (text(state, "size") || "sm") as "xs" | "sm" | "md" | "lg" | "xl";
  const accent = (hueOf(state, "accentColor") || "amber") as TrueColor;
  const nodes: unknown[] = [
    createElement(Button, { key: "inspect", size, variant: "soft", leadingIcon: "File" }, "Inspect diff"),
    createElement(Button, { key: "signoff", size, color: accent, leadingIcon: "Verified" }, "Review and sign off"),
  ];
  if (actionCountOf(state) >= 3) {
    nodes.push(
      createElement(IconButton, {
        key: "refresh",
        size,
        icon: "Refresh",
        variant: "soft",
        srLabel: "Refresh checks",
      }),
    );
  }
  /*
   * The knob offers one, two and three, so one has to mean one: a control whose
   * lowest setting still ships two buttons is a control that lies about the
   * column it is describing.
   */
  return nodes.slice(0, Math.max(1, actionCountOf(state)));
};

// ── The stage's measurements ─────────────────────────────────────────────────

/** Every attribute the stage reads back off the section, in print order. */
export const REPORT_KEYS = [
  "role",
  "tabindex",
  "busy",
  "named",
  "tone",
  "accent",
  "parts",
  "icon",
  "activations",
  "focus",
] as const;
export type ReportKey = (typeof REPORT_KEYS)[number];

export const NO_REPORT_VALUE = "none";

// ── The API tables ───────────────────────────────────────────────────────────

/**
 * `ActionPanelProps`, member for member. The snippet guard reads these names out
 * of this file and compares them to the interface in the kit source, so a prop
 * added upstream shows up here as a failing test rather than as a silent gap.
 */
export const ACTION_PANEL_PROPS_TABLE: PropDoc[] = [
  {
    name: "icon / iconSize / iconClassName",
    type: "string | ReactElement / ControlSize / string",
    default: "— / sm / —",
    description:
      "A leading chip drawn with the same size tokens IconButton reads. A registry name comes back hidden from assistive tech; a node you pass is cloned with only its class name touched, so its own semantics survive.",
  },
  {
    name: "title / titleClassName",
    type: "ReactNode / string",
    description:
      "The main line. When it has content it receives an id and the section is labelled by it, which is what turns a plain section into a named region.",
  },
  {
    name: "subtitle / subtitleClassName",
    type: "ReactNode / string",
    description: "The supporting line, in the medium weight of the size scale.",
  },
  {
    name: "description / descriptionClassName",
    type: "ReactNode / string",
    description:
      "The longest line, in the muted colour of the variant. A list, a code span and a pill all sit here without a second API.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: "sm",
    description:
      "Typography and the three gaps, from gap-2.5 at sm to gap-5 at xl. It never touches the icon box, which is sized on its own.",
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: "xs",
    description:
      "The compact inset scale, narrower than the one Panel publishes. The panel always hands Panel none and insets its own single row.",
  },
  {
    name: "accent",
    type: "boolean",
    default: "true",
    description:
      "The leading edge: absolutely painted, aria-hidden, and never a layout shift. Pass false and the edge and its reserve both disappear.",
  },
  {
    name: "animateAccent",
    type: "boolean",
    default: "false",
    description:
      "Grows the edge from its left while the content steps aside by the edge width, on hover or focus-within. The transition is dropped when the reader prefers reduced motion.",
  },
  {
    name: "accentColor",
    type: "TrueColor",
    default: "the resolved tone, neutral when untinted",
    description:
      "One hue for the edge and the icon chip. It is looked up in the literal class table, so an unlisted name is a missing background rather than a fallback.",
  },
  {
    name: "actions / actionLayout / actionClassName",
    type: "readonly ReactNode[] / inline | stacked / string",
    default: "empty array / inline / —",
    description:
      "Your controls in a trailing column that is absent while the list is empty. The kit gives it no role and no name, so a reader hears the controls, not a group. Stacked keeps full width down to the small breakpoint, then joins the row.",
  },
  {
    name: "contentClassName",
    type: "string",
    description:
      "Classes on the middle column, which is the flex child that takes the remaining width.",
  },
  {
    name: "variant",
    type: "SurfaceVariant",
    default: "elevated",
    description:
      "The shared surface treatment. Glass and liquid-glass carry a backdrop filter, which is a per-frame read-back on WebKitGTK rather than a GPU effect.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: "rounded-md",
    description:
      "The radius, and the only thing that decides how wide the accent edge is drawn. The token names do not match their Tailwind names: rounded-md is a 1rem radius and gives the edge a 4px strip.",
  },
  {
    name: "tone / color",
    type: "SurfaceTone",
    default: "none",
    description:
      "Either names the same thing; tone wins. The value reaches the surface, and after the accent rule reaches the edge and the chip too.",
  },
];

/**
 * The inherited Panel surface the page exposes a control for. Panel's own page
 * documents the whole interface; this table exists so that every attribute the
 * playground can print has a row here.
 */
export const PANEL_SURFACE_TABLE: PropDoc[] = [
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces at least the first nested-panel depth step, which is what keeps a tinted card visible on a background of the same hue.",
  },
  {
    name: "onClick",
    type: "MouseEventHandler",
    description:
      "Turns the card into one action, and with it the whole keyboard story below. A click that lands on one of your own controls stays theirs.",
  },
  {
    name: "clickable",
    type: "boolean",
    default: "true when onClick is present",
    description:
      "Overrides that. False on a card whose body owns the interaction — a form, a list of links — where announcing the whole card as one button would be wrong.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Removes the tab stop, the pointer answer and the activation, and sets aria-disabled and data-disabled. The translucent veil is a separate Panel choice.",
  },
  {
    name: "loading / skeletonLines",
    type: "boolean / number",
    default: "false / 3",
    description:
      "Bars in place of the body and aria-busy on the section. The bars carry no text, so there is nothing for a screen reader to be told about what is loading.",
  },
];

/**
 * Every prop name the two tables document, flattened out of the rows that group
 * related props onto one line. The snippet guard checks each one is printed by
 * some state of the stage, which is what keeps a table from quietly outliving the
 * controls that prove it.
 */
export const PRINTED_PROPS: readonly string[] = [...ACTION_PANEL_PROPS_TABLE, ...PANEL_SURFACE_TABLE].flatMap(
  (row) =>
    row.name
      .split("/")
      .map((name) => name.trim())
      .filter((name) => /^[a-zA-Z][a-zA-Z0-9]*$/.test(name)),
);

/** Unused today; kept so the type import is honest about what it guards. */
export type ActionPanelPropNames = keyof ActionPanelProps;
