/**
 * Task Board fixture: the vocabulary the stage, the Code view and the two test
 * files share, so a fact is read from the component once and quoted everywhere.
 *
 * Nothing here guesses at the component. Every `data-*`, `role` and `aria-*`
 * below was lifted from `react/src/components/TaskBoard/`, every catalog string
 * from `common/i18n/builtIn/*.ts`, and every keyboard row from
 * `useTaskBoardKeyboard.ts` / `useTaskBoardColumnDrag.ts`. The preview tests
 * assert against these constants; the stage reads them back out of the live DOM
 * and prints what it saw, so a caption can never claim a card count the board
 * did not draw.
 */

import type { PropDoc } from "../../shared/A11ySections";
import type {
  TaskBoardCard,
  TaskBoardColumn,
  TaskBoardSample,
  TrueColor,
} from "@cjlapao/ui-kit";
import { sampleTaskBoard } from "@cjlapao/ui-kit";

// ── Stage markers ────────────────────────────────────────────────────────────

/** On the stage wrapper, so a test can scope every query to the demo. */
export const STAGE_CLASS = "kit-docs-task-board-stage";
/** On the `<TaskBoard>` root — the component's own `data-taskboard` stays untouched. */
export const ROOT_ATTR = "data-task-board-demo-root";
/** One span per fact the stage read back out of the board. */
export const REPORT_ATTR = "data-report";
/** The sentence under the stage describing what was drawn. */
export const CAPTION_ATTR = "data-stage-caption";
/** The framed page the board sits on, so the surface has something to sit in. */
export const FRAME_ATTR = "data-task-board-frame";
/** The strip of app chrome above the board (project name, teammate faces). */
export const CHROME_ATTR = "data-task-board-chrome";
/** The event log, written by the board's own callbacks. */
export const LOG_ATTR = "data-task-board-event-log";

export const COLUMNS_REPORT = "columns";
export const CARDS_REPORT = "cards";
export const BUCKETS_REPORT = "buckets";
export const LANES_REPORT = "lanes";
export const HEAD_REPORT = "header";
export const STATES_REPORT = "states";
export const LAST_REPORT = "last";

/**
 * Every query the stage and the tests share. Each was lifted from the component
 * source: `data-bucket` (`TaskBoardBucket.tsx`), `data-card-id`
 * (`TaskBoardCard.tsx`), `data-column-grip` (`useTaskBoardColumnDrag.ts`),
 * `data-lane-cell` (`TaskBoardLaneGrid.tsx`).
 */
export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  board: "[data-taskboard]",
  live: "[data-taskboard-live]",
  columns: "[data-taskboard-columns]",
  mobile: "[data-taskboard-mobile]",
  chips: "[data-column-chip]",
  chipActive: "[data-column-chip][data-active]",
  cardMenu: "[data-card-menu]",
  header: "[data-taskboard-header]",
  people: "[data-taskboard-people]",
  column: "[data-column-id]",
  columnOf: (id: string) => `[data-column-id="${id}"]`,
  columnBody: "[data-column-body]",
  columnCount: "[data-column-count]",
  collapsed: "[data-collapsed]",
  wip: "[data-wip]",
  dropInvalid: '[data-drop="invalid"]',
  card: "[data-card-id]",
  cardBody: "[data-column-body]",
  cardShell: "[data-card-shell]",
  cardActions: "[data-card-actions]",
  grabbed: "[data-grabbed]",
  cardOf: (id: string) => `[data-card-id="${id}"]`,
  cardAvatars: "[data-card-avatars]",
  cardSubtasks: "[data-card-subtasks]",
  cardPriority: "[data-card-priority]",
  cardDue: "[data-card-due]",
  cardNotice: "[data-card-notice]",
  bucket: "[data-bucket]",
  laneGrid: "[data-lane-grid]",
  laneRow: "[data-lane-id]",
  laneCount: "[data-lane-count]",
  laneCell: "[data-lane-cell]",
  laneColumnHeader: "[data-lane-column-header]",
  grip: "[data-column-grip]",
  addColumn: "[data-taskboard-add-column]",
  skeleton: "[data-taskboard-skeleton]",
  empty: "[data-taskboard-empty]",
  alert: '[role="alert"]',
  loader: '[role="status"]',
  clone: "[data-taskboard-clone]",
  columnClone: "[data-taskboard-column-clone]",
  ghost: "[data-taskboard-ghost]",
} as const;

// ── The two sample boards ────────────────────────────────────────────────────

export type TaskBoardPresetId = "roadmap" | "fieldOps";

export const PRESET_LABEL: Record<TaskBoardPresetId, string> = {
  roadmap: "Horizon Roadmap",
  fieldOps: "FieldOps Dispatch",
};

/** `sampleTaskBoard` exports two functions, not constants — each call is fresh. */
export function sampleOf(preset: TaskBoardPresetId): TaskBoardSample {
  return preset === "fieldOps" ? sampleTaskBoard.fieldOps() : sampleTaskBoard.roadmap();
}

/** The strip of app chrome above the board, and the board's own header copy. */
export const HEADER_COPY: Record<TaskBoardPresetId, { title: string; subtitle: string }> = {
  roadmap: { title: "Horizon Roadmap", subtitle: "Q3 launch command center" },
  fieldOps: { title: "FieldOps Dispatch", subtitle: "Regional service lanes · Today" },
};

/**
 * The message the demo hands to `error`. It is the demo's own sentence, not a
 * catalog string — the kit's built-in message is `kit.taskboard.error`, which
 * the reader never types.
 */
export const BOARD_ERROR = "The board service did not answer.";

