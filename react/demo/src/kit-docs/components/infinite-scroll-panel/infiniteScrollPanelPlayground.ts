/**
 * The Infinite Scroll Panel playground's declarative layer: the controls, the
 * state they own and the source the Code view prints.
 *
 * Two rules hold the page together. A control, the value it edits and the line it
 * prints are one entry — nothing here is written twice. And the demo the Code view
 * prints is the demo the stage renders: the same generator, the same tile markup,
 * the same endpoint and the same failure. A reader who copies the snippet gets the
 * panel they were looking at.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground";
import {
  glassOpacityOptions,
  glassVibrancyOptions,
  panelSpecularOptions,
} from "../../shared/options";
import {
  COLLECTIONS,
  COLLECTION_ORDER,
  DEFAULT_HEIGHT,
  EMPTY_MESSAGE,
  END_MESSAGE,
  FAILURE_MESSAGE,
  ISP_VARIANTS,
  SLOT_ATTRIBUTES,
  TONE_CONTROL,
  type CollectionId,
} from "./infiniteScrollPanelFixture";

/* ── the option lists ─────────────────────────────────────────────────────── */

export const COLLECTION_OPTIONS = COLLECTION_ORDER.map((id) => ({
  label: COLLECTIONS[id].label,
  value: id,
}));

const LAYOUT_OPTIONS = [
  { label: "Masonry", value: "masonry" },
  { label: "Grid", value: "grid" },
  { label: "Columns", value: "columns" },
  { label: "List", value: "list" },
];

const GAP_OPTIONS = ["xs", "sm", "md", "lg", "xl"].map((value) => ({
  label: value,
  value,
}));

const VARIANT_OPTIONS = ISP_VARIANTS.map((value) => ({
  label: value === "liquid-glass" ? "liquid glass" : value,
  value,
}));

const CORNER_OPTIONS = [
  "auto",
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
].map((value) => ({ label: value, value }));

const PADDING_OPTIONS = ["none", "xs", "sm", "md", "lg", "xl"].map((value) => ({
  label: value,
  value,
}));

const HEIGHT_OPTIONS = [
  { label: `${DEFAULT_HEIGHT} px`, value: String(DEFAULT_HEIGHT) },
  { label: "360 px", value: "360" },
  { label: "640 px", value: "640" },
  { label: "Fill the parent", value: "auto" },
];

const SPECULAR_OPTIONS = [
  { label: "Ask Panel", value: "auto" },
  ...panelSpecularOptions.map((option) => ({
    label: option.label.toLowerCase(),
    value: option.value,
  })),
];

const GLASSY = (state: PlaygroundState) =>
  state.variant === "glass" ||
  state.variant === "liquid-glass" ||
  state.variant === "default";

const MEASURED = (state: PlaygroundState) => state.layout !== "list";

/* ── the fields ───────────────────────────────────────────────────────────── */

