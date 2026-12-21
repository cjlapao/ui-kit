import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MemoryCard } from "./MemoryCard";
import { MemoryDetail } from "./MemoryDetail";
import { MemoryLibrary } from "./MemoryLibrary";
import { MemoryToolbar } from "./MemoryToolbar";
import { MemoryFilterBar } from "./MemoryFilterBar";
import { MemoryGrid } from "./MemoryGrid";
import { MemoryLoadMore, MemoryLimitNote, MemoryScrollTail } from "./MemoryPagingTail";
import { KnowledgeMap } from "./KnowledgeMap";
import { KnowledgeExplorer } from "./KnowledgeExplorer";
import { buildKnowledgeScene, filterMemories, safeMemoryHref } from "../../../../common/knowledge/model";
import type { MemoryRecord } from "./types";

const records: MemoryRecord[] = [
  { id: "lock", title: "Share refresh lock", summary: "Avoid concurrent refresh.", kind: "lesson", topic: "Auth", scope: "packages/auth", relatedIds: ["retry", "missing"], usage: { retrievalCount: 3 } },
  { id: "retry", title: "Retry reads only", summary: "Mutations require keys.", kind: "decision", topic: "Transport", status: "needs-review", sources: [{ id: "source", label: "ADR", location: "docs/retry.md" }] },
  { id: "old", title: "Old refresh policy", summary: "Replaced.", kind: "convention", topic: "Auth", status: "superseded" },
];
beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null); });

describe("knowledge model", () => {
  it("combines case-insensitive search terms with filters and source locations", () => {
    expect(filterMemories(records, "REFRESH packages", { kind: ["lesson"], status: ["active"] }).map(record => record.id)).toEqual(["lock"]);
    expect(filterMemories(records, "docs/retry.md").map(record => record.id)).toEqual(["retry"]);
    expect(filterMemories(records, "refresh", { topic: ["Transport"] })).toEqual([]);
    // Facets are OR-within and AND-across; an empty array means "not applied".
    expect(filterMemories(records, "", { kind: ["lesson", "decision"], status: [] }).map(record => record.id)).toEqual(["lock", "retry"]);
    expect(filterMemories(records, "", { kind: ["lesson"], status: ["needs-review"] })).toEqual([]);
  });
  it("preserves stable illustrative coordinates when records are reordered or appended", () => {
    const first = buildKnowledgeScene(records);
    const reordered = buildKnowledgeScene([...records].reverse());
    expect(first.projected).toBe(false);
    expect(first.points.find(point => point.memoryId === "lock")).toEqual(reordered.points.find(point => point.memoryId === "lock"));
    expect(buildKnowledgeScene([...records, { ...records[0], id: "new", topic: "New topic" }]).points[0]).toEqual(first.points[0]);
  });
  it("reports invalid supplied points, duplicate ids, and missing memories", () => {
    const scene = buildKnowledgeScene([...records, records[0]], [{ memoryId: "lock", x: NaN, y: 1 }, { memoryId: "retry", x: 1, y: 2 }, { memoryId: "retry", x: 2, y: 3 }, { memoryId: "missing", x: 0, y: 0 }]);
    expect(scene.points.map(point => point.memoryId)).toEqual(["retry"]);
    expect(scene.diagnostics.map(item => item.code)).toEqual(["duplicate-id", "invalid-coordinate", "duplicate-id", "missing-memory"]);
    expect(buildKnowledgeScene(records, []).points).toEqual([]);
  });
  it("rejects executable, protocol-relative, control-character, and backslash URLs", () => {
    for (const href of ["javascript:alert(1)", "data:text/html,hi", "//example.com", "/\\example.com", "https://example.com\n"]) expect(safeMemoryHref(href)).toBeUndefined();
    for (const href of ["https://example.com/source", "http://localhost:3000", "/source", "#source"]) expect(safeMemoryHref(href)).toBe(href);
  });
});

describe('knowledge inspector sizing', () => {
  it('centers from the library and closes the inspector', () => {
    const onSelectionChange = vi.fn();
    render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" defaultView="library" onSelectionChange={onSelectionChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Center on node" }));
    expect(screen.getByRole("button", { name: /show library/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onSelectionChange).toHaveBeenCalledWith(null);
    expect(screen.queryByText("Inspector")).toBeNull();
  });
  it('resizes the docked inspector and applies configured bounds', () => {
    const onWidth = vi.fn();
    const { container, rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" inspectorWidth={520} inspectorStackBelow={0} inspectorMaxWidth={600} inspectorResizable onInspectorWidthChange={onWidth} />);
    const handle = screen.getByRole('separator', { name: /resize/i });
    fireEvent.keyDown(handle, { key: 'End' });
    expect(onWidth).toHaveBeenCalledWith(600);
    expect(container.querySelector<HTMLElement>('.kit-knowledge-explorer-grid')!.style.getPropertyValue('--kit-knowledge-inspector-width')).toBe('600px');
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" inspectorStackBelow={0} />);
    expect(screen.queryByRole('separator', { name: /resize/i })).toBeNull();
  });
});