/** The card count that rides in the header pill. */
export const summaryLabelOf = (count: number): string =>
  `${count} ${count === 1 ? "card" : "cards"}`;

/**
 * Each card coloured by its first tag — the stage's stand-in for the status or
 * type a real app would carry on its own field. The same map feeds the Code
 * view, so what the reader sees is what the printed `CARDS` literal holds.
 */
export const TAG_TONES: Record<string, TrueColor> = {
  activation: "sky",
  billing: "amber",
  enterprise: "violet",
  analytics: "teal",
  research: "fuchsia",
  checkout: "rose",
  mobile: "indigo",
  platform: "slate",
  quote: "sky",
  retail: "amber",
  access: "violet",
  "cold-chain": "cyan",
  security: "rose",
  handoff: "teal",
  crew: "lime",
  safety: "red",
  baggage: "orange",
};

export function toneForCard(card: TaskBoardCard): TrueColor | undefined {
  const first = card.tags?.[0];
  const label = typeof first === "string" ? first : first?.label;
  return label ? (TAG_TONES[label] ?? "emerald") : undefined;
}

/**
 * The rules the `Guarded moves` knob puts into the printed `COLUMNS` literal.
 * Ready accepts only Discovery; Blocked and Closed are locked; the two working
 * columns get a WIP limit. Both halves of the demo read this one function.
 */
export function withRules(
  columns: TaskBoardColumn[],
  options: { wip: boolean; rules: boolean },
): TaskBoardColumn[] {
  return columns.map((column) => ({
    ...column,
    wipLimit: options.wip && (column.id === "building" || column.id === "onsite")
      ? column.id === "building"
        ? 4
        : 5
      : undefined,
    accepts: options.rules && column.id === "ready" ? ["discovery"] : undefined,
    locked: options.rules && (column.id === "blocked" || column.id === "closed")
      ? true
      : undefined,
  }));
}

/** Where the app closes card creation, for the `canAddCard` knob. */
export const NO_ADD_COLUMNS = ["blocked", "closed"];

/** Board-wide caps worth trying against the samples (3–4 cards per column). */
export const MAX_ITEMS_OPTIONS = [
  { label: "No limit", value: "none" },
  ...[3, 4, 5, 6].map((n) => ({ label: String(n), value: String(n) })),
];

export const COLUMN_WIDTH_OPTIONS = [
  { label: "Auto (from size)", value: "auto" },
  { label: "240 px", value: "240" },
  { label: "320 px", value: "320" },
  { label: "400 px", value: "400" },
];

/** Dots shown for a card's sub tasks — the rest stack. */
export const SUBTASK_DOT_OPTIONS = [1, 2, 3, 4, 5, 6].map((n) => ({
  label: String(n),
  value: String(n),
}));

/** The accents the playground offers. `color` is a full `TrueColor`, 21 strong. */
export const ACCENT_OPTIONS = [
  { label: "Blue", value: "blue" },
  { label: "Emerald", value: "emerald" },
  { label: "Sky", value: "sky" },
  { label: "Teal", value: "teal" },
  { label: "Violet", value: "violet" },
  { label: "Fuchsia", value: "fuchsia" },
  { label: "Amber", value: "amber" },
  { label: "Rose", value: "rose" },
];

/** The `labels` overrides the playground prints, with the string it replaces. */
export const LABEL_OVERRIDES: Array<{ key: string; value: string; instead: string }> = [
  { key: "addCard", value: "+ New card", instead: "Add card" },
  { key: "empty", value: "Nothing in the queue", instead: "No cards yet" },
  { key: "retry", value: "Try again", instead: "Retry" },
];

// ── UI languages ─────────────────────────────────────────────────────────────

