/**
 * The single source of truth behind the Gantt docs page.
 *
 * Everything the playground paints and everything its tests assert is derived
 * from here: one anchored copy of the kit's own sample plan, the selectors the
 * stage reads the DOM with, and the `PropDoc` tables the API section prints.
 *
 * Two rules this file exists to keep:
 *
 * 1. **The plan does not drift.** The kit's `sampleGantt` anchors its dates to
 *    `new Date()`, which is right for a demo and wrong for a docs page whose
 *    snippet has to mean the same thing tomorrow. The fixture pins one
 *    `DEMO_TODAY` and hands it to both the data and the chart's `today` prop,
 *    so a bar, the today line and the printed snippet are the same three dates
 *    on every render, in every timezone.
 * 2. **Nothing is counted by hand.** Row, bar, arrow, skeleton and pill counts
 *    come out of the rendered DOM (see `SELECTORS`), never from a number typed
 *    into a caption or an expectation. Change the data and every claim follows.
 */

import type {
  GanttColumn,
  GanttLane,
  GanttLink,
  GanttTask,
  TrueColor,
} from "@cjlapao/ui-kit";
import { sampleGanttLinks, sampleGanttLanes, sampleGanttTasks } from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";

/* ──────────────────────────────────────────────────────────────────────────────
 * Hooks the stage and its tests read the DOM through.
 * ────────────────────────────────────────────────────────────────────────────── */

/** `data-stage` on the playground preview — the shared engine writes this one. */
export const STAGE_CLASS = "kit-docs-gantt-stage";
/** The `<Gantt>` root, written by the stage (the component's own `data-gantt` stays untouched). */
export const ROOT_ATTR = "data-gantt-demo-root";
/** One span per fact the stage read back out of the chart. */
export const REPORT_ATTR = "data-report";
/** The sentence under the stage describing what was drawn. */
export const CAPTION_ATTR = "data-stage-caption";
/** The page the chart is dropped into, so the card has something to sit on. */
export const FRAME_ATTR = "data-gantt-frame-page";
/** The strip of app chrome above the page, grown by `fullHeight`. */
export const CHROME_ATTR = "data-gantt-app-chrome";
/** The event log, which is written by the chart's own callbacks. */
export const LOG_ATTR = "data-gantt-event-log";

export const ROWS_REPORT = "rows";
export const BARS_REPORT = "bars";
export const LINKS_REPORT = "links";
export const HEAD_REPORT = "header";
export const STATES_REPORT = "states";
export const TODAY_REPORT = "today";
export const LAST_REPORT = "last";

/**
 * Every query the stage and the tests share. Each was lifted from the component
 * source rather than guessed: `data-row-key` (GanttBodyRow), `data-gantt-bar`
 * (GanttBodyRow), `data-gantt-link-hit` (GanttLinkLayer), `data-gantt-skeleton`
 * / `data-gantt-empty` / `data-gantt-loader` / `data-gantt-toolbar` (Gantt).
 */
export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  /** One rendered row — task row, group row or lane band. */
  row: `[${ROOT_ATTR}] [data-row-key]`,
  /** A task row: the engine keys rows `task:<id>`. */
  taskRow: `[${ROOT_ATTR}] [data-row-key^="task:"]`,
  /** A swimlane band: the engine keys those `lane:<id>`. */
  laneRow: `[${ROOT_ATTR}] [data-row-key^="lane:"]`,
  /** A duration bar or a milestone diamond, keyed by task id. */
  bar: `[${ROOT_ATTR}] [data-gantt-bar]`,
  /** A milestone: the same attribute on a 14px diamond instead of a bar. */
  milestone: `[${ROOT_ATTR}] [data-gantt-bar] [class*="rotate-45"]`,
  /** The clickable stroke of a dependency arrow. */
  linkHit: `[${ROOT_ATTR}] [data-gantt-link-hit]`,
  /** The loading skeleton block — twelve pulsing rows inside one element. */
  skeleton: `[${ROOT_ATTR}] [data-gantt-skeleton]`,
  /** The empty-state block. */
  empty: `[${ROOT_ATTR}] [data-gantt-empty]`,
  /** Whatever loader floats over the body for spinner/progress treatments. */
  loader: `[${ROOT_ATTR}] [data-gantt-loader]`,
  /** The zoom pill. */
  toolbar: `[${ROOT_ATTR}] [data-gantt-toolbar]`,
  toolbarButton: `[${ROOT_ATTR}] [data-gantt-toolbar] button`,
  /** The fixed-column header strip. */
  columns: `[${ROOT_ATTR}] [data-gantt-columns]`,
  /** A resize handle on a column edge. */
  colResize: `[${ROOT_ATTR}] [data-gantt-col-resize]`,
  /** Header zones: `start` holds title/icon, `end` holds actions and the pill. */
  headerStart: `[${ROOT_ATTR}] [data-gantt-header-region="start"]`,
  headerEnd: `[${ROOT_ATTR}] [data-gantt-header-region="end"]`,
  /** Hooks the **stage** writes onto the nodes it passes as `icon`, `actions`
   *  and `headerActions` — the component tags none of its own there, which is
   *  why the kit's own tests pass their nodes in wearing these. */
  headerButton: `[${ROOT_ATTR}] [data-gantt-header-btn]`,
  headerPill: `[${ROOT_ATTR}] [data-gantt-chart-actions]`,
  headerIcon: `[${ROOT_ATTR}] [data-gantt-chart-icon]`,
  /** The mobile list's body — its presence is what says the rung is the list. */
  mobile: `[${ROOT_ATTR}] [data-gantt-mobile]`,
  /** One lane card of the feed, wrapping its divided rows. */
  section: `[${ROOT_ATTR}] [data-gantt-section]`,
  /** A row's status pill, wrapped in the status's own name. */
  pill: `[${ROOT_ATTR}] [data-gantt-pill]`,
  /** The elapsed bar under a running row. */
  timeBar: `[${ROOT_ATTR}] [data-gantt-timebar]`,
  /** The table box the `corner` step rounds on a `variant="none"` chart. */
  frame: `[${ROOT_ATTR}] [data-gantt-frame]`,
} as const;

/* ──────────────────────────────────────────────────────────────────────────────
 * The plan the chart draws.
 * ────────────────────────────────────────────────────────────────────────────── */

