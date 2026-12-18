/**
 * The Task Board playground's declarative layer: one field list that produces
 * the controls column, the stage's props and the printed snippet.
 *
 * The board takes a great many props and, unlike most kit components, it is
 * *controlled*: a snippet without `onCardsChange` is a board you cannot drag. So
 * the Code view prints a small working app — cards, columns and lanes in state,
 * a `createTaskBoardHistory()` behind an undo button, the Ctrl/⌘+Z that belongs
 * to it, and an event log strip — and every knob here is one line in that app.
 *
 * Two rules the file holds itself to: an attribute appears only when the board
 * would behave differently without it, and the sample mutations the knobs make
 * (`tones`, `wip`, `rules`, an empty board) are printed as the same
 * `.map()` the stage runs, never hidden behind a constant.
 */

import type { TaskBoardCard, TaskBoardColumn, TaskBoardSample } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import {
  BOARD_ERROR,
  COLUMN_WIDTH_OPTIONS,
  HEADER_COPY,
  LABEL_OVERRIDES,
  LOCALE_LABEL,
  MAX_ITEMS_OPTIONS,
  NO_ADD_COLUMNS,
  PRESET_LABEL,
  SUBTASK_DOT_OPTIONS,
  TAG_TONES,
  ACCENT_OPTIONS,
  sampleOf,
  toneForCard,
  withRules,
  type UiLocale,
} from "./taskBoardFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const LAYOUTS = [option("columns"), option("lanes")];
// The shared ladder — the same rungs `COMPONENT_FORMATS` names, drawn the
// way the board draws them.
const FORMATS = [
  option("desktop", "Desktop — the full board"),
  option("tablet", "Tablet — the board, denser"),
  option("mobile", "Mobile — one column at a time"),
];
const CARD_LAYOUTS = [option("detailed"), option("compact")];
const SIZES = ["xs", "sm", "md", "lg", "xl"].map((v) => option(v, v.toUpperCase()));
const VARIANTS = [
  option("elevated"),
  option("outlined"),
  option("subtle"),
  option("tonal"),
  option("glass"),
  option("liquid-glass"),
  option("simple"),
  option("plain"),
];
const TONES = [
  option("none"),
  option("neutral"),
  option("blue"),
  option("emerald"),
  option("amber"),
  option("rose"),
  option("violet"),
  option("sky"),
  option("teal"),
];
const CORNERS = [
  option("auto"),
  option("none", "Square"),
  option("rounded", "Small"),
  option("rounded-sm", "Medium"),
  option("rounded-md", "Large"),
  option("rounded-lg", "Extra large"),
  option("rounded-xl", "Round"),
];
// The popups know every board variant but `plain` — a container-only scale
// the Menu and the Popover do not wear. `follow` is the sentinel for
// "inherit the board": the knob is not an override until it is moved off it.
const POPUP_VARIANTS = [option("follow"), ...VARIANTS.filter((o) => o.value !== "plain")];
const POPUP_TONES = [option("follow"), ...TONES];
const POPUP_CORNERS = [option("follow"), ...CORNERS];
const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"].map((v) =>
  v === "none" ? option("none", "None") : option(v, v.toUpperCase()),
);
const LOADER_TYPES = [option("skeleton"), option("spinner"), option("progress")];
const LANGUAGES = ["en", "de", "fr"].map((value) => ({
  value,
  label: LOCALE_LABEL[value as UiLocale],
}));

/* ── state readers ─────────────────────────────────────────────────────────── */

const text = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

const isOn = (state: PlaygroundState, id: string): boolean => state[id] === true;

/** One popup's chrome knobs → object-literal entries. `follow` is not an
 *  override — it is the board being allowed to dress the popup. */
const chromeEntries = (state: PlaygroundState, knobs: Array<[id: string, key: string]>): string[] => {
  const out: string[] = [];
  for (const [id, key] of knobs) {
    const value = text(state, id, "follow");
    if (value !== "follow") out.push(`${key}: ${lit(value)}`);
  }
  return out;
};
const MENU_CHROME_KNOBS: Array<[string, string]> = [
  ["menuVariant", "variant"],
  ["menuTone", "tone"],
  ["menuCorner", "corner"],
  ["menuItemTone", "itemTone"],
];
const POPOVER_CHROME_KNOBS: Array<[string, string]> = [
  ["popoverVariant", "variant"],
  ["popoverTone", "tone"],
  ["popoverCorner", "corner"],
];