export const UI_LOCALES = ["en", "de", "fr"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

export const LOCALE_LABEL: Record<UiLocale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/**
 * What the catalogs say for the handful of strings the demo itself quotes in
 * prose. Read out of `common/i18n/builtIn/{en,de,fr}.ts` and asserted verbatim
 * by `taskBoardSnippet.test.ts` through the kit's own ICU parser — the tests,
 * not this table, are the authority.
 */
export interface TaskBoardCatalogCopy {
  /** The board's accessible name. */
  root: string;
  /** The empty-state message. */
  empty: string;
  /** The built-in error message. */
  error: string;
  /** The Retry button. */
  retry: string;
  /** Every column's Add card button. */
  addCard: string;
  /** A bucket's accessible name suffix. */
  cardCountOne: string;
  cardCountOther: string;
  /** The pick-up announcement. */
  grabbed: string;
  /** The lane cell's Add card label prefix. */
  addColumn: string;
}

// ── API tables ───────────────────────────────────────────────────────────────

/** Every row here is a member of `TaskBoardProps` (`TaskBoard.tsx`). */
export const TASKBOARD_PROPS: PropDoc[] = [
  {
    name: "cards",
    type: "TaskBoardCard[]",
    description:
      "The cards, controlled. Order inside a column × lane is the order of this array — there is no second ordering to keep in sync. A card whose `column` matches no column is dropped, and a missing or unknown `lane` lands in the first lane.",
  },
  {
    name: "columns",
    type: "TaskBoardColumn[]",
    description: "The columns, in order. With `lanes`, this is the grid's column axis.",
  },
  {
    name: "lanes",
    type: "TaskBoardLane[]",
    description:
      "The rows of the `lanes` layout. Only live when `layout=\"lanes\"` and the array is non-empty — a `columns` board ignores it entirely.",
  },
  {
    name: "priorities",
    type: "TaskBoardPriority[]",
    description:
      "The priority vocabulary: each card's `priority` is looked up here for its label, colour and optional `icon` — and the chip that shows it is the picker's trigger, a Menu listing the vocabulary in rank order, index 0 highest. Array order is that rank, so your order is the law. Picking writes the card through `onCardsChange`; a read-only board still opens the picker, nothing can change. Omit the prop and the board uses the built-in six: P0 through P5, index 0 highest. Cards whose priority is absent from the list still render, unstyled.",
  },
  {
    name: "layout",
    type: "TaskBoardLayout",
    default: '"columns"',
    description: "`columns` is the board; `lanes` crosses the same columns with `lanes`.",
  },
  {
    name: "format",
    type: `"desktop" | "tablet" | "mobile"`,
    default: '"desktop"',
    description:
      "The view ladder rung. `desktop` is the full board; `tablet` is that same board at `sm` density (an explicit `size` still wins); `mobile` replaces the columns row with one column at a time — a chips controller in the columns' own colours, the open column's name and count, and its cards stacked in a feed, each wearing the … overflow that fires `onCardContextMenu` where right-click would. There `layout=\"lanes\"`, `editMode`, `columnWidth`, `columnCorner` and `autoCollapseEmpty` are ignored. The ladder is the theme's own `COMPONENT_FORMATS`, not a private union.",
  },
  {
    name: "cardLayout",
    type: "TaskBoardCardLayout",
    default: '"detailed"',
    description:
      "`detailed` shows description, tags, checklist and due date; `compact` is one line with the avatar in the title row. Sub task dots show in both.",
  },
  {
    name: "subtaskMaxVisible",
    type: "number",
    default: "3",
    description:
      "How many sub task dots a card shows before the rest stack. It widens the window; it never adds a tab stop — the dots are read-only.",
  },
  {
    name: "renderCard",
    type: "(card, state: TaskBoardCardState) => ReactNode",
    description:
      "Swaps a card's body. The shell — drag, focus, selection, teammate ring — stays the board's, and the state argument (`dragging`, `grabbed`, `held`, `notice`, `selected`, `pending`) tells the body what is happening to it.",
  },
  {
    name: "onCardsChange",
    type: "(next: TaskBoardCard[], move: TaskBoardMove) => void",
    description:
      "The single commit event: the next cards array and the move that produced it (`{ cardId, from, to }`, each slot `{ column, lane, index }`), ready for your undo history or your API. Never fires for a same-slot or refused drop.",
  },
  {
    name: "onColumnsChange",
    type: "(next: TaskBoardColumn[]) => void",
    description:
      "Collapse changes — and, in edit mode, column reorders, edits and added columns. Omit it and the carets stay but the layout is fixed: no grips, no add-column slot, no edit buttons.",
  },
  {
    name: "onLanesChange",
    type: "(next: TaskBoardLane[]) => void",
    description: "The lane carets. Omit it and lanes cannot collapse.",
  },
  {
    name: "onBeforeMove",
    type: "(move: TaskBoardMove) => boolean | Promise<boolean>",
    description:
      "Your own check, awaited before the commit. A refusal (or a throw) puts the card back with no rollback code and never reaches `onCardsChange`; while it is pending the card carries `data-pending`, `aria-busy` and a pulse.",
  },
  {
    name: "editable",
    type: "boolean",
    default: 'true when onCardsChange is set',
    description:
      "There is no literal default: the board computes `editable ?? Boolean(onCardsChange)`. A read-only board starts no drag, keyboard grab or column edit.",
  },
  {
    name: "maxItems",
    type: "number",
    description:
      "Board-wide hard cap per column; a column's own `maxItems` overrides it. At the cap the Add card button disappears and drops into it are refused. Reordering inside an at-max column stays legal — the cap only applies when the column changes.",
  },
  {
    name: "editMode",
    type: "boolean",
    default: "false",
    description:
      "Unlocks the layout: a grip per column, an edit button per column, and the add-column slot. It needs `onColumnsChange` — without it nothing is editable.",
  },
  {
    name: "autoCollapseEmpty",
    type: "boolean",
    default: "false",
    description:
      "Empty columns read as collapsed without touching your data (nothing is emitted), and a caret click wins for the session. Inert in the `lanes` layout.",
  },
  {
    name: "onCardOpen",
    type: "(card: TaskBoardCard) => void",
    description:
      "A click or Enter on a card. Suppressed after a pointer drag, so the drag's end does not also open the editor.",
  },
  {
    name: "cardActions",
    type: "(card: TaskBoardCard) => TaskBoardCardAction[] | undefined",
    description:
      "The card's bottom action row, rendered by the board: one row of buttons per card, all styled the same — icon actions are the kit's ExpandableButton, quiet at rest with the label springing out on hover or focus. The row sits beside the card button, never inside it, so an action click cannot open the card, arm a drag or change selection; the buttons join the tab order only while their card holds the roving tab stop. `undefined` or an empty list for a card renders no row.",
  },
  {
    name: "cardActionsAlign",
    type: `"start" | "end"`,
    description:
      "Which reading edge the actions row hugs; `\"end\"` mirrors under `dir=\"rtl\"` because it names the reading end, not the physical right. The row holds its width either way — the widest possible label reveal is priced in before anything hovers. Default `start`.",
  },
  {
    name: "renderCardLinks",
    type: "(card: TaskBoardCard) => ReactNode | undefined",
    description:
      "The body of the card's links popover: content for a card grows a link icon button on its meta row, opening a Popover that shows exactly what you returned — the kit owns the shell, you own the body. `undefined` for a card renders no trigger at all. Called during render, so keep it cheap and side-effect free, like `cardActions`.",
  },
  {
    name: "priorityMenuProps",
    type: "TaskBoardPriorityMenuProps",
    description:
      "The priority picker's paint — variant, tone, corner, the glass family, row density and more. Each knob resolves **override → board → kit default**: unset knobs follow the board's own chrome, so a toned or glassy board dresses its popups the way it dresses its cards. Board-level — one wardrobe for every card's picker, never per card. Chrome only: the vocabulary stays `priorities` and the write stays `onCardsChange`.",
  },
  {
    name: "linksPopoverProps",
    type: "TaskBoardLinksPopoverProps",
    description:
      "The cards' links popover paint — the same **override → board → kit default** resolution and the same board-level scope as `priorityMenuProps`. The body stays the app's, via `renderCardLinks`.",
  },
  {
    name: "onCardContextMenu",
    type: "(payload: TaskBoardContextMenuPayload) => void",
    description:
      "Right-click, Shift+F10 or the Menu key. The payload carries the card, its slot and the `x`/`y` to anchor your menu at — the element centre for the keyboard route.",
  },
  {
    name: "cardHoverable",
    type: "boolean",
    description:
      "Clickable cards answer the pointer. With a click opportunity — `onCardOpen` or `onCardContextMenu` — every card washes one step under the cursor, presses one further and ignites its rim: the kit's standard clickable-surface hover, in the hue the card already wears (its own `tone` → `cardTone` → the board's own hue; a card with no hue anywhere takes the kit's neutral veil). A card held by a peer and the in-flight drag placeholder never answer. Default `false`.",
  },
  {
    name: "onAddCard",
    type: "(target: { column: string; lane: string | null }) => void",
    description:
      "The Add card buttons: the column footer and, in the lanes layout, each column × lane cell. Omit it and there are no such buttons.",
  },
  {
    name: "canAddCard",
    type: "(target: { column: string; lane: string | null }) => boolean",
    description:
      "Hides an Add card button — nothing more. It is read at render time and never consulted by the move rules, so it does not gate drops; that is `accepts`, `locked` and `maxItems`.",
  },
  {
    name: "selectedIds / onSelectionChange",
    type: "string[] / (ids: string[]) => void",
    description:
      "Selection is uncontrolled unless you pass `selectedIds`. Click selects one, Ctrl/⌘ toggles, Shift ranges within the bucket; a modifier click selects without opening.",
  },
  {
    name: "transport / currentUser",
    type: "TaskBoardTransport / TaskBoardUser",
    description:
      "Live collaboration. `transport` is `{ publish(event), subscribe(handler) → unsubscribe }`; both props are needed for anything to run — without them the board adds no timers, no locks and no ghosts. `createBroadcastChannelTransport(room)` is the kit's own tab-to-tab implementation.",
  },
  {
    name: "icon / title / subtitle / summary / actions",
    type: "ReactNode",
    description:
      "The header, which appears when any of them is non-null. It never names the board for a screen reader: that is `kit.taskboard.root`.",
  },
  {
    name: "loading",
    type: "boolean",
    description:
      "With `loaderType=\"skeleton\"` it draws a board-shaped skeleton and sets `aria-busy` on the root; with any other loader type the overlay lands on top of the real board, empty state included.",
  },
  {
    name: "error",
    type: "ReactNode | boolean",
    description:
      "`true` uses the built-in message; a node renders as given. A falsy node — `\"\"`, `0` — renders the normal board, because the branch tests the prop, not its type.",
  },
  {
    name: "onRetry",
    type: "() => void",
    description: "The Retry button under the error message, sized `sm` and outlined.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    description:
      "Replaces the empty message. The columns stay, so Add card is still reachable.",
  },
  {
    name: "variant",
    type: "TaskBoardVariant",
    default: '"elevated"',
    description:
      "The chrome. `plain` draws a bare flex div — and then `tone`, `corner`, `padding`, `glassOpacity`, `vibrancy`, `specularMode` and `raisedSurface` do nothing at all.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    description:
      "`none` plus every `TrueColor`. Panel chrome only; ignored by `variant=\"plain\"`.",
  },
  {
    name: "cardTone",
    type: "SurfaceTone",
    description:
      "The tone untoned cards wear. A colour paints them with the exact rung a card carries as its own `tone`; `none` keeps them plain even on a toned board; omit it and they follow the board's `tone`, one step lighter. The lanes' chrome follows `tone` either way.",
  },
  {
    name: "corner / padding / glassOpacity / vibrancy / specularMode / raisedSurface",
    type: "Panel chrome",
    default: 'corner "rounded-md" · padding "none" · raisedSurface false',
    description: "The Panel's own surface props, passed through. None of them reach a `plain` board.",
  },
  {
    name: "columnCorner",
    type: "TaskBoardCorner",
    default: '"rounded-md"',
    description:
      "The column wells, on the same container scale as the board's `corner`. The loading skeleton wells follow it too.",
  },
  {
    name: "loaderType",
    type: "PanelLoaderType",
    default: '"skeleton"',
    description: "`skeleton`, `spinner` or `progress`. The last two are an overlay, not a replacement.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description: "Accent for focus, selection, the drag clone, and the column edge when a column has no colour of its own.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description: "Column width and card density together: 232 / 248 / 288 / 320 / 352 px from xs to xl.",
  },
  {
    name: "columnWidth",
    type: "number | string",
    default: '"auto"',
    description:
      "Overrides the shared expanded-column width. Numbers are pixels, CSS lengths such as `\"20rem\"` are accepted; `auto`, an empty string, a non-finite number and anything ≤ 0 fall back to the width from `size` without changing card density.",
  },
  {
    name: "labels",
    type: "Partial<TaskBoardLabels>",
    description:
      "Per-board overrides of the `kit.taskboard.*` strings. Note the fine print: an override interpolates `{token}` placeholders only — no ICU plural syntax — which is why `cardCount` reads as one flat string here but pluralises from the catalog.",
  },
  {
    name: "height / className",
    type: "number | string / string",
    description:
      "The columns scroll inside `height`. `className` lands on the Panel, not on the `[data-taskboard]` root.",
  },
];

/** One card — `TaskBoardCard` in `common/taskboard/types.ts`. */
export const TASKBOARD_CARD_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable id: the move payload and the selection key." },
  { name: "title", type: "string", description: "The card's accessible name (`aria-label`), and its visible title." },
  { name: "column", type: "string", description: "Which column it sits in. Unknown ids are dropped from the board." },
  { name: "lane", type: "string", description: "Which lane it sits in. Missing or unknown lands in the first lane." },
  { name: "description", type: "string", description: "The body of a `detailed` card; a notes icon on a `compact` one." },
  { name: "tags", type: "TaskBoardTag[]", description: "Rendered as `#tag`, plain strings or `{ label }`." },
  { name: "priority", type: "string", description: "A key into `priorities` — the chip it paints is the picker's trigger, and picking a row writes the card through `onCardsChange`." },
  { name: "assignees", type: "TaskBoardUser[]", description: "Up to three faces on the card — `MAX_ASSIGNEES` — with no `+N` control by design." },
  { name: "due", type: "TaskBoardDate", description: "A `Date` or a bare `YYYY-MM-DD` (parsed as local, not UTC). Formatted with the engine's locale; unparseable means no chip at all." },
  { name: "checklist", type: "{ done: number; total: number }", description: "The `{done}/{total}` fraction and its icon." },
  {
    name: "subtasks",
    type: "TaskBoardSubtask[]",
    description:
      "A read-only DotStepper row: one dot per sub task (done · active · pending · error) plus a `done/total` fraction. `status` overrides the inference from `done`.",
  },
  { name: "points", type: "number", description: "Rendered as `{points}p` — the suffix is not a catalog string." },
  { name: "locked", type: "boolean", description: "No drag, no keyboard grab, and `validateMove` refuses it as a move." },
  { name: "tone", type: "TrueColor", description: "Tints the card surface. It survives glass (as a translucent tint) and rides along on the drag clone." },
  { name: "data", type: "unknown", description: "Your payload, carried through untouched — including across a move." },
];

