import type { SurfaceTone } from "../../theme/Theme";
import type React from "react";
import type { TrueColor, ButtonVariant } from "../../theme/Theme";
import type {
  PanelVariant,
  PanelCorner,
  PanelPadding,
  PanelProps,
  PanelSpecularMode,
} from "../Panel";

export type { PanelVariant as WorkflowTrackerVariant };
export type { PanelCorner as WorkflowTrackerCorner };
export type { PanelPadding as WorkflowTrackerPadding };

/** The eight statuses the kit itself knows how to draw — see `statusTokens.ts`. */
export type BuiltInWorkflowStatus =
  | "done"
  | "in_progress"
  | "running"
  | "skipped"
  | "blocked"
  | "attention"
  | "failed"
  | "not_started";

/**
 * Every state a step (or sub-step) can be in: one of the eight built-ins, or
 * any key a `customStatuses` registration adds. Loosened rather than a closed
 * union so an app's own status compiles without a kit release — autocomplete
 * still offers the eight built-ins first. A string that is neither degrades
 * to `not_started` rather than throwing — see `normalizeStatus`.
 */
export type WorkflowStatus = BuiltInWorkflowStatus | (string & {});

/**
 * One consumer-registered status beyond the built-in eight: its own icon and
 * color, so an app can extend what the tracker draws without forking it.
 * Passed as `customStatuses={{ security: {...} }}` and referenced from a
 * step as `status: "security"`.
 */
export interface WorkflowCustomStatus {
  /** Shown in the legend, and anywhere the status needs spelling out. */
  label: string;
  /** A kit icon name, or your own element — the same convention as `WorkflowAction.leadingIcon`. */
  icon: string | React.ReactElement;
  color: TrueColor;
}

export type WorkflowCustomStatusMap = Record<string, WorkflowCustomStatus>;

export interface WorkflowSubStep {
  id: string;
  label: React.ReactNode;
  status: WorkflowStatus;
  /** Secondary line under the label, e.g. "Vendor uploading — 2 of 3 files received". */
  note?: React.ReactNode;
  /** Pill text. Tint is derived from `status` unless `badgeTone` overrides it. */
  badge?: React.ReactNode;
  badgeTone?: TrueColor;
  /** Right-aligned duration. Renders an em dash when omitted. */
  duration?: React.ReactNode;
}

/**
 * A quick action a step exposes — the kit `Button` row a gate-type step
 * renders in the rail and in the step detail card. It renders only while
 * the tracker is interactive through `onStepAction`.
 */
export interface WorkflowAction {
  id: string;
  label: React.ReactNode;
  /** Button tint. @default the tracker's `accentColor` */
  tone?: TrueColor;
  /**
   * Button treatment. The quiet `soft` default keeps the timeline calm;
   * override per action when it must read stronger.
   * @default "soft"
   */
  variant?: ButtonVariant;
  /** Kit icon name or a custom element, forwarded to `Button` untouched. */
  leadingIcon?: string | React.ReactElement;
  disabled?: boolean;
}

export interface WorkflowStep {
  /** Prevent selection, hover previews, and rail actions for this stage. */
  disabled?: boolean;
  id: string;
  label: React.ReactNode;
  status: WorkflowStatus;
  /** Pill text. Tint is derived from `status` unless `badgeTone` overrides it. */
  badge?: React.ReactNode;
  badgeTone?: TrueColor;
  /** Secondary line in the rail, e.g. "12m · 3 of 3 sub-steps". */
  meta?: React.ReactNode;
  /** Shown top-right of the detail panel while this step is the active one. */
  elapsed?: React.ReactNode;
  /** Paragraph under the detail-panel title. */
  description?: React.ReactNode;
  owner?: React.ReactNode;
  startedAt?: React.ReactNode;
  sla?: React.ReactNode;
  /** Rendered as a table in the detail panel, and nested in the rail, when active. */
  subSteps?: WorkflowSubStep[];
  /**
   * Free-form content for the details card — a second card stacked below the
   * step card while this step is the active one. The tracker only frames it
   * (shared card surface, `ScrollArea`, accessible name); the node keeps its
   * own headings and layout. The card is omitted when this is `null`,
   * `undefined` or `""`.
   */
  details?: React.ReactNode;
  /**
   * Quick actions (approve/decline/nudge…) for gate-type steps. Rendered as
   * a wrapping row of `xs` soft buttons under the step's meta line in the
   * rail, and in the step detail card's header — only while `onStepAction`
   * is supplied.
   */
  actions?: WorkflowAction[];
}