/**
 * The day the demo treats as "now". Every task offset below is measured from
 * it, and the chart is handed the same value as its `today` prop, so the today
 * line cannot wander away from the bars it is supposed to cut.
 */
export const DEMO_TODAY = new Date(2026, 2, 5);

export type GanttPresetId = "release" | "sprint" | "single" | "empty";

export const PRESET_LABEL: Record<GanttPresetId, string> = {
  release: "A product release",
  sprint: "One engineering lane",
  single: "Three tasks, no plan",
  empty: "Nothing has arrived yet",
};

/** Days from `DEMO_TODAY`, as the kit's own sample measures them. */
const day = (offset: number): Date =>
  new Date(DEMO_TODAY.getFullYear(), DEMO_TODAY.getMonth(), DEMO_TODAY.getDate() + offset);

/** The kit's sample plan, pinned to `DEMO_TODAY` instead of this instant. */
const RELEASE_TASKS: GanttTask[] = sampleGanttTasks(
  new Date(DEMO_TODAY.getFullYear(), DEMO_TODAY.getMonth(), DEMO_TODAY.getDate()),
);
const RELEASE_LINKS: GanttLink[] = sampleGanttLinks();

/** The engineering lane on its own, with the two arrows that live inside it. */
const SPRINT_IDS = ["api", "webapp", "webapp-shell", "webapp-screens", "webapp-polish", "qa"];
const SPRINT_TASKS: GanttTask[] = RELEASE_TASKS.filter((task) =>
  SPRINT_IDS.includes(task.id),
);
const SPRINT_LINKS: GanttLink[] = RELEASE_LINKS.filter(
  (link) => SPRINT_IDS.includes(link.source) && SPRINT_IDS.includes(link.target),
);
const SPRINT_LANES: GanttLane[] = sampleGanttLanes.filter((lane) => lane.id === "eng");

/** A strip with no hierarchy, no lanes and nothing to depend on. */
const SINGLE_TASKS: GanttTask[] = [
  {
    id: "audit",
    name: "Accessibility audit",
    start: day(-4),
    end: day(1),
    progress: 0.75,
    owner: "Ines",
  },
  {
    id: "fixes",
    name: "Fix what it found",
    start: day(1),
    end: day(6),
    progress: 0,
    owner: "Tomas",
  },
  {
    id: "sign-off",
    name: "Sign-off",
    start: day(6),
    end: day(6),
    type: "milestone",
    owner: "Ines",
  },
];

const dataOf = (id: GanttPresetId): { tasks: GanttTask[]; links: GanttLink[]; lanes: GanttLane[] } => {
  switch (id) {
    case "release":
      return { tasks: RELEASE_TASKS, links: RELEASE_LINKS, lanes: sampleGanttLanes };
    case "sprint":
      return { tasks: SPRINT_TASKS, links: SPRINT_LINKS, lanes: SPRINT_LANES };
    case "single":
      return { tasks: SINGLE_TASKS, links: [], lanes: [] };
    case "empty":
      return { tasks: [], links: [], lanes: [] };
  }
};

/** Tasks of a preset, in the order the reader is handed them. */
export const tasksOf = (id: GanttPresetId): GanttTask[] => dataOf(id).tasks;
/** Dependencies of a preset. */
export const linksOf = (id: GanttPresetId): GanttLink[] => dataOf(id).links;
/** Swimlanes of a preset. */
export const lanesOf = (id: GanttPresetId): GanttLane[] => dataOf(id).lanes;

/** What a preset holds, before the chart has decided anything about it. */
export interface GanttFacts {
  tasks: number;
  /** Tasks without a `parent`. */
  top: number;
  /** Tasks with a `parent` — they are indented under it. */
  children: number;
  /** Tasks carrying `type: "milestone"`. */
  milestones: number;
  /** Tasks that are somebody's parent. */
  parents: number;
  /** Tasks with `locked: true`, which no drag may move. */
  locked: number;
  /** Tasks with an explicit `color`, which overrules the chart's accent. */
  tinted: number;
  /** Distinct `owner` strings, which is what the owner column prints. */
  owners: number;
  links: number;
  /** Dependencies that are not the default finish-to-start. */
  typedLinks: number;
  lanes: number;
  /** Sum of `progress`, so a caption can speak about the mean without rounding twice. */
  progress: number;
}

/** Count a preset's own contents — the numbers the chart is asked to derive. */
export const factsOf = (id: GanttPresetId): GanttFacts => {
  const { tasks, links, lanes } = dataOf(id);
  const parents = new Set(
    tasks.map((task) => task.parent).filter((parent): parent is string => Boolean(parent)),
  );
  return {
    tasks: tasks.length,
    top: tasks.filter((task) => !task.parent).length,
    children: tasks.filter((task) => task.parent).length,
    milestones: tasks.filter((task) => task.type === "milestone").length,
    parents: parents.size,
    locked: tasks.filter((task) => task.locked === true).length,
    tinted: tasks.filter((task) => task.color !== undefined).length,
    owners: new Set(tasks.map((task) => task.owner).filter(Boolean)).size,
    links: links.length,
    typedLinks: links.filter((link) => (link.type ?? "fs") !== "fs").length,
    lanes: lanes.length,
    progress: tasks.reduce((sum, task) => sum + (task.progress ?? 0), 0),
  };
};

/** Every id a preset contains — the chart cannot select what is not here. */
export const taskIdsOf = (id: GanttPresetId): string[] => tasksOf(id).map((task) => task.id);

/**
 * Whether a task sits in the visible set when the given parents are collapsed.
 * Mirrors what the engine does with `open`, so a caption about hidden rows can
 * be checked against the DOM rather than asserted from the data.
 */
export const visibleTaskIdsOf = (id: GanttPresetId, closed: readonly string[] = []): string[] => {
  const hidden = new Set<string>();
  const hide = (parent: string) => {
    for (const task of tasksOf(id)) {
      if (task.parent === parent && !hidden.has(task.id)) {
        hidden.add(task.id);
        hide(task.id);
      }
    }
  };
  for (const parent of closed) hide(parent);
  return taskIdsOf(id).filter((taskId) => !hidden.has(taskId));
};

/* ──────────────────────────────────────────────────────────────────────────────
 * The accents the swatch control offers, and the surfaces the chart speaks.
 * ────────────────────────────────────────────────────────────────────────────── */