/** One column — `TaskBoardColumn`. */
export const TASKBOARD_COLUMN_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "The slot key every move speaks in." },
  { name: "title", type: "string", description: "Column heading, and the `{name}` in the collapse, move and edit labels." },
  { name: "color", type: "TrueColor", description: "The column edge; falls back to the board's `color`." },
  { name: "wipLimit", type: "number", description: "Soft limit: the chip reads `count / limit`, and `data-wip` goes `ok` → `full` → `over`, which refuses a drop. Over the limit is legal data, not an error state." },
  { name: "maxItems", type: "number", description: "Hard cap for this column, overriding the board's `maxItems`; hides Add card and refuses entries." },
  { name: "locked", type: "boolean", description: "No card moves in or out of it." },
  { name: "collapsed", type: "boolean", description: "A 44 px strip. `autoCollapseEmpty` simulates this for empty columns without writing it back." },
  { name: "accepts", type: "string[]", description: "Which columns may move cards into this one. Checked by the engine: a refused bucket turns red and never previews the card." },
];

/** One lane — `TaskBoardLane`. */
export const TASKBOARD_LANE_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "The lane key in a move's `to.lane`." },
  { name: "title", type: "string", description: "Row label, and the `{lane}` in the move announcement." },
  { name: "color", type: "TrueColor", description: "The lane label's accent." },
  { name: "collapsed", type: "boolean", description: "Collapses the row's cells and keeps its header." },
  { name: "wipLimit", type: "number", description: "Counts the whole lane across columns; `over` refuses a drop." },
  { name: "locked", type: "boolean", description: "No card moves into or out of the lane." },
];

