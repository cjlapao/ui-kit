/* ──────────────────────────────────────────────────────────────────────────────────
 * The Workflow Tracker page's one source of truth for what it hands the component.
 *
 * A workflow here is plain data (`RawWorkflow`): the preview mounts it, the Code view
 * prints it, and the stage reads it back out of the rendered DOM. `details` is stored
 * as the string the reader sees and turned into a node by `detailsNode`, so the
 * snippet and the pixels cannot disagree about what the details card says.
 *
 * Every selector below is something `react/src/components/WorkflowTracker/` actually
 * writes — `li[aria-current="step"]`, `ul[class*="space-y-2.5"]`, `role="group"`,
 * `data-workflow-status-node` — and the snippet test greps the component for each one.
 * Where the component writes no hook, there is no selector: the tail button is found
 * by its `labels.showMore` text, not by a class the kit does not own.
 * ────────────────────────────────────────────────────────────────────────────── */

import { CustomIcon } from "@cjlapao/ui-kit";
import type {
  TrueColor,
  WorkflowCustomStatus,
  WorkflowCustomStatusMap,
  WorkflowData,
  WorkflowStep,
  WorkflowSubStep,
  WorkflowTrackerLabels,
} from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";

/* ── the stage's own handles ─────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-workflow-stage";
export const ROOT_ATTR = "data-workflow-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";

export const RAIL_REPORT = "rail";
export const STEP_REPORT = "step";
export const SUBSTEPS_REPORT = "substeps";
export const DETAILS_REPORT = "details";
export const ROLLUPS_REPORT = "rollups";
/** The echo of the last click — the stage's own record, not the component's. */
export const LAST_REPORT = "last";

/**
 * Selectors for the parts the component actually emits. Each string is something a
 * file under `react/src/components/WorkflowTracker/` writes; the snippet test asserts
 * every one of them is still in the source.
 */
export const SELECTORS = {
  /** The wrapper the page owns — the tracker itself gets no class of ours. */
  root: `[${ROOT_ATTR}]`,
  /** The composite root publishes `aria-busy` only while loading. */
  busy: `[${ROOT_ATTR}] [aria-busy="true"]`,
  /** A card: every `Panel` in the family renders a `<section>`. */
  card: `[${ROOT_ATTR}] section`,
  /** Rail steps: `<ol>` of `<li>`, the active one carrying `aria-current="step"`. */
  step: `[${ROOT_ATTR}] ol > li`,
  activeStep: `[${ROOT_ATTR}] ol > li[aria-current="step"]`,
  disabledStep: `[${ROOT_ATTR}] ol > li[data-disabled]`,
  /** Rail rows are `<button>`s only when `onStepSelect` is supplied. */
  stepButton: `[${ROOT_ATTR}] ol > li > div > button`,
  /** The rail's nested sub-step box: its rows are the only `space-y-2.5` list. */
  subStepRow: `[${ROOT_ATTR}] ul[class*="space-y-2.5"] > li`,
  subStepButton: `[${ROOT_ATTR}] ul[class*="space-y-2.5"] > li button`,
  /** The row the run is on inside the nested box - what the follower scrolls
   *  to. `WorkflowTimeline` stamps it with the two statuses that also make the
   *  label bold, so one decision marks both. */
  liveSubStep: `[${ROOT_ATTR}] ul[class*="space-y-2.5"] > li[data-workflow-substep-live]`,
  /** The step detail card's sub-step table — the only `divide-y` list. */
  tableRow: `[${ROOT_ATTR}] ul[class*="divide-y"] > li`,
  /** The one data attribute the component writes; purely decorative glyph. */
  node: `[data-workflow-status-node]`,
  /** Legend rows — the only flex-wrap list with that gap pair. */
  legendItem: `[${ROOT_ATTR}] ul[class*="gap-x-4"] > li`,
  /** Quick actions: one `role="group"` per step that has actions, and only with `onStepAction`. */
  actions: `[${ROOT_ATTR}] [role="group"]`,
  actionButton: `[${ROOT_ATTR}] [role="group"] button`,
  /** The details card's scroll region, named by `labels.details`. */
  detailsRegion: `[${ROOT_ATTR}] [role="region"]`,
  /** The two infinite-scroll tail slots the nested box owns. */
  scrollError: `[data-slot="workflow-substeps-scroll-error"]`,
  scrollLoading: `[data-slot="workflow-substeps-scroll-loading"]`,
  /** Skeletons: rail, header and detail, all `animate-pulse`. */
  skeleton: `[${ROOT_ATTR}] [class*="animate-pulse"]`,
  /** The rail header's progress bar — `aria-valuenow` is the derived percentage. */
  progressbar: `[${ROOT_ATTR}] [role="progressbar"]`,
  /** The LIVE chip's own copy comes from `labels.live`. */
  header: `[${ROOT_ATTR}] header`,
} as const;

/* ── the workflows ───────────────────────────────────────────────────────────── */

/** A step as stored: `details` is the prose, and `detailsNode` is the only way to a node. */
export interface RawStep {
  id: string;
  label: string;
  status: string;
  badge?: string;
  meta?: string;
  elapsed?: string;
  description?: string;
  owner?: string;
  startedAt?: string;
  sla?: string;
  disabled?: boolean;
  details?: string;
  subSteps?: WorkflowSubStep[];
  actions?: { id: string; label: string; tone?: TrueColor; disabled?: boolean }[];
}

export interface RawWorkflow {
  eyebrow: string;
  title: string;
  live: boolean;
  activeStepId?: string;
  steps: RawStep[];
}

/** The class the details node brings with it — the tracker only frames the card. */
export const DETAILS_CLASS = "block px-5 py-4 text-sm leading-6 text-neutral-600 dark:text-neutral-300";

/** One prose line per step that has a details card, keyed `preset:stepId`. */
export const DETAILS: Record<string, string> = {
  "onboarding:insurance":
    "The liability certificate expired on 12 Aug. A reminder went to the vendor compliance contact, and the underwriter quote is still pending.",
  "onboarding:questionnaire":
    "The reviewer is cross-checking the subprocessor list against the master agreement. Uploads appear here as the vendor submits them.",
  "release:canary":
    "Two pods are taking 5 % of traffic behind the canary ingress. Error budget burn is inside the alert threshold so far.",
  "release:integration":
    "Three suites failed on the same fixture: the queue consumer asserts on a message ordering the producer never promised.",
  "incident:mitigation":
    "The rate limiter is deployed but the retry storm is still feeding itself. Waiting on the client team to disable their backoff override.",
  "single:import":
    "The importer runs in 500-row batches and checkpoints after each one, so a failed run resumes where it stopped.",
  "complete:go_live":
    "Every gate closed inside the three-day target; the subprocessor list was the last thing to land. Nothing is outstanding on this vendor.",
};

