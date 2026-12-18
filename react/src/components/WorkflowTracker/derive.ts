import { isBuiltInStatus, normalizeStatus } from "./statusTokens";
import type { TrueColor } from "../../theme/Theme";
import type { WorkflowCustomStatusMap, WorkflowStep, WorkflowSubStep } from "./types";

export interface WorkflowTallies {
  done: number;
  skipped: number;
  flagged: number;
  remaining: number;
}

export interface WorkflowSubSummary {
  accepted: number;
  skipped: number;
  open: number;
}

export interface ResolvedActiveStep {
  step: WorkflowStep;
  /** 1-based position in `steps`. */
  index: number;
}

/** Share of steps in `done`, rounded to a whole percent. */
export const computeProgress = (steps: WorkflowStep[]): number => {
  if (steps.length === 0) {
    return 0;
  }
  const done = steps.filter(
    (step) => normalizeStatus(step.status) === "done",
  ).length;
  return Math.round((done / steps.length) * 100);
};

/**
 * The hue a finished run wears. `emerald` is the kit's success green — the same
 * one `DotStepper` and `CondensedStepper` default their `doneColor` to — so a
 * completed tracker agrees with the stepper sitting beside it.
 */
export const PROGRESS_COMPLETE_TONE: TrueColor = "emerald";

/**
 * The hue of the completion readout: the success green once every step is
 * `done`, the accent at every stage before that — or at every stage, with
 * `autoTone` off. One helper because the expanded bar and the collapsed `%`
 * pill are two renderings of a single reading; deriving it here is what keeps
 * them from disagreeing while the rail collapses.
 *
 * `skipped` never counts toward `progress`, so a run with a waived step sits
 * below 100 and keeps the accent. The colour agrees with the number printed
 * beside it: 86% never reads as finished.
 */
export const getProgressTone = (
  progress: number,
  accent: TrueColor,
  autoTone = true,
): TrueColor => (autoTone && progress >= 100 ? PROGRESS_COMPLETE_TONE : accent);

/** `blocked`, `attention`, `failed` and any `customStatuses` entry all count as flagged; everything else remains. */
export const computeTallies = (
  steps: WorkflowStep[],
  customStatuses?: WorkflowCustomStatusMap,
): WorkflowTallies => {
  const tallies: WorkflowTallies = {
    done: 0,
    skipped: 0,
    flagged: 0,
    remaining: 0,
  };

  steps.forEach((step) => {
    const status = normalizeStatus(step.status, customStatuses);
    switch (status) {
      case "done":
        tallies.done += 1;
        break;
      case "skipped":
        tallies.skipped += 1;
        break;
      case "attention":
      case "blocked":
      case "failed":
        tallies.flagged += 1;
        break;
      default:
        // A registered custom status is, by construction, one more "needs a
        // person" state — there's no quiet custom status today.
        if (isBuiltInStatus(status)) tallies.remaining += 1;
        else tallies.flagged += 1;
    }
  });

  return tallies;
};

export const computeSubSummary = (
  subSteps: WorkflowSubStep[] = [],
): WorkflowSubSummary => {
  const summary: WorkflowSubSummary = { accepted: 0, skipped: 0, open: 0 };

  subSteps.forEach((subStep) => {
    switch (normalizeStatus(subStep.status)) {
      case "done":
        summary.accepted += 1;
        break;
      case "skipped":
        summary.skipped += 1;
        break;
      default:
        summary.open += 1;
    }
  });

  return summary;
};

export const getAttentionSteps = (
  steps: WorkflowStep[],
  customStatuses?: WorkflowCustomStatusMap,
): WorkflowStep[] =>
  steps.filter((step) => {
    const status = normalizeStatus(step.status, customStatuses);
    return status === "attention" || status === "blocked" || status === "failed" || !isBuiltInStatus(status);
  });

export const getSkippedSteps = (steps: WorkflowStep[]): WorkflowStep[] =>
  steps.filter((step) => normalizeStatus(step.status) === "skipped");

/** `activeStepId` wins; otherwise the first in-progress step, otherwise the first step. */
export const resolveActiveStep = (
  steps: WorkflowStep[],
  activeStepId?: string,
): ResolvedActiveStep | undefined => {
  if (steps.length === 0) {
    return undefined;
  }

  const byId = steps.findIndex((step) => step.id === activeStepId);
  if (byId >= 0) {
    return { step: steps[byId], index: byId + 1 };
  }

  const inProgress = steps.findIndex(
    (step) => normalizeStatus(step.status) === "in_progress",
  );
  if (inProgress >= 0) {
    return { step: steps[inProgress], index: inProgress + 1 };
  }

  return { step: steps[0], index: 1 };
};