/** One sub task — `TaskBoardSubtask`. */
export const TASKBOARD_SUBTASK_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable id for the dot." },
  { name: "title", type: "string", description: "Names the dot: `{title}, step i of n, {status}`." },
  { name: "done", type: "boolean", description: "Drives the status when `status` is not given." },
  { name: "status", type: "TaskBoardSubtaskStatus", description: "`done` · `active` · `pending` · `error`; overrides the inference." },
];

/**
 * One card action, as `cardActions` returns them. Read from the interface's
 * own file, the same way the four data shapes are read from theirs.
 */
export const TASKBOARD_ACTION_PROPS: PropDoc[] = [
  { name: "id", type: "string", description: "Stable key of the button, printed as `data-card-action`." },
  { name: "label", type: "string", description: "The text that springs out of an icon action, the caption of a text one — and always the button's accessible name." },
  { name: "icon", type: "string | ReactElement", description: "With it the button is the kit's ExpandableButton: quiet at rest, the label springs out on hover or focus while the row holds its width. A kit icon name or your own element; omitted → a compact text button." },
  { name: "disabled", type: "boolean", description: "Adds to the board's own suppression: a grabbed, held, pending or dragged card disables every action on it anyway." },
  { name: "danger", type: "boolean", description: "The button in the red family — the kit's `color=\"red\"`, not a custom class." },
  { name: "onSelect", type: "(card: TaskBoardCard) => void", description: "The button's click. It never also fires `onCardOpen` or a selection change: the row sits beside the card button, not inside it." },
];