export const GANTT_ACCENTS: TrueColor[] = [
  "blue",
  "emerald",
  "violet",
  "amber",
  "rose",
  "cyan",
];

/** The zoom presets, in the order the pill shows them. */
export const GANTT_SPANS = ["10min", "hour", "day", "week", "month", "quarter"] as const;
export type GanttSpan = (typeof GANTT_SPANS)[number];

/** px per day for a span — the rung it names on the engine's zoom ladder. */
export const zoomOfSpan = (span: GanttSpan): number =>
  ({ "10min": 2880, hour: 1152, day: 384, week: 192, month: 96, quarter: 16 })[span];

/* ──────────────────────────────────────────────────────────────────────────────
 * Copy. The chart's strings come from the kit catalog; a few of them can also
 * be overridden through the `labels` prop. These are the strings the stage and
 * its tests look for when the chart is mounted in another language, quoted
 * verbatim from the built-in catalogs — nothing here is a translation invented
 * for a docs page.
 * ────────────────────────────────────────────────────────────────────────────── */

export const UI_LOCALES = ["en", "de", "fr"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

export const LOCALE_LABEL: Record<UiLocale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/** Strings the catalog owns, per locale, as they must appear on screen. */
export interface GanttCatalogCopy {
  /** The chart's own accessible name. */
  root: string;
  /** The empty-state message. */
  empty: string;
  /** The chip on the today line. */
  today: string;
  /** The Task column header — the built-in columns take their titles from the catalog. */
  colTask: string;
  /** The Owner column header. */
  colOwner: string;
  /** The Progress column header. */
  colProgress: string;
  /** The Week button in the zoom pill. */
  zoomWeek: string;
  /** The tail of a milestone bar's accessible sentence. */
  milestoneTail: string;
  /** The delete control on a selected dependency. */
  removeDependency: string;
}

export const CATALOG_COPY: Record<UiLocale, GanttCatalogCopy> = {
  en: {
    root: "Gantt chart",
    empty: "No tasks to display",
    today: "Today",
    colTask: "Task",
    colOwner: "Owner",
    colProgress: "Progress",
    zoomWeek: "Week",
    milestoneTail: "milestone",
    removeDependency: "Remove this dependency (or press Delete)",
  },
  de: {
    root: "Gantt-Diagramm",
    empty: "Keine Aufgaben vorhanden",
    today: "Heute",
    colTask: "Aufgabe",
    colOwner: "Verantwortlich",
    colProgress: "Fortschritt",
    zoomWeek: "Woche",
    milestoneTail: "Meilenstein",
    removeDependency: "Diese Abhängigkeit entfernen (oder Entf drücken)",
  },
  fr: {
    root: "Graphique de Gantt",
    empty: "Aucune tâche à afficher",
    today: "Aujourd'hui",
    colTask: "Tâche",
    colOwner: "Propriétaire",
    colProgress: "Avancement",
    zoomWeek: "Semaine",
    milestoneTail: "jalon",
    removeDependency: "Supprimer cette dépendance (ou appuyer sur Suppr)",
  },
};

/**
 * The five catalog strings the `labels` prop can actually replace. The other
 * twenty-odd — the toolbar, the column headers, the collapse carets, the bar
 * sentences — are read straight from the catalog and are not reachable this
 * way, which is why they are not offered as controls.
 */
export const LABEL_KEYS = ["empty", "today", "task", "progress", "link"] as const;
export type LabelKey = (typeof LABEL_KEYS)[number];

/** `labels={{ … }}` content for the copy override, in the chosen language. */
export const labelsOverrideOf = (locale: UiLocale): Record<LabelKey, string> => {
  const copy = CATALOG_COPY[locale];
  return {
    empty: copy.empty,
    today: copy.today,
    task: locale === "de" ? "Aufgabe" : locale === "fr" ? "Tâche" : "Task",
    progress:
      locale === "de"
        ? "Fortschritt anpassen"
        : locale === "fr"
          ? "Ajuster l'avancement"
          : "Adjust progress",
    link:
      locale === "de"
        ? "Abhängigkeit erstellen"
        : locale === "fr"
          ? "Créer une dépendance"
          : "Create dependency",
  };
};

/* ──────────────────────────────────────────────────────────────────────────────
 * API tables. Types are copied from the component's own interface; defaults
 * are what the destructuring says, nothing else.
 * ────────────────────────────────────────────────────────────────────────────── */

export const GANTT_PROPS_TITLE = "The composite";

export const GANTT_PROPS: PropDoc[] = [
  {
    name: "tasks",
    type: "GanttTask[]",
    description:
      "The plan, controlled. A flat array; hierarchy comes from `task.parent`, swimlanes from `task.lane`. This is the only required prop — a chart with no links, no lanes and no columns still draws.",
  },
  {
    name: "links",
    type: "GanttLink[]",
    default: "[]",
    description:
      "Dependencies between tasks. Each one is drawn as an arrow from source to target; omit the prop and the chart is bars only.",
  },
  {
    name: "lanes",
    type: "GanttLane[]",
    default: "undefined",
    description:
      "Swimlane bands. Tasks join one through `task.lane`, the band prints its label and description, and a drag-to-reorder stays inside the lane it started in.",
  },
  {
    name: "columns",
    type: "GanttColumn[]",
    default: "name / owner / progress",
    description:
      "The fixed table on the left. Three built-in columns ship by default, and their titles follow the resolved copy so a translated chart translates its headers too.",
  },
  {
    name: "icon",
    type: "ReactNode",
    description:
      "A tile at the head of the chart header. The header strip itself is always rendered — it is where the zoom pill lives — this just fills its left end.",
  },
  {
    name: "subtitle",
    type: "string",
    description: "A small uppercase eyebrow above the title.",
  },
  {
    name: "title",
    type: "string",
    description: "The large title line of the chart header.",
  },
  {
    name: "actions",
    type: "ReactNode",
    description:
      "The right-hand region of the header, before the zoom pill — a status pill, a count, anything.",
  },
  {
    name: "headerActions",
    type: "ReactNode",
    description:
      "Ad-hoc controls placed beside the zoom selector, which by default sits between the actions region and the span selector.",
  },
  {
    name: "headerActionsAlign",
    type: `"start" | "end"`,
    default: `"end"`,
    description:
      "Where `headerActions` ride. `end` pins them to the right zone immediately before the zoom pill; `start` puts them in the left zone, after the title block and flush left when there is no icon or title.",
  },
  {
    name: "editable",
    type: "boolean",
    default: "true when a handler is passed",
    description:
      "Pointer editing: move, resize, reorder, draw a dependency. Left unset it is true as soon as any of `onTasksChange`, `onLinksChange` or `onReorder` exists — a read-only chart is one that has nowhere to send an edit.",
  },
  {
    name: "onTasksChange",
    type: "(tasks: GanttTask[]) => void",
    description:
      "Fires with the whole array after a drag, a resize, a progress change or a keyboard nudge. Whatever moved has already been snapped.",
  },
  {
    name: "onLinksChange",
    type: "(links: GanttLink[]) => void",
    description:
      "Fires with the surviving array when a dependency is drawn from a bar's handle or deleted.",
  },
  {
    name: "onReorder",
    type: "(order: string[]) => void",
    description:
      "Fires with the new top-level id order of the lane a row was dropped into.",
  },
  {
    name: "rowOrder",
    type: "string[]",
    description:
      "Controlled top-level order, per lane. Leave it out and the chart keeps its own after a drop.",
  },
  {
    name: "selectedId",
    type: "string | null",
    description: "Controlled selection. Uncontrolled by default.",
  },
  {
    name: "onSelect",
    type: "(id: string | null) => void",
    description:
      "The row the reader last clicked, pressed or walked to with the arrow keys; `null` when the selection was cleared.",
  },
  {
    name: "zoom",
    type: "number",
    description:
      "Pixels per day, controlled. Pass it with `onZoomChange` and the toolbar, the +/− keys and the pinch all report through that pair.",
  },
  {
    name: "onZoomChange",
    type: "(zoom: number) => void",
    description: "The other half of a controlled `zoom`.",
  },
  {
    name: "initialZoom",
    type: "number",
    default: "192",
    description:
      "Pixels per day when uncontrolled — 192 is the week's 12-hour rung, the default. Wins over `initialSpan` when both are given.",
  },
  {
    name: "initialSpan",
    type: "GanttZoomTier",
    description:
      "Open at a named span instead of a number: 10min, hour, day, week, month or quarter, resolved through the engine's own preset table — each one names a rung on the zoom ladder. Ignored when `zoom` is controlled.",
  },
  {
    name: "continuationStyle",
    type: '"chevron" | "fade" | "hatch"',
    default: '"chevron"',
    description:
      "How a bar cut by the view horizon marks its open end — and links that leave the window their edge stub. `chevron` squares the end and stamps a bold `»`/`«` inside it; `fade` dissolves the last pixels into transparency; `hatch` paints a diagonal-stripe band. Off-window items collapse to a small edge chip carrying the dates in its tooltip either way.",
  },
  {
    name: "minZoom",
    type: "number",
    default: "16",
    description:
      "The floor of the zoom, in pixels per day — 16 is the 1-week rung, the wide end of the ladder.",
  },
  {
    name: "maxZoom",
    type: "number",
    default: "5760",
    description:
      "The ceiling of the zoom — 5760 pixels per day, the 1-minute rung: a minute wide is as close as the ladder goes.",
  },
  {
    name: "snap",
    type: "GanttSnap",
    default: `"day"`,
    description:
      "What a drag snaps to: none, hour, day or week. Past the hour-fine zoom threshold, `none` and `day` both refine to the hour, because at that scale a day is a day and a half wide.",
  },
  {
    name: "showToday",
    type: "boolean",
    default: "true",
    description:
      "Draw the today line and its chip across the body. Withheld while the chart is loading or empty, because there is no timeline to cut.",
  },
  {
    name: "today",
    type: "GanttDate",
    default: "new Date()",
    description:
      "Which day is today. Built for demos and tests: pin it and the plan stops walking away from the marker.",
  },
  {
    name: "autoScrollToToday",
    type: "boolean",
    default: "true",
    description:
      "Scroll so that now is centred in the visible timeline on open and whenever the header changes tier. Fine zoom within a tier never re-centres, so a hand-panned chart stays where it was left.",
  },
  {
    name: "rowHeight",
    type: "number",
    default: "44",
    description:
      "Height of a task row in pixels. Unset, the desktop and tablet rungs fall back to 44 and 36; the value you pin outranks both.",
  },
  {
    name: "height",
    type: "number | string",
    default: "520",
    description:
      "The whole component's height. With `fullHeight` it steps down to a minimum the chart may grow past.",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Fill a parent that has a height of its own. The root goes `h-full`, `height` becomes the floor, and a parent with no defined height degrades to exactly that.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description: "Take the available width, passed through to the panel surface.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: `"blue"`,
    description:
      "The accent: today line, selection ring, bars and arrows that carry no colour of their own.",
  },
  {
    name: "variant",
    type: "GanttVariant",
    default: `"elevated"`,
    description:
      "The panel surface for the whole chart — container, header and toolbar — and the source of the hairline dividers, so one prop moves the chart through the panel's surface language.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: `"none"`
    ,
    description: "The container tint, kept separate from the bars' colours.",
  },
  {
    name: "controlsVariant",
    type: "SurfaceVariant",
    default: "the chart's `variant`",
    description:
      "Pin the zoom pill to its own surface, which is how a `none` chart gets a pill that still reads as raised chrome.",
  },
  {
    name: "controlsTone",
    type: "SurfaceTone",
    default: "the chart's `tone`",
    description: "The zoom pill's tint, on the same terms.",
  },
  {
    name: "columnEdges",
    type: "boolean",
    default: "false",
    description:
      "Vertical hairlines on the outer edges of the fixed-column block. On a painted card the border already frames the left edge; on `variant=\"none\"` this is what keeps the table boxed.",
  },
  {
    name: "corner",
    type: "GanttCorner",
    default: `"rounded-sm"`,
    description:
      "The corner radius of the surface. On a `none` chart, which paints no card, the same step shapes the table box instead — top corners on the column header, bottom corners on the body scroller.",
  },
  {
    name: "padding",
    type: "GanttPadding",
    default: `"none"`,
    description:
      "Inset inside the surface. The header seam and the sticky columns keep working; the chart is simply framed.",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description: "Backdrop vibrancy, for the liquid-glass surface.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: `"frosted"`,
    description: "Glass fill opacity, for the liquid-glass surface.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Force at least the first nested-panels depth step, so a tinted chart stays a card when it sits on a matching background.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "The body's loading state, and `aria-busy` on the root. Zoom freezes while it is on: the toolbar is disabled and the +/− keys and the pinch are blocked at the setter too.",
  },
  {
    name: "loaderType",
    type: "PanelLoaderType",
    default: `"skeleton"`,
    description:
      "Which treatment `loading` shows. `skeleton` replaces the rows with a chart-shaped pulse; any other loader variant floats over the body and leaves the rows standing.",
  },
  {
    name: "loadingState",
    type: "ReactNode",
    description: "Replace the built-in skeleton. A spinner overlay keeps its own loader.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    description: "Replace the built-in empty message.",
  },
  {
    name: "labels",
    type: "Partial<GanttLabels>",
    description:
      "Copy overrides, merged key by key over the kit catalog. It reaches ten strings; see the internationalization note for the rest.",
  },
  {
    name: "renderBar",
    type: "(task, geo) => ReactNode",
    description: "Custom bar content, handed the task and its live geometry.",
  },
  {
    name: "renderCell",
    type: "(value, task, column) => ReactNode",
    description:
      "Custom cell content for user columns — the ones whose `key` resolves against `task.values`.",
  },
  {
    name: "resizableColumns",
    type: "boolean",
    default: "false",
    description:
      "Drag-to-resize on the fixed columns. A column opts out with `resizable: false`, which is how the progress column keeps its fixed layout.",
  },
  {
    name: "columnWidths",
    type: "Record<string, number>",
    description:
      "Column widths in pixels, keyed by column. `JSON.stringify` it to save a reader's layout and hand it back to restore.",
  },
  {
    name: "onColumnWidthChange",
    type: "(widths: Record<string, number>) => void",
    description: "Fires when a column resize ends, with the whole widths map.",
  },
  {
    name: "locale",
    type: "string",
    default: "the kit's active locale",
    description:
      "Locale for the scale and date labels. Unset, the chart follows the mounted kit i18n provider.",
  },
  {
    name: "format",
    type: `"desktop" | "tablet" | "mobile"`,
    default: '"desktop"',
    description:
      "The view ladder rung. `desktop` is the full chart; `tablet` is the same chart with rows at 36px (an explicit `rowHeight` still wins); `mobile` replaces the whole chart — scale, grid, bars, link layer and toolbar — with the expandable list below. The ladder is the theme's own `COMPONENT_FORMATS`, not a private union.",
  },
  {
    name: "mobileGrouping",
    type: `"lane" | "flat"`,
    default: '"lane"',
    description:
      "The list's grouping. `lane` cards each swimlane as its own collapsible card on an infinite feed that pages as you scroll; `flat` is a single divided list in the same feed. The grouping switch itself can be switched away with `mobileShowGrouping`.",
  },
  {
    name: "mobileDateScope",
    type: `"today" | "week" | "all"`,
    default: '"all"',
    description:
      "The list's date filter: only rows whose span overlaps today, only this week (the locale's week start), or the whole plan. Filtering changes what the list contains, never the data.",
  },
  {
    name: "mobileShowGrouping",
    type: "boolean",
    default: "true",
    description:
      "Show the segmented switch that moves the list between lane cards and flat. Off, the list keeps whatever `mobileGrouping` says.",
  },
  {
    name: "mobileShowDateScope",
    type: "boolean",
    default: "true",
    description:
      "Show the segmented switch that scopes the list to today, the week or everything.",
  },
  {
    name: "mobileLaneCount",
    type: "boolean",
    default: "true",
    description:
      "Print each section's task count beside its title — the plural is the catalog's, so translated kits translate it.",
  },
  {
    name: "mobileLaneProgress",
    type: "boolean",
    default: "true",
    description:
      "Print each section's roll-up bar and percent. It is the engine's own time-weighted `laneRollupProgress` — the number the chart's lane header shows.",
  },
  {
    name: "mobileStatus",
    type: "boolean",
    default: "true",
    description:
      "Wear a status pill on every row: not started, running, finished, or milestone. The derivation lives in the engine — `type: 'milestone'` wins over progress.",
  },
  {
    name: "mobileTimes",
    type: "boolean",
    default: "true",
    description:
      "Speak each row's dates in words — Started/Starts plus a relative day and a clock, and a finished row's span sentence. The relative day follows `dateLocale`.",
  },
  {
    name: "mobileTimeBar",
    type: "boolean",
    default: "true",
    description:
      "Under a running row, draw the elapsed bar: the track, the fill the task's progress has earned, its start clock at one end and Now at the other. Only running rows get one.",
  },
  {
    name: "mobileStatusTones",
    type: "Partial<Record<GanttStatus, TrueColor>>",
    default: "undefined",
    description:
      "Re-skin one status pill's colour without touching the chart's tokens — `{ running: \"rose\" }` recolours running rows only.",
  },
  {
    name: "mobileOpenAll",
    type: "boolean",
    default: "true",
    description:
      "Whether sections start open when nobody has toggled them. A lane's own `open` and the shared `closedLanes` still outrank it.",
  },
  {
    name: "renderMobileTask",
    type: "(task: GanttTask, lane: GanttLane | null) => ReactNode",
    description:
      "Replace a row's content wholesale. The row keeps its key, its button shell and its selection tap — everything inside the row is yours.",
  },
  {
    name: "renderMobileLane",
    type:
      "(lane: GanttLane, stats: { taskCount: number; progress: number }) => ReactNode",
    description:
      "Replace a section's header — title, count chip and roll-up bar all give way to what you return; the chevron and the tap-to-collapse stay.",
  },
];

export const GANTT_TASK_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable identity: selection, links, `rowOrder`." },
  { name: "name", type: "string", description: "The label in the task column and in the bar's accessible sentence." },
  { name: "start", type: "GanttDate", description: "ISO string, `Date` or epoch milliseconds." },
  { name: "end", type: "GanttDate", description: "A milestone may set it equal to `start`." },
  {
    name: "progress",
    type: "number",
    default: "0",
    description: "Completion from 0 to 1. The progress column prints the rounded percentage.",
  },
  {
    name: "type",
    type: `"task" | "project" | "milestone"`,
    default: `"task"`,
    description:
      "`milestone` collapses the bar to a diamond at its date; `project` marks a group whose bar spans its children.",
  },
  {
    name: "parent",
    type: "string | null",
    description:
      "The parent's id. A child is indented under it, hidden when the parent collapses, and counted into the parent's roll-up.",
  },
  {
    name: "lane",
    type: "string | null",
    description: "Which swimlane band the row belongs to.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: "the chart's `color`",
    description: "Bar colour, independent of the accent — a per-task colour is a status map.",
  },
  {
    name: "open",
    type: "boolean",
    default: "true",
    description: "Whether this group's children are drawn.",
  },
  { name: "owner", type: "string", description: "The owner column's text." },
  { name: "badge", type: "string", description: "Short badge text, when a column asks for one." },
  { name: "badgeColor", type: "TrueColor", description: "The badge's tone." },
  {
    name: "values",
    type: "Record<string, string | number | boolean | null>",
    description: "Cell values for user columns, looked up by `column.key`.",
  },
  {
    name: "locked",
    type: "boolean",
    default: "false",
    description: "No drag, resize or link may move this task. Everything else still works.",
  },
  {
    name: "[key: string]",
    type: "unknown",
    description: "Anything else rides along untouched and comes back in the change callbacks.",
  },
];

