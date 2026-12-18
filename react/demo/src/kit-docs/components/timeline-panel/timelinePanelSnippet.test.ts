/**
 * Guards for the Timeline Panel playground's Code view. Every claim the snippet makes is
 * checked against three sources of truth: the emitter's real output, the strings and
 * defaults written into react/src/components/TimelinePanel/TimelinePanel.tsx and its
 * types.ts, and the kit dictionary the component never consults. Nothing here asserts what
 * the snippet should print from memory — the expectations were read off the emitter and off
 * the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  TIMELINE_FIELDS,
  printedAttributes,
  timelinePanelCode,
  timelinePanelConfig,
} from "./timelinePanelPlayground";
import {
  TIMELINE_ACTION_PROPS,
  TIMELINE_ICONS,
  TIMELINE_ITEM_PROPS,
  TIMELINE_OVERFLOW_PROPS,
  TIMELINE_PROPS,
  countsOf,
  itemsLiteral,
  shapeOf,
  specsOf,
} from "./timelinePanelFixture";

import anatomyCode from "./examples/Anatomy.tsx?raw";
import depthCode from "./examples/Depth.tsx?raw";
import loadersCode from "./examples/Loaders.tsx?raw";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import railCode from "./examples/Rail.tsx?raw";
import wordsCode from "./examples/Words.tsx?raw";
import pageCode from "./TimelinePanelPage.tsx?raw";
import stageCode from "./TimelinePanelPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TIMELINE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return timelinePanelCode({ state, data: {}, h: createEmitter(timelinePanelConfig, state) });
};

/** The element itself, from `<TimelinePanel` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<TimelinePanel[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no panel");
  let depth = 0;
  let quote = "";
  for (let index = match.index; index < code.length; index += 1) {
    const char = code[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && code.startsWith("/>", index)) return code.slice(match.index, index + 2);
  }
  throw new Error("the printed panel never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(changes);
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  const names: string[] = [];
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=\/\>))/g;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(flat.slice(flat.indexOf(" "))) ?? null)) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

/** The rows the snippet prints above the component. */
const dataSection = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const start = code.indexOf("// ", code.indexOf("import type"));
  const end = code.indexOf("export default function");
  return code.slice(start, end);
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string =>
  read("../../../../../../react/src/components/TimelinePanel/TimelinePanel.tsx");
const types = (): string =>
  read("../../../../../../react/src/components/TimelinePanel/types.ts");
const menu = (): string => read("../../../../../../react/src/components/DropdownMenu.tsx");
const sheet = (): string => read("../../../../../../react/src/styles.css");
const dictionary = (): string => read("../../../../../../common/i18n/builtIn/en.ts");
const iconRegistry = (): string => read("../../../../../../react/src/icons/registry.ts");

/** The keys `TimelinePanelProps` declares, straight out of types.ts. */
const declaredProps = (): string[] => {
  const body = types();
  const start = body.indexOf("export interface TimelinePanelProps");
  const end = body.indexOf("\n}", start);
  const block = body.slice(start, end);
  return [...block.matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1]);
};

/** The region of the file that draws one row, which is where `isCurrent` must not appear. */
const rowRegion = (): string => {
  const source = component();
  const start = source.indexOf("const TimelineItemRow");
  const end = source.indexOf("// ── Empty state", start);
  return source.slice(start, end);
};

const EXAMPLES: [string, string][] = [
  ["Anatomy.tsx", anatomyCode],
  ["Depth.tsx", depthCode],
  ["Loaders.tsx", loadersCode],
  ["Surfaces.tsx", surfacesCode],
  ["Rail.tsx", railCode],
  ["Words.tsx", wordsCode],
];

/* ------------------------------------------------ the element the Code view prints */