/**
 * The `labels` keys. Read from the renderers, not from the type: which strings
 * a renderer asks for is a fact about the component, and two of the 41 catalog
 * keys turn out to have no reader at all.
 */
export const TASKBOARD_LABEL_PROPS: PropDoc[] = [
  { name: "root / empty / error / retry", type: "string", description: "The board's accessible name, the empty message, the built-in error message and the Retry button." },
  { name: "addCard / addColumn / columnName", type: "string", description: "The Add card buttons, the add-column slot's button and its input placeholder." },
  { name: "collapse / expand / editColumn / moveColumn", type: "string", description: "The three caret and grip buttons, named with `{name}`." },
  { name: "cardCount / wip", type: "string", description: "The bucket's accessible name and the header chip. `cardCount` is the one key whose catalog value is an ICU plural — an override here loses the plural." },
  { name: "grabbed / moved / movedLane / dropped / cancelled", type: "string", description: "The live-region sentences a keyboard move speaks." },
  { name: "held / heldShort / notAllowed / online", type: "string", description: "The teammate-held title, the lost-grab notice, the refused bucket's tooltip and the people group's name." },
  { name: "notes / checklist / subtasks / due / links", type: "string", description: "Card affordance names — the first four carry `{token}` values; `links` names the links-popover's icon button." },
  { name: "columnColor / wipLimit / wipLimitHint / maxItems / maxItemsHint / lockColumn / lockColumnHint / acceptsFrom / acceptsAny / save / cancel", type: "string", description: "The column editor's form." },
  {
    name: "loading · pending",
    type: "string",
    description:
      "In the catalog and in `TaskBoardLabels`, and read by no renderer: the skeleton draws blocks, and a pending card pulses. Overriding them changes no pixel.",
  },
];

// ── What the catalogs say ────────────────────────────────────────────────────

/**
 * Verbatim from `common/i18n/builtIn/{en,de,fr}.ts`. `taskBoardSnippet.test.ts`
 * re-reads these keys through the kit's own ICU parser and fails if a value
 * here has drifted from the catalog, so the page can quote them without anyone
 * trusting a transcription.
 */
export const CATALOG_COPY: Record<UiLocale, TaskBoardCatalogCopy> = {
  en: {
    root: "Task board",
    empty: "No cards yet",
    error: "Couldn’t load the board",
    retry: "Retry",
    addCard: "Add card",
    cardCountOne: "1 card",
    cardCountOther: "3 cards",
    grabbed: "Picked up {title}. Use arrow keys to move, Space to drop, Escape to cancel.",
    addColumn: "Add column",
  },
  de: {
    root: "Aufgabenboard",
    empty: "Noch keine Karten",
    error: "Board konnte nicht geladen werden",
    retry: "Erneut versuchen",
    addCard: "Karte hinzufügen",
    cardCountOne: "1 Karte",
    cardCountOther: "3 Karten",
    grabbed:
      "{title} aufgenommen. Mit den Pfeiltasten verschieben, Leertaste zum Ablegen, Escape zum Abbrechen.",
    addColumn: "Spalte hinzufügen",
  },
  fr: {
    root: "Tableau des tâches",
    empty: "Aucune carte pour l’instant",
    error: "Impossible de charger le tableau",
    retry: "Réessayer",
    addCard: "Ajouter une carte",
    cardCountOne: "1 carte",
    cardCountOther: "3 cartes",
    grabbed:
      "{title} saisie. Flèches pour déplacer, Espace pour déposer, Échap pour annuler.",
    addColumn: "Ajouter une colonne",
  },
};

/**
 * The keys the renderers actually ask for, as `text("…")` calls in
 * `react/src/components/TaskBoard/` — `collapse` and `expand` included, via the
 * ternary at `TaskBoardColumn.tsx` / `TaskBoardLaneGrid.tsx` that a naive
 * `text("collapse")` grep misses.
 */
export const LIVE_LABEL_KEYS = [
  "root",
  "empty",
  "error",
  "retry",
  "addCard",
  "collapse",
  "expand",
  "cardCount",
  "wip",
  "grabbed",
  "moved",
  "movedLane",
  "dropped",
  "cancelled",
  "held",
  "heldShort",
  "notAllowed",
  "online",
  "notes",
  "checklist",
  "subtasks",
  "due",
  "addColumn",
  "columnName",
  "moveColumn",
  "columnGrabbed",
  "columnMoved",
  "editColumn",
  "columnColor",
  "wipLimit",
  "wipLimitHint",
  "lockColumn",
  "lockColumnHint",
  "acceptsFrom",
  "acceptsAny",
  "save",
  "cancel",
  "maxItems",
  "maxItemsHint",
] as const;

/** The two catalog keys with no reader: the skeleton draws blocks, pending pulses. */
export const INERT_LABEL_KEYS = ["loading", "pending"] as const;

/** The strings the component writes itself, catalog or not. */
export const HARD_CODED_COPY = [
  { text: "task board", where: "the root's aria-roledescription", note: "an attribute value, not a catalog key" },
  { text: "card", where: "each card's aria-roledescription", note: "an attribute value, not a catalog key" },
  { text: "#{tag}", where: "a card's tags", note: "the hash sign is markup, not copy" },
  { text: "{points}p", where: "a card's points", note: "the suffix has no catalog key" },
  { text: "{done}/{total}", where: "the checklist and sub-task fractions", note: "the compact form beside the named one" },
  { text: "{count} / {limit}", where: "the column header chip", note: "the count readout, unlike the WIP label" },
] as const;

