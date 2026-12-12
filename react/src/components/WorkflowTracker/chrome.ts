import type { SurfaceTone } from "../../theme/Theme";
import { useMemo } from "react";

import { DEFAULT_SURFACE_CORNER, type TrueColor } from "../../theme/Theme";
import type {
  PanelCorner,
  PanelPadding,
  PanelProps,
  PanelSpecularMode,
  PanelVariant,
} from "../Panel";
import {
  getSurfaceTokens,
  isTranslucentVariant,
  type WorkflowSurfaceTokens,
} from "./surfaces";
import type { WorkflowPalette } from "./statusTokens";
import type {
  WorkflowCustomStatusMap,
  WorkflowPillPlacement,
  WorkflowRowFitting,
  WorkflowTrackerLabels,
} from "./types";

/**
 * Shared plumbing for the tracker family: the composite and the standalone
 * parts (rail, step details, details) all derive chrome, labels and card
 * treatment through here, so a part used on its own is pixel-identical to
 * the same panel inside `<WorkflowTracker>`.
 */

/** Every string the tracker family renders on its own. */
export const DEFAULT_LABELS: WorkflowTrackerLabels = {
  progress: "Progress",
  done: "done",
  skipped: "skipped",
  flagged: "flagged",
  remaining: "remaining",
  step: "Step",
  of: "of",
  elapsed: "Elapsed",
  owner: "Owner",
  started: "Started",
  sla: "SLA",
  subSteps: "Sub-steps",
  accepted: "accepted",
  open: "open",
  needsAttention: "Needs attention",
  skippedSteps: "Skipped steps",
  live: "LIVE · read-only view",
  empty: "No steps yet",
  emptySubtitle: "Steps appear here as soon as the workflow starts.",
  noActiveStep: "No step selected",
  details: "Step details",
  quickActions: "Quick actions",
  showMore: "Show {count} more",
  showLess: "Show less",
  loadMoreError: "Couldn’t load more",
  loadingMore: "Loading more",
  statuses: {
    done: "Done",
    in_progress: "In progress",
    running: "Running",
    skipped: "Skipped",
    blocked: "Blocked",
    attention: "Attention",
    failed: "Failed",
    not_started: "Not started",
  },
};

/** The styling props the composite and every part share. */
export interface WorkflowTrackerStyleProps {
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
   * pill together, and nothing else. Off, both follow `accentColor` at every
   * stage. A run with a `skipped` step never reaches 100, so it stays accent.
   * @default true
   */
  autoProgressTone?: boolean;
  /**
   * Wash behind an expanded step row while the pointer is over it — every row
   * that can be clicked, the active one among them. A row that only describes
   * the pipeline — no `onStepSelect` — takes no wash at all, and a locked one
   * takes none either. `"auto"` follows `accentColor`; any TrueColor overrides
   * the hue. A `neutral` hue falls back to the kit's neutral tile.
   * @default "auto"
   */
  stepHoverColor?: TrueColor | "auto";
  /**
   * Hue the active step's title is tinted with — the one the data names and
   * the details card is showing. The row is deliberately left out of it:
   * `stepHoverColor` paints the row, and selection belongs to the word that
   * names the step. `"auto"` follows `accentColor`; `neutral` keeps the
   * resting copy, so bold alone marks the row.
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
  /** Surface treatment of the cards. @default "outlined" */
  variant?: PanelVariant;
  /** Tone the cards are tinted with (tinted/translucent variants only). @default "neutral" */
  cardTone?: SurfaceTone;
  /** Corner rounding of the cards. Defaults to the Panel's own default. */
  corner?: PanelCorner;
  /** Glass fill opacity, forwarded to `Panel`. @default "light" */
  glassOpacity?: PanelProps["glassOpacity"];
  /** Backdrop vibrancy for the `liquid-glass` variant, forwarded to `Panel`. */
  vibrancy?: PanelProps["vibrancy"];
  /** Specular highlight for the see-through variants, forwarded to `Panel`. */
  specularMode?: PanelSpecularMode;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Inset inside each card. The panels lay out their own sections. @default "none" */
  padding?: PanelPadding;
  /**
   * Forces translucent inner surfaces (nested box, sub-step strip, node
   * fills) on or off. Defaults to on for the see-through variants.
   */
  translucentSurfaces?: boolean;
}

export interface WorkflowChrome {
  translucent: boolean;
  palette: WorkflowPalette;
  surfaces: WorkflowSurfaceTokens;
  /** Resolved to `{}` when the caller passed none, so every reader can skip the null check. */
  customStatuses: WorkflowCustomStatusMap;
}

/**
 * The palette/surfaces memo the composite does today, shared with every
 * part. Glass cards need translucent inner surfaces; anything opaque reads
 * as a hole punched in the card — derived from `variant` unless overridden.
 */
export const useWorkflowChrome = ({
  accentColor = "blue",
  attentionColor = "rose",
  blockedColor = "amber",
  failedColor = "red",
  customStatuses = {},
  mutedColor = "neutral",
  variant = "outlined",
  translucentSurfaces,
}: WorkflowTrackerStyleProps): WorkflowChrome => {
  const translucent = translucentSurfaces ?? isTranslucentVariant(variant);
  const palette = useMemo<WorkflowPalette>(
    () => ({
      accent: accentColor,
      attention: attentionColor,
      blocked: blockedColor,
      failed: failedColor,
      muted: mutedColor,
      translucent,
    }),
    [accentColor, attentionColor, blockedColor, failedColor, mutedColor, translucent],
  );
  const surfaces = useMemo(() => getSurfaceTokens(translucent), [translucent]);
  return { translucent, palette, surfaces, customStatuses };
};

/** Merge partial copy overrides over the defaults. */
export const resolveLabels = (
  labelOverrides?: Partial<WorkflowTrackerLabels>,
): WorkflowTrackerLabels =>
  labelOverrides
    ? {
        ...DEFAULT_LABELS,
        ...labelOverrides,
        statuses: { ...DEFAULT_LABELS.statuses, ...labelOverrides.statuses },
      }
    : DEFAULT_LABELS;

/** The shared card treatment every `Panel` in the tracker family gets. */
export const buildCardProps = ({
  variant = "outlined",
  cardTone = "none",
  corner = DEFAULT_SURFACE_CORNER,
  glassOpacity = "light",
  vibrancy,
  specularMode,
  raisedSurface = false,
  padding = "none",
}: WorkflowTrackerStyleProps): PanelProps => ({
  variant,
  tone: cardTone,
  corner,
  glassOpacity,
  vibrancy,
  specularMode,
  raisedSurface,
  padding,
  scrollable: false,
});
