import { createRef } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TraceGraph } from "./TraceGraph";
import type { TraceGraphHandle } from "./types";
import { screenPoint, fitTrace } from "../../../../common/traceGraph/camera";
import { layoutTraceGraph } from "../../../../common/traceGraph/model";
import { tracePulseRadius } from "./effects";

const spies = vi.hoisted(() => ({ setScene: vi.fn(), draw: vi.fn(), dispose: vi.fn() }));
vi.mock("./renderer", () => ({ TraceRenderer: class {
  backend: string;
  constructor(_canvas: unknown, _text: unknown, fallback: boolean) { this.backend = fallback ? "canvas2d" : "webgl2"; }
  setScene = spies.setScene; draw = spies.draw; dispose = spies.dispose;
  projected = screenPoint;
} }));
const nodes = [{ id: "a", label: "First", status: "done" as const }, { id: "b", label: "Second", status: "running" as const }];
const edges = [{ id: "ab", source: "a", target: "b", status: "running" as const }];
let frames: Map<number, FrameRequestCallback>, frameId = 0;
const advance = (time = 500) => act(() => { const next = [...frames.values()]; frames.clear(); next.forEach(callback => callback(time)); });
beforeEach(() => {
  frames = new Map(); vi.clearAllMocks();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.set(++frameId, callback); return frameId; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 800, height: 400, left: 0, top: 0, right: 800, bottom: 400 } as DOMRect);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("TraceGraph", () => {
  it("updates the renderer when the preferred label position changes", () => {
    const { rerender } = render(<TraceGraph nodes={nodes} edges={edges} />);
    expect(spies.setScene.mock.lastCall?.[1]).toEqual(expect.objectContaining({ labelPosition: "top" }));
    rerender(<TraceGraph nodes={nodes} edges={edges} labelPosition="left" />);
    expect(spies.setScene.mock.lastCall?.[1]).toEqual(expect.objectContaining({ labelPosition: "left" }));
    rerender(<TraceGraph nodes={nodes} edges={edges} labelPosition="right" />);
    expect(spies.setScene.mock.lastCall?.[1]).toEqual(expect.objectContaining({ labelPosition: "right" }));
  });
  it.each([[0, 0], [2, 2], [8, 3], [-1, 0], [NaN, 1]])("normalizes junction glow intensity %s", (value, expected) => {
    render(<TraceGraph nodes={nodes} edges={edges} junctionGlowIntensity={value} />);
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1]).toEqual(expect.objectContaining({ junctionGlowIntensity: expected }));
  });
  it("keeps pulse radius proportional and reduces it in overviews", () => {
    expect(tracePulseRadius(4, 2.5, 1)).toBe(10);
    expect(tracePulseRadius(4, 2.5, .1)).toBe(1);
    expect(tracePulseRadius(4, 2.5, 8)).toBe(10);
    expect(tracePulseRadius(4, 0, 1)).toBe(0);
  });
  it("clamps sparkle settings and disables effects with animation", () => {
    const { rerender } = render(<TraceGraph nodes={nodes} edges={edges} sparkleIntensity={9} sparkleSpeed={-2} flareSize={80} />);
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1]).toEqual(expect.objectContaining({ sparkles: true, sparkleIntensity: 3, sparkleSpeed: 0, pulseScale: 6 }));
    rerender(<TraceGraph nodes={nodes} edges={edges} animation={false} sparkleIntensity={NaN} />);
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1]).toEqual(expect.objectContaining({ sparkles: false, sparkleIntensity: 1 }));
  });
  it.each([["all", "all"], ["active", "active"], ["none", "none"], [true, "all"], [false, "none"]] as const)("normalizes glow %s", (glow, expected) => {
    render(<TraceGraph nodes={nodes} edges={edges} glow={glow} />);
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1]).toEqual(expect.objectContaining({ glow: expected }));
  });
  it("supports untinted embedding and forwards Panel properties", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} tone="none" variant="simple" corner="none" subtitle="Embedded graph" style={{ margin: 4 }} />);
    expect(screen.getByText("Embedded graph")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveStyle({ borderWidth: "0px", boxShadow: "none", margin: "4px" });
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1]).toEqual(expect.objectContaining({ tone: "blue" }));
  });
  const lattice = (container: HTMLElement) => container.querySelector<HTMLElement>(".cj-trace-graph__grid > div");
  it("paints a blue dot lattice behind the canvas by default", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} />);
    const grid = lattice(container);
    expect(grid).not.toBeNull();
    // Dots, on the same 32px lattice as AgentMap's map, faded at the edges.
    expect(grid?.style.backgroundImage).toContain("radial-gradient(circle at center");
    expect(grid?.style.backgroundImage).toContain("--color-blue-500");
    expect(grid?.style.backgroundImage).toContain("1.5px");
    expect(grid?.style.backgroundSize).toBe("32px 32px");
    expect(grid?.style.opacity).toBe("0.35");
    expect(grid?.style.maskImage).toContain("radial-gradient");
    expect(grid?.getAttribute("aria-hidden")).toBe("true");
    // The canvases paint above the lattice: it is the host's first child.
    expect(container.querySelector("canvas")?.previousElementSibling).toBe(container.querySelector(".cj-trace-graph__grid"));
  });
  it("hides with grid=false and follows gridTone", () => {
    const { container, rerender } = render(<TraceGraph nodes={nodes} edges={edges} grid={false} />);
    expect(container.querySelector(".cj-trace-graph__grid")).toBeNull();
    rerender(<TraceGraph nodes={nodes} edges={edges} gridTone="emerald" />);
    // The tone lands on the graph host as the CSS variable the dots consume.
    const host = container.querySelector<HTMLElement>(".cj-trace-graph__grid")!.closest<HTMLElement>("[style*='--cj-trace-graph-grid-color']");
    expect(host).not.toBeNull();
    expect(host?.style.getPropertyValue("--cj-trace-graph-grid-color")).toBe("var(--color-emerald-500)");
  });
  it("accepts GridBackground overrides", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} grid={{ pattern: "grid", size: 48, dotSize: 3, opacity: 0.4 }} />);
    const grid = lattice(container);
    expect(grid?.style.backgroundImage).toContain("linear-gradient");
    expect(grid?.style.backgroundImage).not.toContain("radial-gradient(circle at center");
    expect(grid?.style.backgroundSize).toBe("48px 48px");
    expect(grid?.style.opacity).toBe("0.4");
  });
  it("follows the component tone with gridTone=auto and honors an explicit pin", () => {
    const { container, rerender } = render(<TraceGraph nodes={nodes} edges={edges} tone="emerald" />);
    const host = container.querySelector<HTMLElement>(".cj-trace-graph__grid")!.closest<HTMLElement>("[style*='--cj-trace-graph-grid-color']");
    expect(host?.style.getPropertyValue("--cj-trace-graph-grid-color")).toBe("var(--color-emerald-500)");
    // An explicit gridTone pins the color over the component tone.
    rerender(<TraceGraph nodes={nodes} edges={edges} tone="emerald" gridTone="amber" />);
    const pinned = container.querySelector<HTMLElement>(".cj-trace-graph__grid")!.closest<HTMLElement>("[style*='--cj-trace-graph-grid-color']");
    expect(pinned?.style.getPropertyValue("--cj-trace-graph-grid-color")).toBe("var(--color-amber-500)");
  });
  it("animates the dots with grid.shimmer", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} grid={{ shimmer: true }} />);
    expect(container.querySelector(".cj-trace-graph__grid .cj-grid-background-shimmer")).not.toBeNull();
  });
  it("floats the camera pill bottom-right and the search chip top-right", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} />);
    const host = screen.getByRole("application");
    const pill = host.querySelector<HTMLElement>("[data-trace-controls]");
    expect(pill).not.toBeNull();
    expect(pill?.className).toContain("bottom-3");
    expect(within(pill!).getByRole("button", { name: "Fit" })).toBeEnabled();
    expect(within(pill!).getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    expect(within(pill!).getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    expect(within(pill!).getByRole("button", { name: "Follow live" })).toHaveAttribute("aria-pressed", "false");
    expect(pill?.textContent).toMatch(/\d+%/);
    const chip = host.querySelector<HTMLElement>("[data-trace-search]");
    expect(chip).not.toBeNull();
    expect(chip?.className).toContain("top-3");
    expect(within(chip!).getByRole("textbox", { name: "Find a point" })).toBeInTheDocument();
    // The old top toolbar and its divider are gone — the graph host fills the body.
    expect(container.querySelector("[class*='border-b']")).toBeNull();
  });
  it("renders no floating chrome with showControls=false", () => {
    render(<TraceGraph nodes={nodes} edges={edges} showControls={false} />);
    expect(screen.queryByRole("button", { name: "Fit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Follow live" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Find a point" })).toBeNull();
  });
  it("keeps following when wheeling over the pill", () => {
    render(<TraceGraph nodes={nodes} edges={edges} defaultFollowMode="following" />);
    const host = screen.getByRole("application"); advance();
    fireEvent.wheel(host.querySelector("[data-trace-controls] button")!, { deltaY: 100, ctrlKey: true, clientX: 300, clientY: 200 });
    expect(host).toHaveAttribute("data-follow-mode", "following");
  });
  it("selects by keyboard and renders both consumer detail content and callback", () => {
    const onNodeSelect = vi.fn();
    render(<TraceGraph nodes={nodes} edges={edges} onNodeSelect={onNodeSelect} renderNodePopover={node => <p>Details for {node.label}</p>} />);
    const graph = screen.getByRole("application");
    fireEvent.keyDown(graph, { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("First");
    fireEvent.keyDown(graph, { key: "Enter" });
    advance();
    expect(onNodeSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
    expect(screen.getByRole("dialog", { name: "First" })).toHaveTextContent("Details for First");
    fireEvent.keyDown(graph, { key: "Escape" });
    expect(onNodeSelect).toHaveBeenLastCalledWith(null);
  });
  it("pauses follow on wheel and resumes through the toolbar", () => {
    const onFollowModeChange = vi.fn();
    render(<TraceGraph nodes={nodes} edges={edges} defaultFollowMode="following" onFollowModeChange={onFollowModeChange} />);
    const graph = screen.getByRole("application"); advance();
    fireEvent.wheel(graph, { deltaY: 100, ctrlKey: true, clientX: 300, clientY: 200 });
    expect(graph).toHaveAttribute("data-follow-mode", "paused");
    expect(onFollowModeChange).toHaveBeenLastCalledWith("paused");
    fireEvent.click(screen.getByRole("button", { name: "Resume following" }));
    expect(graph).toHaveAttribute("data-follow-mode", "following");
  });
  it("leaves a plain wheel to the page and captures ctrl + wheel, like the network graph", () => {
    render(<TraceGraph nodes={nodes} edges={edges} defaultFollowMode="following" />);
    const graph = screen.getByRole("application"); advance();
    const pill = graph.querySelector("[data-trace-controls]")!;
    const zoomBefore = pill.textContent;
    // Plain wheel: not captured — the page keeps the gesture and the graph is inert.
    expect(fireEvent.wheel(graph, { deltaY: 100, clientX: 300, clientY: 200 })).toBe(true);
    expect(graph).toHaveAttribute("data-follow-mode", "following");
    expect(pill.textContent).toBe(zoomBefore);
    // Ctrl + wheel (or pinch): captured, zooms and pauses following.
    expect(fireEvent.wheel(graph, { deltaY: -100, ctrlKey: true, clientX: 300, clientY: 200 })).toBe(false);
    expect(graph).toHaveAttribute("data-follow-mode", "paused");
  });
  // The fitted floor mirrors the component's bbox math: fitTrace's margins
  // (padding 56) with the level capped at 100% for small graphs.
  const fitFloor = (list: { id: string }[], edgeList: { id: string; source: string; target: string }[], layout: "dependency") => {
    const scene = layoutTraceGraph(list, edgeList, layout);
    const pts = [...scene.nodes, ...scene.edges.flatMap(edge => edge.points)];
    const x1 = Math.min(...pts.map(p => p.x)), x2 = Math.max(...pts.map(p => p.x));
    const y1 = Math.min(...pts.map(p => p.y)), y2 = Math.max(...pts.map(p => p.y));
    return Math.min(1, Math.max(1, 800 - 112) / Math.max(112, x2 - x1), Math.max(1, 400 - 112) / Math.max(72, y2 - y1));
  };
  it("floors zoom-out at the fitted level when disableZoomOutWhenFitted is on", () => {
    const ref = createRef<TraceGraphHandle>();
    render(<TraceGraph ref={ref} nodes={nodes} edges={edges} disableZoomOutWhenFitted />); advance();
    const floor = fitFloor(nodes, edges, "dependency");
    act(() => ref.current!.zoomTo(3, false));
    expect(ref.current!.getViewport().zoom).toBeCloseTo(3);
    act(() => ref.current!.zoomTo(.01, false));
    expect(ref.current!.getViewport().zoom).toBeCloseTo(Math.max(.001, floor), 5);
    // The pill follows: at the floor the zoom-out button goes dark, zoomed in it lights up.
    // (Publish throttle is >100ms frame time, so advance past each previous tick.)
    advance(650);
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    act(() => ref.current!.zoomTo(3, false)); advance(800);
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  });
  it("floors a graph wider than the viewport at its sub-100% fit level", () => {
    const wide = Array.from({ length: 20 }, (_, i) => ({ id: `n${i}`, label: `N${i}` }));
    const chain = wide.slice(1).map((node, i) => ({ id: `e${i}`, source: `n${i}`, target: node.id }));
    const ref = createRef<TraceGraphHandle>();
    render(<TraceGraph ref={ref} nodes={wide} edges={chain} disableZoomOutWhenFitted />); advance();
    const floor = fitFloor(wide, chain, "dependency");
    expect(floor).toBeLessThan(1); // genuinely a wide graph: the floor is the fit level, not the cap
    act(() => ref.current!.zoomTo(.001, false));
    expect(ref.current!.getViewport().zoom).toBeCloseTo(Math.max(.001, floor), 5);
  });
  it("keeps zoom-out free down to minZoom when the fitted lock is off", () => {
    const ref = createRef<TraceGraphHandle>();
    render(<TraceGraph ref={ref} nodes={nodes} edges={edges} />); advance();
    act(() => ref.current!.zoomTo(.01, false));
    expect(ref.current!.getViewport().zoom).toBeCloseTo(.01);
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  });
  it("fills a sized parent with fullHeight and keeps the fixed height by default", () => {
    const { container, rerender } = render(<TraceGraph nodes={nodes} edges={edges} />);
    expect(screen.getByRole("application")).toHaveStyle({ height: "480px" });
    rerender(<TraceGraph nodes={nodes} edges={edges} fullHeight />);
    expect(screen.getByRole("application")).toHaveStyle({ height: "100%" });
    const panel = container.firstElementChild as HTMLElement;
    expect(panel.className).toContain("h-full");
    expect(panel.className).toContain("flex-col");
  });
  it("fills the width by default and shrinks to content with fullWidth={false}", () => {
    const { container, rerender } = render(<TraceGraph nodes={nodes} edges={edges} />);
    expect(container.firstElementChild!.className).toContain("w-full");
    rerender(<TraceGraph nodes={nodes} edges={edges} fullWidth={false} className="custom-cls" />);
    const panel = container.firstElementChild as HTMLElement;
    expect(panel.className).toContain("w-fit");
    expect(panel.className).toContain("custom-cls"); // caller classes survive
  });
  it("keeps selection independent of follow until a manual focus command", () => {
    const ref = createRef<TraceGraphHandle>();
    render(<TraceGraph ref={ref} nodes={nodes} edges={edges} defaultFollowMode="following" />);
    const graph = screen.getByRole("application");
    fireEvent.keyDown(graph, { key: "ArrowRight" }); fireEvent.keyDown(graph, { key: "Enter" });
    expect(graph).toHaveAttribute("data-follow-mode", "following");
    act(() => ref.current!.focusNodes(["a"]));
    expect(graph).toHaveAttribute("data-follow-mode", "paused");
  });
  it("supports controlled follow and selection requests", () => {
    const onFollowModeChange = vi.fn(), onNodeSelect = vi.fn();
    render(<TraceGraph nodes={nodes} edges={edges} followMode="following" selectedNodeId="b" onFollowModeChange={onFollowModeChange} onNodeSelect={onNodeSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause following" }));
    expect(onFollowModeChange).toHaveBeenCalledWith("paused");
    expect(screen.getByRole("application")).toHaveAttribute("data-follow-mode", "following");
    fireEvent.keyDown(screen.getByRole("application"), { key: "Home" });
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    expect(onNodeSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
  });
  it("switches renderer on context loss and restores current data", () => {
    const { container, rerender } = render(<TraceGraph nodes={nodes} edges={edges} />);
    rerender(<TraceGraph nodes={[...nodes, { id: "c" }]} edges={edges} />);
    const canvas = container.querySelector("canvas")!;
    fireEvent(canvas, new Event("webglcontextlost", { cancelable: true }));
    expect(screen.getByRole("application")).toHaveAttribute("data-trace-renderer", "canvas2d");
    fireEvent(canvas, new Event("webglcontextrestored"));
    expect(screen.getByRole("application")).toHaveAttribute("data-trace-renderer", "webgl2");
    expect(spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1]?.[0].nodes).toHaveLength(3);
  });
  it("offers bounded search results and valid-geometry diagnostics", () => {
    const onDiagnostics = vi.fn();
    render(<TraceGraph nodes={nodes} edges={[...edges, { id: "bad", source: "a", target: "unknown" }]} onDiagnostics={onDiagnostics} />);
    expect(onDiagnostics).toHaveBeenCalledWith([{ id: "bad", kind: "missing-endpoint" }]);
    fireEvent.change(screen.getByRole("textbox", { name: "Find a point" }), { target: { value: "Second" } });
    fireEvent.click(screen.getByRole("button", { name: "Second" }));
    expect(screen.getByRole("status")).toHaveTextContent("Second");
  });
  it("hands the renderer the line styles the edges carried, back edge included", () => {
    const styled = [{ id: "ab", source: "a", target: "b", style: "dotted" as const }, { id: "ba", source: "b", target: "a", style: "solid" as const }];
    render(<TraceGraph nodes={nodes} edges={styled} />);
    const scene = spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][0] as {
      edges: { id: string; back: boolean; style?: string }[];
    };
    expect(scene.edges.find(edge => edge.id === "ab")?.style).toBe("dotted");
    const loop = scene.edges.find(edge => edge.id === "ba")!;
    expect(loop.back).toBe(true);
    expect(loop.style).toBe("solid");
  });
  it("keeps an empty frontier stable and releases renderer resources", () => {
    const { unmount } = render(<TraceGraph nodes={[]} edges={[]} defaultFollowMode="following" />);
    expect(screen.getByText("No activity yet")).toBeInTheDocument();
    advance(); unmount();
    expect(spies.dispose).toHaveBeenCalled(); expect(frames.size).toBe(0);
  });
  const lastPaint = () => spies.setScene.mock.calls[spies.setScene.mock.calls.length - 1][1] as {
    labels: boolean; hoverLabels: boolean; hoveredNodes: ReadonlySet<string>; hoveredEdge: string | null;
  };
  // The component fits this fixture synchronously; reproduce the pose to aim the pointer.
  const fitted = () => {
    const scene = layoutTraceGraph(nodes, edges, "dependency");
    return { scene, view: fitTrace([...scene.nodes, ...scene.edges.flatMap(edge => edge.points)], 800, 400, .001, 2) };
  };
  const hoverLine = () => {
    const { scene, view } = fitted();
    const p = screenPoint(scene.edges[0].points[12], view);
    fireEvent.pointerMove(screen.getByRole("application"), { clientX: p.x, clientY: p.y });
  };
  it("highlights a hovered line with the selected treatment and paints both endpoints", () => {
    render(<TraceGraph nodes={nodes} edges={edges} />);
    hoverLine();
    expect(lastPaint().hoveredEdge).toBe("ab");
    expect([...lastPaint().hoveredNodes].sort()).toEqual(["a", "b"]);
    expect(screen.getByRole("application")).toHaveStyle({ cursor: "pointer" });
    // Hover is passive: nothing gets selected.
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("prefers the node when a line passes under the pointer", () => {
    render(<TraceGraph nodes={nodes} edges={edges} />);
    const { scene, view } = fitted();
    const p = screenPoint(scene.byId.get("b")!, view);
    fireEvent.pointerMove(screen.getByRole("application"), { clientX: p.x, clientY: p.y });
    expect([...lastPaint().hoveredNodes]).toEqual(["b"]);
    expect(lastPaint().hoveredEdge).toBeNull();
  });
  it("keeps the canvas inert with hoverHighlight=false", () => {
    render(<TraceGraph nodes={nodes} edges={edges} hoverHighlight={false} />);
    hoverLine();
    expect(lastPaint().hoveredEdge).toBeNull();
    expect(lastPaint().hoveredNodes.size).toBe(0);
    expect(lastPaint().hoverLabels).toBe(false);
  });
  it("reveals labels on hover with showLabels=\"hover\" and hides them with false", () => {
    const { rerender } = render(<TraceGraph nodes={nodes} edges={edges} showLabels="hover" />);
    expect(lastPaint().labels).toBe(false);
    hoverLine();
    expect(lastPaint().hoverLabels).toBe(true);
    rerender(<TraceGraph nodes={nodes} edges={edges} showLabels={false} />);
    expect(lastPaint().labels).toBe(false);
    expect(lastPaint().hoverLabels).toBe(false);
    rerender(<TraceGraph nodes={nodes} edges={edges} />);
    expect(lastPaint().labels).toBe(true);
    expect(lastPaint().hoverLabels).toBe(true);
  });
  it("paints the detail popover with the node's popoverPanel chrome", () => {
    const chromeNodes = [{ ...nodes[0], popoverPanel: { variant: "outlined" as const, tone: "emerald" as const, padding: "md" as const } }, nodes[1]];
    render(<TraceGraph nodes={chromeNodes} edges={edges} renderNodePopover={node => <p>Details for {node.label}</p>} />);
    const graph = screen.getByRole("application");
    fireEvent.keyDown(graph, { key: "ArrowRight" });
    fireEvent.keyDown(graph, { key: "Enter" });
    advance();
    const dialog = screen.getByRole("dialog", { name: "First" });
    const panel = dialog.querySelector<HTMLElement>("[data-variant]")!;
    expect(panel).toHaveAttribute("data-variant", "outlined");
    expect(panel).toHaveAttribute("data-tone", "emerald");
    // The close button follows the same tone.
    const close = within(dialog).getByRole("button", { name: "Close details" });
    expect(close.style.color).toBe("var(--color-emerald-500)");
    expect(close.style.borderColor).toBe("var(--color-emerald-500)");
  });
  it("keeps the historical elevated popover chrome without popoverPanel", () => {
    render(<TraceGraph nodes={nodes} edges={edges} renderNodePopover={node => <p>Details for {node.label}</p>} />);
    const graph = screen.getByRole("application");
    fireEvent.keyDown(graph, { key: "ArrowRight" });
    fireEvent.keyDown(graph, { key: "Enter" });
    advance();
    const dialog = screen.getByRole("dialog", { name: "First" });
    expect(dialog.querySelector<HTMLElement>("[data-variant]")!).toHaveAttribute("data-variant", "elevated");
    expect(within(dialog).getByRole("button", { name: "Close details" }).style.color).toBe("");
  });
});

describe("TraceGraph minHeight", () => {
  const boxOf = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[role="application"]')!;
  it("leaves the canvas untouched when unset", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} />);
    expect(boxOf(container).style.height).toBe("480px");
    expect(boxOf(container).style.minHeight).toBe("");
  });
  it("raises a smaller height with a numeric minHeight", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} height={200} minHeight={400} />);
    expect(boxOf(container).style.height).toBe("400px");
  });
  it("floors the fixed canvas verbatim with a string minHeight", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} minHeight="40vh" />);
    expect(boxOf(container).style.height).toBe("480px");
    expect(boxOf(container).style.minHeight).toBe("40vh");
  });
  it("floors the fullHeight canvas with a numeric minHeight", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} fullHeight minHeight={400} />);
    expect(boxOf(container).style.height).toBe("100%");
    expect(boxOf(container).style.minHeight).toBe("400px");
  });
  it("floors the fullHeight canvas with a string minHeight", () => {
    const { container } = render(<TraceGraph nodes={nodes} edges={edges} fullHeight minHeight="12rem" />);
    expect(boxOf(container).style.minHeight).toBe("12rem");
  });
  it("treats invalid minHeight values as unset", () => {
    for (const invalid of [Number.NaN, -5, 0, "", "   "]) {
      const { container } = render(<TraceGraph nodes={nodes} edges={edges} minHeight={invalid} />);
      expect(boxOf(container).style.height).toBe("480px");
      expect(boxOf(container).style.minHeight).toBe("");
    }
  });
});