// ── Keyboard ─────────────────────────────────────────────────────────────────

export interface TaskBoardKeyboardRow {
  keys: string[];
  action: string;
}

/**
 * A card that is not being held. Everything here is in
 * `useTaskBoardKeyboard.ts`, plus the Enter that `TaskBoardCard.tsx` keeps for
 * itself — the hook's `Enter` branch only exists to swallow the key while a card
 * is grabbed.
 */
export const TASKBOARD_CARD_KEYS: TaskBoardKeyboardRow[] = [
  {
    keys: ["Tab"],
    action:
      "Enters the board. One card per bucket is in the tab order — the roving tabindex is written by the keyboard hook, whose props are spread last and so win over the card's own tabIndex.",
  },
  {
    keys: ["↑", "↓"],
    action:
      "Moves focus to the previous / next card in the same bucket, index clamped. preventDefault, so the board never scrolls instead.",
  },
  {
    keys: ["←", "→"],
    action:
      "Moves focus to the nearest card in the previous / next column — buckets sharing the card's data-bucket-lane, empty buckets skipped. Mirrored inside a dir=\"rtl\" container.",
  },
  {
    keys: ["Alt", "↑ / ↓"],
    action:
      "Moves focus to the previous / next lane — buckets sharing the card's data-bucket-column. This one is never mirrored in RTL.",
  },
  {
    keys: ["Space"],
    action:
      "Picks the focused card up and announces it. Refused for a locked card, a read-only board or a card a teammate holds — and still preventDefaulted when the grab fails.",
  },
  {
    keys: ["Enter"],
    action:
      "Opens the card through onCardOpen. Enter never grabs — grabbing is Space, and Enter grabs only the column grip.",
  },
  {
    keys: ["Shift", "F10"],
    action: "Opens the context menu (onCardContextMenu), anchored at the card's centre.",
  },
  {
    keys: ["ContextMenu"],
    action:
      "The Menu key does the same. Both are ignored, without preventDefault, while onCardContextMenu is unset.",
  },
];

/** The same card while it is held (`drag.keyboard && drag.cardId === card.id`). */
export const TASKBOARD_HELD_KEYS: TaskBoardKeyboardRow[] = [
  {
    keys: ["←", "↑", "↓", "→"],
    action:
      "Moves the held card to the next legal slot. Collapsed columns and lanes are skipped, and a full, locked or refused column is never offered — the first slot validateMove accepts wins, otherwise nothing moves and nothing is announced.",
  },
  {
    keys: ["Space"],
    action: "Drops the card here and announces where it landed.",
  },
  {
    keys: ["Escape"],
    action: "Cancels the move; the card goes back where it was, and the cancel is announced.",
  },
  {
    keys: ["Tab"],
    action:
      "Cancels the grab and lets focus move on — the only key in the family that is deliberately not preventDefaulted, so a held lock can never outlive focus.",
  },
  {
    keys: ["Enter"],
    action: "Swallowed. While a card is held, Enter must not open the editor.",
  },
];

/** The column grip — `editMode` and `onColumnsChange` both required. */
export const TASKBOARD_GRIP_KEYS: TaskBoardKeyboardRow[] = [
  {
    keys: ["Space"],
    action: "Picks the column up and announces it. Enter does the same.",
  },
  {
    keys: ["←", "→"],
    action:
      "Moves it one position, clamped to the column count and mirrored for RTL; the columns slide with a FLIP transform as you go.",
  },
  {
    keys: ["Space", "Enter"],
    action: "Drops it. onColumnsChange fires only if the position actually changed.",
  },
  {
    keys: ["Escape"],
    action: "Cancels and returns focus to the grip.",
  },
  {
    keys: ["Tab"],
    action: "Cancels too — and focus leaves, as it should.",
  },
];

/** While a pointer drag is live, two window-level listeners join in. */
export const TASKBOARD_POINTER_KEYS: TaskBoardKeyboardRow[] = [
  {
    keys: ["Escape"],
    action:
      "Cancels a pointer drag of a card, or of a column by its grip. Escape is the only key either window listener reads; pointercancel does the rest.",
  },
];

/** The honest nothing-else row. */
export const TASKBOARD_NO_MORE_KEYS: TaskBoardKeyboardRow = {
  keys: ["—"],
  action:
    "Nothing else: the family has no onKeyUp and no onKeyPress, no Home, End, PageUp, PageDown, Delete or Backspace route, no typeahead, no chord except Alt+↑/↓ and Shift+F10, no key that adds a card or a column, and no key that clears the selection. There is no aria-activedescendant and no aria-selected, and HTML5 drag-and-drop is not used at all — the drag is pure pointer events. The arrows ignore every other modifier, so Ctrl+→ moves focus and preventDefaults.",
};

// ── Facts the stage measures ─────────────────────────────────────────────────

