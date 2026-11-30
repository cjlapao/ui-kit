import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { LineChartPlayground } from "./LineChartPlayground";
import LineChartPage from "./LineChartPage";
import { LINE_CHART_CONFIG } from "./lineChartPlayground";
import {
  CHART_TITLE,
  HOVER_REPORT_ATTR,
  LEGEND_BUTTON_SELECTOR,
  LINE_N,
  LINE_SERIES,
  LINE_START,
  LINE_WEEK,
  MARKS_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_SELECTOR,
  POINTS_REPORT_ATTR,
  SERIES_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  lineChartMetrics,
} from "./lineChartFixture";

/**
 * Guards for the Line stage.
 *
 * Everything asserted here is read back off the elements the kit painted: the
 * plot's tag and accessible name, the legend buttons and their `aria-pressed`,
 * the marks carrying `data-chart-series`, the height written on the wrapper. The
 * stage's own sentences are only asserted to be *about* those elements — a
 * readout that agrees with the DOM is the claim, and a readout that agrees with
 * the stage's state would prove nothing.
 *
 * jsdom gives no layout: every box is zero, so a pointer event cannot land on a
 * data point. The pointer assertions therefore stop at what is structurally true
 * (the hover overlay exists, the readout says the pointer is elsewhere) and do
 * not pretend the crosshair was reached. Canvas needs the same two stubs the
 * kit's own chart tests use — `Path2D` and a `getContext` that answers anything.
 */

afterEach(cleanup);

beforeAll(() => {
  globalThis.Path2D = class {
    constructor(public d?: string) {}
  } as unknown as typeof Path2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy(
      {},
      {
        get: (_target, prop) =>
          prop === "measureText"
            ? () => ({ width: 10 })
            : prop === "createLinearGradient"
              ? () => ({ addColorStop: () => {} })
              : () => {},
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D,
  );
});

type View = ReturnType<typeof render>;

const settle = async (): Promise<void> => {
  for (let i = 0; i < 2; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
};

const open = (): View => {
  const view = render(<LineChartPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const plot = (view: View): Element | null => stage(view).querySelector(PLOT_SELECTOR);

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").trim();
};

const marksReport = (view: View): string => report(view, MARKS_REPORT_ATTR);
const seriesReport = (view: View): string => report(view, SERIES_REPORT_ATTR);
const pointsReport = (view: View): string => report(view, POINTS_REPORT_ATTR);
const hoverReport = (view: View): string => report(view, HOVER_REPORT_ATTR);

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/** The wrapper the root paints, which is where `height` lands. */
const wrapperOf = (view: View): HTMLElement => {
  const node = plot(view);
  const wrapper = node?.parentElement;
  if (!wrapper) throw new Error("the plot has no wrapper");
  return wrapper;
};

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = LINE_CHART_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box) seen.add(box);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const box = labelBoxes(view, labelOf(id)).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!box) throw new Error(`no control labelled "${labelOf(id)}"`);
  return box;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase(),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase(),
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const box = fieldBox(view, id);
  const toggle =
    box.querySelector<HTMLElement>('[role="switch"]') ??
    box.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>("input[type='number'], input[type='text']");
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

// ── The picture the stage opens with ────────────────────────────────────────

describe("the stage opens as the reference chart", () => {
  it("draws one image rather than a table of numbers", async () => {
    const view = open();
    await settle();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.tagName.toLowerCase()).toBe("svg");
  });

  it("names the plot after the title, not after ariaLabel", async () => {
    const view = open();
    await settle();
    // The stage passes ariaLabel="Playground chart" and a title; the kit prefers
    // the title, and the page says so — this is that sentence, tested.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("draws the subtitle the renderer claims", async () => {
    const view = open();
    await settle();
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
  });

  it("hands the array to the chart whole, and says so", async () => {
    const view = open();
    await settle();
    const first = lineChartMetrics[0];
    const last = lineChartMetrics[lineChartMetrics.length - 1];
    const text = pointsReport(view);
    expect(text).toContain(`${LINE_N} points`);
    expect(text).toContain(first.date.toISOString().slice(0, 10));
    expect(text).toContain(last.date.toISOString().slice(0, 10));
    expect(text).toContain("still");
  });

  it("counts the marks it can see, not the marks it expects", async () => {
    const view = open();
    await settle();
    const drawn = stage(view).querySelectorAll("[data-chart-series]").length;
    const text = marksReport(view);
    expect(drawn).toBeGreaterThan(0);
    expect(text).toContain(`${drawn} mark`);
    expect(text).toContain("data-chart-series");
  });

  it("opens with every series shown", async () => {
    const view = open();
    await settle();
    const buttons = legendButtons(view);
    expect(buttons.map((node) => node.textContent?.trim())).toEqual(
      LINE_SERIES.map((spec) => spec.name),
    );
    expect(buttons.every((node) => node.getAttribute("aria-pressed") === "true")).toBe(
      true,
    );
    for (const spec of LINE_SERIES) {
      expect(seriesReport(view)).toContain(`“${spec.name}” shown`);
    }
  });

  it("says the pointer is elsewhere before it arrives", async () => {
    const view = open();
    await settle();
    expect(hoverReport(view)).toContain("the pointer is not over the plot");
  });
});