export const GANTT_LINK_PROPS: PropDoc[] = [
  { name: "source", type: "string", description: "The task the dependency leaves." },
  { name: "target", type: "string", description: "The task it arrives at." },
  { name: "id", type: "string", description: "Optional identity; without one the triple `source~target~type` is the key." },
  {
    name: "type",
    type: `"fs" | "ff" | "sf" | "ss"`,
    default: `"fs"`,
    description:
      "The constraint. `ff` and `sf` draw dashed; hovering an arrow names which one it is.",
  },
  { name: "color", type: "TrueColor", default: "the chart's `color`", description: "Arrow colour." },
  { name: "[key: string]", type: "unknown", description: "Extra data, carried through untouched." },
];

export const GANTT_LANE_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "What `task.lane` points at." },
  { name: "label", type: "string", description: "The band's title line." },
  { name: "color", type: "TrueColor", default: `"neutral"`, description: "The band's colour." },
  { name: "description", type: "string", description: "A quieter second line under the label." },
  { name: "open", type: "boolean", default: "true", description: "Whether the band's rows are drawn." },
];

export const GANTT_COLUMN_PROPS: PropDoc[] = [
  {
    name: "key",
    type: "string",
    description: "Resolved against `task.name`, `task.owner`, `task.badge` or `task.values[key]`.",
  },
  { name: "title", type: "string", description: "The header cell. Built-in columns take theirs from the resolved copy." },
  { name: "width", type: "string", default: `"160px"`, description: "A CSS width." },
  { name: "align", type: `"left" | "center" | "right"`, description: "Cell alignment." },
  {
    name: "kind",
    type: `"text" | "progress" | "owner" | "badge"`,
    default: `"text"`,
    description: "Which built-in cell layout to use; `progress` is the bar-plus-percentage one.",
  },
  {
    name: "resizable",
    type: "boolean",
    default: "true",
    description: "Opt this column out of resizing even when `resizableColumns` is on.",
  },
];

