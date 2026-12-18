/**
 * Everything the Detail Item Card playground and its two test files agree on, in
 * one place, so neither of them can quietly disagree with the component.
 *
 * What the file insists on, because `react/src/components/DetailItemCard.tsx`
 * really does it: the row becomes a `role="button"`, `tabIndex={0}` element with a
 * key handler only while `onClick` is set and `disabled` is not — a disabled row
 * loses its role, its tab stop and its handler together, which is why
 * `aria-disabled` is on an element no keyboard can reach. The collapsed detail
 * stays in the DOM (`grid-template-rows: 0fr → 1fr` is what animates it) and is
 * made unreachable with `inert` plus `aria-hidden`, not with `hidden`. The only
 * two sentences the component says by itself — "Expand details" and "Collapse
 * details" — are string literals, while every built-in catalog already holds both
 * under `kit.splitview.*`, where `SplitView` reads them. And with `variant="plain"`
 * the wrapper returns before `Panel` is ever rendered, so `corner`, `padding`,
 * `glassOpacity`, `vibrancy`, `transparency`, `specularMode` and `raisedSurface`
 * are accepted and then dropped on the floor.
 */
import type { ReactNode } from "react";
import { Pill, type SurfaceTone } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { C } from "../../shared/A11ySections";
import type { PlaygroundControlContext } from "../../shared/playground";
import type { PropDoc } from "../../shared/A11ySections";

/* ── stage attributes ─────────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-detail-item-stage";
export const ROOT_ATTR = "data-dic-stage";
export const FRAME_ATTR = "data-dic-frame";
export const CHROME_ATTR = "data-dic-chrome";
export const CAPTION_ATTR = "data-dic-caption";
/** The card under test. `DetailItemCardProps` extends `HTMLAttributes`, so the
 *  stage's own data attributes ride `...rest` onto the row div. */
export const CARD_ATTR = "data-dic-card";
export const LIST_ATTR = "data-dic-list";
export const ROW_ATTR = "data-dic-row";
export const TOGGLE_ATTR = "data-dic-toggle";
export const RESET_ATTR = "data-dic-reset";
export const REPORT_ATTR = "data-dic-report";

export const ROLE_REPORT = "data-dic-role";
export const STOPS_REPORT = "data-dic-stops";
export const TOGGLES_REPORT = "data-dic-toggles";
export const LABEL_REPORT = "data-dic-label";
export const REGION_REPORT = "data-dic-region";
export const ROWS_REPORT = "data-dic-rows";
export const CLICK_REPORT = "data-dic-click";
export const SURFACE_REPORT = "data-dic-surface";

export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  frame: `[${FRAME_ATTR}]`,
  chrome: `[${CHROME_ATTR}]`,
  caption: `[${CAPTION_ATTR}]`,
  card: `[${CARD_ATTR}]`,
  list: `[${LIST_ATTR}]`,
  rows: `[${ROW_ATTR}]`,
  toggle: `[${TOGGLE_ATTR}]`,
  reset: `[${RESET_ATTR}]`,
  reports: `[${REPORT_ATTR}]`,
} as const;

/* ── the content, fixed so a test can read it back ─────────────────────────── */

export const STRIP_CAPTION = "Deployment";
export const HEADLINE = "Services in this capsule";
export const SUBHEAD =
  "The card is the app's; the row, the disclosure and the details are the component's";
export const TOGGLE_TEXT = "Toggle the detail";
export const RESET_TEXT = "Start over";
export const LIST_CAPTION = "As a list — plain rows inside one card";
export const STAGE_HINT =
  "Click the row or press Enter on it while it has focus; the chevron is a separate button and its click never reaches the row.";

export const TITLE_DEFAULT = "orchestrator-api";
export const SUBTITLE_DEFAULT = "Deployed 12 minutes ago";
export const DESCRIPTION_DEFAULT = "Handles capsule lifecycle and scheduling.";
export const ICON_NAMES = ["Container", "ReverseProxy", "Database"] as const;
export const HERO_ICON = "Container";
export const DETAIL_COPY =
  "Everything in here is the expandable detail. It animates open to its natural height and is inert while collapsed.";
