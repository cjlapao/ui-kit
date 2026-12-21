import { useEffect, useRef, useState } from "react";
import { KnowledgeExplorer } from "@cjlapao/ui-kit";
import type { KnowledgeExplorerProps, KnowledgeExplorerView, MemoryCardAction } from "@cjlapao/ui-kit";
import { Playground, usePlayground, type PlaygroundPreviewProps } from "../../shared/playground";
import {
  CAPTION_ATTR,
  CLASSES,
  COPY,
  EVENTS_REPORT,
  INSPECTOR_REPORT,
  LIBRARY_REPORT,
  MAP_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_CLASS,
  cornerOf,
  controlsShownOf,
  datasetOf,
  disabledOf,
  dividerOf,
  dockOf,
  filterBarShownOf,
  fleetOf,
  formatOf,
  fullHeightOf,
  gridOffOf,
  gridSettings,
  gridToneOf,
  groupedOf,
  hoverOf,
  labelsShownOf,
  inspectorOnOf,
  inspectorTitleOf,
  inspectorToneOf,
  inspectorWidthOf,
  kindFilterOf,
  legendCeilOf,
  legendPositionOf,
  legendShownOf,
  limitOf,
  loadingOf,
  mapHeightOf,
  mapFloorOf,
  maxHeightOf,
  memoryOf,
  minMainWidthOf,
  paddingOf,
  pointsOf,
  queryOf,
  relationshipsOf,
  revealOf,
  searchShownOf,
  selectedOf,
  stageWidthOf,
  statusFilterOf,
  toneOf,
  variantOf,
  viewOf,
  withActionsOf,
} from "./knowledgeExplorerFixture";
import { knowledgeExplorerCode, knowledgeExplorerConfig } from "./knowledgeExplorerPlayground";

const quote = (value: string): string => `“${value}”`;

const classListOf = (el: Element | null | undefined): string =>
  (el?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).join(" ");

const text = (el: Element | null | undefined): string =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();

/* jsdom never lays this workspace out, so a real `ResizeObserver` would report a
 * zero-wide grid and stack the inspector no matter what the reader chose. The
 * stage installs an observer that answers for the two elements the component
 * measures — its own grid and the region holding the active view — with the
 * width the reader typed into the "Width the browser reports" control. Every
 * other observed element keeps the installed stub's behaviour, and in a real
 * browser the browser measures, so nothing here runs. */
const VIEW_HEIGHT = 460;

{
  // Install only where nothing can measure for real: a browser's
  // ResizeObserver is native code, jsdom's and the test harness's stubs are
  // ordinary classes. A fake installed in a real browser would answer for
  // the grid with made-up numbers and pin the inspector to a pretend height.
  const native = typeof ResizeObserver === "function" && /\[native code\]/.test(Function.prototype.toString.call(ResizeObserver));
  if (!native) {
    class StageObserver implements ResizeObserver {
      private readonly callback: ResizeObserverCallback;
      private stopped = false;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element): void {
        const stage = target.closest(`[data-stage="${STAGE_CLASS}"]`);
        if (!stage) return;
        const classes = classListOf(target);
        const isGrid = classes.includes(CLASSES.grid);
        const isView = classes.includes(CLASSES.region) && !classes.includes(CLASSES.regionDetail);
        if (!isGrid && !isView) return;
        const width = Number(stage.getAttribute("data-measured-width")) || 720;
        // The component measures the grid for width and the live view
        // section for the docked height parity; both answer at the stage's
        // size, the row being as tall as the view column.
        const height = VIEW_HEIGHT;
        const entry = {
          target,
          contentRect: {
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            right: width,
            bottom: height,
            width,
            height,
          },
        } as unknown as ResizeObserverEntry;
        queueMicrotask(() => {
          if (!this.stopped) this.callback([entry], this);
        });
      }
      unobserve(): void {}
      disconnect(): void {
        this.stopped = true;
      }
      takeRecords(): ResizeObserverEntry[] {
        return [];
      }
    }
    (window as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver = StageObserver;
  }
}