/** Wrap the stored prose the way the examples do: the tracker frames, the node lays out. */
export const detailsNode = (preset: WorkflowId, stepId: string) => {
  const text = DETAILS[`${preset}:${stepId}`];
  if (!text) return undefined;
  return <p className={DETAILS_CLASS}>{text}</p>;
};

const subStep = (
  id: string,
  label: string,
  status: string,
  extra: Partial<WorkflowSubStep> = {},
): WorkflowSubStep => ({ id, label, status, ...extra });

const ONBOARDING_SUBSTEPS: WorkflowSubStep[] = [
  subStep("data_handling", "Data handling policy", "done", { badge: "Accepted", duration: "5m" }),
  subStep("pentest", "Penetration test report", "done", { badge: "Accepted", duration: "8m" }),
  subStep("soc2", "SOC 2 Type II evidence", "done", { badge: "Accepted", duration: "11m" }),
  subStep("subprocessors", "Subprocessor list", "running", {
    badge: "Running",
    note: "Vendor uploading - 2 of 3 files received",
  }),
  subStep("incident_plan", "Incident response plan", "skipped", {
    badge: "Skipped",
    note: "Covered by master agreement section 7",
  }),
  subStep("continuity", "Business continuity plan", "not_started"),
];

const CANARY_SUBSTEPS: WorkflowSubStep[] = [
  subStep("image", "Image promoted", "done", { badge: "Accepted", duration: "2m" }),
  subStep("migrate", "Schema migration", "done", { badge: "Accepted", duration: "41s" }),
  subStep("seed", "Cache warm-up", "done", { badge: "Accepted", duration: "3m" }),
  subStep("traffic", "5 % traffic shift", "running", {
    badge: "Running",
    note: "Error rate 0.2 % against a 1 % budget",
  }),
  subStep("smoke", "Synthetic smoke suite", "not_started"),
  subStep("slo", "SLO soak, 30 minutes", "not_started"),
];

const IMPORT_SUBSTEPS: WorkflowSubStep[] = [
  subStep("parse", "Parse the uploaded CSV", "done", { badge: "Accepted", duration: "4m 12s" }),
  subStep("dedupe", "Deduplicate against the registry", "running", {
    badge: "Running",
    note: "312 000 of 1 200 000 rows compared",
  }),
  subStep("enrich", "Enrich with geo data", "not_started"),
];

/** Every sub-step of a closed questionnaire — accepted, each with its duration. */
const CLOSED_SUBSTEPS: WorkflowSubStep[] = [
  subStep("data_handling", "Data handling policy", "done", { badge: "Accepted", duration: "5m" }),
  subStep("pentest", "Penetration test report", "done", { badge: "Accepted", duration: "8m" }),
  subStep("soc2", "SOC 2 Type II evidence", "done", { badge: "Accepted", duration: "11m" }),
  subStep("subprocessors", "Subprocessor list", "done", { badge: "Accepted", duration: "1d" }),
  subStep("incident_plan", "Incident response plan", "done", { badge: "Accepted", duration: "22m" }),
  subStep("continuity", "Business continuity plan", "done", { badge: "Accepted", duration: "19m" }),
];

/** The workflows the playground can put on screen. */
export type WorkflowId =
  | "onboarding"
  | "release"
  | "incident"
  | "complete"
  | "single"
  | "long_substeps"
  | "empty";

const RAW_WORKFLOWS: Record<WorkflowId, RawWorkflow> = {
  onboarding: {
    eyebrow: "VENDOR ONBOARDING - REQ-4128",
    title: "Northwind Logistics GmbH",
    live: true,
    steps: [
      { id: "intake", label: "Request submitted", status: "done", meta: "2m" },
      {
        id: "duplicate_check",
        label: "Duplicate check",
        status: "skipped",
        badge: "Not needed",
        meta: "No match in the registry",
      },
      { id: "sanctions", label: "Sanctions screening", status: "done", meta: "4m" },
      {
        id: "insurance",
        label: "Insurance certificates",
        status: "attention",
        badge: "Needs attention",
        meta: "1h 06m - liability certificate expired 12 Aug",
        details: DETAILS["onboarding:insurance"],
        actions: [
          { id: "review", label: "Review" },
          { id: "remind", label: "Remind vendor", tone: "amber" },
        ],
      },
      {
        id: "questionnaire",
        label: "Security questionnaire",
        status: "in_progress",
        badge: "In progress",
        meta: "24m - 3 of 6 sub-steps",
        elapsed: "24m",
        description:
          "The vendor is completing the long-form questionnaire. Each sub-step unlocks once its evidence file is accepted by the reviewer.",
        owner: "D. Okafor",
        startedAt: "19 Aug - 09:12",
        sla: "Due in 6h",
        details: DETAILS["onboarding:questionnaire"],
        subSteps: ONBOARDING_SUBSTEPS,
      },
      {
        id: "legal",
        label: "Legal review",
        status: "blocked",
        badge: "Blocked",
        meta: "Waiting on Legal - queued 2d",
        actions: [{ id: "nudge", label: "Nudge Legal", tone: "violet" }],
      },
      { id: "banking", label: "Banking details", status: "not_started", disabled: true },
      { id: "provisioning", label: "System provisioning", status: "not_started" },
      { id: "go_live", label: "Go-live", status: "not_started" },
    ],
  },
  release: {
    eyebrow: "RELEASE PIPELINE - v2.14.0",
    title: "orchestrator-api",
    live: true,
    steps: [
      { id: "commit", label: "Commit pushed", status: "done", meta: "0m" },
      { id: "unit_tests", label: "Unit tests", status: "done", meta: "3m 41s - 812 passed" },
      {
        id: "canary",
        label: "Canary build",
        status: "shipping",
        badge: "Shipping",
        meta: "6m - 4 of 6 sub-steps",
        elapsed: "6m",
        details: DETAILS["release:canary"],
        subSteps: CANARY_SUBSTEPS,
      },
      {
        id: "integration",
        label: "Integration suite",
        status: "failed",
        badge: "Failed",
        meta: "12m - 3 suites red",
        details: DETAILS["release:integration"],
        actions: [
          { id: "retry", label: "Retry suite" },
          { id: "rollback", label: "Roll back", tone: "red" },
        ],
      },
      {
        id: "rollout",
        label: "Production rollout",
        status: "in_progress",
        badge: "In progress",
        meta: "Queued behind the failed suite",
        description:
          "The rollout holds while a red integration suite is being triaged; the approval gate below it stays closed until it goes green.",
        owner: "Release bot",
        startedAt: "queued 14:02",
        sla: "Window closes 18:00",
      },
      { id: "approval", label: "Change approval", status: "blocked", badge: "Blocked", meta: "One reviewer outstanding" },
      { id: "checks", label: "Post-deploy checks", status: "not_started" },
    ],
  },
  incident: {
    eyebrow: "INCIDENT - INC-2291",
    title: "Checkout latency, EU-West",
    live: true,
    steps: [
      { id: "declare", label: "Incident declared", status: "done", meta: "18:04" },
      { id: "triage", label: "Triage", status: "done", meta: "6m - p1" },
      {
        id: "mitigation",
        label: "Mitigation",
        status: "attention",
        badge: "Needs attention",
        meta: "42m - rate limiter deployed, retry storm ongoing",
        details: DETAILS["incident:mitigation"],
        actions: [
          { id: "page", label: "Page on-call", tone: "rose" },
          { id: "escalate", label: "Escalate", tone: "red" },
        ],
      },
      { id: "rollback", label: "Rollback", status: "skipped", badge: "Skipped", meta: "Deploy was a config change" },
      { id: "comms", label: "Customer comms", status: "blocked", badge: "Blocked", meta: "Waiting on Legal copy" },
      { id: "postmortem", label: "Postmortem", status: "not_started" },
    ],
  },
  complete: {
    eyebrow: "VENDOR ONBOARDING - REQ-3980",
    title: "Meridian Freight SA",
    live: false,
    activeStepId: "go_live",
    steps: [
      { id: "intake", label: "Request submitted", status: "done", meta: "1m" },
      { id: "sanctions", label: "Sanctions screening", status: "done", meta: "3m" },
      {
        id: "questionnaire",
        label: "Security questionnaire",
        status: "done",
        meta: "2d - 6 of 6 sub-steps",
        subSteps: CLOSED_SUBSTEPS,
      },
      { id: "insurance", label: "Insurance certificates", status: "done", meta: "1d 4h" },
      { id: "banking", label: "Banking details", status: "done", meta: "6m" },
      {
        id: "go_live",
        label: "Go-live",
        status: "done",
        badge: "Complete",
        meta: "40m - the vendor is live",
        elapsed: "2d 4h",
        description:
          "The whole run closed: this is the state the completion bar turns green in, whatever hue the steps are drawn with.",
        owner: "Onboarding desk",
        startedAt: "Mon 09:12",
        sla: "Closed inside the 3-day target",
        details: DETAILS["complete:go_live"],
      },
    ],
  },
  single: {
    eyebrow: "IMPORT JOB - 41",
    title: "Contact import",
    live: false,
    steps: [
      {
        id: "import",
        label: "Import 1.2M contacts",
        status: "in_progress",
        badge: "Running",
        meta: "1m 40s - 1 of 3 sub-steps",
        elapsed: "1m 40s",
        description: "A single long-running step: the tracker still derives every tally from the one step it has.",
        owner: "Batch runner",
        startedAt: "11:52",
        details: DETAILS["single:import"],
        subSteps: IMPORT_SUBSTEPS,
      },
    ],
  },
  long_substeps: {
    eyebrow: "BATCH PROCESSING - SCROLL TEST",
    title: "Long sub-step run",
    live: true,
    activeStepId: "process",
    steps: [{
      id: "process",
      label: "Process records",
      status: "running",
      subSteps: Array.from({ length: 30 }, (_, index) => ({
        id: `record_${index + 1}`,
        label: `Process record ${index + 1}${index === 14 ? " (active)" : ""}`,
        status: index < 14 ? "done" : index === 14 ? "running" : "not_started",
      })),
    }],
  },
  empty: {
    eyebrow: "ONBOARDING - NOT STARTED",
    title: "Acme Robotics Ltd",
    live: false,
    steps: [],
  },
};