export interface WorkflowData {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  /**
   * Mark, logo or glyph shown beside the title. Any node — an `<img>`, an
   * inline SVG, a letter. It is clipped to `iconCorner`, so an image fills the
   * box without needing its own rounding.
   */
  icon?: React.ReactNode;
  /** Shows the "LIVE · read-only view" chip. */
  live?: boolean;
  /** Which step fills the detail panel. Falls back to the first in-progress step. */
  activeStepId?: string;
  steps: WorkflowStep[];
}

/** Copy overrides — every string the component renders on its own. */
export interface WorkflowTrackerLabels {
  progress: string;
  done: string;
  skipped: string;
  flagged: string;
  remaining: string;
  step: string;
  of: string;
  elapsed: string;
  owner: string;
  started: string;
  sla: string;
  subSteps: string;
  accepted: string;
  open: string;
  needsAttention: string;
  skippedSteps: string;
  live: string;
  empty: string;
  emptySubtitle: string;
  noActiveStep: string;
  /** Accessible name of the step-details card's scrollable region. */
  details: string;
  /** Accessible name of a step's quick-actions group. */
  quickActions: string;
  /**
   * Tail button that reveals the next page of sub-steps folded away by
   * `maxVisibleSubSteps`. `{count}` is replaced with the rows it will add.
   */
  showMore: string;
  /** Tail button that folds the sub-steps back behind `maxVisibleSubSteps`. */
  showLess: string;
  /** One-line note under a failed infinite-scroll page, beside the retry link. */
  loadMoreError: string;
  /** Accessible name of the sub-step page spinner in scroll mode. */
  loadingMore: string;
  /** Legend/sr-only copy for the eight built-ins. A `customStatuses` entry carries its own `label` instead. */
  statuses: Record<BuiltInWorkflowStatus, string>;
}

/**
 * Where a row's status badge sits against the row's title. Two axes, one knob:
 * placement answers *where*, `WorkflowRowFitting` answers *how much room*.
 *
 * - `"below"` — the badge takes its own line between the title and the meta.
 * - `"side"`  — the badge shares the title's line, inline after the words.
 */
export type WorkflowPillPlacement = "below" | "side";

/**
 * How a row's copy behaves when it runs out of width.
 *
 * - `"wrap"`  — the row grows to fit: today's behaviour, and the honest one
 *   when the words are the point.
 * - `"clamp"` — title, badge and meta each hold exactly one line and
 *   ellipsize, so a row's height stops answering to its content length.
 */
export type WorkflowRowFitting = "wrap" | "clamp";