/**
 * The `labels` object is typed with ten keys. Five of them reach the screen;
 * the table says which, because a reader who overrides the other five and sees
 * nothing change has been led somewhere the component does not go.
 */
export const GANTT_LABEL_PROPS: PropDoc[] = [
  {
    name: "empty",
    type: "string",
    default: `"No tasks to display"`,
    description: "The empty-state message — the one line of the block this prop owns (Gantt.tsx:1406).",
  },
  {
    name: "today",
    type: "string",
    default: `"Today"`,
    description: "The chip on the today line (Gantt.tsx:1371).",
  },
  {
    name: "task",
    type: "string",
    default: `"Task"`,
    description: "The title of the built-in name column (Gantt.tsx:396).",
  },
  {
    name: "progress",
    type: "string",
    default: `"Adjust progress"`,
    description: "The title of the knob on a bar (GanttBodyRow.tsx:614).",
  },
  {
    name: "link",
    type: "string",
    default: `"Create dependency"`,
    description: "The title of the two handles that draw an arrow (GanttBodyRow.tsx:669,677).",
  },
  {
    name: "loading / select / move / resize / duration",
    type: "string",
    description:
      "Part of `GanttLabels`, merged into the resolved copy — and read by nothing. The loading body is a class-driven skeleton, the move and resize handles take their titles from the catalog's `resizeStart` / `resizeEnd`, and no element prints `select` or `duration`. Overriding them changes no pixel, so the playground does not offer them.",
  },
];