export const WORKFLOW_LABELS: Record<WorkflowId, string> = {
  onboarding: "Vendor onboarding - a live pipeline with a blocked step and an attention flag",
  release: "Release pipeline - a failed suite and a custom shipping status",
  incident: "Incident response - mitigation needs attention, comms is blocked",
  complete: "Every step closed - the completion bar greens itself, whatever the accent is",
  single: "One long-running step with sub-steps",
  long_substeps: "30 sub-steps, active in the middle - set sub-step cap to test scrolling",
  empty: "No steps yet - the built-in placeholder",
};

/** What a preset contains, so the caption and the reports can state facts, not guesses. */
export interface WorkflowFacts {
  steps: number;
  /** The largest sub-step list on any step - what the rail's nested box shows. */
  subSteps: number;
  /** Steps carrying `actions`. */
  withActions: number;
  /** Steps carrying a `details` node. */
  withDetails: number;
  /** `blocked`, `attention` or `failed` - the flagged tally, and the Needs-attention card. */
  flagged: number;
  skipped: number;
  /** Steps whose status is not one of the kit's eight. */
  custom: number;
  /** Steps carrying `disabled`, plus the not_started count `disableFutureSteps` would lock. */
  disabled: number;
  notStarted: number;
}

const BUILT_INS = [
  "done",
  "in_progress",
  "running",
  "skipped",
  "blocked",
  "attention",
  "failed",
  "not_started",
];

export const factsOf = (id: WorkflowId): WorkflowFacts => {
  const raw = RAW_WORKFLOWS[id];
  return {
    steps: raw.steps.length,
    subSteps: raw.steps.reduce((most, step) => Math.max(most, step.subSteps?.length ?? 0), 0),
    withActions: raw.steps.filter((step) => (step.actions?.length ?? 0) > 0).length,
    withDetails: raw.steps.filter((step) => Boolean(step.details)).length,
    flagged: raw.steps.filter(
      (step) => step.status === "attention" || step.status === "blocked" || step.status === "failed",
    ).length,
    skipped: raw.steps.filter((step) => step.status === "skipped").length,
    custom: raw.steps.filter((step) => !BUILT_INS.includes(step.status)).length,
    disabled: raw.steps.filter((step) => step.disabled === true).length,
    notStarted: raw.steps.filter((step) => step.status === "not_started").length,
  };
};

/**
 * The active step's own sub-step count. `factsOf.subSteps` is the largest list in the
 * workflow — what the rail's box shows — and the two differ as soon as a second step
 * has sub-steps of its own.
 */
export const subStepCountOf = (
  id: WorkflowId,
  stepId: string | undefined,
): number =>
  rawWorkflowOf(id).steps.find((step) => step.id === stepId)?.subSteps?.length ?? 0;

/** The preset as the component wants it: `details` strings become nodes here, once. */
export const workflowOf = (id: WorkflowId): WorkflowData => {  const raw = RAW_WORKFLOWS[id];
  return {
    eyebrow: raw.eyebrow,
    title: raw.title,
    live: raw.live,
    activeStepId: raw.activeStepId,
    steps: raw.steps.map<WorkflowStep>((step) => ({
      id: step.id,
      label: step.label,
      status: step.status,
      badge: step.badge,
      meta: step.meta,
      elapsed: step.elapsed,
      description: step.description,
      owner: step.owner,
      startedAt: step.startedAt,
      sla: step.sla,
      disabled: step.disabled,
      details: detailsNode(id, step.id),
      subSteps: step.subSteps,
      actions: step.actions?.map((action) => ({ ...action })),
    })),
  };
};

/** The stored form, for printing: no nodes, no undefined keys. */
export const rawWorkflowOf = (id: WorkflowId): RawWorkflow => RAW_WORKFLOWS[id];