export function presetOf(state: PlaygroundState): "roadmap" | "fieldOps" {
  return text(state, "layout", "columns") === "lanes" ? "fieldOps" : "roadmap";
}

/** The sample the board is showing, with the knobs' mutations applied. */
export function boardDataOf(state: PlaygroundState): {
  sample: TaskBoardSample;
  cards: TaskBoardCard[];
  columns: TaskBoardColumn[];
  lanes: TaskBoardSample["lanes"];
  laneView: boolean;
} {
  const sample = sampleOf(presetOf(state));
  const laneView = text(state, "layout", "columns") === "lanes";
  const base = isOn(state, "emptyBoard") ? [] : sample.cards;
  const cards = isOn(state, "tones")
    ? base.map((card) => {
        const tone = toneForCard(card);
        return tone ? { ...card, tone } : card;
      })
    : base;
  const columns = withRules(sample.columns, {
    wip: isOn(state, "wip"),
    rules: isOn(state, "rules"),
  });
  return { sample, cards, columns, lanes: laneView ? sample.lanes : undefined, laneView };
}

/* ── the printed data ──────────────────────────────────────────────────────── */

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** A JS literal for the strings a card title or tag holds. */
function lit(value: string): string {
  return JSON.stringify(value);
}

function toneTableLiteral(sample: TaskBoardSample): string {
  const used = new Set<string>();
  sample.cards.forEach((card) => {
    const first = card.tags?.[0];
    const label = typeof first === "string" ? first : first?.label;
    if (label && TAG_TONES[label]) used.add(label);
  });
  const rows = Array.from(used)
    .sort()
    .map((label) => `    ${IDENT.test(label) ? label : lit(label)}: ${TAG_TONES[label]},`);
  return rows.length ? `{\n${rows.join("\n")}\n  }` : "{}";
}

/**
 * The sample, and the same `.map()` calls the stage runs on it. Nothing is
 * flattened into a constant the reader cannot find.
 */
function dataDecls(state: PlaygroundState): string[] {
  const preset = presetOf(state);
  const { sample, laneView } = boardDataOf(state);
  const call = preset === "fieldOps" ? "sampleTaskBoard.fieldOps()" : "sampleTaskBoard.roadmap()";
  const decls: string[] = [`const sample = ${call};`];

  if (isOn(state, "emptyBoard")) {
    decls.push("const CARDS: TaskBoardCard[] = [];");
  } else if (isOn(state, "tones")) {
    decls.push(`const CARD_TONES = ${toneTableLiteral(sample)} as const;`);
    decls.push(
      "const CARDS = sample.cards.map((card) => ({",
      "  ...card,",
      '  tone: CARD_TONES[String(card.tags?.[0] ?? "") as keyof typeof CARD_TONES] ?? "emerald",',
      "}));",
    );
  } else {
    decls.push("const CARDS = sample.cards;");
  }

  const wip = isOn(state, "wip");
  const rules = isOn(state, "rules");
  if (wip || rules) {
    const rows: string[] = [];
    const wipIds = sample.columns
      .filter((column) => column.id === "building" || column.id === "onsite")
      .map((column) => column.id);
    if (wip && wipIds.length > 0) {
      rows.push(
        `  wipLimit: ${wipIds
          .map((id) => `column.id === ${lit(id)} ? ${id === "building" ? 4 : 5}`)
          .join(" : ")} : undefined,`,
      );
    }
    if (rules && sample.columns.some((column) => column.id === "ready")) {
      rows.push('  accepts: column.id === "ready" ? ["discovery"] : undefined,');
    }
    const lockedIds = sample.columns
      .filter((column) => column.id === "blocked" || column.id === "closed")
      .map((column) => column.id);
    if (rules && lockedIds.length > 0) {
      rows.push(
        `  locked: ${lockedIds
          .map((id) => `column.id === ${lit(id)}`)
          .join(" || ")} ? true : undefined,`,
      );
    }
    decls.push(
      "const COLUMNS = sample.columns.map((column) => ({",
      "  ...column,",
      ...rows,
      "}));",
    );
  } else {
    decls.push("const COLUMNS = sample.columns;");
  }

  if (laneView) {
    decls.push("const LANES = sample.lanes ?? [];");
  }
  return decls;
}