export const ISP_FIELDS: PlaygroundField[] = [
  {
    kind: "choice",
    id: "collection",
    label: "Collection",
    group: "feed",
    default: "library",
    options: COLLECTION_OPTIONS,
    control: "select",
    prop: null,
  },
  {
    kind: "toggle",
    id: "isLoading",
    label: "First page still loading",
    group: "feed",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "failing",
    label: "The endpoint fails",
    group: "feed",
    default: false,
    prop: null,
  },
  {
    kind: "number",
    id: "pageSize",
    label: "Tiles per page",
    group: "feed",
    default: 12,
    min: 2,
    max: 24,
    prop: null,
  },
  {
    kind: "toggle",
    id: "stableKeys",
    label: "Key tiles by their id",
    group: "feed",
    default: true,
    prop: null,
  },
  {
    kind: "number",
    id: "minItems",
    label: "Keep loading until",
    group: "feed",
    default: 0,
    min: 0,
    max: 48,
    step: 4,
    docDefault: 0,
  },
  {
    kind: "number",
    id: "rootMargin",
    label: "Fetch this early",
    group: "feed",
    default: 320,
    min: 0,
    max: 800,
    step: 40,
    docDefault: 320,
  },

  {
    kind: "choice",
    id: "layout",
    label: "Layout",
    group: "layout",
    default: "masonry",
    docDefault: "masonry",
    options: LAYOUT_OPTIONS,
    control: "segments",
    /*
     * The tile renderer reads the same value, so the demo prints one `const` and
     * hands it to the prop; the field is the source of both, not a second line.
     */
    prop: null,
  },
  {
    kind: "number",
    id: "minColumnWidth",
    label: "Narrowest column",
    group: "layout",
    default: 300,
    min: 120,
    max: 600,
    step: 20,
    docDefault: 300,
    when: MEASURED,
  },
  {
    kind: "choice",
    id: "maxColumns",
    label: "Column ceiling",
    group: "layout",
    default: "none",
    options: [
      { label: "No cap", value: "none" },
      { label: "2", value: "2" },
      { label: "3", value: "3" },
      { label: "4", value: "4" },
      { label: "6", value: "6" },
    ],
    control: "select",
    when: MEASURED,
    emit: (value) => (value === "none" ? null : `maxColumns={${value}}`),
  },
  {
    kind: "text",
    id: "columnTemplate",
    label: "Column template",
    group: "layout",
    default: "",
    placeholder: "1fr 2fr 1fr",
    /* The template overrides the computed one for grid and masonry too. */
    when: MEASURED,
  },
  {
    kind: "choice",
    id: "gap",
    label: "Gap",
    group: "layout",
    default: "md",
    docDefault: "md",
    options: GAP_OPTIONS,
    control: "segments",
  },
  {
    kind: "choice",
    id: "height",
    label: "Panel height",
    group: "layout",
    default: String(DEFAULT_HEIGHT),
    options: HEIGHT_OPTIONS,
    control: "select",
    prop: null,
    emit: (value) => (value === "auto" ? null : `height={${value}}`),
  },
  {
    kind: "toggle",
    id: "minHeight",
    label: "Keep a floor under it",
    group: "layout",
    default: false,
    prop: null,
    emit: (value) => (value === true ? "minHeight={160}" : null),
  },

  {
    kind: "toggle",
    id: "showEndMarker",
    label: "End marker",
    group: "states",
    default: true,
    docDefault: true,
  },
  {
    kind: "toggle",
    id: "slots",
    label: "Bring your own slots",
    group: "states",
    default: false,
    prop: null,
  },

  {
    kind: "choice",
    id: "variant",
    label: "Variant",
    group: "surface",
    default: "plain",
    docDefault: "plain",
    options: VARIANT_OPTIONS,
    control: "select",
  },
  {
    kind: "custom",
    id: "tone",
    label: "Surface tone",
    group: "surface",
    default: "none",
    render: TONE_CONTROL,
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "surface",
    default: "rounded-md",
    docDefault: "rounded-md",
    options: CORNER_OPTIONS,
    control: "select",
    when: (state) => state.variant !== "plain",
  },
  {
    kind: "choice",
    id: "padding",
    label: "Padding",
    group: "surface",
    default: "none",
    docDefault: "none",
    options: PADDING_OPTIONS,
    control: "select",
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "Glass opacity",
    group: "surface",
    default: "frosted",
    options: glassOpacityOptions,
    control: "select",
    when: GLASSY,
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "Vibrancy",
    group: "surface",
    default: "low",
    options: glassVibrancyOptions,
    control: "select",
    when: GLASSY,
  },
  {
    kind: "choice",
    id: "specularMode",
    label: "Specular",
    group: "surface",
    default: "auto",
    options: SPECULAR_OPTIONS,
    control: "select",
    emit: (value) => (value === "auto" ? null : `specularMode="${value}"`),
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    default: false,
    docDefault: false,
    when: (state) => state.variant !== "plain",
  },

  {
    kind: "text",
    id: "endMessage",
    label: "End marker copy",
    group: "words",
    default: END_MESSAGE,
    docDefault: END_MESSAGE,
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "Empty state copy",
    group: "words",
    default: EMPTY_MESSAGE,
    docDefault: EMPTY_MESSAGE,
  },
  {
    kind: "choice",
    id: "direction",
    label: "Writing direction",
    group: "words",
    default: "ltr",
    options: [
      { label: "Left to right", value: "ltr" },
      { label: "Right to left", value: "rtl" },
    ],
    control: "segments",
    prop: null,
  },
];