export const stepIdsOf = (id: WorkflowId): string[] =>
  RAW_WORKFLOWS[id].steps.map((step) => step.id);

/** The step the tracker opens when the data names none — the one in progress, else the first.
 *  The same reading `resolveActiveStep` takes in the component. */
export const openedStepIdOf = (id: WorkflowId): string | undefined => {
  const steps = RAW_WORKFLOWS[id].steps;
  const running = steps.find((step) => step.status === "in_progress");
  return (running ?? steps[0])?.id;
};

/** `activeStepId` for the `activeStep` control, resolved against the live preset. */
export const activeStepIdOf = (id: WorkflowId, choice: string): string | undefined => {
  const ids = stepIdsOf(id);
  if (ids.length === 0 || choice === "auto") return undefined;
  if (choice === "first") return ids[0];
  if (choice === "last") return ids[ids.length - 1];
  return ids[Math.floor((ids.length - 1) / 2)];
};

/* ── the one custom status ───────────────────────────────────────────────────── */

/** The glyph the `release` preset's `shipping` status draws. */
/**
 * A status beyond the kit's eight. Its `icon` is a name from the kit's icon registry —
 * `WorkflowStatusNode` hands a string to `renderIcon`, which resolves it to
 * `CustomIcon`; an element is accepted at the same place if you would rather bring one.
 */
export const SHIPPING_STATUS: WorkflowCustomStatus = {
  label: "Shipping",
  icon: "Rocket",
  color: "teal",
};

export const customStatusesOf = (on: boolean): WorkflowCustomStatusMap | undefined =>
  on ? { shipping: SHIPPING_STATUS } : undefined;

/* ── the title mark ────────────────────────────────────────────────────────────── */

/**
 * The header's icon chip holds any node; the playground hands it a kit `CustomIcon` by
 * registry name. One constant feeds both halves: `titleIcon` is the node the preview
 * mounts, `titleIconLiteral` the line the Code view prints inside the `data` literal.
 */
export const TITLE_ICON_NAME = "Rocket";

export const TITLE_ICON_SIZE = 22;

export const titleIcon = (accent: string) => (
  <CustomIcon
    icon={TITLE_ICON_NAME}
    customSize={TITLE_ICON_SIZE}
    tone={accent as TrueColor}
  />
);

export const titleIconLiteral = (accent: string): string =>
  `<CustomIcon icon="${TITLE_ICON_NAME}" customSize={${TITLE_ICON_SIZE}} tone="${accent}" />`;

/* ── copy the component does not own ─────────────────────────────────────────── */

export type CopyId = "en" | "de" | "ja";

/**
 * `labels` is merged over `DEFAULT_LABELS` key by key, so a deployment only has to say
 * what it renames. These two dictionaries are complete on purpose: the Code view shows
 * what a full localisation of the tracker's own chrome costs.
 */
export const COPY_PRESETS: Record<CopyId, { label: string; labels?: Partial<WorkflowTrackerLabels> }> = {
  en: { label: "The kit's own English copy" },
  de: {
    label: "German - every string the tracker renders on its own",
    labels: {
      progress: "Fortschritt",
      done: "erledigt",
      skipped: "übersprungen",
      flagged: "markiert",
      remaining: "übrig",
      step: "Schritt",
      of: "von",
      elapsed: "Dauer",
      owner: "Verantwortlich",
      started: "Gestartet",
      sla: "Fällig",
      subSteps: "Unterschritte",
      accepted: "angenommen",
      open: "offen",
      needsAttention: "Braucht Aufmerksamkeit",
      skippedSteps: "Übersprungene Schritte",
      live: "LIVE · schreibgeschützt",
      empty: "Noch keine Schritte",
      emptySubtitle: "Schritte erscheinen hier, sobald der Workflow startet.",
      noActiveStep: "Kein Schritt ausgewählt",
      details: "Schrittdetails",
      quickActions: "Schnellaktionen",
      showMore: "Zeige {count} mehr",
      showLess: "Weniger anzeigen",
      loadMoreError: "Mehr konnte nicht geladen werden",
      loadingMore: "Weitere werden geladen",
      statuses: {
        done: "Erledigt",
        in_progress: "In Bearbeitung",
        running: "Läuft",
        skipped: "Übersprungen",
        blocked: "Blockiert",
        attention: "Aufmerksamkeit",
        failed: "Fehlgeschlagen",
        not_started: "Nicht gestartet",
      },
    },
  },
  ja: {
    label: "Japanese - the same 25 keys plus the eight status names",
    labels: {
      progress: "\u8FDB\u63D6",
      done: "\u5B8C\u4E86",
      skipped: "\u30B9\u30AD\u30C3\u30D7",
      flagged: "\u8981\u78BA\u8A8D",
      remaining: "\u6B8B\u308A",
      step: "\u30B9\u30C6\u30C3\u30D7",
      of: "/",
      elapsed: "\u7D4C\u904E",
      owner: "\u62C5\u5F53",
      started: "\u958B\u59CB",
      sla: "\u671F\u9650",
      subSteps: "\u30B5\u30D6\u30B9\u30C6\u30C3\u30D7",
      accepted: "\u627F\u8A8D\u6E08\u307F",
      open: "\u672A\u5B8C\u4E86",
      needsAttention: "\u8981\u5BFE\u5FDC",
      skippedSteps: "\u30B9\u30AD\u30C3\u30D7\u3055\u308C\u305F\u30B9\u30C6\u30C3\u30D7",
      live: "LIVE - \u8AAD\u307F\u53D6\u308A\u5C02\u7528",
      empty: "\u30B9\u30C6\u30C3\u30D7\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093",
      emptySubtitle:
        "\u30EF\u30FC\u30AF\u30D5\u30ED\u30FC\u304C\u59CB\u307E\u308B\u3068\u30B9\u30C6\u30C3\u30D7\u304C\u3053\u3053\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002",
      noActiveStep: "\u30B9\u30C6\u30C3\u30D7\u304C\u9078\u629E\u3055\u308C\u3066\u3044\u307E\u305B\u3093",
      details: "\u30B9\u30C6\u30C3\u30D7\u8A73\u7D30",
      quickActions: "\u30AF\u30A4\u30C3\u30AF\u30A2\u30AF\u30B7\u30E7\u30F3",
      showMore: "\u4ED6 {count} \u4EF6\u3092\u8868\u793A",
      showLess: "\u9589\u3058\u308B",
      loadMoreError: "\u3053\u308C\u4EE5\u4E0A\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F",
      loadingMore: "\u8AAD\u307F\u8FBC\u307F\u4E2D",
      statuses: {
        done: "\u5B8C\u4E86",
        in_progress: "\u5B9F\u884C\u4E2D",
        running: "\u5B9F\u884C\u4E2D",
        skipped: "\u30B9\u30AD\u30C3\u30D7",
        blocked: "\u30D6\u30ED\u30C3\u30AF",
        attention: "\u8981\u78BA\u8A8D",
        failed: "\u5931\u6557",
        not_started: "\u672A\u958B\u59CB",
      },
    },
  },
};