/* ── the printed <TaskBoard /> ─────────────────────────────────────────────── */

/** Every attribute the Code view can print, for the honesty test. */
export function printedAttributes(): string[] {
  return [
    "cards",
    "columns",
    "lanes",
    "priorities",
    "layout",
    "format",
    "cardLayout",
    "subtaskMaxVisible",
    "size",
    "columnWidth",
    "color",
    "variant",
    "tone",
    "cardTone",
    "corner",
    "columnCorner",
    "padding",
    "raisedSurface",
    "editable",
    "editMode",
    "autoCollapseEmpty",
    "maxItems",
    "canAddCard",
    "cardActions",
    "cardActionsAlign",
    "cardHoverable",
    "renderCardLinks",
    "priorityMenuProps",
    "linksPopoverProps",
    "loading",
    "loaderType",
    "error",
    "labels",
    "icon",
    "title",
    "subtitle",
    "summary",
    "actions",
    "height",
  ];
}

function headerAttributes(preset: "roadmap" | "fieldOps"): string[] {
  const copy = HEADER_COPY[preset];
  return [
    `icon={<ViewGrid className="h-5 w-5" />}`,
    `title=${lit(copy.title)}`,
    `subtitle=${lit(copy.subtitle)}`,
    'summary={<Pill size="sm" variant="soft" tone="slate">{CARDS.length} cards</Pill>}',
    'actions={<IconButton icon="Revert" size="sm" variant="ghost" srLabel="Undo last move" onClick={undo} disabled={undoCount === 0} />}',
  ];
}