export const DETAIL_IMAGE = "image: ghcr.io/acme/orchestrator-api:2.14.0";
export const BADGE_TEXTS = ["Healthy", "2 warnings"] as const;

export interface Service {
  title: string;
  subtitle: string;
  description: string;
  icon: string;
}

/** The three rows the list scenario renders, in the order a reader meets them. */
export const SERVICES: Service[] = [
  {
    title: "orchestrator-api",
    subtitle: "Deployed 12 minutes ago",
    description: "Handles capsule lifecycle and scheduling.",
    icon: "Container",
  },
  {
    title: "reverse-proxy",
    subtitle: "Deployed 2 hours ago",
    description: "Terminates TLS and routes to each service.",
    icon: "ReverseProxy",
  },
  {
    title: "postgres",
    subtitle: "Deployed 3 days ago",
    description: "Primary datastore with nightly snapshots.",
    icon: "Database",
  },
];

/** The two pills, shared so the stage and the tests see the same badges. */
export function Badges({ size = "xs" }: { size?: "xs" | "sm" }) {
  return (
    <>
      {/* `PillTone` is `TrueColor`, so a badge names a colour and not a status:
          a green here has to be asked for as `emerald`, never as `success`. */}
      <Pill tone="emerald" size={size}>
        {BADGE_TEXTS[0]}
      </Pill>
      <Pill tone="amber" size={size}>
        {BADGE_TEXTS[1]}
      </Pill>
    </>
  );
}

/** The expandable detail, as the stage hands it. */
export const DETAIL_NODE: ReactNode = (
  <>
    <p>{DETAIL_COPY}</p>
    <p className="font-mono text-xs opacity-70">{DETAIL_IMAGE}</p>
  </>
);

/* ── what the rendered card is really doing ───────────────────────────────── */

export interface StageFacts {
  /** `role` on the row div — "button" only while the row is interactive. */
  role: string;
  /** `tabindex` on the row div. */
  tabIndex: string;
  /** Whether the row is named by its title. */
  labelled: boolean;
  /** `aria-disabled`, which survives the loss of every other attribute. */
  ariaDisabled: string;
  /** Focusable things inside the card: the row and the disclosure, nothing else. */
  stops: number;
  /** Buttons carrying `aria-expanded` — one, or none without children. */
  toggles: number;
  /** That button's `aria-label`, which is the component's own words. */
  toggleLabel: string;
  /** Its `aria-expanded`, verbatim. */
  toggleExpanded: string;
  /** `role="region"` blocks: the detail, when there is one. */
  regions: number;
  /** `aria-hidden` on that region. */
  regionHidden: string;
  /** `inert` on that region. */
  regionInert: string;
  /** Whether the region is labelled by the title too. */
  regionLabelled: boolean;
  /** Plain rows in the list scenario. */
  rows: number;
  /** Whether the detail's text is in the document at all. */
  detailInDom: boolean;
}

export const EMPTY_FACTS: StageFacts = {
  role: "",
  tabIndex: "",
  labelled: false,
  ariaDisabled: "",
  stops: 0,
  toggles: 0,
  toggleLabel: "",
  toggleExpanded: "",
  regions: 0,
  regionHidden: "",
  regionInert: "",
  regionLabelled: false,
  rows: 0,
  detailInDom: false,
};

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, [role="button"][tabindex="0"]';

/** Read the card back out of the DOM. Everything the caption and the report
 *  spans say comes through here, so neither can invent a fact. */
export function stageFactsOf(root: Element | null, detailText: string): StageFacts {
  if (!root) return EMPTY_FACTS;
  const card = root.querySelector(`[${CARD_ATTR}]`);
  const region = card?.querySelector('[role="region"]') ?? null;
  const toggle = card?.querySelector("button[aria-expanded]") ?? null;
  return {
    role: card?.getAttribute("role") ?? "",
    tabIndex: card?.getAttribute("tabindex") ?? "",
    labelled: card?.hasAttribute("aria-labelledby") === true,
    ariaDisabled: card?.getAttribute("aria-disabled") ?? "",
    // The row itself can be the tab stop, and `querySelectorAll` never returns
    // the element it is called on, so the row has to be counted by hand.
    stops: card
      ? card.querySelectorAll(FOCUSABLE).length + (card.matches(FOCUSABLE) ? 1 : 0)
      : 0,
    toggles: card ? card.querySelectorAll("button[aria-expanded]").length : 0,
    toggleLabel: toggle?.getAttribute("aria-label") ?? "",
    toggleExpanded: toggle?.getAttribute("aria-expanded") ?? "",
    regions: card ? card.querySelectorAll('[role="region"]').length : 0,
    regionHidden: region?.getAttribute("aria-hidden") ?? "",
    regionInert: region?.hasAttribute("inert") === true ? "present" : "",
    regionLabelled: region?.hasAttribute("aria-labelledby") === true,
    rows: root.querySelectorAll(`[${ROW_ATTR}]`).length,
    detailInDom: root.textContent?.includes(detailText) === true,
  };
}