const Workspace = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const libraryRef = useRef<HTMLSpanElement | null>(null);
  const mapRef = useRef<HTMLSpanElement | null>(null);
  const inspectorRef = useRef<HTMLSpanElement | null>(null);
  const eventsRef = useRef<HTMLSpanElement | null>(null);

  /* The reader's clicks are the page's own state. The workspace is controlled
   * here, so clicking a card or the map's button moves it, and the controls only
   * ever say what the page opened with — changing one re-seeds the page. */
  const [view, setView] = useState<KnowledgeExplorerView>(() => viewOf(state));
  const [selected, setSelected] = useState<string | null>(() => selectedOf(state));
  const [told, setTold] = useState("Nothing actioned yet");

  const fleet = fleetOf(state);
  const points = pointsOf(state);
  const relationships = relationshipsOf(state);
  const loading = loadingOf(state);
  const disabled = disabledOf(state);
  const inspector = inspectorOnOf(state);
  const fullHeight = fullHeightOf(state);
  const grid = gridSettings(state);
  const measured = stageWidthOf(state);
  const kindFilter = kindFilterOf(state);
  const statusFilter = statusFilterOf(state);
  const dock = dockOf(state);

  const actions: MemoryCardAction[] | undefined = withActionsOf(state)
    ? [
        {
          id: "pin",
          label: (memory) => (memory.pinned ? COPY.unpin : COPY.pin),
          pressed: (memory) => !!memory.pinned,
          onClick: (memory) => setTold(`Last action on ${memory.id}`),
        },
        {
          id: "archive",
          label: COPY.archive,
          hidden: (memory) => memory.status === "archived",
          onClick: (memory) => setTold(`Last action on ${memory.id}`),
        },
      ]
    : undefined;

  /* Reports describing what the reader ended up looking at, written after the
   * paint rather than during it, from the rendered DOM. */
  const writeReports = (): void => {
    const root = rootRef.current;
    if (!root) return;
    const gridEl = root.querySelector<HTMLElement>(`.${CLASSES.grid}`);
    const gridClasses = classListOf(gridEl);
    const inspectorColumn = root.querySelector<HTMLElement>(`.${CLASSES.inspector}`);

    if (libraryRef.current) {
      const library = root.querySelector<HTMLElement>(`.${CLASSES.library}`);
      if (!library) {
        libraryRef.current.textContent = "";
      } else {
        const results = text(library.querySelector(`.${CLASSES.viewCount}`));
        const groups = Array.from(library.querySelectorAll<HTMLElement>(`.${CLASSES.groupTitle}`));
        const bar = library.querySelector<HTMLElement>(`.${CLASSES.filterBar}`);
        const input = bar?.querySelector<HTMLInputElement>("input") ?? null;
        /* The kit's FilterBar folds its search capsule until its button is
         * pressed; the field is in the document either way, `inert` until then. */
        const folded = input !== null && input.closest("[inert]") !== null;
        const chips = bar
          ? Array.from(
              bar.querySelectorAll<HTMLButtonElement>('button[aria-label^="Remove "]'),
            ).map((button) =>
              (button.getAttribute("aria-label") ?? "")
                .replace(/^Remove /, "")
                .replace(/ filter$/, ""),
            )
          : [];
        const gridEl = library.querySelector<HTMLElement>(`.${CLASSES.memoryGrid}`);
        const capped = library.querySelector<HTMLElement>('[style*="max-height"]');
        const limitNote = text(library.querySelector(`.${CLASSES.limitNote}`));
        const emptyText = text(library.querySelector(`.${CLASSES.empty}`));
        const parts: string[] = [];
        parts.push(
          root.querySelector(`.${CLASSES.root}.${CLASSES.rootFullHeight}`)
            ? "the workspace fills its host's height"
            : "the workspace grows with its content",
        );
        parts.push(
          results
            ? `the readout above the results says ${quote(results)}${
                gridEl
                  ? ` over ${gridEl.getAttribute("data-view") === "list" ? "a list" : "cards"}`
                  : " with no results rendered to count"
              }`
            : "no readout sits above the results",
        );
        if (emptyText) parts.push(`the results area reads ${quote(emptyText)}`);
        else if (groups.length)
          parts.push(
            `${groups.length} ${groups.length === 1 ? "group" : "groups"} — ${groups
              .map((heading) => {
                const name = Array.from(heading.childNodes)
                  .filter((node) => node.nodeType === 3)
                  .map((node) => node.textContent ?? "")
                  .join("")
                  .trim();
                return `${quote(name)} holding ${text(heading.querySelector("span")) || "?"}`;
              })
              .join(", ")}`,
          );
        parts.push(
          bar
            ? `the filter bar ${
                chips.length
                  ? `carries the chips ${chips.map(quote).join(", ")}`
                  : "carries no chips yet"
              }, ${
                input
                  ? folded
                    ? `with its search field folded away${input.value ? ` over the term ${quote(input.value)}` : ""}`
                    : `holding the search term ${quote(input.value)}`
                  : "with no search field"
              }`
            : "the filter bar is off",
        );
        parts.push(
          capped?.style.maxHeight
            ? `the results sit in a scroller capped at ${quote(capped.style.maxHeight)}`
            : "the results run to their full length with no scroller",
        );
        parts.push(
          limitNote ? `a note reads ${quote(limitNote)}` : "no limit note is shown",
        );
        if (loading) {
          const busy = library.getAttribute("aria-busy") === "true";
          const resultsInert = library.querySelector("[inert]") !== null;
          parts.push(`the card is ${busy ? "marked busy" : "not marked busy"}${
            resultsInert ? " and the results are inert" : ""
          }`);
        }
        libraryRef.current.textContent = parts.join("; ");
      }
    }

    if (mapRef.current) {
      const map = root.querySelector<HTMLElement>(`.${CLASSES.map}`);
      if (!map) {
        mapRef.current.textContent = "";
      } else {
        const canvas = map.querySelector<HTMLCanvasElement>("canvas");
        const clusters = new Set(
          (points
            ? points.map((point) => point.clusterId ?? "")
            : fleet.map((memory) => memory.topic ?? "")),
        ).size;
        const parts: string[] = [];
        parts.push(
          canvas
            ? points
              ? `${points.length} ${points.length === 1 ? "point" : "points"} at the coordinates this page supplied, in ${clusters} ${clusters === 1 ? "cluster" : "clusters"}, on a canvas named ${quote(canvas.getAttribute("aria-label") ?? "")}`
              : `${fleet.length} ${fleet.length === 1 ? "memory" : "memories"} placed by the kit's own topic layout into ${clusters} ${clusters === 1 ? "cluster" : "clusters"}, on a canvas named ${quote(canvas.getAttribute("aria-label") ?? "")}`
            : "no canvas is drawn",
        );
        if (canvas?.getAttribute("tabindex") === "0")
          parts.push("the canvas sits in the tab order, so its keys work without a pointer");
        const described = canvas?.getAttribute("aria-describedby");
        const note = described ? document.getElementById(described) : null;
        if (note) parts.push(`its description reads ${quote(text(note))}`);
        const host = map.querySelector<HTMLElement>(`.${CLASSES.canvas}`);
        const lattice = map.querySelector<HTMLElement>(".kit-knowledge-map-grid");
        /* The lattice's look is its own inline background: dots paint radial
         * gradients, grid lines paint linear ones, and a shimmer only exists
         * over dots. The step is the painted tile size, the opacity the layer's
         * own (or the shimmer base's custom property), and a fade is the mask
         * draped over it. Every word here is read back off that markup — a
         * value the browser did not apply is a word this report never says. */
        const layer = lattice?.querySelector<HTMLElement>("div[aria-hidden]");
        const ink = layer?.style.backgroundImage ?? "";
        const latticeName = ink.includes("radial-gradient")
          ? "dots"
          : ink.includes("linear-gradient")
            ? "grid lines"
            : "lattice";
        const shimmering = lattice !== null && lattice.querySelector(".cj-grid-background-shimmer") !== null;
        const stepMatch = /^(\d+(?:\.\d+)?)px/.exec(layer?.style.backgroundSize ?? "");
        const stepNote = stepMatch ? ` on a ${stepMatch[1]}px step` : "";
        const paintedOpacity =
          (layer?.style.getPropertyValue("--cj-grid-opacity").trim() ||
            (layer?.style.opacity ?? "").trim()) ?? "";
        const opacityNote =
          paintedOpacity !== "" && Number.isFinite(Number(paintedOpacity))
            ? ` at ${Math.round(Number(paintedOpacity) * 100)}% opacity`
            : "";
        const mask = (layer?.style.maskImage ?? "").trim();
        const maskStart = /black (\d+(?:\.\d+)?)%/.exec(mask);
        const fadeNote = mask.includes("radial-gradient")
          ? `, faded from the centre beyond ${maskStart?.[1] ?? "?"}%"`
          : mask.includes("linear-gradient")
            ? ", faded from the top"
            : ", faded nowhere";
        const hue = host?.style.getPropertyValue("--kit-knowledge-map-grid-color").trim();
        const box = host?.style.height
          ? `the box standing ${host.style.height} tall`
          : host?.getAttribute("class")?.includes("kit-knowledge-canvas--fill")
            ? "the box filling the card's body"
            : "the box at the kit's own height";
        parts.push(
          lattice
            ? `the canvas carries a lattice of ${latticeName}${stepNote}${opacityNote}${
                shimmering ? " that shimmers" : ""
              } tinted ${quote(hue || "the card's accent")}${fadeNote}, ${box}`
            : `the canvas carries no lattice, ${box}`,
        );
        const strip = map.querySelector<HTMLButtonElement>(`.${CLASSES.mapStrip}`);
        const checks = Array.from(map.querySelectorAll<HTMLInputElement>("input[type=checkbox]"));
        if (strip) {
          /* The mobile rung stows the legend in the strip; only a raised
           * sheet carries checkboxes, and they live inside the canvas box. */
          const sheet = map.querySelector<HTMLElement>(`.${CLASSES.mapSheet}`);
          const raised = sheet
            ? sheet.querySelectorAll<HTMLInputElement>("input[type=checkbox]").length
            : 0;
          parts.push(
            `the topic legend waits in the bottom strip reading ${quote(text(strip))}${
              sheet
                ? `, raised into a sheet over the canvas holding ${raised} ${raised === 1 ? "box" : "boxes"}`
                : ", shut — press it to raise the sheet over the canvas"
            }`,
          );
        } else {
          parts.push(
            checks.length
              ? `the legend is a fieldset of ${checks.length} ${
                  checks.length === 1 ? "box" : "boxes"
                } led by ${quote(text(checks[0]?.closest("label") ?? checks[0] ?? map))}`
              : "no legend is drawn",
          );
        }
        const pill = Array.from(map.querySelectorAll<HTMLButtonElement>("button")).map((button) =>
          text(button) || button.getAttribute("aria-label") || "",
        );
        parts.push(
          pill.length
            ? `the camera pill offers ${pill.filter(Boolean).map(quote).join(", ")}`
            : "no camera pill is drawn",
        );
        const emptyText = text(map.querySelector(`.${CLASSES.mapEmpty}`));
        if (emptyText) parts.push(`the map reads ${quote(emptyText)}`);
        const skeleton = map.querySelector(`.${CLASSES.mapSkeleton}`);
        if (skeleton)
          parts.push(
            `a skeleton of placeholders stands in, announced as ${quote(
              skeleton.getAttribute("aria-label") ?? "",
            )}`,
          );
        const edges = map.querySelectorAll<HTMLElement>(`.${CLASSES.relationships} li`);
        if (edges.length)
          parts.push(
            `${edges.length} ${edges.length === 1 ? "line names" : "lines name"} the relationship ${
              edges.length === 1 ? "that touches" : "that touch"
            } the chosen memory under ${quote(
              text(map.querySelector(`.${CLASSES.relationships} h4`)),
            )}: ${Array.from(edges)
              .map((line) => quote(text(line)))
              .join(", ")}`,
          );
        if (dividerOf(state)) parts.push("a rule sits under the title");
        if (hoverOf(state) === false) parts.push("hovering a point no longer previews it");
        if (labelsShownOf(state) === false) parts.push("the canvas no longer paints cluster and title chips");
        if (revealOf(state) === false) parts.push("a selection no longer pans the camera");
        mapRef.current.textContent = parts.join("; ");
      }
    }

    if (inspectorRef.current) {
      if (!inspectorColumn) {
        inspectorRef.current.textContent = inspector
          ? "the workspace is busy, so no inspector column is rendered at all"
          : "the page asked for no inspector column at all";
      } else {
        const parts: string[] = [];
        const eyebrow = text(inspectorColumn.querySelector(`.${CLASSES.detailEyebrow}`));
        const title = text(inspectorColumn.querySelector("h3"));
        const placeholder = text(inspectorColumn.querySelector(`.${CLASSES.empty}`));
        const meta = text(inspectorColumn.querySelector(`.${CLASSES.detailBody} .${CLASSES.meta}`));
        parts.push(eyebrow ? `the eyebrow reads ${quote(eyebrow)}` : "the detail opens without an eyebrow");
        parts.push(title ? `it holds ${quote(title)}` : `it reads ${quote(placeholder)}`);
        if (meta) parts.push(`the meta line says ${quote(meta)}`);
        const sourceList = Array.from(
          inspectorColumn.querySelectorAll<HTMLElement>(`.${CLASSES.detailBody} section`),
        ).find((section) => text(section.querySelector("h4")) === COPY.sources);
        const sources = sourceList ? sourceList.querySelectorAll(`.${CLASSES.sources} li`) : [];
        if (sources.length)
          parts.push(
            `${sources.length} ${sources.length === 1 ? "source" : "sources"} — ${Array.from(
              sources,
            )
              .map((line) => quote(text(line)))
              .join(", ")}`,
          );
        else if (inspectorColumn.textContent?.includes(COPY.noSources))
          parts.push(`the sources section reads ${quote(COPY.noSources)}`);
        const usage = inspectorColumn.querySelector(`.${CLASSES.usage}`);
        if (usage) {
          const pairs = Array.from(usage.querySelectorAll("dt")).map(
            (term) => `${text(term)} ${text(term.nextElementSibling)}`,
          );
          parts.push(
            `the retrieval facts ${pairs.map(quote).join(" · ")} sit under ${quote(
              text(usage.querySelector(`.${CLASSES.note}`)),
            )}`,
          );
        }
        const relatedSection = Array.from(
          inspectorColumn.querySelectorAll<HTMLElement>(`.${CLASSES.detailBody} section`),
        ).find((section) => text(section.querySelector("h4")) === COPY.related);
        const related = relatedSection ? relatedSection.querySelectorAll("li") : [];
        if (related.length)
          parts.push(
            `${related.length} ${related.length === 1 ? "related memory is" : "related memories are"} offered under ${quote(COPY.related)}`,
          );
        const buttons = Array.from(
          inspectorColumn.querySelectorAll<HTMLButtonElement>(`.${CLASSES.actions} button`),
        );
        if (buttons.length)
          parts.push(
            `the page's own row adds ${buttons.map((button) => quote(text(button))).join(", ")}`,
          );
        const width = gridEl?.style.getPropertyValue("--kit-knowledge-inspector-width").trim() ?? "";
        const height = gridEl?.style.getPropertyValue("--kit-knowledge-inspector-height").trim() ?? "";
        parts.push(
          gridClasses.includes(CLASSES.gridStacked)
            ? `the column is stacked under the view, ${width || "the kit's own width"} wide`
            : `the column is docked beside the view, ${width || "the kit's own width"} wide${
                height ? `, level with the view at its measured ${height}` : ""
              }`,
        );
        if (gridClasses.includes(CLASSES.gridInspectorOnly))
          parts.push("the view is hidden, leaving the inspector alone");
        if (inspectorColumn.hasAttribute("inert"))
          parts.push("the column is inert, so nothing inside it can be tabbed to");
        inspectorRef.current.textContent = parts.join("; ");
      }
    }

    if (eventsRef.current) {
      const pressed = root.querySelector<HTMLElement>(
        `.${CLASSES.select}[aria-pressed="true"]`,
      );
      const heading = root.querySelector(`.${CLASSES.region} h2, .${CLASSES.region} strong`);
      eventsRef.current.textContent = [
        told,
        heading ? `the active region is headed ${quote(text(heading))}` : null,
        pressed
          ? `the library marks ${quote(text(pressed.querySelector(`.${CLASSES.memoryTitle}`)))} pressed`
          : null,
        disabled ? "the whole workspace is disabled" : null,
      ]
        .filter(Boolean)
        .join("; ");
    }
  };

  /* The reports describe the paint that just happened, so they are written after
   * it — on every render, and again whenever the workspace changes underneath
   * React: a measurement landing, a canvas being sized. The spans they write
   * into sit outside the watched subtree, so a report never re-triggers a read. */
  const write = useRef(writeReports);
  write.current = writeReports;
  useEffect(() => {
    writeReports();
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => write.current());
    observer.observe(root, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, []);

  const surface: Pick<KnowledgeExplorerProps, "variant" | "tone" | "padding" | "corner"> = {
    variant: variantOf(state) as KnowledgeExplorerProps["variant"],
    tone: toneOf(state) as KnowledgeExplorerProps["tone"],
    padding: paddingOf(state) as KnowledgeExplorerProps["padding"],
    corner: cornerOf(state) as KnowledgeExplorerProps["corner"],
  };

  return (
    <div
      className="flex flex-col gap-3"
      data-stage={STAGE_CLASS}
      data-measured-width={measured}
    >
      <p className="text-xs text-neutral-500 dark:text-neutral-400" {...{ [CAPTION_ATTR]: "" }}>
        {fleet.length === 0
          ? view === "map"
            ? "The map view — nothing to place, and the card says so in its own words."
            : "The library view — nothing has arrived yet, and each region says so in its own words."
          : view === "map"
            ? `The map view — ${fleet.length} ${
                fleet.length === 1 ? "memory" : "memories"
              } ${pointsOf(state) ? "placed where this page set them down" : "placed by topic"}, with the library one button away.`
            : `The library view — ${fleet.length} ${
                fleet.length === 1 ? "memory" : "memories"
              } ${groupedOf(state) ? "under their topics" : "in one run"}, with the map one button away.`}
      </p>
      <div
        className={fullHeight ? "rounded-xl bg-neutral-100 p-2 dark:bg-neutral-900" : undefined}
        style={fullHeight ? { height: 520 } : undefined}
      >
        <div ref={rootRef} {...{ [ROOT_ATTR]: "" }}>
          <KnowledgeExplorer
            memories={fleet}
            points={points}
            relationships={relationships}
            view={view}
            onViewChange={setView}
            selectedId={selected}
            onSelectionChange={(id) => {
              setSelected(id);
              setTold(id ? `Reading ${id}` : "Selection cleared");
            }}
            defaultQuery={queryOf(state)}
            defaultFilters={{
              ...(kindFilter ? { kind: kindFilter } : {}),
              ...(statusFilter ? { status: statusFilter } : {}),
            }}
            loading={loading}
            disabled={disabled}
            {...surface}
            fullHeight={fullHeight}
            format={formatOf(state) as KnowledgeExplorerProps["format"]}
            inspector={inspector}
            inspectorTitle={inspectorTitleOf(state)}
            inspectorWidth={inspectorWidthOf(state)}
            inspectorResizable={state.inspectorResizable === true}
            inspectorMinMainWidth={dock === "auto" ? minMainWidthOf(state) : undefined}
            inspectorStackBelow={
              dock === "always-dock" ? 0 : dock === "always-stack" ? 1200 : undefined
            }
            inspectorTone={inspectorToneOf(state) as KnowledgeExplorerProps["inspectorTone"]}
            inspectorPadding={state.inspectorPadding as KnowledgeExplorerProps["inspectorPadding"] | undefined}
            library={{
              ...(filterBarShownOf(state) ? {} : { showFilterBar: false }),
              ...(searchShownOf(state) ? {} : { showSearch: false }),
              ...(groupedOf(state) ? {} : { groupByTopic: false }),
              ...(maxHeightOf(state) ? { maxHeight: maxHeightOf(state) } : {}),
              ...(limitOf(state) ? { limit: limitOf(state) } : {}),
            }}
            map={{
              ...(legendPositionOf(state)
                ? { legendPosition: legendPositionOf(state) as never }
                : {}),
              ...(legendShownOf(state) ? {} : { showLegend: false }),
              ...(controlsShownOf(state) ? {} : { showControls: false }),
              ...(hoverOf(state) ? {} : { hoverHighlight: false }),
              ...(labelsShownOf(state) ? {} : { showLabels: false }),
              ...(revealOf(state) ? {} : { autoRevealSelected: false }),
              ...(dividerOf(state) ? { showTitleDivider: true } : {}),
              ...(mapHeightOf(state) !== 360 ? { height: mapHeightOf(state) } : {}),
              ...(mapFloorOf(state) > 0 ? { minHeight: mapFloorOf(state) } : {}),
              ...(legendCeilOf(state) > 0 ? { legendMaxHeight: legendCeilOf(state) } : {}),
              ...(gridToneOf(state) ? { gridTone: gridToneOf(state) as never } : {}),
              ...(gridOffOf(state) ? { grid: false } : grid ? { grid } : {}),
            }}
            actions={actions}
          />
        </div>
      </div>
      <span hidden ref={libraryRef} {...{ [REPORT_ATTR]: LIBRARY_REPORT }} />
      <span hidden ref={mapRef} {...{ [REPORT_ATTR]: MAP_REPORT }} />
      <span hidden ref={inspectorRef} {...{ [REPORT_ATTR]: INSPECTOR_REPORT }} />
      <span hidden ref={eventsRef} {...{ [REPORT_ATTR]: EVENTS_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Both views read the same records: the library&rsquo;s own button opens the map and the
        map&rsquo;s button brings the list back, and the memory under the highlight is the memory
        the inspector is reading. That column docks beside the view or stacks beneath it on the
        width the browser reports — type a smaller one above and watch it move.
      </p>
    </div>
  );
};

/* A new dataset or a new seeded choice is a new page, not a live edit: the
 * workspace re-seeds its own view, selection and filters instead of keeping a
 * click that belongs to a page the reader no longer has. The dock is a
 * measurement the browser makes, so a new declared width re-runs it too. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Workspace
    key={[
      props.state.dataset,
      props.state.view,
      props.state.selected,
      props.state.query,
      props.state.filterKind,
      props.state.filterStatus,
      props.state.stageWidth,
    ].join(":")}
    {...props}
  />
);

export function KnowledgeExplorerPlayground() {
  const playground = usePlayground(knowledgeExplorerConfig);
  return (
    <Playground
      playground={playground}
      code={knowledgeExplorerCode}
      preview={Stage}
      filename="WorkspaceDemo.tsx"
      hint={(state) =>
        loadingOf(state)
          ? "Loading is on: each view answers with its loading treatment and the inspector column is not drawn at all."
          : datasetOf(state) === "empty"
            ? "Nothing has arrived yet — read how each region answers an empty workspace in its own words."
            : viewOf(state) === "map"
              ? formatOf(state) === "mobile"
                ? "On the mobile rung the whole card is the map: the topic legend lives in the bottom strip — press it to raise the sheet over the canvas, tap the canvas to put it away."
                : "Tab to the canvas and try an arrow key: the map pans without a pointer."
              : selectedOf(state) === null
                ? "No memory is chosen, so the inspector column stays collapsed and inert — nothing inside it can be reached."
                : memoryOf(state, selectedOf(state))
                  ? `The inspector is reading ${memoryOf(state, selectedOf(state))!.title}; the same choice highlights the map.`
                  : "That memory is not in this dataset, so the inspector stays shut."
      }
    />
  );
}

export default KnowledgeExplorerPlayground;