export function taskBoardAttributes(state: PlaygroundState): string[] {
  const preset = presetOf(state);
  const laneView = text(state, "layout", "columns") === "lanes";
  const plain = text(state, "variant", "elevated") === "plain";
  const attributes: string[] = [
    "cards={CARDS}",
    "columns={COLUMNS}",
    "priorities={sample.priorities}",
  ];
  if (laneView) attributes.push("lanes={LANES}");

  const layout = text(state, "layout", "columns");
  if (layout !== "columns") attributes.push(`layout=${lit(layout)}`);
  const format = text(state, "format", "desktop");
  if (format !== "desktop") attributes.push(`format=${lit(format)}`);
  const cardLayout = text(state, "cardLayout", "detailed");
  if (cardLayout !== "detailed") attributes.push(`cardLayout=${lit(cardLayout)}`);
  const subtasks = text(state, "subtaskMaxVisible", "3");
  if (subtasks !== "3") attributes.push(`subtaskMaxVisible={${Number(subtasks)}}`);
  const size = text(state, "size", "md");
  if (size !== "md") attributes.push(`size=${lit(size)}`);
  const width = text(state, "columnWidth", "auto");
  if (width !== "auto") attributes.push(`columnWidth={${width}}`);
  const color = text(state, "color", "blue");
  if (color !== "blue") attributes.push(`color=${lit(color)}`);

  const variant = text(state, "variant", "elevated");
  if (variant !== "elevated") attributes.push(`variant=${lit(variant)}`);
  if (!plain) {
    const tone = text(state, "tone", "none");
    if (tone !== "none") attributes.push(`tone=${lit(tone)}`);
    // `inherited` is the prop being absent — the board decides, nothing prints.
    const cardToneChoice = text(state, "cardTone", "inherited");
    if (cardToneChoice !== "inherited") attributes.push(`cardTone=${lit(cardToneChoice)}`);
    const corner = text(state, "corner", "rounded-md");
    if (corner !== "rounded-md") attributes.push(`corner=${lit(corner)}`);
    const padding = text(state, "padding", "none");
    if (padding !== "none") attributes.push(`padding=${lit(padding)}`);
    if (isOn(state, "raisedSurface")) attributes.push("raisedSurface");
  }
  const columnCorner = text(state, "columnCorner", "rounded-md");
  if (columnCorner !== "rounded-md") attributes.push(`columnCorner=${lit(columnCorner)}`);

  if (!isOn(state, "editable")) attributes.push("editable={false}");
  if (isOn(state, "editMode")) attributes.push("editMode");
  if (isOn(state, "autoCollapseEmpty")) attributes.push("autoCollapseEmpty");
  const maxItems = text(state, "maxItems", "none");
  if (maxItems !== "none") attributes.push(`maxItems={${maxItems}}`);
  if (isOn(state, "noAdd")) attributes.push("canAddCard={({ column }) => !NO_ADD.has(column)}");
  if (isOn(state, "loading")) attributes.push("loading");
  const loaderType = text(state, "loaderType", "skeleton");
  if (isOn(state, "loading") && loaderType !== "skeleton") {
    attributes.push(`loaderType=${lit(loaderType)}`);
  }
  if (isOn(state, "error")) attributes.push("error={failed ? BOARD_ERROR : undefined}");
  if (isOn(state, "customLabels")) {
    const rows = LABEL_OVERRIDES.map(
      (entry) => `${IDENT.test(entry.key) ? entry.key : lit(entry.key)}: ${lit(entry.value)}`,
    );
    attributes.push(`labels={{ ${rows.join(", ")} }}`);
  }

  const handlers: string[] = [];
  if (isOn(state, "addCard")) handlers.push("onAddCard={handleAddCard}");
  if (isOn(state, "openable")) handlers.push("onCardOpen={handleOpen}");
  if (isOn(state, "contextMenu")) handlers.push("onCardContextMenu={handleMenu}");
  // The prop is inert without a click opportunity — the tag stays quiet about it.
  if (isOn(state, "cardHoverable") && (isOn(state, "openable") || isOn(state, "contextMenu")))
    attributes.push("cardHoverable");
  if (isOn(state, "cardActions")) handlers.push("cardActions={cardActionsFor}");
  if (isOn(state, "cardActions") && text(state, "actionsAlign", "start") !== "start") {
    attributes.push(`cardActionsAlign=${lit(text(state, "actionsAlign", "start"))}`);
  }
  if (isOn(state, "cardLinks")) handlers.push("renderCardLinks={linksFor}");
  if (chromeEntries(state, MENU_CHROME_KNOBS).length) handlers.push("priorityMenuProps={PRIORITY_MENU_CHROME}");
  if (chromeEntries(state, POPOVER_CHROME_KNOBS).length) handlers.push("linksPopoverProps={LINKS_POPOVER_CHROME}");
  if (isOn(state, "beforeMove")) handlers.push("onBeforeMove={guard}");
  if (isOn(state, "collapsible")) handlers.push("onColumnsChange={setColumns}");
  if (laneView && isOn(state, "collapsible")) handlers.push("onLanesChange={setLanes}");
  if (isOn(state, "error")) handlers.push("onRetry={retry}");

  if (isOn(state, "showHeader")) attributes.push(...headerAttributes(preset));
  attributes.push(...handlers);
  attributes.push("height={540}");
  return attributes;
}

/* ── the handlers the printed app defines ──────────────────────────────────── */

