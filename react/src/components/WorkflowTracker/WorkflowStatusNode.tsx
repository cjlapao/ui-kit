import React from "react";
import classNames from "classnames";

import { Check } from "../../icons/components/Check";
import { Close } from "../../icons/components/Close";
import { Pause } from "../../icons/components/Pause";
import { renderIcon } from "../../utils/renderIcon";
import { getStatusTokens, type WorkflowPalette } from "./statusTokens";
import type { WorkflowCustomStatusMap, WorkflowStatus } from "./types";

export type WorkflowNodeSize = "sm" | "md" | "lg";

/**
 * The disc, its glyph, and the geometry of its attention swell.
 *
 * The blur and spread are sized against the disc's own radius rather than
 * shared: a swell built for the 36px rail node would swamp a 16px sub-step dot,
 * and one sized for the dot would be invisible on the rail. Between them they
 * have to cover most of the radius — `spread + blur ≈ radius` — without crossing
 * it: the band leaves the rim at full strength, where it is indistinguishable
 * from the border's own hue, and the blur fades it out before the centre so the
 * disc keeps its own fill as a core. A spread that reaches the centre instead
 * turns the hollow running node into a solid disc of the status colour at the
 * peak of every cycle, and a blur too small for the radius reads as a thick
 * border rather than as glow.
 */
const sizeTokens: Record<
  WorkflowNodeSize,
  { node: string; glyph: string; glow: { blur: string; spread: string } }
> = {
  sm: { node: "h-4 w-4", glyph: "h-2.5 w-2.5", glow: { blur: "4px", spread: "1px" } },
  md: { node: "h-5 w-5", glyph: "h-3 w-3", glow: { blur: "6px", spread: "1.5px" } },
  lg: { node: "h-9 w-9", glyph: "h-5 w-5", glow: { blur: "11px", spread: "2.5px" } },
};

/** Dashed ring for `skipped` — drawn as SVG so the dashes stay even at 16px. */
const DashedRing: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
    <circle
      cx="10"
      cy="10"
      r="8.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeDasharray="3 2.7"
      strokeLinecap="round"
    />
  </svg>
);

/** The exclamation used by `attention` — the icon set has no bare "!" glyph. */
const AlertGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12 6.5a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Zm0 9.25a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z"
      fill="currentColor"
    />
  </svg>
);

export interface WorkflowStatusNodeProps {
  status: WorkflowStatus;
  palette: WorkflowPalette;
  customStatuses?: WorkflowCustomStatusMap;
  size?: WorkflowNodeSize;
  className?: string;
}

/**
 * The status glyph shared by the rail, the nested list, the sub-step table,
 * the summary cards and the legend. Purely decorative — the status is always
 * spelled out in adjacent text.
 *
 * A `running` node breathes: the accent swells inward from its own rim (the
 * `.status-node-pulse` rules in styles.css, the dot-scale twin of the pill's
 * and the panel's attention pulse). It used to be a sibling disc scaled to 2×
 * behind the node — an outward ripple that the sub-step list's scroll viewport
 * cut in half, because the rows sit flush against an `overflow-x: hidden`
 * edge. Painted into the node instead, the swell has nothing to overflow.
 */
export const WorkflowStatusNode: React.FC<WorkflowStatusNodeProps> = ({
  status,
  palette,
  customStatuses,
  size = "md",
  className,
}) => {
  const tokens = getStatusTokens(status, palette, customStatuses);
  const { node, glyph, glow } = sizeTokens[size];

  const pulsing = tokens.pulse;
  const pulseStyle: React.CSSProperties | undefined = pulsing
    ? ({
        // The rim's own hue, on the theme's side of it. The border stays
        // `border-{c}-500` in both themes, so the swell steps one rung away from
        // it: *lighter* than the rim in the dark theme, where the disc's fill is
        // near-black and a 500 band flattens into it, and *darker* in the light
        // theme, where a lighter band simply vanishes into the white core. The
        // pair the glyphs already use (`text-{c}-600 dark:text-{c}-400`); the
        // stylesheet picks the rung per theme and owns the alpha.
        "--status-node-glow": `var(--color-${tokens.tone}-600)`,
        "--status-node-glow-dark": `var(--color-${tokens.tone}-400)`,
        "--status-node-blur": glow.blur,
        "--status-node-spread": glow.spread,
      } as React.CSSProperties)
    : undefined;

  return (
    <span
      aria-hidden="true"
      data-workflow-status-node
      className={classNames("relative inline-flex shrink-0", node, className)}
    >
      <span
        className={classNames(
          "absolute inset-0 inline-flex h-full w-full items-center justify-center rounded-full",
          tokens.node,
          pulsing && "status-node-pulse",
        )}
        style={pulseStyle}
      >
        {tokens.glyph === "check" && (
          <Check className={classNames(glyph, tokens.glyphClass)} />
        )}
        {tokens.glyph === "pause" && (
          <Pause className={classNames(glyph, tokens.glyphClass)} />
        )}
        {tokens.glyph === "alert" && (
          <AlertGlyph className={classNames(glyph, tokens.glyphClass)} />
        )}
        {tokens.glyph === "close" && (
          <Close className={classNames(glyph, tokens.glyphClass)} />
        )}
        {tokens.glyph === "dashed" && (
          <DashedRing
            className={classNames("h-full w-full", tokens.glyphClass)}
          />
        )}
        {tokens.glyph === "custom" &&
          tokens.customIcon &&
          renderIcon(tokens.customIcon, size, classNames(glyph, tokens.glyphClass))}
      </span>
    </span>
  );
};

export default WorkflowStatusNode;