/* ──────────────────────────────────────────────────────────────────────────────
 * Reading the chart back. The stage measures the DOM it just painted and prints
 * what it found; the preview tests read the same helpers, so a caption and an
 * expectation can never be two different stories about one render.
 * ────────────────────────────────────────────────────────────────────────────── */

/** All nodes under the stage root matching one of the selectors above. */
export const nodesIn = (root: HTMLElement, selector: string): HTMLElement[] =>
  Array.from(root.querySelectorAll(selector)) as HTMLElement[];

const textOf = (node: Element | null | undefined): string | null => {
  const text = (node?.textContent ?? "").trim();
  return text === "" ? null : text;
};

export interface StageFacts {
  /** Rows the engine keyed `task:`. */
  taskRows: number;
  /** Swimlane bands, keyed `lane:`. */
  laneRows: number;
  /** Bars and milestones together. */
  bars: number;
  /** Bars wider than a milestone diamond — a milestone is 14px tall. */
  milestones: number;
  /** Dependency arrows, counted by their clickable stroke. */
  arrows: number;
  /** Whether the skeleton block is what the body is showing. */
  skeleton: boolean;
  /** Pulsing rows inside that block. */
  skeletonRows: number;
  /** The empty block's line, or `null` when no empty state is drawn. */
  emptyText: string | null;
  /** The overlay a non-skeleton loader paints, or `null`. */
  loader: string | null;
  /** Buttons in the zoom pill — six presets plus the two ± controls. */
  zoomButtons: number;
  /** Whether the pill is disabled, which is what `loading` does to it. */
  zoomFrozen: boolean;
  /** The header's status pill, if it is standing. */
  headerPill: string | null;
  /** The ad-hoc buttons beside the zoom pill. */
  headerButtons: number;
  /** Whether the icon tile is drawn. */
  headerIcon: boolean;
  /** Titles of the fixed table's columns, left to right. */
  columnTitles: string[];
  /** The band rows' own text, top to bottom. A lane the plan declares gets its
   *  label; one it only mentions by id gets that id printed, which is how the
   *  `lanes` prop shows its face. */
  laneLabels: string[];
  /** The today chip's word, or `null` when no line is drawn. */
  todayChip: string | null;
  /** The id of the bar carrying the selection ring, or `null`. */
  selectedBar: string | null;
  /** Column-edge resize handles. */
  resizeHandles: number;
  /** Whether the body is the mobile list rather than the chart. */
  mobile: boolean;
  /** The list's task rows — keyed `task:` like the chart's, counted here. */
  listRows: number;
  /** Lane cards the feed drew, one per visible lane. */
  sections: number;
  /** Status pills across the rows shown. */
  pills: number;
  /** Elapsed bars — one per running row that wears them. */
  timeBars: number;
  /** Radios inside the list's segmented switches. */
  listSwitches: number;
  /** The id of the row taking the selection, or `null`. */
  selectedRow: string | null;
}