describe("memory components", () => {
  it("inks the kind word in the card's own tone", () => {
    const { container, rerender } = render(<MemoryCard memory={records[0]} />);
    const badge = container.querySelector<HTMLElement>("[data-kind]")!;
    // The family's floor is the kit's default blue — the badge wears it.
    expect(badge).toHaveAttribute("data-tone", "blue");
    expect(badge.className).toContain("text-blue-500");
    // An explicit "none" is the way back to the untinted accent floor.
    rerender(<MemoryCard memory={records[0]} tone="none" />);
    expect(badge).not.toHaveAttribute("data-tone");
    expect(badge.className).toBe("");
    rerender(<MemoryCard memory={records[0]} tone="amber" />);
    expect(badge).toHaveAttribute("data-tone", "amber");
    expect(badge.className).toContain("text-amber-500");
    expect(badge.className).toContain("dark:text-amber-400");
  });
  it("keeps actions independent from card selection", () => {
    const select = vi.fn(), pin = vi.fn();
    render(<MemoryCard memory={records[0]} onSelect={select} actions={[
      { id: "pin", label: m => m.pinned ? "Unpin" : "Pin", pressed: m => !!m.pinned, onClick: pin },
    ]} />);
    const pinButton = screen.getByRole("button", { name: "Pin" });
    fireEvent.click(pinButton);
    expect(pin).toHaveBeenCalledWith(records[0]); expect(select).not.toHaveBeenCalled();
    // Panel's actions slot stays out of the card's select hit target; the
    // resolved `pressed` reaches the Button as aria-pressed.
    expect(pinButton).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: /Share refresh lock/ }));
    expect(select).toHaveBeenCalledWith(records[0]);
  });
  it("resolves a consumer action array against the record — type, size and hidden", () => {
    const edit = vi.fn();
    const { container } = render(<MemoryCard memory={records[0]} actions={[
      { id: "edit", label: "Edit", variant: "solid", size: "sm", onClick: edit },
      { id: "archive", label: "Archive", hidden: m => m.id === "lock", onClick: vi.fn() },
    ]} />);
    const editButton = screen.getByRole("button", { name: "Edit" });
    // The chosen Button type and size ride through to the Panel slot.
    expect(editButton).toHaveAttribute("data-variant", "solid");
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    fireEvent.click(editButton);
    expect(edit).toHaveBeenCalledWith(records[0]);
    // The buttons live in Panel's own actions section, not the body.
    expect(container.querySelector('[data-panel-actions]')).toBeTruthy();
  });
  it("omits unprovided actions and preserves plain-text content", () => {
    render(<MemoryDetail memory={{ ...records[0], content: "<script>bad()</script>", sources: [{ id: "bad", label: "Unsafe source", href: "javascript:bad()" }] }} />);
    expect(screen.getByText("<script>bad()</script>")).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.getByText(/access, not usefulness/)).toBeVisible();
  });
  it("renders the detail's inline action row from the array", () => {
    const edit = vi.fn();
    const { container } = render(<MemoryDetail memory={records[0]} actions={[{ id: "edit", label: "Edit", onClick: edit }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(edit).toHaveBeenCalledWith(records[0]);
    // The detail keeps the row inline in its body, as kit Buttons.
    expect(container.querySelector(".kit-knowledge-actions > [data-variant]")).toBeTruthy();
  });
  it("renders missing selection and related navigation", () => {
    const related = vi.fn();
    const { rerender } = render(<MemoryDetail />);
    expect(screen.getByText(/Select a memory/)).toBeVisible();
    rerender(<MemoryDetail memory={records[0]} relatedMemories={[records[1]]} onRelatedSelect={related} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry reads only" }));
    expect(related).toHaveBeenCalledWith("retry");
  });
  it("releases the standalone scroll cap when the host gives the card a height", () => {
    const { container, rerender } = render(<MemoryDetail memory={records[0]} fullHeight />);
    // Companion of KnowledgeMap's fullHeight: the card fills the stretched
    // row and the 26rem frame cap lifts, so the body scrolls inside the card.
    const card = container.querySelector(".kit-memory-detail")!;
    expect(card.classList.contains("kit-memory-detail--full-height")).toBe(true);
    expect(card.classList.contains("h-full")).toBe(true);
    rerender(<MemoryDetail memory={records[0]} />);
    expect(container.querySelector(".kit-memory-detail")!.classList.contains("kit-memory-detail--full-height")).toBe(false);
  });
  it("searches through the filter bar's search section", async () => {
    render(<MemoryLibrary memories={records} />);
    // The search field lives inside the bar, collapsed behind its trigger.
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(screen.getByPlaceholderText("Search memories"), { target: { value: "refresh" } });
    await waitFor(() => expect(screen.queryByRole("button", { name: /Retry reads only/ })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Share refresh lock/ })).toBeVisible();
    // The field's own clear restores everything.
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Retry reads only/ })).toBeVisible());
  });
  it("filters through the Add filter menus — OR within a facet, AND across", async () => {
    render(<MemoryLibrary memories={records} />);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /^Status/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /^Superseded/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("button", { name: /Share refresh lock/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Old refresh policy/ })).toBeVisible();
    // A second value in the same facet widens the set rather than narrowing it.
    fireEvent.click(screen.getByRole("button", { name: "Status: Superseded" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /^Needs review/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: /Retry reads only/ })).toBeVisible();
    // A second facet then intersects the first.
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /^Type/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /^Lesson/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("button", { name: /Retry reads only/ })).not.toBeInTheDocument();
    // Clear all empties the facets in one gesture.
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByRole("button", { name: /Retry reads only/ })).toBeVisible();
  });
  it("hides the search section when the library turns it off", () => {
    render(<MemoryLibrary memories={records} showSearch={false} />);
    expect(screen.queryByRole("button", { name: "Search" })).not.toBeInTheDocument();
    // The filter half of the bar stays usable.
    expect(screen.getByRole("button", { name: "Add filter" })).toBeEnabled();
  });
  it("hides the whole filter section — search and facets together", () => {
    const { container } = render(<MemoryLibrary memories={records} showFilterBar={false} />);
    expect(container.querySelector(".kit-memory-filter-bar")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add filter" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Search$/ })).not.toBeInTheDocument();
    // The view row leads the panel and the results line still reports.
    expect(container.querySelector(".kit-memory-view-row")).toBeTruthy();
    expect(within(container.querySelector<HTMLElement>(".kit-memory-view-row")!).getByRole("radio", { name: "List" })).toBeEnabled();
  });
  it("sits the results count beside the view toggle", () => {
    const { container } = render(<MemoryLibrary memories={records} />);
    const row = container.querySelector<HTMLElement>(".kit-memory-view-row")!;
    // One row: the aria-live count on the left, the icon toggle on the right.
    expect(within(row).getByText("3 / 3")).toHaveAttribute("aria-live", "polite");
    // The switch is the kit IconToggleGroup — radio semantics, icon options
    // named by their labels.
    expect(within(row).getAllByRole("radio").map(button => button.getAttribute("aria-label"))).toEqual(["Cards", "List"]);
  });
  it("does not mutate controlled selection or query", async () => {
    const select = vi.fn(), query = vi.fn();
    render(<MemoryLibrary memories={records} selectedId="lock" onSelectionChange={select} query="" onQueryChange={query} />);
    const retry = screen.getByRole("button", { name: /Retry reads only/ });
    fireEvent.click(retry); expect(select).toHaveBeenCalledWith("retry"); expect(retry).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(screen.getByPlaceholderText("Search memories"), { target: { value: "refresh" } });
    await waitFor(() => expect(query).toHaveBeenCalledWith("refresh"));
    // The host kept the query empty — nothing filtered.
    expect(screen.getByRole("button", { name: /Retry reads only/ })).toBeVisible();
  });
  it("leaves server-filtered records intact in remote mode", () => {
    render(<MemoryLibrary memories={records} remote query="no local matches" filters={{ topic: ["Unknown"] }} />);
    expect(screen.getByRole("button", { name: /Share refresh lock/ })).toBeVisible();
  });
  it("renders loading and empty states without stale cards", () => {
    const { container, rerender } = render(<MemoryLibrary memories={records} loading />);
    expect(screen.queryByRole("button", { name: /Share refresh lock/ })).not.toBeInTheDocument();
    expect(container.querySelectorAll(".kit-memory-skeleton-card")).toHaveLength(6);
    expect(screen.getByRole("status", { name: /loading/i })).toBeInTheDocument();
    rerender(<MemoryLibrary memories={records} loading loaderType="spinner" />);
    expect(container.querySelector(".kit-memory-skeleton")).toBeNull();
    expect(screen.queryByRole("button", { name: /Share refresh lock/ })).toBeNull();
    expect(screen.getAllByText("Loading memories…").length).toBeGreaterThan(0);
    rerender(<MemoryLibrary memories={records} loading loaderType="progress" loaderProgress={45} />);
    // The bar mirrors the body, so both the panel scrim and the bar wear the progress fill.
    for (const bar of screen.getAllByRole("progressbar")) expect(bar).toHaveAttribute("aria-valuenow", "45");
    rerender(<MemoryLibrary memories={[]} />);
    expect(screen.getByText("No memories yet.")).toBeVisible();
  });
  it("loads the filter bar with the body — same state, same loader type", () => {
    const { container, rerender } = render(<MemoryLibrary memories={records} loading />);
    const bar = container.querySelector<HTMLElement>(".kit-memory-filter-bar > [aria-busy]") ?? container.querySelector<HTMLElement>(".kit-memory-filter-bar [aria-busy]")!;
    expect(bar).toHaveAttribute("aria-busy", "true");
    // Skeleton: the bar's own pieces are rewritten in placeholder ink.
    expect(bar.querySelector(".animate-pulse")).not.toBeNull();
    // Spinner: the real controls return under the bar's own pinned Loader.
    rerender(<MemoryLibrary memories={records} loading loaderType="spinner" />);
    expect(bar.querySelector(".animate-pulse")).toBeNull();
    expect(bar.querySelector('[role="status"]')).not.toBeNull();
    expect(bar).toHaveAttribute("aria-busy", "true");
  });
  it("shows map-shaped skeleton, spinner and progress loading states", () => {
    const { container, rerender } = render(<KnowledgeMap memories={records} loading />);
    expect(container.querySelectorAll(".kit-knowledge-map-skeleton span")).toHaveLength(15);
    expect(screen.getByRole("status", { name: /loading/i })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Knowledge map" })).toBeNull();
    rerender(<KnowledgeMap memories={records} loading loaderType="spinner" />);
    expect(container.querySelector(".kit-knowledge-map-skeleton")).toBeNull();
    expect(screen.getByText("Loading memories…")).toBeInTheDocument();
    rerender(<KnowledgeMap memories={records} loading loaderType="progress" loaderProgress={45} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "45");
    rerender(<KnowledgeMap memories={records} />);
    expect(container.querySelector(".kit-knowledge-map-skeleton")).toBeNull();
    expect(screen.getByRole("img", { name: "Knowledge map" })).toBeVisible();
  });
  it("forwards loader settings to either explorer view", () => {
    const { container, rerender } = render(<KnowledgeExplorer memories={records} loading loaderType="progress" loaderProgress={60} view="library" />);
    // Panel and filter bar mirror each other — both fills track the same progress.
    for (const bar of screen.getAllByRole("progressbar")) expect(bar).toHaveAttribute("aria-valuenow", "60");
    rerender(<KnowledgeExplorer memories={records} loading loaderType="skeleton" view="map" />);
    expect(container.querySelectorAll(".kit-knowledge-map-skeleton span")).toHaveLength(15);
  });
  it("appends pages through the button tail when the body is uncapped", () => {
    const loadMore = vi.fn();
    render(<MemoryLibrary memories={records} hasMore onLoadMore={loadMore} />);
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });
  it("honours an explicit button load mode inside a capped body", () => {
    const loadMore = vi.fn();
    render(<MemoryLibrary memories={records} maxHeight={220} hasMore loadMode="button" onLoadMore={loadMore} loadMoreLabel="Older memories" />);
    fireEvent.click(screen.getByRole("button", { name: "Older memories" }));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });
  it("leaves the tail to the sentinel once scroll mode has a scroller to watch", () => {
    const loadMore = vi.fn();
    const { container } = render(<MemoryLibrary memories={records} maxHeight={220} hasMore onLoadMore={loadMore} />);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    expect(container.querySelector(".kit-memory-groups")).toBeTruthy();
  });
  it("fills a host-given height as a standalone card, scrolling inside the results", () => {
    const { container, rerender } = render(<MemoryLibrary memories={records} fullHeight hasMore onLoadMore={vi.fn()} />);
    const card = container.querySelector(".kit-memory-library")!;
    expect(card.classList.contains("kit-memory-library--full-height")).toBe(true);
    expect(card.classList.contains("h-full")).toBe(true);
    // The results box is the scroller now: the paging sentinel rides inside
    // it and the Load-more button stands down, like in a capped body.
    expect(container.querySelector(".kit-memory-results")!.lastElementChild!.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    // Without the flag the card stays content-sized with its button tail.
    rerender(<MemoryLibrary memories={records} hasMore onLoadMore={vi.fn()} />);
    expect(container.querySelector(".kit-memory-library")!.classList.contains("kit-memory-library--full-height")).toBe(false);
    expect(screen.getByRole("button", { name: "Load more" })).toBeInTheDocument();
  });
  it("keeps the tail hidden without hasMore or while the first page loads", () => {
    const { rerender } = render(<MemoryLibrary memories={records} hasMore={false} onLoadMore={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    rerender(<MemoryLibrary memories={records} hasMore onLoadMore={vi.fn()} loading />);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });
  it("caps the presentation at the limit and closes the tail with a note", () => {
    const loadMore = vi.fn();
    render(<MemoryLibrary memories={records} maxHeight={220} hasMore limit={2} onLoadMore={loadMore} />);
    expect(screen.getByRole("button", { name: /Share refresh lock/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry reads only/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Old refresh policy/ })).not.toBeInTheDocument();
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByText("Showing at most 2 memories")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });
  it("keeps paging while the limit still has room", () => {
    const loadMore = vi.fn();
    render(<MemoryLibrary memories={records} hasMore limit={5} onLoadMore={loadMore} />);
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(screen.queryByText("Showing at most 5 memories")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });
  it("switches presentation through the kit view toggle", () => {
    render(<MemoryLibrary memories={records} />);
    fireEvent.click(screen.getByRole("radio", { name: "List" }));
    expect(document.querySelector('.kit-memory-grid[data-view="list"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Cards" }));
    expect(document.querySelector('.kit-memory-grid[data-view="cards"]')).toBeTruthy();
  });
  it("joins the map button to the view toggle when the host can show a map", () => {
    const showMap = vi.fn();
    const view = vi.fn();
    const { rerender } = render(<MemoryLibrary memories={records} view="cards" onViewChange={view} onShowMap={showMap} />);
    const mapButton = screen.getByRole("radio", { name: "Show map" });
    // An action on the track, never a selectable mode: it rests unpressed.
    expect(mapButton).toHaveAttribute("aria-checked", "false");
    fireEvent.click(mapButton);
    expect(showMap).toHaveBeenCalledTimes(1);
    expect(view).not.toHaveBeenCalled();
    expect(document.querySelector('.kit-memory-grid[data-view="cards"]')).toBeTruthy();
    // A library with no map alongside carries no such promise.
    rerender(<MemoryLibrary memories={records} view="cards" onViewChange={view} />);
    expect(screen.queryByRole("radio", { name: "Show map" })).not.toBeInTheDocument();
  });
});

describe("knowledge map and composition", () => {
  it("carries no list chrome — selection lives on the canvas, filtering on the legend", () => {
    const topic = vi.fn();
    const many = Array.from({ length: 30 }, (_, i) => ({ ...records[0], id: `memory-${i}`, title: `Memory ${i}` }));
    const { container } = render(<KnowledgeMap memories={many} onTopicSelect={topic} />);
    expect(container.querySelector("details")).toBeNull();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    // The legend's checkboxes are the only filter: everything starts on, and
    // unchecking the one cluster emits the empty enabled set.
    const auth = screen.getByRole("checkbox", { name: "Auth" });
    expect(auth).toBeChecked();
    fireEvent.click(auth);
    expect(topic).toHaveBeenCalledWith([]);
  });
  it("mirrors the enabled set in the checkboxes, partial and empty", () => {
    const { rerender } = render(<KnowledgeMap memories={records} selectedTopic={["Transport"]} onTopicSelect={() => { /* legend writes here */ }} />);
    expect(screen.getByRole("checkbox", { name: "Transport" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Auth" })).not.toBeChecked();
    // [] is every box empty — an all-off legend, not an unconstrained map.
    rerender(<KnowledgeMap memories={records} selectedTopic={[]} onTopicSelect={() => { /* legend writes here */ }} />);
    expect(screen.getByRole("checkbox", { name: "Transport" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Select all" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Select all" })).not.toHaveAttribute("aria-checked", "mixed");
  });
  it("gates the legend on the callback and filters through its checkboxes", () => {
    const topic = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} />);
    // No callback, no legend — a plain map stays a plain map.
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    // showLegend={false} opts out explicitly, callback or not.
    rerender(<KnowledgeMap memories={records} onTopicSelect={topic} showLegend={false} />);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    rerender(<KnowledgeMap memories={records} selectedTopic={["Auth"]} onTopicSelect={topic} />);
    // The NetworkGraph communities legend verbatim: uppercase fieldset
    // heading, tri-state Select all, one checkbox row per cluster with the
    // count riding right in tabular figures.
    const fieldset = container.querySelector("fieldset")!;
    expect(fieldset.querySelector("legend")!.textContent).toBe("Topic");
    expect(screen.getByRole("checkbox", { name: "Select all" })).toHaveAttribute("aria-checked", "mixed");
    expect(screen.getByRole("checkbox", { name: "Transport" })).not.toBeChecked();
    expect([...fieldset.querySelectorAll("span.tabular-nums")].map(row => row.textContent)).toEqual(["2", "1"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Transport" }));
    expect(topic).toHaveBeenCalledWith(["Auth", "Transport"]);
    // From mixed, Select all lights the whole set.
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(topic).toHaveBeenLastCalledWith(["Auth", "Transport"]);
  });
  it("reports broken relationships and distinguishes topic layout from projections", () => {
    const diagnostics = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={records} relationships={[{ id: "broken", source: "lock", target: "missing", label: "replaces" }]} onDiagnostics={diagnostics} />);
    expect(diagnostics).toHaveBeenCalledWith([{ code: "missing-endpoint", id: "broken" }]);
    expect(screen.getByText(/Illustrative topic layout/)).toBeVisible();
    rerender(<KnowledgeMap memories={records} points={[{ memoryId: "lock", x: 1, y: 2 }]} />);
    expect(screen.getByText(/Projected distances/)).toBeVisible();
  });
  it("keeps the title row bare and draws the divider only on request", () => {
    const { container, rerender } = render(<KnowledgeMap memories={records} />);
    const toolbar = container.querySelector<HTMLElement>(".kit-knowledge-toolbar")!;
    expect(toolbar.classList.contains("kit-knowledge-toolbar--bare")).toBe(true);
    rerender(<KnowledgeMap memories={records} showTitleDivider />);
    expect(container.querySelector<HTMLElement>(".kit-knowledge-toolbar")!.classList.contains("kit-knowledge-toolbar--bare")).toBe(false);
  });
  it("wears the NetworkGraph camera pill — fit, zoom steps, percent readout, reset — and showControls strips it", () => {
    const select = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={records} selectedId="lock" onSelectionChange={select} />);
    expect(screen.getByRole("button", { name: "Fit" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Reset view" })).toBeEnabled();
    expect(screen.getByText("100%")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByText("130%")).toBeVisible();
    // Reset answers the pointer like the graph's: selection cleared, camera refit.
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(select).toHaveBeenCalledWith(null);
    expect(screen.getByText("100%")).toBeVisible();
    rerender(<KnowledgeMap memories={records} selectedId="lock" onSelectionChange={select} showControls={false} />);
    expect(screen.queryByRole("button", { name: "Zoom in" })).not.toBeInTheDocument();
    expect(screen.queryByText("100%")).not.toBeInTheDocument();
  });
  it("caps the pill with the library button when the host can show the library", () => {
    const showLibrary = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={records} onShowLibrary={showLibrary} />);
    const pillButtons = [...screen.getAllByRole("button")].filter(button => button.closest(".absolute.bottom-3"));
    expect(pillButtons[pillButtons.length - 1]).toHaveAccessibleName("Show library");
    fireEvent.click(screen.getByRole("button", { name: "Show library" }));
    expect(showLibrary).toHaveBeenCalledTimes(1);
    // A map standing alone keeps the pill purely about the camera.
    rerender(<KnowledgeMap memories={records} />);
    expect(screen.queryByRole("button", { name: "Show library" })).not.toBeInTheDocument();
  });
  it("anchors the camera pill to the card corner and finishes the scrolling legend above it", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({ ...records[0], id: `corner-${index}`, title: `Corner ${index}`, topic: `Topic ${index}` }));
    const { container, rerender } = render(<KnowledgeMap memories={many} height={200} onTopicSelect={() => { /* the legend only filters */ }} />);
    const layout = container.querySelector<HTMLElement>("[data-legend-position]")!;
    const pill = layout.querySelector<HTMLElement>(".absolute.bottom-3")!;
    // The pill anchors to the layout row, not the canvas box — a legend
    // sharing the row can never shove the controls into the map's midriff.
    expect(pill.parentElement).toBe(layout);
    expect(layout.classList.contains("relative")).toBe(true);
    // The legend scrolls in the kit's ScrollArea, capped to the column's
    // height — it no longer carries an overflow-auto of its own.
    const frame = layout.querySelector<HTMLElement>('[data-slot="scrollarea"]')!;
    expect(layout.querySelector("fieldset")!.className).not.toContain("overflow-auto");
    expect(frame.style.maxHeight).toBe("128px"); // 200 − 16 top inset − 56 pill reserve
    // While the pill stands, the column reserves the corner it owns — the
    // pill is 12px off the edge and roughly 38px tall, so 56 clears it.
    expect(frame.parentElement!.style.paddingBottom).toBe("3.5rem");
    rerender(<KnowledgeMap memories={many} height={200} showControls={false} onTopicSelect={() => { /* the legend only filters */ }} />);
    expect(container.querySelector(".absolute.bottom-3")).not.toBeInTheDocument();
    expect(container.querySelector<HTMLElement>('[data-slot="scrollarea"]')!.parentElement!.style.paddingBottom).toBe("1rem");
  });
  it("previews the point under the pointer without selecting, and hoverHighlight={false} keeps the canvas static", () => {
    // A single record pins the topic-layout point dead-center of the canvas:
    // bounds collapse onto it, so screen (width/2, height/2) is its position.
    const [only] = records;
    const select = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={[only]} onSelectionChange={select} />);
    const host = document.querySelector<HTMLElement>(".kit-knowledge-canvas")!;
    const canvas = host.querySelector<HTMLCanvasElement>("canvas")!;
    fireEvent.pointerMove(canvas, { clientX: 0.5, clientY: 180 });
    expect(host).toHaveAttribute("data-hovered", "lock");
    expect(select).not.toHaveBeenCalled();
    fireEvent.pointerMove(canvas, { clientX: 0.5, clientY: 900 });
    expect(host).not.toHaveAttribute("data-hovered");
    rerender(<KnowledgeMap memories={[only]} onSelectionChange={select} hoverHighlight={false} />);
    fireEvent.pointerMove(canvas, { clientX: 0.5, clientY: 180 });
    expect(host).not.toHaveAttribute("data-hovered");
  });
  it("has no trace region of its own — traces live in the standalone kit component", () => {
    const { container } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    expect(container.querySelector('[aria-label="Trace"]')).toBeNull();
    expect(container.querySelector(".kit-knowledge-region-trace")).toBeNull();
    expect(container.querySelector(".kit-knowledge-linked-traces")).toBeNull();
  });
  it("handles a disappeared selected memory and custom regions", () => {
    const { rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="lock" regions={{ library: false, map: false }} renderRegion={{ detail: context => <button type="button" onClick={() => context.selectMemory("retry")}>{context.selectedMemory?.title ?? "No selection"}</button> }} />);
    const detail = screen.getByRole("region", { name: "Memory details" });
    // The detail override owns only the body — the shell keeps its panel,
    // pinned title and scroll area, and its padded body wraps the custom node.
    expect(detail.querySelector(".kit-memory-detail")).toBeTruthy();
    expect(detail.querySelector(".cj-inspector-dock__eyebrow")!.textContent).toBe("Inspector");
    expect(detail.querySelector('[data-slot="scrollarea-viewport"] .kit-memory-detail-body button')).toBeTruthy();
    // The default body is gone with its summary — only the override renders.
    expect(detail).not.toHaveTextContent("Avoid concurrent refresh.");
    fireEvent.click(screen.getByRole("button", { name: "Share refresh lock" }));
    expect(screen.getByRole("button", { name: "Retry reads only" })).toBeVisible();
    rerender(<KnowledgeExplorer memories={[]} regions={{ library: false, map: false }} />);
    // The selected record vanished with the list — the inspector follows it closed.
    expect(screen.getByRole("region", { name: "Memory details" })).toHaveAttribute("inert");
  });
  it("switches the main column between the map and the library with the inspector common", () => {
    const view = vi.fn();
    const { container } = render(<KnowledgeExplorer memories={records} onViewChange={view} />);
    expect(container.querySelector(".kit-memory-library")).toBeTruthy();
    expect(container.querySelector(".kit-knowledge-map")).not.toBeTruthy();
    // No header switch: the parts hand the main column over in place — the
    // library's Show-map button opens the map, the map's Show library pill
    // comes back; the inspector never competes for it.
    fireEvent.click(screen.getByRole("radio", { name: "Show map" }));
    expect(view).toHaveBeenCalledWith("map");
    expect(container.querySelector(".kit-knowledge-map")).toBeTruthy();
    expect(container.querySelector(".kit-memory-library")).not.toBeTruthy();
    // Nothing selected — the common inspector column is mounted but shut.
    expect(container.querySelector(".kit-knowledge-explorer-grid--inspector-open")).toBeNull();
    expect(screen.getByRole("region", { name: "Memory details" })).toHaveAttribute("inert");
    fireEvent.click(screen.getByRole("button", { name: "Show library" }));
    expect(container.querySelector(".kit-memory-library")).toBeTruthy();
    // Selecting opens it, and it stays common to both views.
    fireEvent.click(screen.getByRole("button", { name: /Retry reads only/ }));
    expect(container.querySelector(".kit-knowledge-explorer-grid--inspector-open")).toBeTruthy();
    const inspector = screen.getByRole("region", { name: "Memory details" });
    expect(inspector).not.toHaveAttribute("inert");
    expect(within(inspector).getByText("Retry reads only")).toBeVisible();
  });
  it("hides the hand-off buttons when only one view is enabled", () => {
    const { rerender } = render(<KnowledgeExplorer memories={records} regions={{ map: false }} />);
    // Library alone: no way into a map that is not there.
    expect(screen.queryByRole("radio", { name: "Show map" })).not.toBeInTheDocument();
    // Map alone: the pill's Show library stands down the same way.
    rerender(<KnowledgeExplorer memories={records} regions={{ library: false }} />);
    expect(screen.queryByRole("button", { name: "Show library" })).not.toBeInTheDocument();
  });
  it("opens the inspector only for a selection and moves it down when it stops fitting", () => {
    const callbacks: ((width: number) => void)[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        // One stub shape feeds both observers: the grid reads `width` for the
        // dock/stack switch, the view section reads `height` for the parity.
        callbacks.push(width => callback([{ contentRect: { width, height: Math.round(width / 2) } }]));
      }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    const root = container.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    const inspector = container.querySelector(".kit-knowledge-inspector")!;
    // At least the main view's floor wide: docked.
    act(() => callbacks.forEach(callback => callback(1200)));
    expect(root).toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(root).not.toHaveClass("kit-knowledge-explorer-grid--stacked");
    expect(inspector).not.toHaveAttribute("inert");
    // Docked parity: the measured view height drives the inspector's column
    // height, the way NetworkGraph pins its inspector to the graph height.
    expect(root.style.getPropertyValue("--kit-knowledge-inspector-height")).toBe("600px");
    // Below the main view's floor the same rule moves the inspector under the view.
    act(() => callbacks.forEach(callback => callback(300)));
    expect(root).toHaveClass("kit-knowledge-explorer-grid--stacked");
    // Back above the floor it docks again — the switch is width alone.
    act(() => callbacks.forEach(callback => callback(400)));
    expect(root).not.toHaveClass("kit-knowledge-explorer-grid--stacked");
    // No selection means no inspector, same as NetworkGraph's.
    const { container: idle } = render(<KnowledgeExplorer memories={records} />);
    expect(idle.querySelector(".kit-knowledge-explorer-grid--inspector-open")).toBeNull();
    expect(idle.querySelector(".kit-knowledge-inspector")).toHaveAttribute("inert");
    vi.unstubAllGlobals();
  });
  it("breaks on the main component's width alone, never on the inspector's", () => {
    const callbacks: ((width: number) => void)[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        callbacks.push(width => callback([{ contentRect: { width, height: Math.round(width / 2) } }]));
      }
      observe() {}
      disconnect() {}
    });
    // The old fit rule would stack a 480px inspector column below 856px;
    // now only the main view's floor counts, so it still docks at 500px.
    const { container } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" inspectorWidth={480} />);
    const root = container.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    act(() => callbacks.forEach(callback => callback(500)));
    expect(root).toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(root).not.toHaveClass("kit-knowledge-explorer-grid--stacked");
    // The floor still switches on its own: below it, the inspector moves down.
    act(() => callbacks.forEach(callback => callback(359)));
    expect(root).toHaveClass("kit-knowledge-explorer-grid--stacked");
    // inspectorStackBelow replaces the comparison outright: 1200 is far above
    // the 360 floor, yet the pinned threshold stacks it anyway.
    const { container: pinned } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" inspectorStackBelow={1400} />);
    const pinnedRoot = pinned.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    act(() => callbacks.forEach(callback => callback(1200)));
    expect(pinnedRoot).toHaveClass("kit-knowledge-explorer-grid--stacked");
    vi.unstubAllGlobals();
  });
  it("gives the inspector the full width on the mobile rung, docked or not", () => {
    const callbacks: ((width: number) => void)[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        callbacks.push(width => callback([{ contentRect: { width, height: Math.round(width / 2) } }]));
      }
      observe() {}
      disconnect() {}
    });
    // Plenty of room to dock by the measured rule — but the mobile rung has
    // no side column at all: the inspector takes the whole width, and the
    // docked-column inline anchor (which only makes sense beside a view)
    // stays off.
    const { container } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" format="mobile" />);
    const root = container.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    act(() => callbacks.forEach(callback => callback(1200)));
    expect(root).toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(root).toHaveClass("kit-knowledge-explorer-grid--stacked");
    expect(container.querySelector<HTMLElement>(".kit-knowledge-inspector")!.style.position).toBe("");
    // Same width, default rung: it docks — the rung forces stacking alone.
    const { container: wide } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    const wideRoot = wide.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    expect(wideRoot).not.toHaveClass("kit-knowledge-explorer-grid--stacked");
    expect(wide.querySelector<HTMLElement>(".kit-knowledge-inspector")!.style.position).toBe("relative");
    vi.unstubAllGlobals();
  });
  it("fills a defined-height parent, growing the library card and its results", () => {
    const { container } = render(<KnowledgeExplorer memories={records} fullHeight />);
    expect(container.querySelector(".kit-knowledge-explorer")).toHaveClass("kit-knowledge-explorer--full-height");
    const results = container.querySelector<HTMLElement>(".kit-memory-library .kit-memory-results")!;
    // The panel body flexes so the card stretches with the parent and the
    // results area becomes the internal scroller (the full-height CSS rules).
    expect(results.parentElement).toHaveClass("flex-1");
    expect(results.parentElement).toHaveClass("min-h-0");
    // Negative control: without fullHeight the card stays content-sized.
    const { container: idle } = render(<KnowledgeExplorer memories={records} />);
    expect(idle.querySelector(".kit-knowledge-explorer--full-height")).toBeNull();
    expect(idle.querySelector(".kit-memory-library .kit-memory-results")!.parentElement).not.toHaveClass("flex-1");
  });
  it("hides the inspector while the workspace loads", () => {
    const { container, rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    const root = () => container.querySelector<HTMLElement>(".kit-knowledge-explorer-grid")!;
    expect(root()).toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(container.querySelector(".kit-knowledge-inspector")).not.toHaveAttribute("inert");
    // Loading hides the inspector outright: the column unmounts, so even
    // with a selection held and the record in hand, the busy view is the
    // only story — no collapsed remnant, no detail text in the DOM.
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" loading />);
    expect(root()).not.toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(container.querySelector(".kit-knowledge-inspector")).toBeNull();
    expect(container.textContent).not.toContain("Retry reads only");
    expect(container.textContent).not.toContain("Inspector");
    // The emptied-records flavour is hidden just the same.
    rerender(<KnowledgeExplorer memories={[]} defaultSelectedId="retry" loading loaderType="spinner" />);
    expect(root()).not.toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(container.querySelector(".kit-knowledge-inspector")).toBeNull();
    // Once loading lifts, the selection reopens the inspector as before.
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    expect(root()).toHaveClass("kit-knowledge-explorer-grid--inspector-open");
    expect(container.querySelector(".kit-knowledge-inspector")).not.toHaveAttribute("inert");
    expect(container.querySelector(".kit-knowledge-inspector")).toHaveTextContent("Retry reads only");
  });
  it("re-mirrors the inspector panel chrome live while it stays auto", () => {
    const { container, rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" variant="glass" corner="rounded-lg" tone="cyan" />);
    const detail = container.querySelector(".kit-memory-detail")!;
    // Glass rim and radius flow into the inspector while it follows the view.
    // Corner tokens map up the Tailwind scale (Theme.surfaceCornerClasses).
    expect(detail.className).toContain("backdrop-blur-xl");
    expect(detail.className).toContain("rounded-3xl"); // the "rounded-lg" token
    expect(detail).toHaveAttribute("data-tone", "cyan");
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" variant="elevated" corner="rounded-xl" />);
    expect(detail.className).toContain("shadow-xl");
    expect(detail.className).toContain("rounded-4xl"); // the "rounded-xl" token
    // Pinning the inspector decouples it from the view panel again.
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" variant="glass" corner="rounded-lg" tone="cyan" inspectorVariant="tonal" inspectorTone="red" inspectorCorner="rounded-xl" />);
    expect(detail.className).toContain("shadow-sm");
    expect(detail.className).not.toContain("backdrop-blur");
    expect(detail.className).toContain("rounded-4xl");
    expect(detail).toHaveAttribute("data-tone", "red");
  });
  it("uses Panel padding independently of the main view and permits overrides", () => {
    const { container, rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" padding="none" />);
    const detail = container.querySelector(".kit-memory-detail")!;
    // The dock panel itself is never padded — the exposed inspectorPadding
    // scale paints the pinned header/footer and the body's vertical inset.
    expect(detail).toHaveClass("p-0");
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset: 16px");
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset-sm: 20px");
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" padding="none" inspectorPadding="lg" />);
    expect(detail).toHaveClass("p-0");
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset: 32px");
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset-sm: 40px");
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" padding="lg" inspectorPadding="none" />);
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset: 0px");
    expect(detail.getAttribute("style")).toContain("--cj-inspector-dock-inset-sm: 0px");
  });
  it("lets a user template replace the default body inside the scroll area", () => {
    const { container } = render(<MemoryDetail memory={records[1]!} renderBody={(memory) => <p>custom body for {memory.id}</p>} />);
    const scroll = container.querySelector('[data-slot="scrollarea-viewport"]');
    expect(scroll).toBeTruthy();
    expect(scroll!.textContent).toContain("custom body for retry");
    // The default template is gone; the title stays the shell's pinned job.
    expect(screen.queryByText("Mutations require keys.")).toBeNull();
    expect(screen.queryByText("Sources")).toBeNull();
  });
  it("pins the memory action row in the dock footer, or a custom renderer in its place", () => {
    const actions = [{ id: "pin", label: (memory: { id: string }) => `Pin ${memory.id}`, onClick: vi.fn() }];
    const { container } = render(<MemoryDetail memory={records[1]!} actions={actions} />);
    const footer = container.querySelector("[data-inspector-footer]");
    expect(footer).toBeTruthy();
    expect(footer!.textContent).toContain("Pin retry");
    // Pinned, not scrolling: the footer sits beside the viewport, never inside it.
    expect(container.querySelector('[data-slot="scrollarea-viewport"]')!.querySelector("[data-inspector-footer]")).toBeNull();
    // The consumer's renderer replaces the standard row outright.
    const custom = render(<MemoryDetail memory={records[1]!} actions={actions} renderInspectorActions={(memory) => <button type="button">Export {memory.title}</button>} />);
    expect(custom.container.querySelector("[data-inspector-footer]")!.textContent).toContain("Export");
    expect(within(custom.container as HTMLElement).queryByRole("button", { name: "Pin retry" })).toBeNull();
    // No actions at all, no footer chrome.
    const bare = render(<MemoryDetail memory={records[1]!} />);
    expect(bare.container.querySelector("[data-inspector-footer]")).toBeNull();
  });

  it("paints source links with the detail card's tone ink", () => {
    const linked: MemoryRecord = { ...records[1]!, sources: [{ id: "source", label: "ADR", href: "https://example.com/adr", location: "docs/retry.md" }] };
    const { rerender } = render(<MemoryDetail tone="blue" memory={linked} />);
    const link = screen.getByRole("link", { name: "ADR" });
    // Tinted: the card's own true colour, not the static teal accent.
    expect(link).toHaveAttribute("data-tone", "blue");
    expect(link.className).toContain("text-blue-500");
    // The data-tone escape hatch opts the link out of the accent rule.
    // Explicit "none": no ink of its own — the stylesheet's accent floor applies.
    rerender(<MemoryDetail memory={linked} tone="none" />);
    expect(screen.getByRole("link", { name: "ADR" })).not.toHaveAttribute("data-tone");
  });

  it("titles the inspector with an eyebrow, NetworkGraph-style", () => {
    const { rerender } = render(<KnowledgeExplorer memories={records} defaultSelectedId="retry" />);
    const detail = screen.getByRole("region", { name: "Memory details" });
    const eyebrow = detail.querySelector(".cj-inspector-dock__eyebrow");
    // Default copy, same word NetworkGraph's inspector wears.
    expect(eyebrow).toBeTruthy();
    expect(eyebrow!.textContent).toBe("Inspector");
    // Pinned title: the whole body scrolls inside the kit ScrollArea and the
    // eyebrow stays outside the viewport, in the panel's header slot.
    const scroll = detail.querySelector('[data-slot="scrollarea-viewport"]');
    expect(scroll).toBeTruthy();
    expect(scroll!.querySelector(".kit-memory-detail-body")).toBeTruthy();
    expect(scroll!.querySelector(".cj-inspector-dock__eyebrow")).toBeNull();
    // All detail sections scroll together below the title.
    expect(detail.querySelectorAll('[data-slot="scrollarea"]')).toHaveLength(1);
    rerender(<KnowledgeExplorer memories={records} defaultSelectedId="retry" inspectorTitle="Session log" />);
    expect(detail.querySelector(".cj-inspector-dock__eyebrow")!.textContent).toBe("Session log");
  });
  it("blocks disabled card actions and selection", () => {
    const select = vi.fn(), pin = vi.fn();
    render(<MemoryCard memory={records[0]} disabled onSelect={select} actions={[
      { id: "pin", label: "Pin", onClick: pin },
    ]} />);
    fireEvent.click(screen.getByRole("button", { name: /Share refresh lock/ }));
    const pinButton = screen.getByRole("button", { name: "Pin" });
    expect(pinButton).toBeDisabled();
    fireEvent.click(pinButton);
    expect(select).not.toHaveBeenCalled(); expect(pin).not.toHaveBeenCalled();
  });
  it("captures modified-wheel zoom without blocking ordinary page scrolling", () => {
    const { container } = render(<KnowledgeMap memories={records} />);
    const canvas = container.querySelector("canvas")!;
    const ordinary = createEvent.wheel(canvas, { deltaY: 100, cancelable: true });
    fireEvent(canvas, ordinary); expect(ordinary.defaultPrevented).toBe(false);
    const zoom = createEvent.wheel(canvas, { deltaY: -100, ctrlKey: true, cancelable: true });
    fireEvent(canvas, zoom); expect(zoom.defaultPrevented).toBe(true);
  });
  it("disconnects the map resize observer when unmounted", () => {
    const disconnect = vi.fn();
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect = disconnect; });
    const { unmount } = render(<KnowledgeMap memories={records} />); unmount();
    expect(disconnect).toHaveBeenCalled(); vi.unstubAllGlobals();
  });
});

describe("knowledge map grid background", () => {
  const lattice = (container: HTMLElement) => container.querySelector<HTMLElement>(".kit-knowledge-map-grid > div");
  it("paints a blue dot lattice behind the canvas by default", () => {
    const { container } = render(<KnowledgeMap memories={records} />);
    const grid = lattice(container);
    expect(grid).not.toBeNull();
    // NetworkGraph's defaults: dots on a 32px lattice, edge-faded, tone ink
    // through the CSS variable the canvas box carries.
    expect(grid?.style.backgroundImage).toContain("radial-gradient(circle at center");
    expect(grid?.style.backgroundImage).toContain("--color-blue-500");
    expect(grid?.style.backgroundImage).toContain("1.5px");
    expect(grid?.style.backgroundSize).toBe("32px 32px");
    expect(grid?.style.opacity).toBe("0.35");
    expect(grid?.style.maskImage).toContain("radial-gradient");
  });
  it("hides with grid=false and follows gridTone", () => {
    const { container, rerender } = render(<KnowledgeMap memories={records} grid={false} />);
    expect(container.querySelector(".kit-knowledge-map-grid")).toBeNull();
    rerender(<KnowledgeMap memories={records} gridTone="emerald" />);
    // The tone lands on the canvas box as the CSS variable the dots consume.
    const box = container.querySelector<HTMLElement>(".kit-knowledge-map-grid")!.closest<HTMLElement>("[style*='--kit-knowledge-map-grid-color']");
    expect(box?.style.getPropertyValue("--kit-knowledge-map-grid-color")).toBe("var(--color-emerald-500)");
  });
  it("accepts GridBackground overrides", () => {
    const { container } = render(<KnowledgeMap memories={records} grid={{ pattern: "grid", size: 48, opacity: 0.1 }} />);
    const grid = lattice(container)!;
    expect(grid.style.backgroundImage).toContain("linear-gradient");
    expect(grid.style.backgroundSize).toBe("48px 48px");
    expect(grid.style.opacity).toBe("0.1");
  });
  it("follows the card tone with gridTone=auto and honors an explicit pin", () => {
    const { container, rerender } = render(<KnowledgeMap memories={records} tone="teal" />);
    const box = () => container.querySelector<HTMLElement>(".kit-knowledge-map-grid")!.closest<HTMLElement>("[style*='--kit-knowledge-map-grid-color']");
    expect(box()?.style.getPropertyValue("--kit-knowledge-map-grid-color")).toBe("var(--color-teal-500)");
    // An explicit gridTone pins the color over the card's chain accent.
    rerender(<KnowledgeMap memories={records} tone="teal" gridTone="amber" />);
    expect(box()?.style.getPropertyValue("--kit-knowledge-map-grid-color")).toBe("var(--color-amber-500)");
  });
  it("animates the dots with grid.shimmer", () => {
    const { container } = render(<KnowledgeMap memories={records} grid={{ shimmer: true }} />);
    expect(container.querySelector(".kit-knowledge-map-grid .cj-grid-background-shimmer")).not.toBeNull();
  });
});

describe("knowledge map auto reveal and inspector fit", () => {
  // Deterministic scatter with room to fall out of view: a wheel zoom anchored
  // top-left pushes the bottom point past the edge, so selecting it must pan.
  const points = [
    { memoryId: "lock", x: -300, y: 0 },
    { memoryId: "retry", x: 300, y: 0 },
    { memoryId: "old", x: 0, y: 300 },
  ];
  let frames: Map<number, FrameRequestCallback>, frameId = 0;
  beforeEach(() => {
    frames = new Map(); frameId = 0;
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => { frames.set(++frameId, fn); return frameId; });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => { frames.delete(id); });
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const mockBox = (width = 640, height = 360) =>
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect);
  const flushFrames = () => { let guard = 0; while (frames.size && guard++ < 60) { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(0)); } };
  const runTween = (total = 800, step = 60) => { for (let elapsed = 0; elapsed < total; elapsed += step) act(() => { vi.advanceTimersByTime(step); flushFrames(); }); };
  const zoomAway = (canvas: HTMLElement, change: ReturnType<typeof vi.fn>) => {
    for (let i = 0; i < 4; i++) fireEvent.wheel(canvas, { clientX: 60, clientY: 60, deltaY: -100, ctrlKey: true });
    act(flushFrames);
    const before = change.mock.lastCall![0]; change.mockClear(); return before;
  };
  it("centers the selected memory when the inspector action is clicked", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    render(<KnowledgeExplorer memories={records} points={points} defaultSelectedId="old" defaultView="map" map={{ autoRevealSelected: false, onViewportChange: change }} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Center on node" }));
    runTween();
    expect(change.mock.lastCall![0]).toEqual(expect.objectContaining({ x: 0, y: -150 * (26 / 30), zoom: 1 }));
  });
  it("eases the selected point into view by the shortest pan, keeping the zoom", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10)); // let the box measure commit
    change.mockClear(); // the initial camera notification
    const canvas = container.querySelector("canvas")!;
    const before = zoomAway(canvas, change);
    expect(before.zoom).toBeGreaterThan(1.5);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" autoCenterSelected={false} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300)); // the dock settles at 240ms, the reveal fires past it
    runTween();
    expect(change).toHaveBeenCalled();
    const after = change.mock.lastCall![0];
    expect(after.zoom).toBe(before.zoom); // a reveal pans; it never rezooms
    expect(after.y).not.toBe(before.y);
  });
  it("eases an off-screen selection to the center of the box by default", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    const before = zoomAway(container.querySelector("canvas")!, change);
    expect(before.zoom).toBeGreaterThan(1.5);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="retry" onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300));
    runTween();
    expect(change).toHaveBeenCalled();
    // The "retry" point (world 300, 0) rests at the middle of the 640×360
    // box; the locked geometry puts the fit zoom at 26/30. Centering is a
    // pan — it keeps the zoom, exactly like the graph's autoCenterSelected.
    const after = change.mock.lastCall![0];
    expect(after.zoom).toBe(before.zoom);
    expect(after.x).toBeCloseTo(-300 * (26 / 30) * after.zoom, 6);
    expect(after.y).toBeCloseTo(150 * (26 / 30) * after.zoom, 6);
  });
  it("centers even a point already inside the box", () => {
    // The graph's default is not just an off-screen rescue: autoCenterSelected
    // glides a visible selection to the middle too.
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300));
    runTween();
    expect(change).toHaveBeenCalled();
    // "old" sits at (0, 300): already x-centered (bounds.x is 0), its y
    // eases from 310 up to the box middle.
    expect(change.mock.lastCall![0]).toEqual(expect.objectContaining({ x: 0, y: -150 * (26 / 30), zoom: 1 }));
  });
  it("never moves the camera for a selection already inside the box", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    render(<KnowledgeMap memories={records} points={points} defaultSelectedId="lock" autoCenterSelected={false} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear(); // the initial camera notification
    act(() => vi.advanceTimersByTime(600));
    runTween();
    expect(change).not.toHaveBeenCalled(); // the fitted point was already visible
  });
  it("stays put with autoRevealSelected={false}", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    const before = zoomAway(container.querySelector("canvas")!, change);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" autoRevealSelected={false} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300));
    runTween();
    expect(change).not.toHaveBeenCalled();
    expect(before.zoom).toBeGreaterThan(1.5);
  });
  it("animates a fit into the shrunken box with autoFitOnInspector", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    const before = zoomAway(container.querySelector("canvas")!, change);
    expect(before.zoom).toBeGreaterThan(1.5);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" autoFitOnInspector autoCenterSelected={false} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300));
    runTween();
    expect(change).toHaveBeenCalled();
    // The fit returns the scene to its fitted camera — and the reveal after it
    // is a no-op, since the fitted pose shows every point.
    expect(change.mock.lastCall![0]).toEqual(expect.objectContaining({ x: 0, y: 0, zoom: 1 }));
  });
  it("keeps the fit pending when the dock resizes the canvas mid-timer", () => {
    // The browser-only regression: the inspector dock shrinks the canvas
    // (ResizeObserver → new size → new reveal closure), which must NOT
    // re-run the selection effect — re-running would clear the pending
    // 260ms timer, and the re-run no longer counts as an opening, so the
    // fit would silently never happen.
    vi.useFakeTimers(); mockBox();
    const observers: ((entries: ResizeObserverEntry[]) => void)[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: (entries: ResizeObserverEntry[]) => void) { observers.push(callback); }
      observe() {} unobserve() {} disconnect() {}
    });
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    const before = zoomAway(container.querySelector("canvas")!, change);
    expect(before.zoom).toBeGreaterThan(1.5);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" autoFitOnInspector autoCenterSelected={false} onViewportChange={change} />);
    // The dock opens: the canvas box collapses while the 260ms timer is pending.
    mockBox(320, 360);
    act(() => observers.forEach(callback => callback([{}] as ResizeObserverEntry[])));
    act(() => vi.advanceTimersByTime(300));
    runTween();
    expect(change).toHaveBeenCalled();
    expect(change.mock.lastCall![0]).toEqual(expect.objectContaining({ x: 0, y: 0, zoom: 1 })); // fit survived the resize
  });
  it("holds the zoomed scene in place when the canvas shrinks, like the graph", () => {
    // NetworkGraph keeps its viewport across container resizes; the map must
    // do the same while zoomed in so the docked inspector opening can push a
    // selected point out of view — instead of the old behaviour, where the
    // scene re-fitted itself into the smaller box and the reveal choreography
    // had nothing to act on.
    vi.useFakeTimers(); mockBox();
    const observers: ((entries: ResizeObserverEntry[]) => void)[] = [];
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: (entries: ResizeObserverEntry[]) => void) { observers.push(callback); }
      observe() {} unobserve() {} disconnect() {}
    });
    const change = vi.fn();
    const { container } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    const before = zoomAway(container.querySelector("canvas")!, change);
    // The locked point geometry above spans x −300..300, y 0..300.
    const bounds = { x: 0, y: 150, width: 600, height: 300 };
    const fit = (w: number, h: number) => Math.max(.000001, Math.min((w - 100) / bounds.width, (h - 100) / bounds.height, 3));
    const screen = (cam: { x: number; y: number; zoom: number }, w: number, h: number, point: { x: number; y: number }) =>
      ({ x: (point.x - bounds.x) * fit(w, h) * cam.zoom + w / 2 + cam.x, y: (point.y - bounds.y) * fit(w, h) * cam.zoom + h / 2 + cam.y });
    const retry = { x: 300, y: 0 };
    const seenBefore = screen(before, 640, 360, retry);
    mockBox(320, 360); // the dock opens
    act(() => observers.forEach(callback => callback([{}] as ResizeObserverEntry[])));
    const after = change.mock.lastCall![0];
    const seenAfter = screen(after, 320, 360, retry);
    expect(seenAfter.x).toBeCloseTo(seenBefore.x, 6); // the scene held its screen position
    expect(seenAfter.y).toBeCloseTo(seenBefore.y, 6);
    expect(after.zoom).toBeGreaterThan(before.zoom); // the fit-relative multiplier grew to compensate
  });
  it("jumps instantly under reduced motion", () => {
    vi.useFakeTimers(); mockBox();
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({ matches: query.includes("reduced-motion"), media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as MediaQueryList);
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    zoomAway(container.querySelector("canvas")!, change);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(1)); // no 260ms wait, no tween — one instant commit
    expect(change).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
  });
  it("lets a user gesture cancel an in-flight reveal", () => {
    vi.useFakeTimers(); mockBox();
    const change = vi.fn();
    const { container, rerender } = render(<KnowledgeMap memories={records} points={points} onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10));
    change.mockClear();
    zoomAway(container.querySelector("canvas")!, change);
    rerender(<KnowledgeMap memories={records} points={points} selectedId="old" onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300));
    act(() => { vi.advanceTimersByTime(120); flushFrames(); }); // midway through the ease
    const midway = change.mock.lastCall![0];
    change.mockClear();
    fireEvent.keyDown(container.querySelector("canvas")!, { key: "Home" }); // Home refits and kills the pan
    runTween();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.lastCall![0]).toEqual(expect.objectContaining({ x: 0, y: 0, zoom: 1 }));
    expect(midway.zoom).not.toBe(1);
  });
  it("lets fullHeight take the canvas box from the stretched host", () => {
    vi.useFakeTimers(); mockBox(900, 480);
    const { container } = render(<KnowledgeMap memories={records} points={points} fullHeight />);
    const host = container.querySelector<HTMLElement>(".kit-knowledge-canvas")!;
    expect(host).toHaveClass("kit-knowledge-canvas--fill");
    expect(host.style.height).toBe(""); // the height prop no longer pins the box
    // Negative control: the default mode keeps the fixed box and no fill class.
    const { container: fixed } = render(<KnowledgeMap memories={records} points={points} />);
    const fixedHost = fixed.querySelector<HTMLElement>(".kit-knowledge-canvas")!;
    expect(fixedHost).not.toHaveClass("kit-knowledge-canvas--fill");
    expect(fixedHost.style.height).toBe("360px");
  });
  it("fits and centers against the measured host height under fullHeight", () => {
    vi.useFakeTimers(); mockBox(900, 480); // 480, not the 360 height prop, is the binding side here
    const change = vi.fn();
    const { rerender } = render(<KnowledgeMap memories={records} points={points} fullHeight onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(10)); // let the box measure commit
    change.mockClear();
    rerender(<KnowledgeMap memories={records} points={points} fullHeight selectedId="old" onViewportChange={change} />);
    act(() => vi.advanceTimersByTime(300)); // the dock settles, the reveal fires
    runTween();
    // fitZoom = min((900-100)/600, (480-100)/300, 3) = 380/300 — the height
    // prop would have fitted to 260/300 instead; the centering proves which.
    const after = change.mock.lastCall![0];
    expect(after.zoom).toBe(1);
    expect(after.x).toBeCloseTo(0, 6);
    expect(after.y).toBeCloseTo(-150 * (380 / 300), 1);
  });
});