/** The one honest sentence under the card, built from what was read back. */
export function captionOf(
  facts: StageFacts,
  options: { clickable: boolean; disabled: boolean; hasDetail: boolean },
): string {
  const role =
    facts.role === "button"
      ? `a button the keyboard can reach (tabindex ${facts.tabIndex}, named by its title)`
      : "not a control at all: no role, no tab stop, no key handler";
  const disabled = options.disabled
    ? " It is disabled, which takes the role, the tab stop and the handler away and leaves only aria-disabled on an element nothing can focus."
    : "";
  const detail = options.hasDetail
    ? facts.toggleExpanded === "true"
      ? `The detail is open${facts.regionInert === "present" ? " and reachable" : ""}, announced by a button that says “${facts.toggleLabel}”.`
      : `The detail is collapsed but still in the document — inert, aria-hidden, and waiting on a grid row that animates from 0fr.`
    : "There is no detail, so no disclosure is rendered at all.";
  return `The row is ${role}.${disabled} ${detail}`;
}

/* ── the API, in three tables ─────────────────────────────────────────────── */

export const DIC_CONTENT_PROPS: PropDoc[] = [
  {
    name: "title",
    type: "ReactNode",
    description:
      "The row's name. Required, rendered in a span that carries the id every other label on the card points at, and truncated — a long title is clipped, never wrapped.",
  },
  {
    name: "subtitle",
    type: "ReactNode",
    description:
      "A small bold line under the title. Rendered only when truthy, so an empty string is an absent subtitle rather than an empty one.",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "A second, quieter line under the subtitle, in the surface's body colour. Same truthiness gate.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "Drawn before the title through the icon registry at sm, so a string is a registry name. A name the registry does not know is not silence either: you get a grey tile holding the name's initial and a one-time console warning. An element is cloned and rendered as it stands — this component asks for it at sm and adds no classes of its own.",
  },
  {
    name: "badges",
    type: "ReactNode",
    description:
      "Whatever you want pinned to the row: Pills, counts, a menu. The component puts it somewhere and adds no semantics of its own.",
  },
  {
    name: "badgesAlignment",
    type: '"right" | "bottom" | "bottom-end"',
    default: '"right"',
    description:
      "Right stacks them in a column against the trailing edge; bottom and bottom-end wrap them under the text, flush or pushed to the end. Read where the row's own markup is built, which both branches render — so it holds at plain too.",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "The expandable detail. Its presence alone decides whether a disclosure button exists, so passing nothing is how you say this row has nothing to open.",
  },
];

export const DIC_BEHAVIOUR_PROPS: PropDoc[] = [
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description:
      "Where an uncontrolled card starts. Only consulted while expanded is left undefined; after that the card owns the answer.",
  },
  {
    name: "expanded",
    type: "boolean",
    description:
      "Hands the answer to the caller. Any boolean — including false — switches the card to controlled, and then only your state moves it.",
  },
  {
    name: "onToggle",
    type: "(expanded: boolean) => void",
    description:
      "Called with the next value on every disclosure click, in both modes: an uncontrolled card still announces what it just did to itself.",
  },
  {
    name: "onClick",
    type: "() => void",
    description:
      "Makes the whole row activatable: role=button, tabIndex 0, aria-labelledby the title, and Enter or Space while the row itself has focus. Takes no event, and without it none of that machinery is installed.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Greys the row, sets aria-disabled and disables the disclosure — and removes the role, the tab stop and the key handler, so a disabled row is not merely refused, it is unreachable.",
  },
];

