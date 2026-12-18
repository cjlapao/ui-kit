import { describe, expect, it, vi } from "vitest";
import { layoutTraceGraph } from "../../../../common/traceGraph/model";
import { TraceRenderer, type TracePaint } from "./renderer";

describe("skipped trace nodes", () => {
  it("draws a hollow node and dashed incoming edge on the canvas renderer", () => {
    const context = {
      setTransform: vi.fn(), clearRect: vi.fn(), setLineDash: vi.fn(), beginPath: vi.fn(),
      moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fill: vi.fn(), arc: vi.fn(),
    };
    const canvas = document.createElement("canvas"), overlay = document.createElement("canvas");
    vi.spyOn(overlay, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const renderer = new TraceRenderer(canvas, overlay, true);
    const scene = layoutTraceGraph([{ id: "a" }, { id: "b", status: "skipped" }], [{ id: "ab", source: "a", target: "b" }]);
    const paint: TracePaint = {
      tone: "blue", text: "#000", background: "#fff", selected: null, selectedEdge: null, focused: null,
      hoveredNodes: new Set(), hoveredEdge: null, hoverLabels: false, activeNodes: new Set(), activeEdges: new Set(),
      glow: "none", labels: false, labelPosition: "top", sparkles: false, sparkleIntensity: 1,
      sparkleSpeed: 1, pulseScale: 1, junctionGlowIntensity: 1,
    };
    renderer.setScene(scene, paint);
    renderer.draw({ x: 100, y: 100, zoom: 1 }, 400, 300, 0);
    expect(context.setLineDash).toHaveBeenCalledWith([6, 4]);
    expect(context.fill).toHaveBeenCalledTimes(1);
    expect(context.stroke).toHaveBeenCalledTimes(2);
  });
});
