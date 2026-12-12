import { describe, expect, it } from "vitest";
import { TRACE_DASH, resolveTraceEdgeStyle, traceLineDash, traceStyleCode } from "../../../../common/traceGraph/lines";
import type { TraceLineStyle } from "../../../../common/traceGraph/model";

describe("trace line styles", () => {
  it("lets the explicit style win, even over a back edge", () => {
    expect(resolveTraceEdgeStyle({ style: "solid", back: true })).toBe("solid");
    expect(resolveTraceEdgeStyle({ style: "dotted", back: false })).toBe("dotted");
  });
  it("dashes unstyled back edges and keeps forward edges solid", () => {
    expect(resolveTraceEdgeStyle({ back: true })).toBe("dashed");
    expect(resolveTraceEdgeStyle({ back: false })).toBe("solid");
  });
  it("dashes skipped connections unless an explicit style overrides them", () => {
    expect(resolveTraceEdgeStyle({ back: false }, true)).toBe("dashed");
    expect(resolveTraceEdgeStyle({ back: false, status: "skipped" })).toBe("dashed");
    expect(resolveTraceEdgeStyle({ back: false, style: "solid" }, true)).toBe("solid");
    expect(resolveTraceEdgeStyle({ back: false, status: "skipped", style: "dotted" })).toBe("dotted");
  });
  it("codes the four presets and paints everything unknown solid", () => {
    expect([traceStyleCode("solid"), traceStyleCode("dashed"), traceStyleCode("dotted"), traceStyleCode("dash-dot")]).toEqual([0, 1, 2, 3]);
    expect(traceStyleCode(undefined)).toBe(0);
    expect(traceStyleCode("zigzag" as TraceLineStyle)).toBe(0);
  });
  it("keeps every pattern's spans summing to its period", () => {
    for (const [style, pattern] of Object.entries(TRACE_DASH)) {
      const sum = pattern.segments.reduce((total, [on, gap]) => total + on + gap, 0);
      expect(sum, style).toBeCloseTo(pattern.period, 6);
      expect(traceLineDash(style as TraceLineStyle).reduce((a, b) => a + b, 0)).toBeCloseTo(pattern.period, 6);
    }
    expect(TRACE_DASH.solid).toBeUndefined();
    expect(traceLineDash("solid")).toEqual([]);
    expect(traceLineDash("zigzag" as TraceLineStyle)).toEqual([]);
  });
});