describe("the element the Code view prints", () => {
  it("opens with the rows it was handed, a heading and a header button", () => {
    expect(attributesOf()).toEqual(["items", "title", "headerAction"]);
    const tag = tagOf();
    expect(tag).toContain("items={ITEMS}");
    expect(tag).toContain('title="Snapshots"');
  });

  it("keeps every prop it did not earn out of the snippet", () => {
    const names = attributesOf();
    expect(names).toEqual(["items", "title", "headerAction"]);
    for (const name of [
      "variant",
      "tone",
      "padding",
      "corner",
      "lineColor",
      "showTrunkDots",
      "actionSize",
      "fullWidth",
      "hoverShadow",
      "raisedSurface",
      "specularMode",
      "vibrancy",
      "glassOpacity",
      "loading",
      "loaderType",
      "skeletonRows",
      "emptyState",
      "animate",
      "className",
    ]) {
      expect(names, name).not.toContain(name);
    }
  });

  it("prints the props the reader moves, in the component's own spelling", () => {
    const tag = tagOf({
      variant: "glass",
      tone: "teal",
      padding: "md",
      corner: "rounded-lg",
      trunkDots: true,
      lineColor: "#8b5cf6",
      animate: false,
      fullWidth: true,
      hoverShadow: true,
      raisedSurface: true,
      className: "max-w-md",
      actionSize: "lg",
    });
    expect(tag).toContain('variant="glass"');
    expect(tag).toContain('tone="teal"');
    expect(tag).toContain('padding="md"');
    expect(tag).toContain('corner="rounded-lg"');
    expect(tag).toContain("showTrunkDots");
    expect(tag).toContain('lineColor="#8b5cf6"');
    expect(tag).toContain("animate={false}");
    expect(tag).toContain("fullWidth");
    expect(tag).toContain("hoverShadow");
    expect(tag).toContain("raisedSurface");
    expect(tag).toContain('className="max-w-md"');
    expect(tag).toContain('actionSize="lg"');
  });

  it("names a flag rather than assigning it true, and assigns it only to say false", () => {
    expect(tagOf({ animate: true })).not.toContain("animate");
    expect(tagOf({ animate: false })).toContain("animate={false}");
    expect(tagOf({ trunkDots: false })).not.toContain("showTrunkDots");
    expect(tagOf({ trunkDots: true })).toContain("showTrunkDots");
  });

  it("prints the glass knobs only on a surface you can see through", () => {
    const opaque = tagOf({ variant: "simple" });
    expect(opaque).not.toContain("vibrancy");
    expect(opaque).not.toContain("glassOpacity");
    expect(opaque).not.toContain("specularMode");
    const glass = tagOf({ variant: "glass", vibrancy: "high", glassOpacity: "clear", specularMode: "halo" });
    expect(glass).toContain('vibrancy="high"');
    expect(glass).toContain('glassOpacity="clear"');
    expect(glass).toContain('specularMode="halo"');
    for (const variant of ["glass", "liquid-glass", "default"]) {
      expect(tagOf({ variant, specularMode: "halo" }), variant).toContain("specularMode");
    }
  });

  it("asks how loading looks only while something is loading", () => {
    expect(tagOf({ loading: false, loaderType: "skeleton" })).not.toContain("loaderType");
    expect(tagOf({ loading: true })).not.toContain("loaderType");
    expect(tagOf({ loading: true, loaderType: "skeleton" })).toContain('loaderType="skeleton"');
    expect(tagOf({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
  });

  it("counts placeholder rows only when the skeleton is what has to fill an empty card", () => {
    expect(tagOf({ loading: true, loaderType: "skeleton", dataset: "none", skeletonRows: 6 })).toContain(
      "skeletonRows={6}",
    );
    expect(tagOf({ loading: true, loaderType: "skeleton", dataset: "snapshots" })).not.toContain(
      "skeletonRows",
    );
    expect(tagOf({ loading: true, loaderType: "spinner", dataset: "none" })).not.toContain(
      "skeletonRows",
    );
    expect(tagOf({ loading: false, loaderType: "skeleton", dataset: "none" })).not.toContain(
      "skeletonRows",
    );
  });

  it("offers a button size only to a card that has buttons", () => {
    expect(tagOf({ actions: false, actionSize: "lg" })).not.toContain("actionSize");
    expect(tagOf({ dataset: "single", actions: true, actionSize: "lg" })).not.toContain(
      "actionSize",
    );
    expect(tagOf({ actions: true, actionSize: "lg" })).toContain('actionSize="lg"');
  });

  it("hands the header its button as the object the component reads", () => {
    expect(tagOf()).toContain(
      'headerAction={{ label: "New snapshot", variant: "solid", color: "blue", size: "sm" }}',
    );
    expect(tagOf({ headerButton: false })).not.toContain("headerAction");
  });

  it("prints a heading only when there is one, and empty words only when there is nothing to say", () => {
    expect(tagOf({ title: "" })).not.toContain("title=");
    expect(tagOf({ title: "Deploys" })).toContain('title="Deploys"');
    expect(tagOf({ dataset: "none", emptyWords: "No snapshots yet" })).toContain(
      'emptyState="No snapshots yet"',
    );
    expect(tagOf({ dataset: "none" })).not.toContain("emptyState");
    expect(tagOf({ dataset: "snapshots", emptyWords: "No snapshots yet" })).not.toContain(
      "emptyState",
    );
  });

  it("prints only attributes the component declares", () => {
    const declared = new Set([...declaredProps(), ...printedAttributes()]);
    for (const name of attributesOf({
      variant: "glass",
      tone: "blue",
      loading: true,
      loaderType: "skeleton",
      dataset: "none",
      trunkDots: true,
      actions: true,
      actionSize: "md",
      animate: false,
    })) {
      expect(declared.has(name), name).toBe(true);
    }
    for (const name of printedAttributes()) {
      expect(declaredProps(), name).toContain(name);
    }
  });

  it("names an attribute for every control the reader can move", () => {
    const everySurface = {
      variant: "glass",
      tone: "blue",
      padding: "md",
      corner: "rounded-lg",
      trunkDots: true,
      lineColor: "#8b5cf6",
      animate: false,
      fullWidth: true,
      hoverShadow: true,
      raisedSurface: true,
      className: "max-w-md",
      specularMode: "halo",
      vibrancy: "high",
      glassOpacity: "clear",
    };
    const loaded = new Set([
      ...attributesOf({
        ...everySurface,
        dataset: "none",
        loading: true,
        loaderType: "skeleton",
        skeletonRows: 6,
        emptyWords: "No snapshots yet",
      }),
      ...attributesOf({ ...everySurface, dataset: "snapshots", actions: true, actionSize: "lg" }),
    ]);
    for (const name of printedAttributes()) {
      expect(loaded.has(name), name).toBe(true);
    }
    const declared = new Set(
      TIMELINE_FIELDS.filter((field) => typeof field.prop === "string").map(
        (field) => field.prop as string,
      ),
    );
    for (const name of loaded) {
      expect(name === "items" || declared.has(name) || name === "headerAction", name).toBe(true);
    }
  });
});

/* ------------------------------------------------ the rows the snippet hands over */

describe("the rows the snippet hands over", () => {
  it("prints the rows it drew, with the fields that make them up", () => {
    const data = dataSection({ overflow: true });
    expect(data).toContain("const ITEMS: TimelinePanelItem[] = [");
    expect(data.match(/\bid: "/g)).toHaveLength(4);
    expect(data).toContain('icon: <CustomIcon icon="Save" customSize={16} />,');
    expect(data).toContain("iconBackground: true,");
    expect(data).toContain("isRoot: true,");
    expect(data).toContain("isCurrent: true,");
    expect(data).toContain("depth: 1,");
    expect(data).toContain("actions: [{ label: \"Revert\", variant: \"outline\", color: \"blue\" }");
    expect(data).toContain("disabled: true");
    expect(data).toContain('overflowActions: [{ label: "Export", value: "export" }');
    expect(data).toContain("danger: true");
  });

  it("says in the comment above the rows what the rows are", () => {
    const data = dataSection();
    const counts = countsOf("snapshots", shapeOf(seeds()));
    expect(data).toContain(`// snapshots: ${counts.rows} rows`);
    expect(data).toContain(`${counts.roots} root anchor`);
    expect(data).toContain(`${counts.currents} current anchor`);
    expect(data).toContain(`${counts.indented} indented`);
    expect(data).toContain(`${counts.buttons} row buttons`);
    expect(data).toContain(`${counts.icons} with an icon`);
    expect(dataSection({ overflow: true })).toContain(`${countsOf("snapshots", shapeOf(seeds({ overflow: true }))).withOverflow} with a menu`);
  });

  it("takes a field out of every row when its switch is off", () => {
    expect(tagOf({ icons: false })).toBeDefined();
    expect(dataSection({ icons: false })).not.toContain("icon:");
    expect(dataSection({ icons: false })).not.toContain("iconBackground");
    expect(dataSection({ chips: false })).not.toContain("iconBackground");
    expect(dataSection({ chips: false })).toContain("icon:");
    expect(dataSection({ subtitles: false })).not.toContain("subtitle:");
    expect(dataSection({ actions: false })).not.toContain("actions:");
    expect(dataSection({ actions: false })).toContain("title:");
    expect(dataSection({ overflow: false })).not.toContain("overflowActions");
    expect(dataSection({ overflow: true })).toContain("overflowActions");
    expect(dataSection({ nesting: false })).not.toContain("depth:");
    expect(dataSection({ rootAnchor: false })).not.toContain("isRoot");
    expect(dataSection({ currentAnchor: false })).not.toContain("isCurrent");
  });

  it("keeps a menu off the rows until the reader asks for one", () => {
    const counts = countsOf("snapshots", shapeOf(seeds({ overflow: true })));
    expect(counts.withOverflow).toBe(1);
    expect(dataSection({ overflow: true }).match(/\bvalue: "/g)).toHaveLength(3);
  });

  it("prints the depth the data asks for, not the depth the component pays", () => {
    const data = dataSection({ dataset: "nested" });
    expect(data).toContain("depth: 4,");
    expect(itemsLiteral("nested", shapeOf(seeds({ dataset: "nested" })))).toContain("depth: 3,");
  });

  it("prints an empty array when the card was handed nothing", () => {
    expect(dataSection({ dataset: "none" })).toContain("const ITEMS: TimelinePanelItem[] = [];");
    expect(dataSection({ dataset: "none" })).toContain("no rows at all");
  });

  it("imports the icon component only while it prints an icon", () => {
    expect(snippet()).toContain('import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";');
    expect(snippet({ icons: false })).not.toContain("CustomIcon");
    expect(snippet({ headerButton: false })).toContain("CustomIcon");
    expect(snippet({ icons: false, headerButton: false })).toContain(
      'import { TimelinePanel } from "@cjlapao/ui-kit";',
    );
  });

  it("hands every icon name the kit actually has", () => {
    const registry = iconRegistry();
    expect(TIMELINE_ICONS.length).toBeGreaterThan(4);
    for (const name of TIMELINE_ICONS) {
      expect(registry, name).toContain(name);
    }
  });

  it("keeps every row's fields inside what one row is documented to hold", () => {
    const known = new Set(
      [...TIMELINE_ITEM_PROPS, ...TIMELINE_ACTION_PROPS, ...TIMELINE_OVERFLOW_PROPS].map(
        (row) => row.name,
      ),
    );
    for (const dataset of ["snapshots", "deploys", "releases", "nested", "single"]) {
      const literal = itemsLiteral(dataset, shapeOf(seeds({ dataset, overflow: true })));
      for (const match of literal.matchAll(/[{,\s](\w+): /g)) {
        expect(known.has(match[1]), `${dataset}:${match[1]}`).toBe(true);
      }
    }
  });

  it("says the same thing to the preview and to the page for every org it knows", () => {
    for (const dataset of ["snapshots", "deploys", "releases", "nested", "single", "none"]) {
      const state = seeds({ dataset, overflow: true });
      const rows = specsOf(dataset, shapeOf(state));
      const literal = itemsLiteral(dataset, shapeOf(state));
      expect(literal.match(/\bid: "/g)?.length ?? 0).toBe(rows.length);
      expect((literal.match(/isRoot: true/g) ?? []).length).toBe(
        rows.filter((row) => row.isRoot).length,
      );
      expect((literal.match(/isCurrent: true/g) ?? []).length).toBe(
        rows.filter((row) => row.isCurrent).length,
      );
    }
  });
});

/* ---------------------------------------- the strings the component really contains */

describe("the controls against the component they drive", () => {
  it("is a Panel that reports busy, and never a list a reader can navigate", () => {
    const source = component();
    expect(source).toContain("aria-busy={loading}");
    expect(source).toContain("<Panel");
    expect(source).toContain("scrollable={false}");
    expect(source).not.toContain('role="list"');
    expect(source).not.toContain('role="listitem"');
    expect(source).not.toContain('role="tree"');
    expect(source).not.toContain("tabIndex");
    expect(source).not.toContain("onKeyDown");
    expect(source).not.toContain("ArrowUp");
  });

  it("hides the rail and the skeleton from a reader, and names the one control it owns", () => {
    const source = component();
    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('aria-label="More actions"');
    expect(source).toContain("if (options.length === 0) return null;");
  });

  it("measures the rows before it draws a rail, and draws nothing when it measured nothing", () => {
    const source = component();
    expect(source).toContain("offsetHeight");
    expect(source).toContain("new ResizeObserver(measureHeights)");
    expect(source).toContain("if (totalSvgH === 0 || midYs.length === 0) return null;");
    expect(source).toContain("itemHeights.length === items.length");
  });

  it("draws the trunk solid, then dashed past the current anchor", () => {
    const source = component();
    expect(source).toContain('{...(dashed ? { strokeDasharray: "3 4" } : {})}');
    expect(source).toContain('strokeDasharray="2 3"');
    expect(source).toContain("const dashed = currentIdx >= 0 && fromIdx >= currentIdx;");
    expect(source).toContain('animate ? "timeline-rail-draw" : undefined');
    expect(source).toContain('className="timeline-current-pulse"');
    expect(source).toContain("timeline-row-enter");
    expect(source).toContain("Math.min(index, 12) * 45");
  });

  it("counts depth in 44px columns and stops at three", () => {
    const source = component();
    expect(source).toContain("const ITEM_DEPTH_PX = 44;");
    expect(source).toContain("const SVG_W = 28;");
    expect(source).toContain("const depth = Math.min(item.depth ?? 0, 3);");
    expect(source).toContain("paddingLeft: SVG_W + depthPx");
  });

  it("leaves the current anchor to the rail and draws its row like any other", () => {
    const region = rowRegion();
    expect(region.length).toBeGreaterThan(200);
    expect(region).not.toContain("isCurrent");
    expect(region).not.toContain("isRoot");
    expect(component()).toContain("(it.depth ?? 0) === 0 || it.isRoot || it.isCurrent");
  });

  it("stops the rows answering the pointer while the card is loading", () => {
    const source = component();
    expect(source).toContain('classNames(loading && "pointer-events-none")');
    expect(source).toContain("overlay");
    expect(source).toContain('glassBlurIntensity ?? "low"');
    expect(source).toContain("h-8 w-28 shrink-0 animate-pulse");
  });

  it("ships the defaults the controls claim it ships", () => {
    const source = component();
    expect(source).toContain('variant = "simple"');
    expect(source).toContain('tone: surfaceTone = "none"');
    expect(source).toContain('padding = "sm"');
    expect(source).toContain('corner = "none"');
    expect(source).toContain('loading = false');
    expect(source).toContain('loaderType = "spinner"');
    expect(source).toContain("skeletonRows = 4");
    expect(source).toContain("showTrunkDots = false");
    expect(source).toContain('actionSize = "sm"');
    expect(source).toContain("animate = true");
    expect(source).toContain("raisedSurface = false");
  });

  it("says the kit's own English, and only those two sentences", () => {
    const source = component();
    expect(source).toContain('"Nothing to show yet."');
    expect(source).toContain("More actions");
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain('t("kit.');
    // The word "timeline" survives in the dictionary only inside the gantt namespace.
    expect(dictionary()).not.toContain("timeline:");
    expect(dictionary()).not.toContain("timelinePanel");
  });

  it("is written in physical pixels with no answer to a mirrored page", () => {
    const source = component();
    expect(source).not.toContain("rtl:");
    expect(source).not.toContain("paddingInlineStart");
    expect(source).toContain('position: "absolute", left: 0, top: 0, pointerEvents: "none"');
    expect(source).toContain("left: TRUNK_X - 1");
    expect(source).toContain("items-center gap-2 py-2.5");
    expect(source).toContain("mt-0.5 truncate text-xs");
  });

  it("promises reduced motion, and the sheet keeps the promise", () => {
    const source = component();
    const css = sheet();
    expect(source).toContain("motion-reduce:animate-none");
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toContain(".timeline-row-enter");
    expect(block).toContain(".timeline-rail-draw");
    expect(block).toContain(".timeline-current-pulse");
    expect(block).toContain("animation: none !important;");
  });

  it("borrows its menu from DropdownMenu, with the keys that menu really answers", () => {
    const menuSource = menu();
    expect(menuSource).toContain('role="menu"');
    expect(menuSource).toContain('role="menuitem"');
    expect(menuSource).toContain("tabIndex={index === activeIndex ? 0 : -1}");
    expect(menuSource).toContain('case "ArrowDown"');
    expect(menuSource).toContain('case "ArrowUp"');
    expect(menuSource).toContain('case "Home"');
    expect(menuSource).toContain('case "End"');
    expect(menuSource).toContain('event.key === "Escape"');
    expect(menuSource).toContain('case "Tab"');
  });

  it("keeps the API table's rows, types and defaults against the source", () => {
    const source = component();
    const declared = declaredProps();
    for (const row of TIMELINE_PROPS) {
      expect(declared, row.name).toContain(row.name);
    }
    expect(TIMELINE_PROPS.map((row) => row.name)).toEqual(
      expect.arrayContaining(["items", "title", "headerAction", "variant", "tone", "lineColor"]),
    );
    expect(source).toContain("lineColor ?? tok.trunk[ci]");
    expect(source).toContain("getSurfaceAccentColor(surfaceTone)");
    for (const row of TIMELINE_ITEM_PROPS) {
      const body = types();
      const start = body.indexOf("export interface TimelinePanelItem");
      expect(body.slice(start, body.indexOf("\n}", start)), row.name).toContain(`${row.name}`);
    }
    const actionStart = types().indexOf("export interface TimelinePanelAction");
    const actionBlock = types().slice(actionStart, types().indexOf("\n}", actionStart));
    for (const row of TIMELINE_ACTION_PROPS) expect(actionBlock, row.name).toContain(row.name);
    const overflowStart = types().indexOf("export interface TimelinePanelOverflowItem");
    const overflowBlock = types().slice(overflowStart, types().indexOf("\n}", overflowStart));
    for (const row of TIMELINE_OVERFLOW_PROPS) expect(overflowBlock, row.name).toContain(row.name);
  });
});

/* ------------------------------------------------------ what the page may not say */

describe("the labels the reader is shown", () => {
  it("keeps source citations out of every control", () => {
    for (const field of TIMELINE_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      for (const group of timelinePanelConfig.groups) {
        if (field.group === group.id) expect(hasCitation(group.title), group.id).toBe(false);
      }
      if (field.kind === "text" && field.placeholder) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
      if (field.kind === "choice") {
        for (const choice of field.options) {
          expect(hasCitation(choice.label), `${field.id}:${choice.value}`).toBe(false);
        }
      }
    }
  });

  it("keeps them out of the snippet, whatever the knobs are set to", () => {
    for (const dataset of ["snapshots", "deploys", "releases", "nested", "single", "none"]) {
      for (const variant of ["simple", "glass", "tonal"]) {
        const code = snippet({ dataset, variant, loading: true, loaderType: "skeleton" });
        expect(hasCitation(code), `${dataset}:${variant}`).toBe(false);
      }
    }
  });

  it("keeps them out of the stage's own sentences and out of the examples", () => {
    expect(hasCitation(stageCode)).toBe(false);
    expect(hasCitation(pageCode)).toBe(false);
    for (const [name, code] of EXAMPLES) expect(hasCitation(code), name).toBe(false);
  });

  it("shows the examples the page says it shows, built out of the kit", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).toContain("<TimelinePanel");
      expect(code, name).toContain("export default function");
      expect(code, name).not.toContain("import React from");
    }
    expect(pageCode).toContain("<PropsTable");
    expect(pageCode).toContain("A11ySection");
  });
});