// ── The legend is the keyboard surface ──────────────────────────────────────

describe("the legend entries are the only thing a key can reach", () => {
  it("hides a series when its button is pressed", async () => {
    const view = open();
    await settle();
    fireEvent.click(legendButtons(view)[0]);
    await settle();
    expect(legendButtons(view)[0].getAttribute("aria-pressed")).toBe("false");
    expect(seriesReport(view)).toContain(`“${LINE_SERIES[0].name}” hidden`);
  });

  it("brings it back when pressed again", async () => {
    const view = open();
    await settle();
    const button = legendButtons(view)[1];
    fireEvent.click(button);
    await settle();
    fireEvent.click(legendButtons(view)[1]);
    await settle();
    expect(legendButtons(view)[1].getAttribute("aria-pressed")).toBe("true");
    expect(seriesReport(view)).toContain(`“${LINE_SERIES[1].name}” shown`);
  });

  it("keeps the plot in the DOM while a series is hidden", async () => {
    const view = open();
    await settle();
    fireEvent.click(legendButtons(view)[2]);
    await settle();
    expect(plot(view)).not.toBeNull();
  });
});

// ── Renderer ────────────────────────────────────────────────────────────────

describe("the renderer control changes what is painted", () => {
  it("swaps the svg for a canvas and renames the subtitle", async () => {
    const view = open();
    await settle();
    choose(view, "renderer", "canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("role")).toBe("img");
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
    expect(marksReport(view)).toContain("<canvas>");
  });

  it("keeps the accessible name across the swap", async () => {
    const view = open();
    await settle();
    choose(view, "renderer", "canvas");
    await settle();
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("comes back to svg", async () => {
    const view = open();
    await settle();
    choose(view, "renderer", "canvas");
    await settle();
    choose(view, "renderer", "svg");
    await settle();
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
  });
});

// ── Height ───────────────────────────────────────────────────────────────────

describe("height is the number on the wrapper", () => {
  it("opens at the playground's 380", async () => {
    const view = open();
    await settle();
    expect(wrapperOf(view).style.height).toBe("380px");
  });

  it("follows the field", async () => {
    const view = open();
    await settle();
    typeInto(view, "height", "460");
    await settle();
    expect(wrapperOf(view).style.height).toBe("460px");
  });
});

// ── Axes and chrome ─────────────────────────────────────────────────────────

describe("the axis chrome is switched off one prop at a time", () => {
  it("draws axis features while the chrome is on", async () => {
    const view = open();
    await settle();
    expect(stage(view).querySelector("[data-chart-feature='xaxis']")).not.toBeNull();
  });

  it("removes them when the chrome is told to go", async () => {
    const view = open();
    await settle();
    choose(view, "axes", "No axes");
    await settle();
    expect(stage(view).querySelector("[data-chart-feature='xaxis']")).toBeNull();
    expect(plot(view)).not.toBeNull();
  });

  it("survives a grid change without losing the plot", async () => {
    const view = open();
    await settle();
    choose(view, "grid", "Off");
    await settle();
    choose(view, "gridFade", "Faint");
    await settle();
    expect(plot(view)).not.toBeNull();
  });
});

// ── Values: legend, tooltip, badges ─────────────────────────────────────────

describe("the values control decides which chrome registers", () => {
  // Badges and the tooltip card are hover-gated: `<Chart.AxisBadges>` and
  // `<Chart.Tooltip>` register, but they draw nothing until the pointer is over
  // a point — and jsdom has no layout for a pointer to land on. So what is
  // asserted here is the part that is structurally visible either way.
  it("draws no tooltip card before the pointer arrives", async () => {
    const view = open();
    await settle();
    expect(stage(view).querySelector("[data-chart-feature='tooltip']")).toBeNull();
  });

  it("keeps the hover overlay whatever the values control says", async () => {
    const view = open();
    await settle();
    for (const mode of ["Popup", "Y-axis", "Both"]) {
      choose(view, "values", mode);
      await settle();
      expect(stage(view).querySelector("rect[fill='transparent']")).not.toBeNull();
      expect(stage(view).querySelector("[data-chart-feature='tooltip']")).toBeNull();
    }
  });

  it("leaves the axes drawn whatever the values control says", async () => {
    const view = open();
    await settle();
    choose(view, "values", "Y-axis");
    await settle();
    expect(stage(view).querySelector("[data-chart-feature='xaxis']")).not.toBeNull();
    expect(stage(view).querySelector("[data-chart-feature='yaxis-left']")).not.toBeNull();
  });
});

// ── Loading ─────────────────────────────────────────────────────────────────

describe("loading replaces the picture and says so", () => {
  it("puts a skeleton where the plot was and reports the gap", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(marksReport(view)).toContain("aria-hidden");
  });

  it("only offers a loader kind while loading", async () => {
    const view = open();
    await settle();
    expect(has(view, "loaderType")).toBe(false);
    flip(view, "loading");
    await settle();
    expect(has(view, "loaderType")).toBe(true);
  });

  it("paints the spinner over a chart that is still there", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "Spinner");
    await settle();
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
    expect(plot(view)).not.toBeNull();
  });

  it("puts the plot back when loading is turned off", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    flip(view, "loading");
    await settle();
    expect(plot(view)).not.toBeNull();
  });
});