describe("knowledge parts", () => {
  it("renders the toolbar standalone with its own click events", () => {
    const view = vi.fn();
    render(<MemoryToolbar view="cards" onViewChange={view} />);
    // Icon-only segments keep their accessible names.
    expect(screen.getByRole("radio", { name: "Cards" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "List" }));
    expect(view).toHaveBeenCalledWith("list");
  });
  it("renders the filters standalone through the kit filter bar", async () => {
    const filters = vi.fn(), query = vi.fn();
    render(<MemoryFilterBar filters={{ topic: ["Auth"] }} onFiltersChange={filters} memories={records} query="" onQueryChange={query} />);
    // Topics are derived from the records; the menu opens with the applied
    // ones pre-checked, so picking a second one widens the facet.
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /^Topic/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /^Transport/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(filters).toHaveBeenCalledWith({ kind: undefined, status: undefined, topic: ["Auth", "Transport"] });
    // The search section belongs to the bar; its field edits the host query.
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(screen.getByPlaceholderText("Search memories"), { target: { value: "refresh" } });
    await waitFor(() => expect(query).toHaveBeenCalledWith("refresh"));
    // And it can be switched off entirely.
    const { unmount } = render(<MemoryFilterBar filters={{}} onFiltersChange={filters} memories={records} showSearch={false} />);
    expect(screen.queryByRole("button", { name: "Search" })).not.toBeInTheDocument();
    unmount();
  });
  it("renders the grid standalone under topic groups with selection and action events", () => {
    const select = vi.fn(), pin = vi.fn();
    const { container } = render(<MemoryGrid records={records} view="cards" selectedId="lock" onSelect={select} actions={[
      { id: "pin", label: "Pin", onClick: pin },
    ]} />);
    expect(container.querySelectorAll(".kit-memory-card")).toHaveLength(3);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2); // Auth, Transport
    const cards = [...container.querySelectorAll<HTMLElement>(".kit-memory-card")];
    const retryCard = cards.find(card => card.textContent?.includes("Retry reads only"))!;
    const lockCard = cards.find(card => card.textContent?.includes("Share refresh lock"))!;
    fireEvent.click(within(retryCard).getByRole("button", { name: /Retry reads only/ }));
    expect(select).toHaveBeenCalledWith(records[1]);
    fireEvent.click(within(lockCard).getByRole("button", { name: "Pin" }));
    expect(pin).toHaveBeenCalledWith(records[0]);
    // Selection rides Panel's `active` prop — the rim it publishes for CSS.
    expect(container.querySelector('.kit-memory-card[data-active="true"]')).toBeTruthy();
  });
  it("wires the paging tail parts", () => {
    const load = vi.fn();
    render(<><MemoryLoadMore onLoadMore={load} /><MemoryLimitNote limit={7} /><MemoryScrollTail sentinelRef={{ current: null }} error={new Error("offline")} onRetry={load} /></>);
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Showing at most 7 memories")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading more" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe("knowledge map minHeight", () => {
  const hostOf = (container: HTMLElement) =>
    container.querySelector<HTMLElement>(".kit-knowledge-canvas")!;
  it("leaves the height prop sole ruler when unset", () => {
    const { container } = render(<KnowledgeMap memories={records} />);
    expect(hostOf(container).style.height).toBe("360px");
    expect(hostOf(container).style.minHeight).toBe("");
  });
  it("raises a smaller height with a numeric minHeight", () => {
    const { container } = render(<KnowledgeMap memories={records} height={200} minHeight={400} />);
    expect(hostOf(container).style.height).toBe("400px");
    expect(hostOf(container).style.minHeight).toBe("");
  });
  it("keeps its own 120px floor above a smaller minHeight", () => {
    const { container } = render(<KnowledgeMap memories={records} height={100} minHeight={50} />);
    expect(hostOf(container).style.height).toBe("120px");
  });
  it("floors the fixed host verbatim with a string minHeight", () => {
    const { container } = render(<KnowledgeMap memories={records} minHeight="40vh" />);
    expect(hostOf(container).style.height).toBe("360px");
    expect(hostOf(container).style.minHeight).toBe("40vh");
  });
  it("floors the fullHeight host with a numeric minHeight", () => {
    const { container } = render(<KnowledgeMap memories={records} fullHeight minHeight={500} />);
    expect(hostOf(container).style.height).toBe("");
    expect(hostOf(container).style.minHeight).toBe("500px");
  });
  it("floors the fullHeight host with a string minHeight", () => {
    const { container } = render(<KnowledgeMap memories={records} fullHeight minHeight="40vh" />);
    expect(hostOf(container).style.minHeight).toBe("40vh");
  });
  it("treats invalid minHeight values as unset", () => {
    for (const invalid of [Number.NaN, -5, 0, "", "   "]) {
      const { container } = render(<KnowledgeMap memories={records} minHeight={invalid} />);
      expect(hostOf(container).style.height).toBe("360px");
      expect(hostOf(container).style.minHeight).toBe("");
    }
  });
  it("forwards map.minHeight through the explorer", () => {
    const { container } = render(
      <KnowledgeExplorer memories={records} defaultView="map" map={{ minHeight: 500 }} />,
    );
    expect(container.querySelector<HTMLElement>(".kit-knowledge-canvas")?.style.height).toBe("500px");
  });
});

// The format ladder, rung by rung. The desktop/tablet twin pins are the
// house idiom — the untouched composition must stay byte-identical, and the
// mobile rung owns the legend strip + sheet.
describe("knowledge map format ladder", () => {
  const noop = () => { /* the legend only filters */ };
  // The house twin idiom: every class list in the tree, in order — ids are
  // per-root, classes are the contract.
  const classList = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[class]")].map(el => el.getAttribute("class"));
  it("draws desktop and tablet byte-identical to an unpinned twin", () => {
    const pinned = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="desktop" />);
    const tablet = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="tablet" />);
    const twin = render(<KnowledgeMap memories={records} onTopicSelect={noop} />);
    expect(classList(pinned.container)).toEqual(classList(twin.container));
    // Tablet is the same composition, not the sheet — the dock rules rule.
    expect(classList(tablet.container)).toEqual(classList(twin.container));
    expect(tablet.container.querySelector(".kit-knowledge-map-strip")).toBeNull();
    // Desktop and tablet never carry the mobile attributes either — and they
    // draw the identical layout (jsdom boxes are 0-wide, so "auto" drops the
    // legend below on both; the point is they agree).
    expect(tablet.container.querySelector("[data-legend-position]")!.getAttribute("data-legend-position"))
      .toBe(twin.container.querySelector("[data-legend-position]")!.getAttribute("data-legend-position"));
    expect(twin.container.querySelector("[data-sheet-open]")).toBeNull();
    // The camera pill keeps its corner untouched — no inline offset.
    expect(twin.container.querySelector<HTMLElement>(".absolute.bottom-3")!.getAttribute("style")).toBeNull();
    pinned.unmount(); tablet.unmount(); twin.unmount();
  });
  it("floors the fullHeight bottom legend instead of crushing the canvas", () => {
    // The format-independent fix: a fullHeight map whose legend drops below
    // the canvas caps its scroll at a real slice of the measured layout
    // (96px floor under jsdom's zero-height box), the legend column may
    // shrink, and the pill keeps its inline offset off the desktop markup.
    const { container } = render(<KnowledgeMap memories={records} onTopicSelect={noop} fullHeight legendPosition="bottom" />);
    const layout = container.querySelector<HTMLElement>("[data-legend-position]")!;
    expect(layout.getAttribute("data-legend-position")).toBe("bottom");
    const frame = layout.querySelector<HTMLElement>('[data-slot="scrollarea"]')!;
    expect(frame.style.maxHeight).toBe("96px"); // was "100%" — the crush
    const legend = frame.parentElement!;
    expect(legend.className).toContain("kit-knowledge-map-legend");
    expect(legend.className).not.toContain("shrink-0");
    expect(container.querySelector<HTMLElement>(".kit-knowledge-canvas")!.className).toContain("kit-knowledge-canvas--fill");
  });
});

describe("knowledge map mobile format", () => {
  const noop = () => { /* the legend only filters */ };
  const open = (strip: HTMLElement) => fireEvent.click(strip);
  const sheet = (container: HTMLElement) => container.querySelector<HTMLElement>(".kit-knowledge-map-sheet");
  it("hands the card to the map: strip button, no docked legend, sheet attribute", () => {
    const { container } = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" legendPosition="right" />);
    const layout = container.querySelector<HTMLElement>("[data-legend-position]")!;
    // The right dock is not a mobile option — the attribute says sheet.
    expect(layout.getAttribute("data-legend-position")).toBe("sheet");
    expect(layout.hasAttribute("data-sheet-open")).toBe(false);
    // The strip is the legend's handle: label + count readout, closed.
    const strip = screen.getByRole("button", { name: "Topic · 2 tags" });
    expect(strip).toHaveAttribute("aria-expanded", "false");
    expect(strip).toHaveAttribute("aria-controls");
    // Until raised, no legend scrolls anywhere on the card.
    expect(container.querySelector("fieldset")).toBeNull();
    // No callback, no legend — and no strip either; the gate is one gate.
    const { container: plain } = render(<KnowledgeMap memories={records} format="mobile" />);
    expect(plain.querySelector(".kit-knowledge-map-strip")).toBeNull();
    const { container: hidden } = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" showLegend={false} />);
    expect(hidden.querySelector(".kit-knowledge-map-strip")).toBeNull();
  });
  it("reads the enabled set on the closed strip", () => {
    const { rerender } = render(<KnowledgeMap memories={records} selectedTopic={["Auth"]} onTopicSelect={noop} format="mobile" />);
    expect(screen.getByRole("button", { name: "Topic · 1 of 2 on" })).toBeInTheDocument();
    rerender(<KnowledgeMap memories={records} selectedTopic={[]} onTopicSelect={noop} format="mobile" />);
    expect(screen.getByRole("button", { name: "Topic · 0 of 2 on" })).toBeInTheDocument();
    rerender(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" />);
    expect(screen.getByRole("button", { name: "Topic · 2 tags" })).toBeInTheDocument();
  });
  it("raises the sheet with the very legend the dock would have drawn", () => {
    const topic = vi.fn();
    const { container } = render(<KnowledgeMap memories={records} onTopicSelect={topic} format="mobile" />);
    const strip = screen.getByRole("button", { name: "Topic · 2 tags" });
    open(strip);
    const layout = container.querySelector<HTMLElement>("[data-legend-position]")!;
    expect(layout.getAttribute("data-sheet-open")).toBe("true");
    expect(strip).toHaveAttribute("aria-expanded", "true");
    const raised = sheet(container)!;
    expect(raised.id).toBe(strip.getAttribute("aria-controls")!);
    // The sheet lives inside the canvas box, bottom-flush, and holds the
    // same fieldset: uppercase heading, tri-state Select all, counted rows.
    expect(raised).toHaveAttribute("aria-label", "Topic");
    expect(raised.closest(".kit-knowledge-canvas")).toBeTruthy();
    expect(within(raised).getByText("Topic")).toBeInTheDocument();
    expect(within(raised).getByRole("checkbox", { name: "Select all" })).toBeChecked();
    fireEvent.click(within(raised).getByRole("checkbox", { name: "Transport" }));
    expect(topic).toHaveBeenCalledWith(["Auth"]);
    // The camera pill rides above the raised sheet, above the strip when shut.
    expect(container.querySelector<HTMLElement>(".absolute.bottom-3")!.style.bottom).toBe("236px");
  });
  it("closes on a canvas tap and still selects through it", () => {
    const selected = vi.fn();
    const { container } = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" onSelectionChange={selected} />);
    open(screen.getByRole("button", { name: "Topic · 2 tags" }));
    const canvas = container.querySelector("canvas")!;
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1 });
    fireEvent.pointerUp(canvas, { button: 0, pointerId: 1 });
    expect(sheet(container)).toBeNull();
    // Close model A: the tap was never eaten by the sheet — it selects.
    expect(selected).toHaveBeenCalledTimes(1);
  });
  it("pans without closing and keeps Escape ahead of the selection clear", () => {
    const selected = vi.fn();
    const { container } = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" onSelectionChange={selected} defaultSelectedId="lock" />);
    const strip = screen.getByRole("button", { name: "Topic · 2 tags" });
    open(strip);
    const canvas = container.querySelector("canvas")!;
    // A drag is a drag: pan the camera, keep the sheet, fire nothing.
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 40, clientY: 40 });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 40, clientY: 40 });
    expect(sheet(container)).toBeInTheDocument();
    expect(selected).not.toHaveBeenCalled();
    // Escape puts the sheet away before the canvas may clear the selection.
    fireEvent.keyDown(canvas, { key: "Escape" });
    expect(sheet(container)).toBeNull();
    expect(selected).not.toHaveBeenCalled();
    // With the sheet already away, Escape goes back to clearing the selection.
    fireEvent.keyDown(canvas, { key: "Escape" });
    expect(selected).toHaveBeenCalledWith(null);
    // And the strip itself is the way back in.
    open(strip);
    expect(sheet(container)).toBeInTheDocument();
  });
  it("closes the sheet itself when the legend gate goes away", () => {
    const { rerender, container } = render(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" />);
    open(screen.getByRole("button", { name: "Topic · 2 tags" }));
    expect(sheet(container)).toBeInTheDocument();
    rerender(<KnowledgeMap memories={records} onTopicSelect={noop} format="mobile" loading />);
    expect(sheet(container)).toBeNull();
    expect(screen.queryByRole("button", { name: "Topic · 2 tags" })).toBeNull();
  });
});