export const ISP_CONFIG: PlaygroundConfig = {
  groups: [
    { id: "feed", title: "The feed", defaultOpen: true },
    { id: "layout", title: "Layout", defaultOpen: true },
    { id: "states", title: "Endpoints", defaultOpen: true },
    { id: "surface", title: "Surface" },
    { id: "words", title: "Words" },
  ],
  fields: ISP_FIELDS,
};

/* ── readers the stage, the emitter and the tests share ───────────────────── */

type State = Record<string, PlaygroundValue | undefined>;

export function collectionOf(state: State): CollectionId {
  const id = String(state.collection ?? "library");
  return id === "short" || id === "empty" ? id : "library";
}

export function pageSizeOf(state: State, collection: CollectionId): number {
  const fallback = COLLECTIONS[collection].pageSize;
  const value = Number(state.pageSize ?? fallback);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : fallback;
}

export function heightOf(state: State): number | undefined {
  const value = String(state.height ?? DEFAULT_HEIGHT);
  return value === "auto" ? undefined : Number(value);
}

export function minHeightOf(state: State): number | undefined {
  return state.minHeight === true ? 160 : undefined;
}

export function columnTemplateOf(state: State): string | undefined {
  const value = String(state.columnTemplate ?? "").trim();
  return value === "" ? undefined : value;
}

export function maxColumnsOf(state: State): number | undefined {
  const value = String(state.maxColumns ?? "none");
  return value === "none" ? undefined : Number(value);
}

export function layoutOf(state: State): string {
  const value = String(state.layout ?? "masonry");
  return value === "grid" || value === "columns" || value === "list" ? value : "masonry";
}

export function toneOf(state: State): string {
  const value = String(state.tone ?? "none");
  return value === "none" ? "none" : value;
}

/* ── the printed demo ─────────────────────────────────────────────────────── */

const REACT_IMPORT = `import { useCallback, useState } from "react";`;

const TYPE_BLOCK = [
  "type Asset = {",
  "  id: string;",
  "  title: string;",
  "  kind: string;",
  "  author: string;",
  "  height: number;",
  "};",
].join("\n");

function generatorBlock(pageSize: number, ceiling: number, start: number): string {
  return [
    "const KINDS = [\"Diagram\", \"Palette\", \"Screenshot\", \"Snippet\"];",
    "const AUTHORS = [\"Ada\", \"Grace\", \"Linus\", \"Radia\", \"Alan\", \"Barbara\", \"Ken\", \"Dorothy\"];",
    "",
    "/** Deterministic, so the grid never reshuffles underneath a render. */",
    "function assetAt(index: number): Asset {",
    "  const kind = KINDS[index % KINDS.length];",
    "  return {",
    "    id: `asset-${index + 1}`,",
    "    title: `${kind} ${index + 1}`,",
    "    kind,",
    "    author: AUTHORS[index % AUTHORS.length],",
    "    height: 90 + (index % 5) * 36,",
    "  };",
    "}",
    "",
    "const assets = (count: number): Asset[] =>",
    "  Array.from({ length: count }, (_, index) => assetAt(index));",
    "",
    `const PAGE = ${pageSize};`,
    `const CEILING = ${ceiling};`,
    `const START = ${start};`,
  ].join("\n");
}