function handlerDecls(state: PlaygroundState): string[] {
  const decls: string[] = [];
  if (isOn(state, "addCard")) {
    decls.push(
      "  const handleAddCard = (target: { column: string; lane: string | null }) =>",
      '    log(`onAddCard → ${target.column}${target.lane ? ` / ${target.lane}` : ""}`);',
    );
  }
  if (isOn(state, "openable")) {
    decls.push(
      "  const handleOpen = (card: TaskBoardCard) => log(`onCardOpen → ${card.id}`);",
    );
  }
  if (isOn(state, "contextMenu")) {
    decls.push(
      "  const handleMenu = ({ card, x, y }: TaskBoardContextMenuPayload) =>",
      '    log(`onCardContextMenu → ${card.id} @ ${Math.round(x)},${Math.round(y)}`);',
    );
  }
  if (isOn(state, "cardActions")) {
    decls.push(
      "  const cardActionsFor = (card: TaskBoardCard): TaskBoardCardAction[] => [",
      '    { id: "duplicate", label: "Duplicate", icon: "Clone", onSelect: () => log(`cardAction → ${card.id} / duplicate`) },',
      '    { id: "archive", label: "Archive", icon: "Archive", danger: true, onSelect: () => log(`cardAction → ${card.id} / archive`) },',
      "  ];",
    );
  }
  if (isOn(state, "cardLinks")) {
    decls.push(
      "  const linksFor = (card: TaskBoardCard) => (",
      '    <div className="flex w-56 flex-col gap-1 p-1">',
      '      <a href="#spec" className="text-blue-600 underline" onClick={(e) => e.preventDefault()}>',
      "        Spec — {card.title}",
      "      </a>",
      '      <a href="#design" className="text-blue-600 underline" onClick={(e) => e.preventDefault()}>',
      "        Design file",
      "      </a>",
      "    </div>",
      "  );",
    );
  }
  const menuChrome = chromeEntries(state, MENU_CHROME_KNOBS);
  if (menuChrome.length) {
    decls.push(`  const PRIORITY_MENU_CHROME: TaskBoardPriorityMenuProps = { ${menuChrome.join(", ")} };`);
  }
  const popoverChrome = chromeEntries(state, POPOVER_CHROME_KNOBS);
  if (popoverChrome.length) {
    decls.push(`  const LINKS_POPOVER_CHROME: TaskBoardLinksPopoverProps = { ${popoverChrome.join(", ")} };`);
  }
  if (isOn(state, "beforeMove")) {
    decls.push(
      "  const guard = async (move: TaskBoardMove) => {",
      '    if (move.to.column === "blocked") return false;',
      "    await new Promise((resolve) => setTimeout(resolve, 300));",
      "    return true;",
      "  };",
    );
  }
  if (isOn(state, "error")) {
    decls.push('  const retry = () => {', '    setFailed(false);', '    log("onRetry");', "  };");
  }
  return decls;
}

/* ── the snippet ───────────────────────────────────────────────────────────── */

export const HEADLINE = "A board you can actually move cards on";

/** Copy the stage and the snippet share, so neither can drift from the other. */
export const LOG_EMPTY_TEXT = "No events yet — drag, click or right-click a card.";
export const STAGE_HINT =
  "Drag a card, or focus one and press Space to pick it up, the arrows to move it and Space again to drop. Ctrl/⌘+Z undoes the last move.";