// ── Series controls ─────────────────────────────────────────────────────────

describe("the series controls change the drawing, not the data", () => {
  it("adds markers without changing the array it reports", async () => {
    const view = open();
    await settle();
    const before = pointsReport(view);
    flip(view, "markers");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(pointsReport(view)).toBe(before);
  });

  it("paints an area and a gradient without dropping the third line", async () => {
    const view = open();
    await settle();
    choose(view, "areaFill", "Gradient");
    await settle();
    expect(stage(view).querySelectorAll("[data-chart-series]").length).toBeGreaterThan(
      0,
    );
    expect(legendButtons(view).length).toBe(LINE_SERIES.length);
  });

  it("re-draws on every curve and stays one image", async () => {
    const view = open();
    await settle();
    for (const curve of ["Linear", "Step", "Smooth"]) {
      choose(view, "curve", curve);
      await settle();
      expect(plot(view)?.getAttribute("role")).toBe("img");
    }
  });
});

// ── Motion ───────────────────────────────────────────────────────────────────

describe("motion controls are gated on animating", () => {
  it("hides the entrance, easing and duration once animation is off", async () => {
    const view = open();
    await settle();
    expect(has(view, "animType")).toBe(true);
    flip(view, "animate");
    await settle();
    expect(has(view, "animType")).toBe(false);
    expect(has(view, "easing")).toBe(false);
    expect(has(view, "duration")).toBe(false);
    expect(plot(view)).not.toBeNull();
  });

  it("keeps drawing with a different entrance and easing", async () => {
    const view = open();
    await settle();
    choose(view, "animType", "Fade");
    choose(view, "easing", "easeOutBounce");
    typeInto(view, "duration", "600");
    await settle();
    expect(plot(view)).not.toBeNull();
  });
});