/** The default copy a reader can hold the overrides against. */
export const DEFAULT_ENGLISH = {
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
  live: "LIVE \u00B7 read-only view",
  empty: "No steps yet",
  emptySubtitle: "Steps appear here as soon as the workflow starts.",
  noActiveStep: "No step selected",
  details: "Step details",
  quickActions: "Quick actions",
  showMore: "Show {count} more",
  showLess: "Show less",
  loadMoreError: "Couldn\u2019t load more",
  loadingMore: "Loading more",
} as const;

/* ── the API, as the source writes it ────────────────────────────────────────── */

export const WORKFLOW_PROPS_TITLE = "The composite";

/** The composite's own props: `WorkflowTrackerProps` in `react/src/components/WorkflowTracker/types.ts`. */
export const WORKFLOW_TRACKER_PROPS: PropDoc[] = [
  {
    name: "data",
    type: "WorkflowData",
    default: "sampleWorkflow",
    description:
      "The whole view in one object. Progress, the four tallies, the sub-step counters and both roll-up lists are derived from `steps` - nothing about them is passed in. Omit it and the bundled vendor-onboarding fixture renders, which is what makes `<WorkflowTracker />` render with no props at all.",
  },
  {
    name: "activeStepId",
    type: "string",
    description:
      "Lives on `data`, not on the tracker. Which step fills the step-details card and the rail's nested sub-step box. Falls back to the first `in_progress` step, then to the first step - so leaving it out is the live-tail reading, and passing it is how a parent owns the selection (`onStepSelect` gives you the id to store).",
  },
  {
    name: "onStepSelect",
    type: "(stepId: string) => void",
    description:
      "Without it the rail's rows are plain `<div>`s; with it every row becomes a `<button>`. The tracker never holds a selection of its own, so the callback is the only way to make the rows clickable - and the only way they join the tab order.",
  },
  {
    name: "onSubStepSelect",
    type: "(stepId: string, subStepId: string) => void",
    description:
      "Turns the rail's nested rows and the detail card's sub-step table rows into buttons. Both lists get them from the same prop.",
  },
  {
    name: "onStepAction",
    type: "(stepId: string, actionId: string) => void",
    description:
      "The gate that keeps the tracker read-only. A step's `actions` render nowhere until this prop exists - no buttons in the rail, none in the detail card header. Give it and each action becomes an `xs` `soft` kit Button inside a `role=\"group\"` named by `labels.quickActions`.",
  },
  {
    name: "disableFutureSteps",
    type: "boolean",
    default: "false",
    description:
      "Makes `not_started` stages non-interactive: no click, no hover preview, `pointer-events: none`. Every other normalised status stays available. A step can opt out on its own with `step.disabled`.",
  },
  {
    name: "accentColor",
    type: "TrueColor",
    default: '"blue"',
    description:
      "Tone for `done`, `in_progress` and `running`, the progress bar, the running sub-step row, the selection marker and the default tint of every quick action. One of the kit's hue names, never a hex value - the classes are composed from it (`bg-${accent}-500`), so a value outside `TrueColor` paints nothing.",
  },
  {
    name: "autoProgressTone",
    type: "boolean",
    default: "true",
    description:
      "Once every step is `done`, the completion readout leaves the accent for the kit's success green (`emerald`) - the expanded bar and the collapsed `%` pill together, and nothing else: the nodes, the running spinner, the selection marker and the quick actions all keep wearing `accentColor`. Switch it off and both readouts follow the accent at every stage. A run carrying a `skipped` step never reaches 100%, so it stays on the accent - the colour agrees with the number printed beside it.",
  },
  {
    name: "stepHoverColor",
    type: 'TrueColor | "auto"',
    default: '"auto"',
    description:
      "Wash behind an expanded step row while the pointer is over it - the active step's row among them. `\"auto\"` follows `accentColor` - the hue is composed into the classes (`hover:bg-${stepHoverColor}-50`), so a name outside `TrueColor` paints nothing. A row with nothing to select - no `onStepSelect` - or one locked by `disableFutureSteps` takes no wash: paint invites the pointer, and a row that answers no click must not. `neutral` is not a tint, so it falls back to the kit's neutral tile.",
  },
  {
    name: "stepActiveColor",
    type: 'TrueColor | "auto"',
    default: '"auto"',
    description:
      "Hue of the active step's title - the one the data names and the details card is showing. Selection rides on the word that names the step: bold and tinted (`text-${stepActiveColor}-800` light, `-300` dark), while the row behind it is left to `stepHoverColor` alone, so the active row answers the pointer like any other. `\"auto\"` follows `accentColor`; `neutral` is not a tint, so the title keeps its resting copy and bold marks the row alone.",
  },
  {
    name: "statusPillPlacement",
    type: '"below" | "side"',
    default: '"below"',
    description:
      "Where a row&rsquo;s status badge sits against its words. `below` — the default — gives the badge, the label and the meta line one column each, so a narrow rail spends its width on the label instead of sharing it with a chip; `side` restores the single row of earlier releases, badge trailing the label, which is the shape to ask for where the row is one line by contract. The same two values move the header&rsquo;s LIVE pill under the title or back to the far edge of the header. Only the rail&rsquo;s step rows, the detail card&rsquo;s sub-step rows and that LIVE pill are in scope — the detail card&rsquo;s own heading never moves, and a collapsed rail, whose labels are read by screen readers only, draws nothing this switch could arrange.",
  },
  {
    name: "rowTextFitting",
    type: '"wrap" | "clamp"',
    default: '"wrap"',
    description:
      "How tall a row is allowed to become. `wrap` — the default — lets the label and the meta line break to as many lines as they need, which is the right shape for caller-authored copy in any language. `clamp` holds both to one line and ellipsizes them, badge included, for the fixed-height dock or the 260px rail where a two-line row would push the running step out of view. Truncation needs a box that cannot be widened, so the label always carries `min-w-0` and the list always sizes to the viewport, never to its widest row: an unbreakable string ellipsizes instead of inflating the column. The full string stays in the element&rsquo;s `title`, and nothing about the two props branches on each other — all four combinations are legal.",
  },
  { name: "attentionColor", type: "TrueColor", default: '"rose"', description: "Tone for `attention`." },
  { name: "blockedColor", type: "TrueColor", default: '"amber"', description: "Tone for `blocked`." },
  { name: "failedColor", type: "TrueColor", default: '"red"', description: "Tone for `failed`." },
  {
    name: "mutedColor",
    type: "TrueColor",
    default: '"neutral"',
    description:
      "Tone for `skipped`, `not_started` and the quiet chrome, including the LIVE chip's outline.",
  },
  {
    name: "customStatuses",
    type: "Record<string, WorkflowCustomStatus>",
    description:
      "Statuses beyond the kit's eight, registered once and referenced from any step's `status`. Each entry carries its own `label`, `icon` (a kit icon name or your own element) and `color`. They join the legend after the built-ins and count toward the flagged tally - a registered custom status is by construction one more state that needs a person.",
  },
  {
    name: "status",
    type: "BuiltInWorkflowStatus | (string & {})",
    default: '"not_started"',
    description:
      "Lives on each step and sub-step, not on the tracker. `done`, `in_progress`, `running`, `skipped`, `blocked`, `attention`, `failed`, `not_started`, or a key of `customStatuses`. Anything else - a typo, a status nobody registered - normalises to `not_started` rather than throwing or vanishing, so a bad string is a quiet grey row, not a broken page.",
  },
  {
    name: "variant",
    type: "PanelVariant",
    default: '"outlined"',
    description:
      "The surface treatment all the cards share, forwarded to each `Panel`: `none`, `elevated`, `outlined`, `subtle`, `tonal`, `default`, `glass`, `simple`, `liquid-glass`.",
  },
  {
    name: "cardTone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "The hue the cards are tinted with. Only the variants that paint their own ground read it - `tonal`, `subtle`, `elevated`, `simple`, `default`, `glass` and `liquid-glass`. On the default `outlined` card it changes nothing, because that treatment comes from the variant's own border.",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "Rounding of all the cards, on the Panel's scale, where `rounded-md` is the default and draws the kit's `rounded-2xl`.",
  },
  {
    name: "iconCorner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "Rounding of the title icon's 3rem box, on the same scale as the cards, so a `rounded-full` mark and a `rounded-full` card agree. The box is `overflow-hidden`, so an `<img>` needs no rounding of its own.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"none"',
    description:
      "Inset inside each card. The tracker lays out its own sections at `px-5`/`sm:px-6`, which is why the default is `none`; raise it only to loosen the whole card.",
  },
  {
    name: "translucentSurfaces",
    type: "boolean",
    description:
      "Forces the inner surfaces - nested box, sub-step strip, node fills, hairlines - onto the translucent token set or the solid one. Derived from `variant`: on for `glass`, `liquid-glass`, `default` and `simple`, off for the rest, because an opaque box inside a glass card reads as a hole punched in it.",
  },
  {
    name: "glassOpacity",
    type: 'PanelProps["glassOpacity"]',
    default: '"light"',
    description:
      "Glass fill opacity, forwarded to each `Panel`. Defaults to `light` rather than Panel's own `frosted`: a 45 % fill drops the muted text below AA over a busy backdrop.",
  },
  {
    name: "vibrancy",
    type: 'PanelProps["vibrancy"]',
    description: "Backdrop vibrancy for the `liquid-glass` variant, forwarded to each `Panel`.",
  },
  {
    name: "specularMode",
    type: "PanelSpecularMode",
    description: "Specular highlight for the see-through variants, forwarded to each `Panel`.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forced on, each card takes at least the first nested-panels depth step, so a tinted card stays visible on a background of the same hue. See `Panel`'s `raisedSurface`.",
  },
  {
    name: "maxWidth",
    type: "number | string",
    default: "1180",
    description:
      "Ceiling on the whole tracker, written to the wrapper's inline `maxWidth`. Numbers become `px`.",
  },
  {
    name: "railWidth",
    type: "number | string",
    default: "360",
    description:
      "The left column's width, published as the `--wt-rail-width` custom property and consumed by the container-query grid (`@4xl:grid-cols-[var(--wt-rail-width)_minmax(0,1fr)]`). Below that `@4xl` container breakpoint the layout stacks and the value is unused.",
  },
  {
    name: "stickyRail",
    type: "boolean",
    default: "false",
    description:
      "Sticks the rail card to `top-6` on wide containers while the right column scrolls. Meaningless next to `fillHeight`, which already fixes the rail's height and scrolls it in place - the composite drops the sticky classes the moment `fillHeight` is on.",
  },
  {
    name: "fillHeight",
    type: "boolean",
    default: "false",
    description:
      "From the `@4xl` container breakpoint up, the grid claims `100dvh` minus `fillHeightOffset`, the step-details card stretches to absorb the leftover, and both columns scroll inside their own cards. Stacked layouts keep scrolling with the page.",
  },
  {
    name: "fillHeightOffset",
    type: "number | string",
    default: "0",
    description:
      "Height the app chrome above the tracker occupies - a sticky page header, say - subtracted from `100dvh` through the `--wt-fill-offset` custom property. Only consulted while `fillHeight` is on.",
  },
  {
    name: "showHeader",
    type: "boolean",
    default: "true",
    description:
      "The eyebrow, the title, the icon chip and the LIVE pill. Off, the tracker is the cards alone - what you want when the page already names the workflow.",
  },
  {
    name: "showLegend",
    type: "boolean",
    default: "true",
    description:
      "The rail footer listing the statuses: `done`, `in_progress`, `skipped`, `blocked`, `attention`, `failed`, `not_started`, then any `customStatuses` keys. Note what is *not* in that order - `running` has no legend row of its own, since it reads as a live `in_progress`. Hidden while loading, while the rail is collapsed, and when there are no steps.",
  },
  {
    name: "maxVisibleSubSteps",
    type: "number",
    description:
      "How many sub-steps the rail's nested box shows before the rest fold away. Unset, or set past the count, and every sub-step renders. The detail card's sub-step table is never capped.",
  },
  {
    name: "subStepLoadMode",
    type: '"scroll" | "button"',
    default: '"scroll"',
    description:
      '`"scroll"` caps the nested box at the height of the first page and hands it to a `ScrollArea`, with the kit\'s shared infinite-scroll watch revealing the next rows as the reader nears the fold. `"button"` reveals one page per click behind a counting `Show {count} more` tail. The watch needs an `IntersectionObserver`; where there is none, scroll mode degrades to the button.',
  },
  {
    name: "subStepOrder",
    type: '"reverse" | "forward"',
    default: '"reverse"',
    description:
      'Which end of the list the first page keeps. `"reverse"` is the live-tail reading - the newest sub-steps stay visible, the box opens at the bottom, rows appended by a live run keep a reader at the bottom pinned, and both tails reveal the past. `"forward"` opens on the oldest head and reveals the future.',
  },
  {
    name: "followActiveStep",
    type: "boolean",
    default: "true",
    description:
      "Bring the run's live position into view: on mount, and whenever `data.activeStepId` moves, the rail scrolls its own steps viewport to the active step, and the active step's nested box follows its running sub-step once that box has its capped height - but only where the region actually scrolls and the row is not already wholly visible, so a run advancing one step at a time glides instead of jumping. The box belongs to the run until the reader reaches for it: the first wheel, drag, touch or arrow key inside it hands it over, and nothing moves it again. The rail's own scroll, never the page's: the walk is bounded by the rail's shell and never calls `scrollIntoView`. The rail's ref carries the same call for a page that wants to decide for itself.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Swaps the header, the rail and the detail card for `animate-pulse` skeletons, hides the details card and the roll-ups, and publishes `aria-busy` on the rail and the composite root. The rail's skeleton root is `aria-hidden`.",
  },
  {
    name: "loadingRows",
    type: "number",
    default: "6",
    description: "Rows in the rail skeleton.",
  },
  {
    name: "emptyState",
    type: "React.ReactNode",
    description:
      "Replaces the built-in placeholder the rail shows when `steps` is empty - `labels.empty` as its title and `labels.emptySubtitle` beneath it. The step-details card always shows its own `labels.noActiveStep` placeholder.",
  },
  {
    name: "labels",
    type: "Partial<WorkflowTrackerLabels>",
    description:
      "Every string the tracker renders on its own, merged key by key over `DEFAULT_LABELS` - including a partial `statuses` map. Copy that comes from `data` (titles, step labels, badges, meta lines) is yours already.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended to the wrapper, which is a `@container` - the layout's breakpoints are container queries, so this is also how you narrow the tracker to provoke a stacked layout.",
  },
  {
    name: "style",
    type: "React.CSSProperties",
    description:
      "Merged after `maxWidth` and the two custom properties, so an inline `width` here wins over `maxWidth`.",
  },
];