export function taskBoardCode(context: PlaygroundCodeContext): string {
  const { state, h } = context;
  const laneView = text(state, "layout", "columns") === "lanes";
  const language = text(state, "language", "en");
  const wantsLog =
    isOn(state, "addCard") ||
    isOn(state, "openable") ||
    isOn(state, "contextMenu") ||
    isOn(state, "cardActions") ||
    isOn(state, "error");
  const wantsHistory = isOn(state, "collapsible") || isOn(state, "showHeader");
  const wantsHooks = wantsHistory || wantsLog || isOn(state, "error");
  const needsMove = isOn(state, "beforeMove");

  const names: string[] = ["TaskBoard", "sampleTaskBoard"];
  // The undo stack is only imported when something can push to it.
  if (wantsHistory) names.push("createTaskBoardHistory");
  if (isOn(state, "showHeader")) names.push("IconButton", "Pill", "ViewGrid");
  if (language !== "en") names.push("I18nProvider");
  const types: string[] = [];
  if (
    wantsHooks ||
    isOn(state, "openable") ||
    isOn(state, "emptyBoard") ||
    isOn(state, "cardActions") ||
    isOn(state, "cardLinks")
  ) {
    types.push("TaskBoardCard");
  }
  if (chromeEntries(state, MENU_CHROME_KNOBS).length) types.push("TaskBoardPriorityMenuProps");
  if (chromeEntries(state, POPOVER_CHROME_KNOBS).length) types.push("TaskBoardLinksPopoverProps");
  if (isOn(state, "contextMenu")) types.push("TaskBoardContextMenuPayload");
  if (isOn(state, "cardActions")) types.push("TaskBoardCardAction");
  if (needsMove) types.push("TaskBoardMove");
  if (wantsHooks) types.push("TaskBoardColumn");
  if (laneView) types.push("TaskBoardLane");
  // One kit import, types and all: `h.snippet` folds the list into a single
  // line, and a type left out is a snippet that does not compile in an app.
  const imports = [
    ...names.sort((a, b) => a.localeCompare(b)),
    ...types.map((name) => `type ${name}`),
  ];
  const decls: string[] = [];
  if (wantsHooks) {
    decls.push(
      `import { ${wantsHistory ? "useRef, " : ""}useState } from "react";`,
    );
  }
  decls.push(...dataDecls(state));
  if (isOn(state, "noAdd")) {
    decls.push(`const NO_ADD = new Set([${NO_ADD_COLUMNS.map((id) => lit(id)).join(", ")}]);`);
  }
  if (isOn(state, "error")) decls.push(`const BOARD_ERROR = ${lit(BOARD_ERROR)};`);

  const body: string[] = ["export default function BoardDemo() {"];
  if (wantsHooks) {
    const commit = isOn(state, "collapsible");
    body.push(
      `  const [cards${commit || isOn(state, "showHeader") ? ", setCards" : ""}] = useState<TaskBoardCard[]>(CARDS);`,
    );
    body.push(
      `  const [columns${commit ? ", setColumns" : ""}] = useState<TaskBoardColumn[]>(COLUMNS);`,
    );
    if (laneView) {
      body.push(
        `  const [lanes${commit ? ", setLanes" : ""}] = useState<TaskBoardLane[]>(LANES);`,
      );
    }
    if (isOn(state, "error")) body.push("  const [failed, setFailed] = useState(true);");
    if (wantsHistory) {
      body.push("  const history = useRef(createTaskBoardHistory()).current;");
    }
    if (wantsLog) {
      body.push("  const [events, setEvents] = useState<string[]>([]);");
      body.push("  const log = (line: string) => setEvents((prev) => [...prev.slice(-4), line]);");
    }
    if (isOn(state, "showHeader")) {
      body.push("  const [undoCount, setUndoCount] = useState(0);");
      body.push(
        "  const undo = () => {",
        `    const previous = history.undo(cards, columns${laneView ? ", lanes" : ""});`,
        "    if (!previous) return;",
        "    setCards(previous);",
        "    setUndoCount(history.size);",
        ...(wantsLog ? ['    log("undo");'] : []),
        "  };",
      );
    }
    body.push("");
  }

  body.push("  return (");
  if (language !== "en") {
    body.push(
      `    <I18nProvider locales={{}} locale="${language}" detect={false} updateDocument={false}>`,
    );
  }
  body.push('    <div className="flex w-full flex-col gap-2">');
  body.push("      <TaskBoard");
  taskBoardAttributes(state).forEach((attribute) => {
    body.push(`        ${attribute}`);
  });
  if (isOn(state, "collapsible")) {
    body.push(
      "        onCardsChange={(next, move) => {",
      "          setCards(next);",
      "          history.push(move);",
      // The counter only exists while the header's undo button can show it.
      ...(isOn(state, "showHeader") ? ["          setUndoCount(history.size);"] : []),
      "        }}",
    );
  }
  body.push("      />");
  if (wantsLog) {
    body.push(
      '      <ul className="flex min-h-[104px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700">',
    );
    body.push("        {events.map((line) => (");
    body.push('          <li className="font-mono text-neutral-500 dark:text-neutral-400" key={line}>');
    body.push("            {line}");
    body.push("          </li>");
    body.push("        ))}");
    body.push("      </ul>");
  }
  body.push("    </div>");
  if (language !== "en") body.push("    </I18nProvider>");
  body.push("  );");
  body.push("}");

  const handlerLines = handlerDecls(state);
  if (handlerLines.length > 0) {
    body.splice(wantsHooks ? body.indexOf("  return (") : 1, 0, ...handlerLines, "");
  }

  return h.snippet({
    imports,
    decls,
    body: body.join("\n"),
  });
}

/* ── the fields ────────────────────────────────────────────────────────────── */