/** Everything the stage reads out of one render. */
export const stageFactsOf = (
  root: HTMLElement,
  /** The word the today chip should carry in the chart's current language. */
  todayWord: string = CATALOG_COPY.en.today,
): StageFacts => {
  const mobileRoot = nodesIn(root, SELECTORS.mobile)[0] ?? null;
  const pressed = mobileRoot?.querySelector('[aria-pressed="true"]');
  const pressedKey = pressed?.closest("[data-row-key]")?.getAttribute("data-row-key") ?? null;
  const bars = nodesIn(root, SELECTORS.bar);
  const skeleton = nodesIn(root, SELECTORS.skeleton);
  const empty = nodesIn(root, SELECTORS.empty);
  const loader = nodesIn(root, SELECTORS.loader);
  const toolbar = nodesIn(root, SELECTORS.toolbar)[0] ?? null;
  const zoomButtons = toolbar
    ? (Array.from(toolbar.querySelectorAll("button")) as HTMLButtonElement[])
    : [];
  const columns = nodesIn(root, SELECTORS.columns)[0] ?? null;
  const chips = nodesIn(root, `[${ROOT_ATTR}] span`).filter(
    (node) =>
      (node.textContent ?? "").trim() === todayWord &&
      // A scope switch wearing the same word is a switch radio, not the chip.
      node.closest('[role="radio"]') === null,
  );

  return {
    taskRows: nodesIn(root, SELECTORS.taskRow).length,
    laneRows: nodesIn(root, SELECTORS.laneRow).length,
    bars: bars.length,
    milestones: bars.filter((bar) => bar.querySelector('[class*="rotate-45"]') !== null).length,
    arrows: nodesIn(root, SELECTORS.linkHit).length,
    skeleton: skeleton.length > 0,
    skeletonRows: skeleton.length > 0 ? skeleton[0].children.length : 0,
    emptyText: empty.length > 0 ? textOf(empty[0]) : null,
    loader: loader.length > 0 ? (loader[0].getAttribute("class") ?? "") : null,
    zoomButtons: zoomButtons.length,
    zoomFrozen: zoomButtons.length > 0 && zoomButtons.every((b) => b.disabled),
    headerPill: textOf(nodesIn(root, SELECTORS.headerPill)[0]),
    headerButtons: nodesIn(root, SELECTORS.headerButton).length,
    headerIcon: nodesIn(root, SELECTORS.headerIcon).length > 0,
    laneLabels: nodesIn(root, SELECTORS.laneRow).map((row) => textOf(row) ?? ""),
    columnTitles: columns
      ? (Array.from(columns.children) as HTMLElement[])
          .map((cell) => textOf(cell) ?? "")
          .filter((title) => title !== "")
      : [],
    todayChip: chips.length > 0 ? todayWord : null,
    selectedBar:
      // The ring is the selection's mark on the bar. Match a bare
      // `ring-{n}` loosely — the unfixed weight is a token choice (it is
      // one pixel today), never the contract the probe is reading.
      bars.find((bar) => /ring-\d/.test(bar.getAttribute("class") ?? ""))?.getAttribute(
        "data-gantt-bar",
      ) ?? null,
    resizeHandles: nodesIn(root, SELECTORS.colResize).length,
    mobile: mobileRoot !== null,
    listRows: mobileRoot
      ? mobileRoot.querySelectorAll('[data-row-key^="task:"]').length
      : 0,
    sections: nodesIn(root, SELECTORS.section).length,
    pills: nodesIn(root, SELECTORS.pill).length,
    timeBars: nodesIn(root, SELECTORS.timeBar).length,
    listSwitches: mobileRoot
      ? mobileRoot.querySelectorAll('[role="radio"]').length
      : 0,
    selectedRow:
      pressedKey !== null && pressedKey.startsWith("task:")
        ? pressedKey.slice("task:".length)
        : null,
  };
};

/** What the stage rendered, in the words the stage prints under it. */
export interface GanttScene {
  preset: GanttPresetId;
  span: GanttSpan;
  loading: boolean;
  editable: boolean;
  lanes: boolean;
  links: boolean;
  locale: UiLocale;
}

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/**
 * The sentence under the stage. Every number in it came from `stageFactsOf`, so
 * the sentence cannot outlive the render it describes.
 */
