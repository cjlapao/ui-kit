import React from "react";
import classNames from "classnames";

import Pill from "../Pill";
import WorkflowStatusNode from "./WorkflowStatusNode";
import type { TrueColor } from "../../theme/Theme";
import { getStatusTokens, type WorkflowPalette } from "./statusTokens";
import { getSurfaceTokens, type WorkflowSurfaceTokens } from "./surfaces";

/** Falls back to the opaque token set so every piece renders standalone. */
const resolve = (surfaces?: WorkflowSurfaceTokens) =>
  surfaces ?? getSurfaceTokens(false);
import type { WorkflowCustomStatusMap, WorkflowStatus } from "./types";
import type { WorkflowPillPlacement, WorkflowRowFitting } from "./types";

/**
 * Quiet placeholder for "nothing here yet". The icon is the tracker's own
 * not-started node, so an empty view still reads as part of the timeline.
 */
export const WorkflowPlaceholder: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  palette: WorkflowPalette;
  surfaces?: WorkflowSurfaceTokens;
  className?: string;
}> = ({ title, subtitle, palette, surfaces, className }) => (
  <div
    className={classNames(
      "flex flex-col items-center justify-center gap-3 px-6 py-10 text-center",
      className,
    )}
  >
    <WorkflowStatusNode status="not_started" palette={palette} size="lg" />
    <div className="space-y-1">
      <p
        className={classNames(
          "text-sm font-semibold",
          resolve(surfaces).mutedText,
        )}
      >
        {title}
      </p>
      {subtitle && (
        <p
          className={classNames(
            "max-w-xs text-xs leading-5",
            resolve(surfaces).faintText,
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  </div>
);

/** Uppercase, letter-spaced section title used across every card. */
export const SectionTitle: React.FC<{
  children: React.ReactNode;
  surfaces?: WorkflowSurfaceTokens;
  className?: string;
}> = ({ children, surfaces, className }) => (
  <span
    className={classNames(
      "text-[10px] font-semibold uppercase tracking-widest",
      resolve(surfaces).faintText,
      className,
    )}
  >
    {children}
  </span>
);

/** Muted counter line that sits opposite a `SectionTitle`. */
export const SectionMeta: React.FC<{
  children: React.ReactNode;
  surfaces?: WorkflowSurfaceTokens;
  className?: string;
}> = ({ children, surfaces, className }) => (
  <span className={classNames("text-xs", resolve(surfaces).mutedText, className)}>
    {children}
  </span>
);

export interface WorkflowBadgeProps {
  children: React.ReactNode;
  status: WorkflowStatus;
  palette: WorkflowPalette;
  customStatuses?: WorkflowCustomStatusMap;
  /** Overrides the tint derived from `status`. */
  tone?: TrueColor;
  /**
   * Forwarded to `Pill`, which caps the pill and ellipsizes the label inside
   * it — the row's clamp mode uses it so a long badge cannot widen the row.
   */
  maxWidth?: number | string;
}

/** Badge pill whose tint follows the meaning of the status it belongs to. */
export const WorkflowBadge: React.FC<WorkflowBadgeProps> = ({
  children,
  status,
  palette,
  customStatuses,
  tone,
  maxWidth,
}) => {
  const tokens = getStatusTokens(status, palette, customStatuses);
  return (
    <Pill
      size="xs"
      uppercase
      tone={tone ?? tokens.pillTone}
      variant="outline"
      maxWidth={maxWidth}
      className={classNames(
        "shrink-0 font-medium",
        tone ? `bg-${tone}-100 dark:bg-${tone}-900` : tokens.pillFill,
      )}
    >
      {children}
    </Pill>
  );
};

/**
 * A clamp-mode badge is subordinate to the words beside it: past this width it
 * ellipsizes and the title keeps the line. Badges are short tokens by nature
 * (`2 FAILED`, `RETRYING`), so the cap only bites on the pathological ones.
 */
const BADGE_CLAMP_MAX_WIDTH = "10rem";

export interface WorkflowRowTextProps {
  title: React.ReactNode;
  /**
   * Selection styling belongs to the caller — a selected step is bold and in
   * `stepActiveColor`, which the row computes and the part must not know about.
   */
  titleClassName?: string;
  meta?: React.ReactNode;
  /** Colour and type only — the part owns the vertical rhythm. */
  metaClassName?: string;
  badge?: React.ReactNode;
  /** Overrides the tint the badge derives from `status`. */
  badgeTone?: TrueColor;
  /** Already normalized by the caller, as both row surfaces do today. */
  status: WorkflowStatus;
  palette: WorkflowPalette;
  customStatuses?: WorkflowCustomStatusMap;
  placement: WorkflowPillPlacement;
  fitting: WorkflowRowFitting;
  /**
   * Where a `side` placement leaves the badge: on the title's line, which is
   * where the rail's step row has always had it, or at the end of the row
   * after this block, which is where the detail panel's sub-step row has
   * always had it. `below` moves it out of either line onto its own.
   */
  badgeSlot: "title" | "row";
  /** Extra classes for the text block, e.g. the `flex-1` a row gives it. */
  className?: string;
}

/**
 * The words of a row: title, status badge, meta. One part for the rail's step
 * row and the detail panel's sub-step row, so the two cannot drift apart when
 * the badge moves or the copy gets clamped.
 *
 * The two axes stay independent on purpose — `placement` decides where the
 * badge lives, `fitting` decides whether any line may wrap — so a row is never
 * a fourth layout nobody chose.
 */
export const WorkflowRowText: React.FC<WorkflowRowTextProps> = ({
  title,
  titleClassName,
  meta,
  metaClassName,
  badge,
  badgeTone,
  status,
  palette,
  customStatuses,
  placement,
  fitting,
  badgeSlot,
  className,
}) => {
  const clamp = fitting === "clamp";

  // min-w-0 everywhere a flex child sits: a flex item's default min-width is
  // `auto`, so one long unbreakable word outruns `truncate` without it.
  const titleLine = (
    <span
      className={classNames(
        "min-w-0 text-sm",
        clamp && "truncate",
        titleClassName,
      )}
    >
      {title}
    </span>
  );

  const badgeLine = badge ? (
    <WorkflowBadge
      status={status}
      palette={palette}
      customStatuses={customStatuses}
      tone={badgeTone}
      maxWidth={clamp ? BADGE_CLAMP_MAX_WIDTH : undefined}
    >
      {badge}
    </WorkflowBadge>
  ) : null;

  // A line the data has no answer for is not reserved: clamp holds a row's
  // height against the copy that exists, which was the complaint.
  const metaLine = meta ? (
    <p
      className={classNames(
        "min-w-0 text-xs leading-5",
        clamp && "truncate",
        metaClassName,
      )}
    >
      {meta}
    </p>
  ) : null;

  if (placement === "below") {
    return (
      <div className={classNames("flex min-w-0 flex-col gap-1", className)}>
        {titleLine}
        {badgeLine}
        {metaLine}
      </div>
    );
  }

  return (
    <>
      <div className={classNames("min-w-0", className)}>
        {badgeSlot === "title" ? (
          <div
            className={classNames(
              "flex items-center gap-2",
              // Clamping means one line: wrapping is the other axis's answer.
              !clamp && "flex-wrap",
            )}
          >
            {titleLine}
            {badgeLine}
          </div>
        ) : (
          titleLine
        )}
        {meta && <div className="mt-1">{metaLine}</div>}
      </div>
      {badgeSlot === "row" ? badgeLine : null}
    </>
  );
};

/** Tiny uppercase label above its value — the OWNER / STARTED / SLA row. */
export const MetaField: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  surfaces?: WorkflowSurfaceTokens;
}> = ({ label, value, surfaces }) => (
  <div className="min-w-0">
    <SectionTitle surfaces={surfaces}>{label}</SectionTitle>
    <p className="mt-1 text-sm font-medium text-neutral-800 dark:text-neutral-100">
      {value}
    </p>
  </div>
);

/** A single `4 done` tally: bold count, muted label. */
export const Tally: React.FC<{
  count: number;
  label: string;
  surfaces?: WorkflowSurfaceTokens;
}> = ({ count, label, surfaces }) => (
  <span className="inline-flex items-center gap-1">
    <span className="font-semibold text-neutral-900 dark:text-white">
      {count}
    </span>
    <span className={resolve(surfaces).mutedText}>{label}</span>
  </span>
);