export interface StageFacts {
  /** Columns with a `data-column-id`, collapsed strips included. */
  columns: number;
  /** Cards with a `data-card-id`, live preview included. */
  cards: number;
  /** Buckets: one per column, or one per column × lane. */
  buckets: number;
  /** Lane rows with a `data-lane-id`. */
  laneRows: number;
  /** Column × lane cells. */
  laneCells: number;
  /** Column grips — `editMode` with `onColumnsChange` only. */
  grips: number;
  /** Whether the add-column slot is on the board. */
  addColumn: boolean;
  /** Whether the phone feed — one column at a time — is mounted. */
  mobile: boolean;
  /** Column chips on the phone controller. */
  chips: number;
  /** The open chip's title, count stripped. */
  activeChip: string;
  /** The … overflow buttons the cards wear on the phone. */
  cardMenus: number;
  /** Add card buttons, counted by their label text. */
  addCards: number;
  /** Strips marked `data-collapsed`. */
  collapsed: number;
  /** Columns whose `data-wip` is `full` or `over`. */
  wipFull: number;
  /** Buckets currently refusing a drop. */
  refused: number;
  /** Cards carrying `data-selected`. */
  selected: number;
  /** Cards a teammate holds. */
  held: number;
  /** Cards with a sub-task dot row. */
  subtaskRows: number;
  /** The column header chips, in order, as the board wrote them. */
  countChips: string[];
  /** Which of the four states the body is showing. */
  state: "board" | "skeleton" | "empty" | "error";
  /** Whether the header and the people group rendered. */
  header: boolean;
  people: boolean;
  /** The live region's current sentence. */
  announcement: string;
}

export const EMPTY_FACTS: StageFacts = {
  columns: 0,
  cards: 0,
  buckets: 0,
  laneRows: 0,
  laneCells: 0,
  grips: 0,
  addColumn: false,
  mobile: false,
  chips: 0,
  activeChip: "",
  cardMenus: 0,
  addCards: 0,
  collapsed: 0,
  wipFull: 0,
  refused: 0,
  selected: 0,
  held: 0,
  subtaskRows: 0,
  countChips: [],
  state: "board",
  header: false,
  people: false,
  announcement: "",
};

function countAll(root: HTMLElement | null, selector: string): number {
  return root ? root.querySelectorAll(selector).length : 0;
}

function textAll(root: HTMLElement | null, selector: string): string[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll(selector)).map((node) =>
    (node.textContent ?? "").trim(),
  );
}

function buttonCount(root: HTMLElement | null, wanted: string): number {
  if (!root) return 0;
  return Array.from(root.querySelectorAll("button")).filter((button) =>
    (button.textContent ?? "").includes(wanted),
  ).length;
}

/** Read the board back out of the DOM. The single source for captions and tests. */
export function stageFactsOf(root: HTMLElement | null): StageFacts {
  if (!root) return EMPTY_FACTS;
  const has = (selector: string) => root.querySelector(selector) !== null;
  const wipFull = Array.from(root.querySelectorAll(SELECTORS.wip)).filter((node) => {
    const value = node.getAttribute("data-wip");
    return value === "full" || value === "over";
  }).length;
  const state: StageFacts["state"] = has(SELECTORS.skeleton)
    ? "skeleton"
    : has(SELECTORS.alert)
      ? "error"
      : has(SELECTORS.empty)
        ? "empty"
        : "board";
  return {
    columns: countAll(root, SELECTORS.column),
    cards: countAll(root, SELECTORS.card),
    buckets: countAll(root, SELECTORS.bucket),
    laneRows: countAll(root, SELECTORS.laneRow),
    laneCells: countAll(root, SELECTORS.laneCell),
    grips: countAll(root, SELECTORS.grip),
    addColumn: has(SELECTORS.addColumn),
    mobile: has(SELECTORS.mobile),
    chips: countAll(root, SELECTORS.chips),
    activeChip: (root.querySelector(SELECTORS.chipActive)?.textContent ?? "")
      .replace(/\s*\d+( \/ \d+)?\s*$/, "")
      .trim(),
    cardMenus: countAll(root, SELECTORS.cardMenu),
    addCards: buttonCount(root, "Add card"),
    collapsed: countAll(root, SELECTORS.collapsed),
    wipFull,
    refused: countAll(root, SELECTORS.dropInvalid),
    selected: countAll(root, "[data-selected]"),
    held: countAll(root, "[data-held-by]"),
    subtaskRows: countAll(root, SELECTORS.cardSubtasks),
    countChips: textAll(root, SELECTORS.columnCount),
    state,
    header: has(SELECTORS.header),
    people: has(SELECTORS.people),
    announcement: (root.querySelector(SELECTORS.live)?.textContent ?? "").trim(),
  };
}

export function plural(count: number, one: string, other: string): string {
  return `${count} ${count === 1 ? one : other}`;
}

/**
 * The sentence under the stage. It speaks only facts the stage measured, so
 * there is no hand-written number left to go stale.
 */
export function captionOf(facts: StageFacts, preset: TaskBoardPresetId): string {
  const shape =
    facts.mobile
      ? `${plural(facts.chips, "chip", "chips")} — ${
          facts.activeChip ? `${facts.activeChip} open` : "no column open"
        }, one column at a time`
      : facts.laneRows > 0
      ? `${plural(facts.laneRows, "lane", "lanes")} × ${plural(facts.columns, "column", "columns")} — ${facts.buckets} cells`
      : `${plural(facts.columns, "column", "columns")} in a row`;
  const body =
    facts.state === "skeleton"
      ? "the skeleton is what the body is showing"
      : facts.state === "error"
        ? "the error replaced the columns, Retry below it"
        : facts.state === "empty"
          ? "the empty message holds the columns open"
          : `${plural(facts.cards, "card", "cards")} drawn${
              facts.collapsed ? `, ${facts.collapsed} collapsed` : ""
            }${facts.wipFull ? `, ${facts.wipFull} at their WIP limit` : ""}${
              facts.refused ? ", one bucket refusing a drop" : ""
            }${facts.selected ? `, ${facts.selected} selected` : ""}`;
  const chrome = facts.grips
    ? ` · edit mode: ${plural(facts.grips, "grip", "grips")}${facts.addColumn ? " and an add-column slot" : ""}`
    : "";
  return `${PRESET_LABEL[preset]} — ${shape}; ${body}${chrome}.`;
}