export const DIC_SURFACE_PROPS: PropDoc[] = [
  {
    name: "variant",
    type: "DetailItemCardVariant",
    default: '"plain"',
    description:
      "Plain renders the row inside a bare div; anything else wraps it in a Panel of that treatment. Plain is the default because this is a list row, not a card.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "The palette colour. With a variant it tints the Panel; plain, it only picks the accent the disclosure button and the focus ring use.",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "The Panel's radius, or auto for the theme's container corner. Ignored by a plain row, which inherits its parent's rounding.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"sm"',
    description:
      "The Panel's inner padding. Ignored by a plain row — the row's own spacing is its own classes.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    description:
      "How see-through a glass variant is — frosted, light, clear, or a raw number. Panel's own default is frosted, so leaving this out is a decision rather than an absence. Forwarded to Panel, so a plain row never sees it.",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description:
      "Rewrites the variant's own fill alpha. Left undefined by the component, so the treatment keeps whatever it chose.",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description:
      "The blur behind a glass surface — low, medium, high, or a raw number. Panel's own default is medium, and the blur itself is Panel's, not this row's. Forwarded to Panel, so a plain row never sees it.",
  },
  {
    name: "specularMode",
    type: "PanelSpecularMode",
    description:
      "The glass edge highlight. Forwarded to Panel, so a plain row never sees it.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces the first nested-panels depth step on the body Panel, which is what keeps a tinted card visible when its background carries the same tint. Forwarded to Panel, so a plain row never sees it.",
  },
];

/** Every surface prop the wrapper hands to Panel and therefore drops for plain. */
export const DROPPED_WHEN_PLAIN = [
  "corner",
  "padding",
  "glassOpacity",
  "transparency",
  "vibrancy",
  "specularMode",
  "raisedSurface",
];

/* ── what a screen reader is actually handed ──────────────────────────────── */

export interface LabelRow {
  node: string;
  said: string;
  when: string;
}

export const DIC_LABELS: LabelRow[] = [
  {
    node: "div",
    said: 'role="button" with tabindex="0"',
    when: "the row, and only while onClick is set and disabled is not — the APG answer to a card too rich to be a real button",
  },
  {
    node: "div",
    said: 'aria-labelledby pointing at the title',
    when: "the interactive row, so the card is announced by the one line a caller has to supply",
  },
  {
    node: "div",
    said: "nothing at all",
    when: "the same row once disabled is on: aria-disabled survives, the role, the tab stop and the key handler do not",
  },
  {
    node: "button",
    said: '"Expand details" / "Collapse details" as its aria-label',
    when: "the disclosure, which also carries aria-expanded and aria-controls pointing at the detail",
  },
  {
    node: "div",
    said: 'role="region" labelled by the title',
    when: "the detail, so an open block is a landmark a reader can navigate to rather than a pile of paragraphs",
  },
  {
    node: "div",
    said: 'aria-hidden="true" and inert',
    when: "the same region while collapsed — still in the document, still animating, and unreachable by keyboard or reader, which is the honest way to keep a transition",
  },
  {
    node: "span",
    said: "no role and no name",
    when: "the subtitle and the description: two lines a reader hears as prose inside whatever the row happens to be",
  },
  {
    node: "div",
    said: "no list semantics",
    when: "the badges, or a list of plain rows: nothing counts the items, and nothing says a row can be opened",
  },
];

export interface KeyRow {
  keys: string[];
  action: ReactNode;
}

/** Only what the file really installs — and it installs exactly two branches. */
export const DIC_KEYS: KeyRow[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the row, but only while it is interactive: the tab stop is installed in the same expression as the role. The disclosure chevron is a button of its own, so a row with details is two stops, not one.",
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Fires <C>onClick</C> while the row itself has focus. The handler starts with{" "}
        <C>event.target !== event.currentTarget</C> and returns, which is what stops the
        disclosure button or a badge link from activating the row behind it.
      </>
    ),
  },
  {
    keys: ["Space"],
    action: (
      <>
        The same as Enter, including the <C>preventDefault</C> that keeps the page from
        scrolling out from under the activation. There is no key for the disclosure: the
        chevron is a real <C>button</C> and needs none.
      </>
    ),
  },
];