describe("knowledge explorer format forwarding", () => {
  it("hands the rung to the map and leaves the other regions alone", () => {
    const mobile = render(<KnowledgeExplorer memories={records} defaultView="library" format="mobile" />);
    const twin = render(<KnowledgeExplorer memories={records} defaultView="library" />);
    // The library is byte-identical — the ladder belongs to the map.
    const classList = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[class]")].map(el => el.getAttribute("class"));
    const mobileLibrary = mobile.container.querySelector<HTMLElement>(".kit-knowledge-region-library")!;
    const twinLibrary = twin.container.querySelector<HTMLElement>(".kit-knowledge-region-library")!;
    expect(classList(mobileLibrary)).toEqual(classList(twinLibrary));
    fireEvent.click(within(mobile.container).getByRole("radio", { name: "Show map" }));
    expect(within(mobile.container).getByRole("button", { name: "Topic · 2 tags" })).toBeInTheDocument();
    mobile.unmount(); twin.unmount();
  });
});

describe("docked inspector column, css contract", () => {
  // The docked column carries an inline position: relative (the resize
  // grip's anchor), so any top offset in play moves the whole card: the
  // stacked rule's sticky top: 1rem once did exactly that — the inspector
  // read as padded at the parent's top and overhanging at its bottom.
  const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "knowledge.css"), "utf8");
  const dockedRule = (): string =>
    css.match(/\.kit-knowledge-explorer-grid--inspector-open:not\(\.kit-knowledge-explorer-grid--stacked\) \.kit-knowledge-inspector \{[^}]*\}/)?.[0] ?? "";
  it("pins the column to the grid's top edge and the view's height", () => {
    const rule = dockedRule();
    expect(rule).toMatch(/height: var\(--kit-knowledge-inspector-height, 34rem\)/);
    expect(rule).toMatch(/position: static/);
    expect(rule).toMatch(/top: auto/);
  });
  it("keeps the stacked column's sticky title and the 2px ring clearance", () => {
    expect(css).toMatch(/\.kit-knowledge-explorer-grid--inspector-open \.kit-knowledge-inspector \{[^}]*position: sticky; top: 1rem;/);
    expect(dockedRule()).toMatch(/padding: 2px/);
  });
});