/** `WorkflowData` - the one object the whole family reads. */
export const WORKFLOW_DATA_PROPS: PropDoc[] = [
  { name: "steps", type: "WorkflowStep[]", description: "Every tally, the percentage and both roll-up lists are computed from this array. An empty array is a valid view: the rail shows its placeholder and the detail card its own." },
  { name: "title", type: "React.ReactNode", description: "The `<h2>` beside the icon chip, in the composite's own page header." },
  { name: "eyebrow", type: "React.ReactNode", description: "The tiny uppercase line above the title - a queue name, a ticket number." },
  { name: "icon", type: "React.ReactNode", description: "Mark, logo or glyph in a 3rem box clipped to `iconCorner`. Any node: an `<img>`, an inline SVG, a letter. `overflow-hidden` and the `[&>img]` rules mean an image needs no rounding of its own." },
  { name: "live", type: "boolean", description: "Draws the outline `Pill` reading `labels.live`, with a dot in `accentColor` beside it. It sits over the raw backdrop, not over a card, so it gets a denser surface token than the rest." },
  { name: "activeStepId", type: "string", description: "The step the right column shows. Falls back to the first `in_progress` step, then the first step." },
];

/** `WorkflowStep` - one row of `steps`. */
export const WORKFLOW_STEP_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable key, and the value handed to `onStepSelect`." },
  { name: "label", type: "React.ReactNode", description: "The rail row's title and the detail card's `<h3>`. In the collapsed standalone rail the tile's accessible name is composed as `label - status` from the label and the status label." },
  { name: "status", type: "WorkflowStatus", description: "One of the eight built-ins, or a `customStatuses` key. Everything about the row's colour, glyph, connector and roll-up membership follows from it." },
  { name: "badge", type: "React.ReactNode", description: "Pill next to the rail label and beside the detail card's step counter. Its tint follows `status` unless `badgeTone` says otherwise." },
  { name: "badgeTone", type: "TrueColor", description: "Overrides the badge's hue only. The status's own colour never changes - a badge is copy, not a state." },
  { name: "meta", type: "React.ReactNode", description: "The secondary line under the rail label: durations, counts, who queued it." },
  { name: "elapsed", type: "React.ReactNode", description: "The counter in the detail card's top-right corner, prefixed with `labels.elapsed`. Only rendered while this step is the active one." },
  { name: "description", type: "React.ReactNode", description: "Paragraph under the detail card's title, capped at `max-w-3xl`." },
  { name: "owner", type: "React.ReactNode", description: "Meta field labelled `labels.owner`. Absent, the field is not drawn - no empty seat." },
  { name: "startedAt", type: "React.ReactNode", description: "Meta field labelled `labels.started`." },
  { name: "sla", type: "React.ReactNode", description: "Meta field labelled `labels.sla`." },
  { name: "subSteps", type: "WorkflowSubStep[]", description: "Rendered twice for the active step: nested in the rail under its row (capped by `maxVisibleSubSteps`) and as the full table in the detail card, with its accepted/skipped/open counters derived from the same list." },
  { name: "details", type: "React.ReactNode", description: "Content for the fourth card, stacked under the step card while this step is active. The tracker only frames it - shared card surface, a `ScrollArea`, the accessible name `labels.details`; the node keeps its own headings and padding. `null`, `undefined` or `\"\"` omits the card entirely, not even a shell." },
  { name: "actions", type: "WorkflowAction[]", description: "Gate affordances for this step. Drawn in the rail under the row and in the detail card's header - and only while `onStepAction` exists. They are siblings of the row button in the `<li>`, never children of it, so a gate never nests a button in a button." },
  { name: "disabled", type: "boolean", default: "false", description: "Locks this one stage regardless of status: no selection, no hover preview, no quick actions, `data-disabled` on the `<li>`. The status stays visible, and a parent-owned `activeStepId` is not changed under it." },
];