const TILE_BODY = [
  "renderItem={(asset, index) => (",
  "  <div",
  '    className="rounded-lg border border-black/10 bg-white/70 p-4 shadow-sm dark:border-white/10 dark:bg-neutral-900/60"',
  "    style={",
  "      layout === \"masonry\" || layout === \"columns\"",
  "        ? { height: asset.height }",
  "        : undefined",
  "    }",
  "  >",
  "    <div className=\"flex items-baseline justify-between gap-2\">",
  "      <span className=\"truncate text-sm font-semibold\">{asset.title}</span>",
  "      <span className=\"shrink-0 text-[10px] uppercase tracking-wider text-neutral-400\">",
  "        {asset.kind}",
  "      </span>",
  "    </div>",
  "    <p className=\"mt-1 text-xs text-neutral-500\">",
  "      {asset.author} · {asset.height}px tall · #{index + 1}",
  "    </p>",
  "  </div>",
  ")}",
];

function fetchBlock(failing: boolean): string {
  const lines = [
    "  // A real request would live here. The delay is what keeps the footer's",
    "  // spinner on screen long enough to notice that it exists at all.",
    "  const loadMore = useCallback(async () => {",
    "    await new Promise((resolve) => setTimeout(resolve, 240));",
  ];
  if (failing) {
    lines.push(
      `    // The lever is flipped, so every page rejects and the footer's sentence`,
      `    // is the only thing the component has to say about it.`,
      `    throw new Error("${FAILURE_MESSAGE}");`,
    );
  }
  lines.push("    setLoaded((count) => Math.min(CEILING, count + PAGE));", "  }, []);");
  return lines.join("\n");
}

export function ispCode({ state, h }: PlaygroundCodeContext): string {
  const collection = collectionOf(state);
  const meta = COLLECTIONS[collection];
  const pageSize = pageSizeOf(state, collection);
  const failing = state.failing === true;
  const firstLoad = state.isLoading === true;
  const layout = layoutOf(state);

  const attributes = h.props();
  if (state.stableKeys === true) attributes.push("getItemKey={(asset) => asset.id}");
  if (state.slots === true) attributes.push(...SLOT_ATTRIBUTES);
  if (firstLoad) attributes.push("isLoading={firstLoad}");

  const panel = h.element(
    "InfiniteScrollPanel",
    [
      "layout={layout}",
      "items={items}",
      "hasMore={loaded < CEILING}",
      "onLoadMore={loadMore}",
      ...attributes,
      ...TILE_BODY,
    ],
    1,
  );

  const body = [
    "export default function AssetLibrary() {",
    `  const layout = "${layout}" satisfies InfiniteScrollLayout;`,
    "  const [loaded, setLoaded] = useState(START);",
    ...(firstLoad ? ["  const [firstLoad, setFirstLoad] = useState(true);"] : []),
    "",
    fetchBlock(failing),
    "",
    "  const items = assets(loaded);",
    "",
    "  return (",
    h.indent(panel, 2),
    "  );",
    "}",
  ].join("\n");

  const imports = ["InfiniteScrollPanel", "type InfiniteScrollLayout"];

  return h.snippet({
    imports,
    decls: [REACT_IMPORT, TYPE_BLOCK, generatorBlock(pageSize, meta.ceiling, meta.start), body],
    body: "",
  });
}

/** The line under the code view, in the panel's own terms. */
export function hintFor(state: State): string {
  if (state.failing === true)
    return "Every page rejects, so the footer's sentence and its one button are the whole story.";
  if (state.layout === "columns")
    return "Columns fill top to bottom, so the reading order runs down each column rather than across the row.";
  if (state.collection === "short")
    return "Nothing overflows, so the end marker stays home even with the switch on.";
  if (Number(state.minItems ?? 0) !== 0)
    return "The minItems loop keeps asking until the panel is full or the endpoint says no.";
  return "The sentinel is a one-pixel div an observer watches; where the platform has no observer, nothing ever asks for a page.";
}