describe("knowledge map legend ceiling", () => {
  const noop = () => { /* the legend only filters */ };
  const topics = Array.from({ length: 12 }, (_, i) => ({ ...records[0], id: `ceil-${i}`, title: `Ceiling ${i}`, topic: `Topic ${i}` }));
  const dockedFrame = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-legend-position="bottom"] [data-slot="scrollarea"]')!;
  it("takes the pixels: the docked legend stops there and scrolls inside", () => {
    const { container } = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight={168} />);
    expect(dockedFrame(container).style.maxHeight).toBe("168px");
  });
  it("rides any CSS length straight onto the frame", () => {
    const { container } = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight="16rem" />);
    expect(dockedFrame(container).style.maxHeight).toBe("16rem");
  });
  it("resolves a percentage against the measured layout box", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width: 800, height: 1000, top: 0, left: 0, right: 800, bottom: 1000, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect);
    const { container } = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight="20%" />);
    expect(dockedFrame(container).style.maxHeight).toBe("200px"); // 20% of the 1000px box
    vi.restoreAllMocks();
  });
  it("behaves as unset when the ceiling is nonsense", () => {
    const blank = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight="" />);
    const nan = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight={NaN} />);
    // The kit's own cap stands: 360 default canvas − 16 inset − 56 pill reserve.
    expect(dockedFrame(blank.container).style.maxHeight).toBe("288px");
    expect(dockedFrame(nan.container).style.maxHeight).toBe("288px");
    blank.unmount(); nan.unmount();
  });
  it("caps the mobile sheet under the same ceiling", () => {
    const { container } = render(<KnowledgeMap memories={topics} onTopicSelect={noop} format="mobile" legendMaxHeight={180} />);
    fireEvent.click(within(container).getByRole("button", { name: "Topic · 12 tags" }));
    const frame = container.querySelector<HTMLElement>('.kit-knowledge-map-sheet [data-slot="scrollarea"]')!;
    expect(frame.style.maxHeight).toBe("180px");
  });
  it("leaves the kit's own caps byte-identical when unset", () => {
    const plain = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" />);
    const twin = render(<KnowledgeMap memories={topics} onTopicSelect={noop} legendPosition="bottom" legendMaxHeight={undefined} />);
    expect(dockedFrame(plain.container).style.maxHeight).toBe("288px");
    expect(dockedFrame(twin.container).style.maxHeight).toBe(dockedFrame(plain.container).style.maxHeight);
    plain.unmount(); twin.unmount();
  });
});