/** `WorkflowSubStep` - one row of a step's `subSteps`. */
export const WORKFLOW_SUBSTEP_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable key, and the second argument to `onSubStepSelect`." },
  { name: "label", type: "React.ReactNode", description: "Truncated to one line in the rail's nested box; full width in the detail card's table." },
  { name: "status", type: "WorkflowStatus", description: "Drives the glyph and, for `running`, the row highlight in the detail card's table and the bold label in the rail's nested box." },
  { name: "note", type: "React.ReactNode", description: "Secondary line under the label in the detail card's table - progress inside a sub-step." },
  { name: "badge", type: "React.ReactNode", description: "Pill on the right of the table row. The nested box in the rail does not draw badges; the space is the label's." },
  { name: "badgeTone", type: "TrueColor", description: "Overrides the badge's hue only." },
  { name: "duration", type: "React.ReactNode", description: "Right-aligned, tabular, in a 10-unit column. Omit it and the cell draws an em dash rather than collapsing." },
];

/** `WorkflowAction` - one entry of a step's `actions`. */
export const WORKFLOW_ACTION_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Second argument to `onStepAction`." },
  { name: "label", type: "React.ReactNode", description: "The button's text, and its accessible name." },
  { name: "tone", type: "TrueColor", description: "Button tint. Defaults to the tracker's `accentColor`, which is why a row of actions reads calm until one asks to be seen." },
  { name: "variant", type: "ButtonVariant", default: '"soft"', description: "Button treatment. The quiet `soft` default keeps the timeline calm; override per action when it must read stronger. `size` is fixed at `xs` and `weight` at `medium`." },
  { name: "leadingIcon", type: "string | React.ReactElement", description: "A kit icon name or your own element, forwarded to `Button` untouched." },
  { name: "disabled", type: "boolean", default: "false", description: "Disables that one button. Its siblings stay live." },
];

