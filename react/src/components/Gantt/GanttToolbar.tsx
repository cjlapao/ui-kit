import type { SurfaceTone } from "../../theme/Theme";
/**
 * GanttToolbar — the zoom control in the detached header.
 *
 * A compact pill: the six named spans (10 min / Hour / Day / Week / Month /
 * Quarter) as a segmented control, each jumping to its rung on the zoom
 * ladder, plus zoom-out / zoom-in buttons that step one rung at a time (the
 * ladder's 5- and 30-minute rungs are reachable only that way). The active
 * span lights up when the current rung is the one it names. The pill's
 * chrome (fill, border, backdrop) follows the Gantt's Panel surface variant,
 * via the shared surface-variant class set so it sits flush beside the
 * container.
 */

import React, { useMemo } from "react";
import classNames from "classnames";
import { useKitT } from "../../i18n";
import { getSurfaceVariantClasses } from "../../theme/Theme";
import type { SurfaceVariant } from "../../theme/Theme";
import type { GANTT_ZOOM_PRESET } from "../../../../common/gantt";
import Button from "../Button";

interface GanttToolbarProps {
  /** Gantt surface variant the pill should match. @default "elevated" */
  variant?: SurfaceVariant;
  tone?: SurfaceTone;
  zoom: number;
  presets: GANTT_ZOOM_PRESET[];
  /** Set the zoom to an absolute value (preset jumps). */
  onZoomTo: (value: number) => void;
  /** Step one rung along the ladder (fine +/−): factor > 1 zooms in. */
  onZoomBy: (factor: number) => void;
  /**
   * Grey out and block every control — the chart passes this while loading,
   * so the span can't be changed against data that isn't there yet.
   * @default false
   */
  disabled?: boolean;
}

/**
 * Nearest preset to a zoom value, by relative distance. Zoom sits on a
 * ladder rung, so a span is active only when its rung is the current one;
 * the unlabeled 5m/30m rungs sit far enough from every span to light none
 * of them up.
 */
function nearestPreset(zoom: number, presets: GANTT_ZOOM_PRESET[]): number | null {
  let best: GANTT_ZOOM_PRESET | null = null;
  let bestDist = Infinity;
  for (const p of presets) {
    const dist = Math.abs(Math.log(p.value / zoom)); // log distance = zoom symmetry
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  // Only snap the label when we're close (within ~15% of the preset).
  return best && bestDist < 0.15 ? best.value : null;
}

export const GanttToolbar: React.FC<GanttToolbarProps> = ({
  variant = "elevated",
  tone = "none",
  zoom,
  presets,
  onZoomTo,
  onZoomBy,
  disabled = false,
}) => {
  const t = useKitT();
  const ZOOM_LABELS: Record<string, string> = {
    "10 min": t("kit.gantt.zoom10min"),
    Hour: t("kit.gantt.zoomHour"),
    Day: t("kit.gantt.zoomDay"),
    Week: t("kit.gantt.zoomWeek"),
    Month: t("kit.gantt.zoomMonth"),
    Quarter: t("kit.gantt.zoomQuarter"),
  };
  const active = useMemo(() => nearestPreset(zoom, presets), [zoom, presets]);
  const chrome = useMemo(
    () => getSurfaceVariantClasses(variant, tone),
    [variant, tone],
  );

  return (
    <div
      data-gantt-toolbar
      className={classNames(
        "pointer-events-auto flex items-center gap-1 rounded-lg p-1",
        chrome,
      )}
    >
      <div className="flex items-center rounded-md bg-neutral-100 p-0.5 dark:bg-neutral-800">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={disabled}
            onClick={() => onZoomTo(p.value)}
            className={classNames(
              "rounded px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors",
              active === p.value
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-600 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200",
              disabled && "pointer-events-none cursor-not-allowed opacity-50",
            )}
          >
            {ZOOM_LABELS[p.label] ?? p.label}
          </button>
        ))}
      </div>
      <div className="mx-0.5 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />
      <Button variant="ghost" size="xs" disabled={disabled} onClick={() => onZoomBy(1 / 1.25)} aria-label={t("kit.gantt.zoomOut")}>
        <span className="text-xs font-semibold leading-none">−</span>
      </Button>
      <Button variant="ghost" size="xs" disabled={disabled} onClick={() => onZoomBy(1.25)} aria-label={t("kit.gantt.zoomIn")}>
        <span className="text-xs font-semibold leading-none">+</span>
      </Button>
    </div>
  );
};

GanttToolbar.displayName = "GanttToolbar";