export const TASKBOARD_FIELDS: PlaygroundField[] = [
  {
    id: "format",
    label: "Format",
    group: "board",
    kind: "choice",
    default: "desktop",
    docDefault: "desktop",
    prop: "format",
    options: FORMATS,
  },
  {
    id: "layout",
    label: "Layout",
    group: "board",
    kind: "choice",
    default: "columns",
    docDefault: "columns",
    prop: "layout",
    options: LAYOUTS,
  },
  {
    id: "cardLayout",
    label: "Cards",
    group: "board",
    kind: "choice",
    default: "detailed",
    docDefault: "detailed",
    prop: "cardLayout",
    options: CARD_LAYOUTS,
  },
  {
    id: "size",
    label: "Size",
    group: "board",
    kind: "choice",
    default: "md",
    docDefault: "md",
    prop: "size",
    options: SIZES,
    control: "select",
  },
  {
    id: "columnWidth",
    label: "Column width",
    group: "board",
    kind: "choice",
    default: "auto",
    docDefault: "auto",
    prop: null,
    options: COLUMN_WIDTH_OPTIONS,
    control: "select",
  },
  {
    id: "subtaskMaxVisible",
    label: "Subtask dots",
    group: "board",
    kind: "choice",
    default: "3",
    docDefault: "3",
    prop: null,
    options: SUBTASK_DOT_OPTIONS,
  },
  {
    id: "tones",
    label: "Card tones from tags",
    group: "board",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "wip",
    label: "WIP limits on the working columns",
    group: "board",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "rules",
    label: "Guarded moves",
    group: "board",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "collapsible",
    label: "Layout changes allowed",
    group: "board",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },

  {
    id: "variant",
    label: "Variant",
    group: "surface",
    kind: "choice",
    default: "elevated",
    docDefault: "elevated",
    prop: null,
    options: VARIANTS,
    control: "select",
  },
  {
    id: "tone",
    label: "Surface tone",
    group: "surface",
    kind: "choice",
    default: "none",
    docDefault: "none",
    prop: null,
    options: TONES,
    control: "select",
    when: (state) => text(state, "variant", "elevated") !== "plain",
  },
  {
    id: "cardTone",
    label: "Default card tone",
    group: "surface",
    kind: "choice",
    default: "inherited",
    docDefault: "inherited",
    prop: "cardTone",
    options: [option("inherited"), ...TONES],
    control: "select",
    when: (state) => text(state, "variant", "elevated") !== "plain",
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    default: "rounded-md",
    docDefault: "rounded-md",
    prop: null,
    options: CORNERS,
    control: "select",
    when: (state) => text(state, "variant", "elevated") !== "plain",
  },
  {
    id: "columnCorner",
    label: "Column corner",
    group: "surface",
    kind: "choice",
    default: "rounded-md",
    docDefault: "rounded-md",
    prop: null,
    options: CORNERS,
    control: "select",
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    kind: "choice",
    default: "none",
    docDefault: "none",
    prop: null,
    options: PADDINGS,
    control: "select",
    when: (state) => text(state, "variant", "elevated") !== "plain",
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
    when: (state) => text(state, "variant", "elevated") !== "plain",
  },
  {
    id: "color",
    label: "Accent",
    group: "surface",
    kind: "choice",
    default: "blue",
    docDefault: "blue",
    prop: null,
    options: ACCENT_OPTIONS,
    control: "select",
  },

  {
    id: "editable",
    label: "Cards can move",
    group: "behaviour",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "editMode",
    label: "Edit mode",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
    when: (state) => isOn(state, "collapsible"),
  },
  {
    id: "autoCollapseEmpty",
    label: "Auto-collapse empty",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "maxItems",
    label: "Max cards per column",
    group: "behaviour",
    kind: "choice",
    default: "none",
    docDefault: "none",
    prop: null,
    options: MAX_ITEMS_OPTIONS,
  },
  {
    id: "addCard",
    label: "Add card buttons",
    group: "behaviour",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "noAdd",
    label: "Close two of them",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
    when: (state) => isOn(state, "addCard"),
  },
  {
    id: "openable",
    label: "Cards open an editor",
    group: "behaviour",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "contextMenu",
    label: "Right-click menu",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "cardHoverable",
    label: "Clickable cards hover",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
    when: (state) => isOn(state, "openable") || isOn(state, "contextMenu"),
  },
  {
    id: "cardActions",
    label: "Actions on the cards",
    group: "behaviour",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "actionsAlign",
    label: "Actions align",
    group: "behaviour",
    kind: "choice",
    default: "start",
    docDefault: "start",
    prop: "cardActionsAlign",
    options: [option("start"), option("end")],
    control: "select",
    when: (state) => isOn(state, "cardActions"),
  },
  {
    id: "cardLinks",
    label: "Links popover on the cards",
    group: "behaviour",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "menuVariant",
    label: "Menu variant",
    group: "surface",
    kind: "choice",
    default: "follow",
    docDefault: "follow",
    prop: null,
    options: POPUP_VARIANTS,
    control: "select",
  },
  {
    id: "menuTone",
    label: "Menu tone",
    group: "surface",
    kind: "choice",
    default: "follow",
    docDefault: "follow",
    prop: null,
    options: POPUP_TONES,
    control: "select",
  },
  {
    id: "menuCorner",
    label: "Menu corner",
    group: "surface",
    kind: "choice",
    default: "rounded-sm",
    docDefault: "rounded-sm",
    prop: null,
    options: POPUP_CORNERS,
    control: "select",
  },
  {
    id: "menuItemTone",
    label: "Menu item tone",
    group: "surface",
    kind: "choice",
    default: "follow",
    docDefault: "follow",
    prop: null,
    options: POPUP_TONES,
    control: "select",
  },
  {
    id: "popoverVariant",
    label: "Popover variant",
    group: "surface",
    kind: "choice",
    default: "follow",
    docDefault: "follow",
    prop: null,
    options: POPUP_VARIANTS,
    control: "select",
  },
  {
    id: "popoverTone",
    label: "Popover tone",
    group: "surface",
    kind: "choice",
    default: "follow",
    docDefault: "follow",
    prop: null,
    options: POPUP_TONES,
    control: "select",
  },
  {
    id: "popoverCorner",
    label: "Popover corner",
    group: "surface",
    kind: "choice",
    default: "rounded-sm",
    docDefault: "rounded-sm",
    prop: null,
    options: POPUP_CORNERS,
    control: "select",
  },
  {
    id: "beforeMove",
    label: "Ask before a move lands",
    group: "behaviour",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },

  {
    id: "loading",
    label: "Loading",
    group: "states",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "loading",
  },
  {
    id: "loaderType",
    label: "Loader",
    group: "states",
    kind: "choice",
    default: "skeleton",
    docDefault: "skeleton",
    prop: null,
    options: LOADER_TYPES,
    when: (state) => isOn(state, "loading"),
  },
  {
    id: "error",
    label: "Error",
    group: "states",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "emptyBoard",
    label: "Empty board",
    group: "states",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },

  {
    id: "showHeader",
    label: "Board header",
    group: "chrome",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "language",
    label: "Interface language",
    group: "chrome",
    kind: "choice",
    default: "en",
    docDefault: "en",
    prop: null,
    options: LANGUAGES,
    control: "select",
  },
  {
    id: "customLabels",
    label: "Override three labels",
    group: "chrome",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: null,
  },
];

export const TASKBOARD_GROUPS: PlaygroundGroup[] = [
  { id: "board", title: "The board", defaultOpen: true },
  { id: "surface", title: "The surface it sits on", defaultOpen: false },
  { id: "behaviour", title: "What a reader may do", defaultOpen: true },
  { id: "states", title: "While the board arrives", defaultOpen: false },
  { id: "chrome", title: "Header, language and copy", defaultOpen: false },
];

export const taskBoardConfig: PlaygroundConfig = {
  groups: TASKBOARD_GROUPS,
  fields: TASKBOARD_FIELDS,
};

/** The reader-facing label list, for the page and the hygiene test. */
export const PLAIN = TASKBOARD_FIELDS.map((field) => field.label);

/** The sample the stage renders beside the controls. */
export const PRESETS: Record<"roadmap" | "fieldOps", string> = {
  roadmap: PRESET_LABEL.roadmap,
  fieldOps: PRESET_LABEL.fieldOps,
};