// ── Streaming ────────────────────────────────────────────────────────────────

/** The interval is the stage's own; the clock is faked so the test is not. */
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
  await act(async () => {
    await Promise.resolve();
  });
};

const startStreaming = async (view: View): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
  flip(view, "streaming");
  await act(async () => {
    await Promise.resolve();
  });
};

describe("streaming walks a new week in", () => {
  it(
    "keeps the window full and moves the last week forward",
    async () => {
      vi.useFakeTimers();
      try {
        const view = open();
        const before = pointsReport(view);
        await startStreaming(view);
        await advance(5000);
        const after = pointsReport(view);
        expect(after).toContain(`${LINE_N} points`);
        expect(after).not.toBe(before);
        expect(after).toContain("streaming");
      } finally {
        vi.useRealTimers();
      }
    },
    20000,
  );

  it(
    "slides the window by exactly one week",
    async () => {
      vi.useFakeTimers();
      try {
        const view = open();
        await startStreaming(view);
        await advance(5000);
        const last =
          lineChartMetrics[lineChartMetrics.length - 1].date.getTime() + LINE_WEEK;
        expect(pointsReport(view)).toContain(
          new Date(last).toISOString().slice(0, 10),
        );
        expect(pointsReport(view)).toContain(
          new Date(LINE_START + LINE_N * LINE_WEEK).toISOString().slice(0, 10),
        );
      } finally {
        vi.useRealTimers();
      }
    },
    20000,
  );

  it(
    "stops when the control is flipped back",
    async () => {
      vi.useFakeTimers();
      try {
        const view = open();
        await startStreaming(view);
        await advance(5000);
        flip(view, "streaming");
        const stopped = pointsReport(view);
        await advance(20000);
        expect(pointsReport(view)).toBe(stopped);
      } finally {
        vi.useRealTimers();
      }
    },
    20000,
  );
});

// ── The hint ────────────────────────────────────────────────────────────────

describe("the panel hint", () => {
  it("says what the stage is doing before anything is touched", async () => {
    const view = open();
    await settle();
    expect(hint(view)).toContain("70-week");
    expect(hint(view)).toContain("data-chart-series");
  });

  it("admits when the plot is not there at all", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain("aria-hidden");
  });
});

// ── The printed picture matches ─────────────────────────────────────────────

describe("the panel hint keeps its promises", () => {
  it("names the readouts it claims to be reading", async () => {
    const view = open();
    await settle();
    expect(hint(view)).toContain("legend button");
    expect(marksReport(view)).toContain("<svg>");
  });
});

// ── The page around it ───────────────────────────────────────────────────────

describe("the page keeps what it had", () => {
  const page = (): View => {
    const view = render(<LineChartPage />);
    return view;
  };

  it("still carries the three examples it always had", () => {
    const view = page();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Growth metrics");
    expect(text).toContain("Curves, dashes & markers");
    expect(text).toContain("Dual y-axes");
    expect(view.container.querySelectorAll("svg[role='img']").length).toBeGreaterThanOrEqual(
      4,
    );
  });

  it("prints the three prop tables it argues from", () => {
    const view = page();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Chart.Svg / Chart.Canvas");
    expect(text).toContain("Chart.Line");
    expect(text).toContain("Axes, legend, tooltip, hover");
    expect(text).toContain("lineStrokeWidth");
    expect(text).toContain("fillStyle");
    expect(text).toContain("loaderType");
  });

  it("gives the keyboard table three rows and no more", () => {
    const view = page();
    const tables = Array.from(view.container.querySelectorAll("table")).filter(
      (table) => (table.querySelector("thead")?.textContent ?? "").includes("Function"),
    );
    expect(tables.length).toBe(1);
    expect(tables[0].querySelectorAll("tbody tr").length).toBe(3);
    const text = view.container.textContent ?? "";
    expect(text).toContain("tabIndex");
    expect(text).not.toContain("Arrow");
  });

  it("says which strings the kit will not translate", () => {
    const view = page();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Chart failed to render");
    expect(text).toContain("No data");
    expect(text).toContain("Mar 2024");
    expect(text).toContain("Gantt");
  });
});