export interface WorkflowTrackerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Make not_started stages non-interactive. Running and previously started
   * stages remain selectable unless individually disabled. @default false */
  disableFutureSteps?: boolean;
  /** The whole view. Defaults to the bundled `sampleWorkflow` fixture. */
  data?: WorkflowData;
  /** Tone for `done` / `in_progress` / `running`. @default "blue" */
  accentColor?: TrueColor;
  /** Tone for `attention`. @default "rose" */
  attentionColor?: TrueColor;
  /** Tone for `blocked`. @default "amber" */
  blockedColor?: TrueColor;
  /** Tone for `failed`. @default "red" */
  failedColor?: TrueColor;
  /**
   * Extra statuses beyond the built-in eight — each with its own icon and
   * color, registered once and referenced from any step's `status`. Shows up
   * in the legend after the built-ins, and counts toward the flagged tally.
   */
  customStatuses?: WorkflowCustomStatusMap;
  /** Tone for `skipped` / `not_started` and all muted chrome. @default "neutral" */
  mutedColor?: TrueColor;
  /**
   * Paint the completion readout in the kit's success green (`emerald`) once
   * every step is `done` — the expanded `Progress` bar and the collapsed `%`
   * pill together, and nothing else: the nodes, the running spinner, the
   * selection marker and the quick actions all keep wearing `accentColor`.
   * Off, both readouts follow `accentColor` at every stage. A run with a
   * `skipped` step never reaches 100%, so it stays on the accent.
   * @default true
   */
  autoProgressTone?: boolean;
  /**
   * Wash behind an expanded step row while the pointer is over it — every row
   * that can be clicked, the active one among them. A row that only describes
   * the pipeline — no `onStepSelect` — takes no wash at all, and a locked one
   * takes none either. `"auto"` follows `accentColor`, which still paints the
   * nodes, the running spinner, the selection marker and the quick actions; any
   * TrueColor overrides the hue. A `neutral` hue falls back to the kit's
   * neutral tile.
   * @default "auto"
   */
  stepHoverColor?: TrueColor | "auto";
  /**
   * Hue the active step's title is tinted with — the one the data names and
   * the details card is showing. The row is deliberately left out of it:
   * `stepHoverColor` paints the row, and selection belongs to the word that
   * names the step, bold and in this hue. `"auto"` follows `accentColor`; any
   * TrueColor overrides it, and `neutral` keeps the resting copy so bold alone
   * marks the row.
   * @default "auto"
   */
  stepActiveColor?: TrueColor | "auto";
  /**
   * Where a row's status badge sits against its title. `"below"` — its own
   * line under the title, the meta last: three lines when the step carries
   * all three. `"side"` — inline with the title, the layout the rail had
   * before the badge moved out of the words' way.
   * @default "below"
   */
  statusPillPlacement?: WorkflowPillPlacement;
  /**
   * How row copy behaves when it runs out of width. `"wrap"` — the row grows
   * to fit it. `"clamp"` — title, badge and meta each hold one line and
   * ellipsize, so row height stops answering to content length.
   * @default "wrap"
   */
  rowTextFitting?: WorkflowRowFitting;
  /** Surface treatment of the three cards. @default "outlined" */
  variant?: PanelVariant;
  /**
   * Tone the three cards are tinted with. Only the tinted/translucent Panel
   * variants (`tonal`, `subtle`, `glass`, `liquid-glass`) read it.
   * @default "neutral"
   */
  cardTone?: SurfaceTone;
  /**
   * Forces translucent inner surfaces (nested box, sub-step strip, node fills)
   * on or off. Defaults to on for the see-through variants — `glass`,
   * `liquid-glass`, `default`.
   */
  translucentSurfaces?: boolean;
  /**
   * Glass fill opacity for the `liquid-glass` variant, forwarded to `Panel`.
   * Defaults to `"light"` rather than Panel's `"frosted"`: a 45% fill leaves
   * muted text below AA over a busy backdrop.
   */
  glassOpacity?: PanelProps["glassOpacity"];
  /** Backdrop vibrancy for the `liquid-glass` variant, forwarded to `Panel`. */
  vibrancy?: PanelProps["vibrancy"];
  /** Specular highlight for the see-through variants, forwarded to `Panel`. */
  specularMode?: PanelSpecularMode;
  /** Forwarded to the cards' Panels — forces at least the first nested-panels
   * depth step so tinted cards stay visible on a matching background. See
   * Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Corner rounding of the three cards. Defaults to the Panel's own default. */
  corner?: PanelCorner;
  /**
   * Corner rounding of the title icon, on the same scale as the cards, so a
   * `rounded-full` mark and a `rounded-full` card agree. Defaults to the
   * Panel's own default.
   */
  iconCorner?: PanelCorner;
  /**
   * Inset inside each of the three cards. The tracker lays out its own
   * sections, so this defaults to `none`; raise it to loosen the cards.
   * @default "none"
   */
  padding?: PanelPadding;
  /** Max width of the whole tracker. @default 1180 */
  maxWidth?: number | string;
  /** Width of the left rail on `lg` and up. @default 360 */
  railWidth?: number | string;
  /** Stick the rail to the top of the viewport while the right column scrolls. */
  stickyRail?: boolean;
  /**
   * Fill the viewport height (from the tracker's own top to the viewport
   * bottom) on wide containers, so the page itself never grows. The step
   * details card absorbs the leftover space and scrolls internally through
   * `ScrollArea`; the rail scrolls inside its own card, which makes
   * `stickyRail` redundant while this is on. Drops away below the `@4xl`
   * container breakpoint — stacked layouts keep scrolling with the page.
   * @default false
   */
  fillHeight?: boolean;
  /**
   * Height reserved above the tracker by app chrome (a sticky page header,
   * say), subtracted from `100dvh` while `fillHeight` is on. Numbers become
   * `px`.
   * @default 0
   */
  fillHeightOffset?: number | string;
  /** Swaps the rail and detail cards for skeleton placeholders. */
  loading?: boolean;
  /** Rows in the rail skeleton. @default 6 */
  loadingRows?: number;
  /**
   * Sub-steps the rail shows in its nested box before the rest fold away.
   * Unset — or set past the count — and every sub-step renders, as before.
   * Applies to the rail's nested list only; the step detail panel always
   * shows the full table.
   */
  maxVisibleSubSteps?: number;
  /**
   * How the rail reveals the sub-steps past `maxVisibleSubSteps`.
   *
   * `"scroll"` (default) mirrors `ActivityFeed`'s `loadMode`: the nested box
   * is capped to the height of the first page and becomes a `ScrollArea` —
   * the kit's shared `useInfiniteScroll` watch keeps the tail in flight as
   * the reader nears it, so the box never grows. `"button"` folds the rest
   * behind a `Show more` tail that expands the box in place; `Show less`
   * folds them back.
   * @default "scroll"
   */
  subStepLoadMode?: "scroll" | "button";
  /**
   * Which end of the list the rail's first page keeps. `"reverse"`
   * (default) shows the newest tail and reveals the past; `"forward"`
   * shows the oldest head and reveals the future.
   * @default "reverse"
   */
  subStepOrder?: "reverse" | "forward";
  /**
   * Bring the run's live position into view: on mount, and whenever
   * `data.activeStepId` moves, the rail scrolls its own steps viewport to the
   * active step — and that step's nested box to its running sub-step — but only
   * where the region actually scrolls and the row is not already fully visible.
   * The box follows only until the reader scrolls it — a wheel, a drag, a touch
   * or an arrow key inside it hands the box over. The host's page never moves;
   * the rail's ref carries the same call on demand (`scrollToActive()`),
   * whatever this says.
   * @default true
   */
  followActiveStep?: boolean;
  /** Replaces the built-in placeholder shown when `steps` is empty. */
  emptyState?: React.ReactNode;
  /** @default true */
  showHeader?: boolean;
  /** @default true */
  showLegend?: boolean;
  /** Partial copy overrides. */
  labels?: Partial<WorkflowTrackerLabels>;
  /** When provided, timeline rows become buttons. */
  onStepSelect?: (stepId: string) => void;
  /** When provided, sub-step rows become buttons. */
  onSubStepSelect?: (stepId: string, subStepId: string) => void;
  /**
   * When provided, steps' `actions` render as quick-action buttons in the
   * rail and the step detail card. Without it the tracker stays read-only
   * and no action buttons appear anywhere.
   */
  onStepAction?: (stepId: string, actionId: string) => void;
}