/** What no key does, said in the same table so nobody has to discover it. */
export const DIC_KEYLESS: KeyRow[] = [
  {
    keys: ["—"],
    action: (
      <>
        No key opens or closes the detail, no Escape closes it, and no arrow moves between
        rows. A list of these cards is not a list, its rows are not a menu, and a row that
        is <C>disabled</C> has been taken out of the tab order rather than announced as
        unavailable.
      </>
    ),
  },
];

/* ── the strings the component says in its own voice ───────────────────────── */

export interface CopyRow {
  text: string;
  where: string;
  note: string;
}

export const HARD_CODED_COPY: CopyRow[] = [
  {
    text: "Expand details",
    where: "the disclosure button's aria-label while the detail is closed",
    note:
      "a string literal in a component that never asks the dictionary for anything, while " +
      "kit.splitview.expandDetails already holds it in five languages for SplitView",
  },
  {
    text: "Collapse details",
    where: "the same button's aria-label once the detail is open",
    note:
      "the other literal, and the only other sentence this file owns — everything else on " +
      "screen came from the caller's props",
  },
];

/** Verbatim lines from the component; the snippet test checks each against it. */
export const LITERALS_EXCERPTS: string[] = [
  "const interactive = Boolean(onClick) && !disabled;",
  "if (event.target !== event.currentTarget) return;",
  'if (event.key === "Enter" || event.key === " ") {',
  'role={interactive ? "button" : undefined}',
  "tabIndex={interactive ? 0 : undefined}",
  "aria-labelledby={interactive ? titleId : undefined}",
  "aria-disabled={disabled || undefined}",
  'srLabel={isExpanded ? "Collapse details" : "Expand details"}',
  "aria-expanded={isExpanded}",
  "aria-controls={detailId}",
  'const hasDetails = Boolean(children);',
  'const isControlled = typeof expanded === "boolean";',
  'style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}',
  'role="region"',
  "aria-labelledby={titleId}",
  "aria-hidden={!isExpanded || undefined}",
  "{...(isExpanded ? {} : ({ inert: true } as Record<string, unknown>))}",
  'if (variant === "plain") {',
  'variant = "plain",',
  'tone: surfaceTone = "none",',
  "padding = \"sm\",",
  "raisedSurface = false,",
  "defaultExpanded = false,",
  'badgesAlignment = "right",',
];

/** Verbatim lines from the theme, which owns the surface defaults this card borrows. */
export const THEME_EXCERPTS: string[] = [
  'export const DEFAULT_SURFACE_CORNER: Exclude<SurfaceCorner, "auto"> =',
  '"rounded-md";',
  "export const SURFACE_PADDINGS = [\"none\", ...CONTROL_SIZES] as const;",
  "export const PLAIN_SURFACE_VARIANTS = [...SURFACE_VARIANTS, \"plain\"] as const;",
];

/** Verbatim lines from the sibling that does translate the same two sentences. */
export const SPLITVIEW_EXCERPTS: string[] = [
  't("kit.splitview.collapseDetails")',
  't("kit.splitview.expandDetails")',
];

export const LITERALS_CODE = [
  "// react/src/components/DetailItemCard.tsx — in the component's own voice",
  'srLabel={isExpanded ? "Collapse details" : "Expand details"}',
  "const interactive = Boolean(onClick) && !disabled;",
  'role={interactive ? "button" : undefined}',
  "tabIndex={interactive ? 0 : undefined}",
  "if (event.target !== event.currentTarget) return;",
  "// and what it does with a detail it never unmounts:",
  'style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}',
  "{...(isExpanded ? {} : ({ inert: true } as Record<string, unknown>))}",
].join("\n");

/* ── the words this card says, and the ones it cannot ──────────────────────── */

export const EXPAND_LABEL = "Expand details";
export const COLLAPSE_LABEL = "Collapse details";

/* ── the surface knobs the schema's union cannot type ──────────────────────── */

export function TONE_CONTROL({ state, set }: PlaygroundControlContext) {
  return (
    <SurfaceToneSwatches
      value={(typeof state.tone === "string" ? state.tone : "none") as SurfaceTone}
      onSelect={(next) => set("tone", next)}
    />
  );
}