/** `WorkflowTrackerLabels` - every string the tracker renders on its own. */
export const WORKFLOW_LABEL_PROPS: PropDoc[] = [
  { name: "progress", type: "string", default: '"Progress"', description: "The rail header's section title, and the accessible name of its progress bar." },
  { name: "done / skipped / flagged / remaining", type: "string", default: '"done" / "skipped" / "flagged" / "remaining"', description: "The four tallies under the progress bar. Only non-zero ones are drawn, so a fresh workflow shows one number, not four zeros." },
  { name: "step / of", type: "string", default: '"Step" / "of"', description: "Composed as `Step {n} of {total}` in the detail card - the words are separate keys because word order is not universal." },
  { name: "elapsed", type: "string", default: '"Elapsed"', description: "Prefix for the active step's `elapsed` counter." },
  { name: "owner / started / sla", type: "string", default: '"Owner" / "Started" / "SLA"', description: "Labels for the three meta fields, each drawn only when its step value exists." },
  { name: "subSteps", type: "string", default: '"Sub-steps"', description: "The strip above the detail card's sub-step table." },
  { name: "accepted / skipped / open", type: "string", default: '"accepted" / "skipped" / "open"', description: "The counters in that same strip, derived from the sub-steps' statuses and joined with a hard-coded separator." },
  { name: "needsAttention", type: "string", default: '"Needs attention"', description: "Title of the first roll-up card. It lists every step normalising to `attention`, `blocked` or `failed`, plus every custom status." },
  { name: "skippedSteps", type: "string", default: '"Skipped steps"', description: "Title of the second roll-up card, listing the `skipped` steps." },
  { name: "live", type: "string", default: '"LIVE · read-only view"', description: "Copy of the header pill. The separator character is part of the default, not of the component." },
  { name: "empty / emptySubtitle", type: "string", default: '"No steps yet" / "Steps appear here as soon as the workflow starts."', description: "The rail's placeholder while `steps` is empty. Replace the whole block with `emptyState`." },
  { name: "noActiveStep", type: "string", default: '"No step selected"', description: "The detail card's placeholder when there is no step to resolve." },
  { name: "details", type: "string", default: '"Step details"', description: "Accessible name of the details card's scroll region." },
  { name: "quickActions", type: "string", default: '"Quick actions"', description: "Accessible name of each step's `role=\"group\"` of action buttons." },
  { name: "showMore", type: "string", default: '"Show {count} more"', description: "The paged tail button. `{count}` is replaced with the number of rows the click will add, so a translation has to keep the placeholder - and the surrounding word order is then yours." },
  { name: "showLess", type: "string", default: '"Show less"', description: "Folds the revealed rows back. Scroll mode has no such button: there, folding away is the scroll itself." },
  { name: "loadMoreError", type: "string", default: '"Couldn’t load more"', description: "One-line note beside the retry link when a page fails to load. The link itself reads `Try again`, the one word in the family no label key reaches." },
  { name: "loadingMore", type: "string", default: '"Loading more"', description: "Accessible name of the spinner in the scroll tail." },
  { name: "statuses", type: "Record<BuiltInWorkflowStatus, string>", description: "The eight names in the legend and anywhere else a status needs spelling out. Partial on purpose - override one and the other seven keep the kit's copy. A `customStatuses` entry carries its own `label` instead." },
];

/** The four parts, for readers who compose the layout themselves. */
export const WORKFLOW_PART_PROPS: PropDoc[] = [
  { name: "WorkflowTrackerRail", type: "WorkflowTrackerRailProps", description: "The progress header, the timeline and the legend. Everything the composite renders, less the page header - plus the standalone rail's own affordances, which the composite never turns on." },
  { name: "WorkflowTrackerStepDetails", type: "WorkflowTrackerStepDetailsProps", description: "The active step's card: the step counter, badge, elapsed, description, the owner/started/SLA fields, the sub-step table and the quick actions. Resolves the active step with the same fallback rule the composite uses." },
  { name: "WorkflowTrackerDetails", type: "WorkflowTrackerDetailsProps", description: "The caller's `details` node in its own framed, scrollable card. Renders nothing - not even a shell - while loading or when the active step has no non-empty `details`." },
  { name: "WorkflowTrackerRollups", type: "WorkflowTrackerRollupsProps", description: "The Needs-attention and Skipped-steps cards, derived from `data`, in a one-to-two column grid. Nothing renders while loading or when no step qualifies." },
  { name: "collapsible / collapsed / defaultCollapsed / onCollapsedChange", type: "boolean", description: "WorkflowTrackerRail only, and never reachable through the composite. Animated collapse to a 56px column of status tiles; the toggle is the kit's shared `CollapseToggleButton`, `aria-controls`-linked to the timeline." },
  { name: "side / flush / motion", type: '"left" | "right" | boolean | "layout" | "slide"', description: "WorkflowTrackerRail only. Which edge it docks to, whether that edge squares off like an overlay `SidePanel`, and whether the collapse eases one property or snaps the width and counter-animates the timeline. Both modes are instant under `prefers-reduced-motion`." },
  { name: "renderControls / renderControlsHeader", type: "(context) => ReactNode", description: "WorkflowTrackerRail only. A footer with its own scroll area, and a heading that stays fixed above it. Both receive `{ collapsed }` so one component can serve both modes." },
  { name: "footerResizable / defaultFooterHeight / footerHeight / onFooterHeightChange", type: "boolean / number / number / (height) => void", description: "WorkflowTrackerRail only. A pointer- and keyboard-dragged separator between steps and footer, bounded to 10-80 % of the steps/footer space. Needs `fillHeight` (or `cardScrollable`) and footer content." },
  { name: "footerLabel / footerResizeLabel / expandLabel / collapseLabel", type: "string", description: "WorkflowTrackerRail only: accessible names for the footer region, the separator and the collapse toggle. The composite never draws a footer or a toggle, so it has no way to name either." },
  { name: "renderStepPopover / stepPopoverProps", type: "(step) => ReactNode / Pick<PopoverProps, …>", description: "WorkflowTrackerRail only, and only while collapsed: hover or focus content for a status tile, with the popup's presentation overridable. Defaults to a `TooltipWrapper` reading `label - status`." },
  { name: "scrollToActive", type: "(options?: { behavior?: \"auto\" | \"smooth\" }) => void", description: "The ref handle both the rail and the composite answer through, and the call `followActiveStep` makes on mount: the rail's steps viewport to the active step, then that step's nested box to its running sub-step. An explicit ask, so it moves the box even after a reader scrolled it - what it never does is move anything outside the rail's shell. A no-op when there is no active step, when a region has nothing to scroll or when the row is already wholly visible - never an error. `\"smooth\"` glides unless `prefers-reduced-motion` says otherwise." },
  { name: "cardClassName / cardScrollable", type: "string / boolean", description: "Advanced. The classes the composite writes for its grid mechanics (sticky rail, fill-mode stretch) and the scroll body it turns on in fill mode. Everyday styling belongs on `className`." },
];