export const captionOf = (facts: StageFacts, scene: GanttScene): string => {
  if (facts.skeleton) {
    return `The body is ${plural(facts.skeletonRows, "row")} of skeleton pulsing where the plan will be, the zoom pill is frozen, and the header has put its pill and its buttons away until the data lands.`;
  }
  if (facts.mobile) {
    if (facts.emptyText !== null) {
      return `Nothing falls inside the scope: the list prints “${facts.emptyText}” and the switches stay put, waiting for a wider day.`;
    }
    const parts = [
      `${plural(facts.listRows, "row")} laid out as a list`,
      facts.sections > 0
        ? `${plural(facts.sections, "lane card")}`
        : "one flat list",
      facts.pills > 0 ? `${plural(facts.pills, "status pill")}` : null,
      facts.timeBars > 0
        ? `${plural(facts.timeBars, "elapsed bar")} under the running rows`
        : null,
    ].filter((piece): piece is string => piece !== null);
    if (!scene.editable) parts.push("read-only, because a list with nowhere to send an edit does not offer drags");
    const tail =
      facts.selectedRow !== null
        ? `The press is on “${facts.selectedRow}”.`
        : "Tap a row and it takes the selection.";
    return `${parts.join(", ")} — no scale, no grid, no bars. ${tail}`;
  }
  if (facts.emptyText !== null) {
    return `Nothing has arrived: the body prints “${facts.emptyText}” and the today line is withheld, because there is no timeline for it to cut.`;
  }
  const parts = [
    `${plural(facts.taskRows, "row")} drawn`,
    `${plural(facts.bars, "bar")}${facts.milestones > 0 ? `, ${plural(facts.milestones, "of them a milestone")}` : ""}`,
  ];
  if (facts.laneRows > 0) parts.push(`${plural(facts.laneRows, "swimlane band")}`);
  if (facts.arrows > 0) parts.push(`${plural(facts.arrows, "dependency arrow")} routed between them`);
  parts.push(`opened at the ${scene.span} scale`);
  if (!scene.editable) parts.push("read-only, because a chart with nowhere to send an edit does not offer drags");
  const tail =
    facts.selectedBar !== null
      ? `The ring is on “${facts.selectedBar}”.`
      : `Click a bar, or walk to one with the arrow keys, and the selection ring lands on it.`;
  return `${parts.join(", ")} — ${facts.columnTitles.join(", ")} across the fixed table. ${tail}`;
};

/* ──────────────────────────────────────────────────────────────────────────────
 * The column sets the playground can pick. One array each, so the chart, the
 * caption and the printed `columns={[…]}` all describe the same table.
 * ────────────────────────────────────────────────────────────────────────────── */

export const BUILTIN_COLUMNS: GanttColumn[] = [
  { key: "name", title: "Task", width: "220px", kind: "text" },
  { key: "owner", title: "Owner", width: "120px", kind: "owner" },
  { key: "progress", title: "Progress", width: "110px", kind: "progress", resizable: false },
];

export const BADGE_COLUMNS: GanttColumn[] = [
  { key: "name", title: "Task", width: "200px", kind: "text" },
  { key: "owner", title: "Owner", width: "110px", kind: "owner" },
  { key: "badge", title: "Badge", width: "100px", kind: "badge" },
  { key: "progress", title: "Progress", width: "110px", kind: "progress", resizable: false },
];

export const LEAN_COLUMNS: GanttColumn[] = [
  { key: "name", title: "Task", width: "260px", kind: "text" },
];

/** `undefined` means: let the chart use its own built-in three. */
export const columnsOf = (set: string): GanttColumn[] | undefined =>
  set === "badge" ? BADGE_COLUMNS : set === "lean" ? LEAN_COLUMNS : undefined;

/** The `columns={[…]}` literal the Code view prints for a picked set. */
export const columnsLiteralOf = (set: string): string => {
  const columns = columnsOf(set);
  if (!columns) return "";
  const rows = columns.map((column) => {
    const parts = Object.entries(column)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
    return `  { ${parts.join(", ")} },`;
  });
  return `[\n${rows.join("\n")}\n]`;
};

/* ──────────────────────────────────────────────────────────────────────────────
 * Keyboard support. Every row below was read out of the two handlers that exist
 * — `onRootKeyDown` on the chart and `onBarKeyDown` on a bar — and nothing else.
 * There is no `onKeyUp` anywhere in the family, and no third handler.
 * ────────────────────────────────────────────────────────────────────────────── */

export interface GanttKeyboardRow {
  keys: string[];
  action: string;
}

/** Keys the chart answers while its own root holds focus. */
export const GANTT_ROOT_KEYS: GanttKeyboardRow[] = [
  {
    keys: ["ArrowDown"],
    action:
      "Moves the selection down one row. The row is selected, not focused — the ring travels with it.",
  },
  { keys: ["ArrowUp"], action: "The same walk, upward." },
  { keys: ["Home"], action: "Selects the first row." },
  { keys: ["End"], action: "Selects the last row." },
  {
    keys: ["+", "="],
    action: "Zooms in one step — the same ×1.25 the pill's plus button applies.",
  },
  { keys: ["-", "_"], action: "Zooms out one step." },
  {
    keys: ["Escape"],
    action: "Drops the selected dependency arrow. Read only while an arrow is selected.",
  },
  {
    keys: ["Delete", "Backspace"],
    action:
      "Removes the selected dependency arrow, then reports the new link list through onLinksChange.",
  },
];

/** Keys a focused bar answers. Both handlers bail out unless the chart is interactive, the task unlocked and onTasksChange wired. */
export const GANTT_BAR_KEYS: GanttKeyboardRow[] = [
  {
    keys: ["ArrowLeft"],
    action:
      "Moves the whole bar one snap step earlier. The step is a week on the week snap, an hour past the hour-fine zoom, a day otherwise.",
  },
  { keys: ["ArrowRight"], action: "The same, later." },
  {
    keys: ["Shift", "ArrowLeft"],
    action: "Shortens the bar at its start, never past an hour before its end.",
  },
  {
    keys: ["Shift", "ArrowRight"],
    action: "Lengthens the bar at its end, never past an hour after its start.",
  },
  {
    keys: ["Enter"],
    action: "Selects the bar — the same selection a click makes.",
  },
  { keys: [" "], action: "Selects the bar, as Enter does." },
  {
    keys: ["ArrowUp", "ArrowDown"],
    action:
      "Deliberately not handled by the bar: the key bubbles to the chart, which walks its selection, so a focused bar never steals vertical scrolling from the page.",
  },
];

/** The row that closes the table: what the chart does not answer. */
export const GANTT_NO_MORE_KEYS: GanttKeyboardRow = {
  keys: ["—"],
  action:
    "Nothing else. There is no onKeyUp in the family, no focus trap and no aria-activedescendant: the bars, the pill's buttons and the resize handles are ordinary focusable elements, and every key they answer is listed above.",
};
