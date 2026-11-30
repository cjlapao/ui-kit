/**
 * The Metric Bar playground's stage, driven the way a reader drives it: the
 * knobs in the control column, and nothing else — the component takes no key and
 * no click.
 *
 * Three rules hold here. Every sentence in the report under the row is a reading
 * of the rendered document by the same `barFactsOf` the stage uses, so a row
 * cannot repeat a knob back to the reader. jsdom lays nothing out and animates
 * nothing, so the claims are about published ARIA, inline widths the component
 * itself sets, and which overlay elements the motion props drew — never about a
 * band travelling anywhere. And the two words the kit prints itself, the ellipsis
 * and the percent sign, are compared against the fixture's copies, never retyped.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import MetricBarPage from "./MetricBarPage";
import MetricBarPlayground from "./MetricBarPlayground";
import {
  BAR_ATTR,
  BAR_COPY,
  BAR_KEYS,
  BAR_KEYLESS,
  BAR_TABLE_TITLES,
  CAPTION_ATTR,
  EMPTY_FACTS,
  FACT_ATTR,
  FACT_LABELS,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  barFactsOf,
  factRowsOf,
} from "./metricBarFixture";
import { GROUPS, METRIC_BAR_CONFIG, metricBarPropsOf } from "./metricBarPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground with every control group expanded. */
const open = (): View => {
  const view = render(<MetricBarPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const stage = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const barWrap = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${BAR_ATTR}]`);
  if (!node) throw new Error("no bar mount");
  return node;
};

const facts = (view: View, tint = "") => barFactsOf(root(view), tint);

const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = METRIC_BAR_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const holder = (view: View, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const flip = async (view: View, id: string): Promise<void> => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
  await settle();
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle();
    return;
  }
  const option = optionsOf(picked).find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle();
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle();
};

const hasControl = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const bar = (view: View): HTMLElement => {
  const node = barWrap(view).querySelector<HTMLElement>(SELECTORS.bar);
  if (!node) throw new Error("no progressbar");
  return node;
};

const fillClass = (view: View): string =>
  Array.from(bar(view).firstElementChild?.classList ?? []).join(" ");

const labelClass = (view: View): string => {
  const id = bar(view).getAttribute("aria-labelledby") ?? "";
  const node = id
    ? root(view).querySelector<HTMLElement>(`[id="${id}"]`)
    : null;
  return node?.className ?? "";
};

/* ------------------------------------------------------- what is on screen */

describe("the stage the page opens with", { timeout: 30000 }, () => {
  it("is still the frame the page had: a max-w-md row captioned Disk usage", async () => {
    const view = open();
    await settle();
    expect(root(view).className).toContain(STAGE_CLASS);
    expect(caption(view)).toContain(STAGE_CAPTION);
    expect(stage(view).textContent).toContain("Disk usage");
    expect(root(view).textContent).toContain(STAGE_HINT);
    const frame = stage(view).querySelector<HTMLElement>("div.max-w-md");
    expect(frame).not.toBeNull();
  });

  it("publishes a named bar at 62 percent, announced by the reading", async () => {
    const view = open();
    await settle();
    const seen = facts(view, "blue");
    expect(seen.valueNow).toBe("62");
    expect(seen.valueMin).toBe("0");
    expect(seen.valueMax).toBe("100");
    expect(seen.fill).toBe("62%");
    expect(seen.namedFrom).toBe("Disk usage");
    expect(seen.readout).toBe("12 / 20 GB");
    // A reading was supplied, so the announcement is the reading, not the number.
    expect(seen.valueText).toBe("12 / 20 GB");
    expect(bar(view).getAttribute("aria-labelledby")).toBe(seen.nameRef);
    expect(seen.tinted).toBe(true);
  });

  it("shimmers without being asked, because that is the default", async () => {
    const view = open();
    await settle();
    expect(facts(view).shimmer).toBe(true);
    expect(facts(view).stripes).toBe(false);
    expect(facts(view).pulse).toBe(false);
    expect(report(view, FACT_LABELS.overlays)).toContain("shimmer");
    expect(caption(view)).toContain("a shimmer drawn");
  });

  it("prints one report row per row the fixture declares", async () => {
    const view = open();
    await settle();
    const declared = factRowsOf(EMPTY_FACTS, "blue").map((row) => row.label);
    const printed = Array.from(
      view.container.querySelectorAll<HTMLElement>(`[${REPORT_ATTR}] [${FACT_ATTR}]`),
    ).map((node) => node.getAttribute(FACT_ATTR) ?? "");
    for (const label of declared) expect(printed).toContain(label);
    expect(printed).toContain("The bar’s own words");
  });

  it("keeps the thickness and the corners the knobs say it has", async () => {
    const view = open();
    await settle();
    expect(facts(view).thickness).toBe("h-1.5");
    expect(facts(view).corner).toBe("rounded-full");
    expect(report(view, FACT_LABELS.track)).toContain("h-1.5");
  });
});

/* ------------------------------------------------------------------ reading */

describe("the reading, which is display text and not geometry", { timeout: 30000 }, () => {
  it("derives the frame's reading from the fill while that is the mode", async () => {
    const view = open();
    await settle();
    await typeInto(view, "percentage", "40");
    expect(facts(view).readout).toBe("8 / 20 GB");
    expect(facts(view).fill).toBe("40%");
    expect(facts(view).valueNow).toBe("40");
  });

  it("takes a reading typed by hand, and announces exactly that", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "readingMode", "free");
    await typeInto(view, "reading", "4 runs");
    expect(facts(view).readout).toBe("4 runs");
    expect(facts(view).valueText).toBe("4 runs");
    expect(facts(view).fill).toBe("62%");
  });

  it("prints no percentage anywhere when there is no reading — and still announces one", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "readingMode", "none");
    const seen = facts(view);
    expect(seen.readout).toBe("");
    expect(report(view, FACT_LABELS.readout)).toBe("No value cell");
    expect(barWrap(view).textContent).not.toContain("62%");
    // The figure the eye cannot find is still what a reader hears.
    expect(seen.valueText).toBe("62%");
    expect(barWrap(view).textContent).not.toContain(BAR_COPY.percentSuffix);
  });
});

/* ------------------------------------------------------------------ caption */

describe("the caption, which is the bar's name", { timeout: 30000 }, () => {
  it("renames the bar when the caption is retyped", async () => {
    const view = open();
    await settle();
    await typeInto(view, "caption", "Inode usage");
    expect(facts(view).namedFrom).toBe("Inode usage");
    expect(report(view, FACT_LABELS.named)).toContain("Inode usage");
  });

  it("leaves the bar unnamed when the caption is switched off", async () => {
    const view = open();
    await settle();
    await flip(view, "captionOn");
    const seen = facts(view);
    expect(seen.namedFrom).toBe("");
    expect(seen.nameRef).toBe("");
    expect(report(view, FACT_LABELS.named)).toContain("just a progress bar");
    // The reading survives on its own, so the header row is still there.
    expect(seen.header).toBe(true);
    expect(seen.readout).toBe("12 / 20 GB");
  });

  it("draws no header at all with neither caption nor reading", async () => {
    const view = open();
    await settle();
    await flip(view, "captionOn");
    await chooseTo(view, "readingMode", "none");
    const seen = facts(view);
    expect(seen.header).toBe(false);
    expect(report(view, FACT_LABELS.header)).toContain("Not drawn");
    expect(barWrap(view).textContent).toBe("");
  });
});

/* -------------------------------------------------------- the fill, the range */

describe("the fill, and the range it is measured against", { timeout: 30000 }, () => {
  it("moves the fill and the published figure together", async () => {
    const view = open();
    await settle();
    await typeInto(view, "percentage", "0");
    expect(facts(view).fill).toBe("0%");
    expect(facts(view).valueNow).toBe("0");
    await typeInto(view, "percentage", "100");
    expect(facts(view).fill).toBe("100%");
    expect(facts(view).valueNow).toBe("100");
  });

  it("measures the fill against a range the bar itself publishes", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "readingMode", "none");
    await typeInto(view, "min", "40");
    await typeInto(view, "max", "80");
    const seen = facts(view);
    // 62 inside 40..80 is past the halfway mark, and the figure stays 62. The
    // width is the kit's own arithmetic, so it is read as a number.
    expect(Number(seen.fill.replace("%", ""))).toBeCloseTo(55, 6);
    expect(seen.valueNow).toBe("62");
    expect(seen.valueText).toBe("55%");
    expect(report(view, FACT_LABELS.range)).toBe("40 to 80");
  });

  it("fills nothing at all when the figure sits below the floor", async () => {
    const view = open();
    await settle();
    await typeInto(view, "min", "80");
    const seen = facts(view);
    expect(seen.fill).toBe("0%");
    expect(seen.valueNow).toBe("80");
  });
});

/* -------------------------------------------------------------- extent unknown */

describe("work with no end in sight", { timeout: 30000 }, () => {
  it("stops publishing a figure entirely", async () => {
    const view = open();
    await settle();
    await flip(view, "indeterminate");
    const seen = facts(view);
    expect(seen.valueNow).toBe("");
    expect(seen.valueText).toBe("");
    expect(seen.fill).toBe("");
    expect(bar(view).hasAttribute("aria-valuenow")).toBe(false);
    expect(bar(view).hasAttribute("aria-valuetext")).toBe(false);
    expect(report(view, FACT_LABELS.figure)).toContain("None published");
  });

  it("replaces the reading with the kit's own ellipsis, and sweeps", async () => {
    const view = open();
    await settle();
    await flip(view, "indeterminate");
    expect(facts(view).readout).toBe(BAR_COPY.indeterminate);
    expect(facts(view).sweep).toBe(true);
    // The shimmer is suppressed while the extent is unknown.
    expect(facts(view).shimmer).toBe(false);
    expect(caption(view)).toContain("no figure is published");
    expect(report(view, "The bar’s own words")).toContain(BAR_COPY.indeterminate);
  });

  it("switches to the slower sweep ladder while indeterminate", async () => {
    const view = open();
    await settle();
    await flip(view, "indeterminate");
    expect(facts(view).duration).toBe("1.9s");
    await chooseTo(view, "motionSpeed", "slow");
    expect(facts(view).duration).toBe("2.6s");
  });
});

/* --------------------------------------------------------- thickness, corners */

describe("the size ladder and the corners", { timeout: 30000 }, () => {
  it("changes the track's height with the thickness knob", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "size", "xl");
    expect(facts(view).thickness).toBe("h-4");
    await chooseTo(view, "size", "xs");
    expect(facts(view).thickness).toBe("h-1");
  });

  it("rounds, softens or squares the track and the fill together", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "corner", "none");
    expect(facts(view).corner).toBe("rounded-none");
    expect(fillClass(view)).toContain("rounded-none");
    await chooseTo(view, "corner", "rounded");
    expect(facts(view).corner).toBe("rounded-sm");
  });
});

/* --------------------------------------------------------------------- colour */

describe("colour, and which prop gets there first", { timeout: 30000 }, () => {
  it("paints the bar with the tone when that is the prop in use", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "tint", "emerald");
    expect(facts(view, "emerald").tinted).toBe(true);
    expect(report(view, FACT_LABELS.tint)).toContain("emerald");
  });

  it("reaches the same bar through the other colour prop", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "tintVia", "color");
    await chooseTo(view, "tint", "sky");
    expect(facts(view, "sky").tinted).toBe(true);
    expect(metricBarPropsOf({ tintVia: "color", tint: "sky" } as PlaygroundState).color).toBe(
      "sky",
    );
  });

  it("falls back to the wrapper's blue when neither prop is supplied", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "tintVia", "neither");
    const props = metricBarPropsOf(
      { tintVia: "neither", tint: "emerald" } as PlaygroundState,
    );
    expect(props.tone).toBeUndefined();
    expect(props.color).toBeUndefined();
    expect(report(view, FACT_LABELS.tint)).toContain("blue fallback");
  });
});

/* --------------------------------------------------------------------- motion */

describe("motion, and the default nobody asks for", { timeout: 30000 }, () => {
  it("draws nothing at all once motion is asked to stop", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "motion", "none");
    const seen = facts(view);
    expect(seen.shimmer).toBe(false);
    expect(seen.stripes).toBe(false);
    expect(seen.pulse).toBe(false);
    expect(report(view, FACT_LABELS.overlays)).toContain("flat fill");
    expect(caption(view)).toContain("no overlay drawn");
  });

  it("draws stripes, a pulse, or both, as the ladder says", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "motion", "stripes");
    expect(facts(view).stripes).toBe(true);
    expect(facts(view).shimmer).toBe(false);
    await chooseTo(view, "motion", "pulse");
    expect(facts(view).pulse).toBe(true);
    expect(facts(view).stripes).toBe(false);
    await chooseTo(view, "motion", "stripes-shimmer");
    expect(facts(view).stripes).toBe(true);
    expect(facts(view).shimmer).toBe(true);
  });

  it("hides the pace and direction knobs when nothing can be paced", async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "motionSpeed")).toBe(true);
    await chooseTo(view, "motion", "none");
    expect(hasControl(view, "motionSpeed")).toBe(false);
    expect(hasControl(view, "motionDirection")).toBe(false);
    // A pulse is animated but not paced by the custom property, so it hides them too.
    await chooseTo(view, "motion", "pulse");
    expect(hasControl(view, "motionSpeed")).toBe(false);
  });

  it("sets the two custom properties rather than an inline animation", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "motionSpeed", "slow");
    expect(facts(view).duration).toBe("2.4s");
    await chooseTo(view, "motionSpeed", "fast");
    expect(facts(view).duration).toBe("1.2s");
    await chooseTo(view, "motionDirection", "reverse");
    expect(facts(view).direction).toBe("reverse");
    expect(bar(view).style.getPropertyValue("--progress-duration")).toBe("1.2s");
    expect(bar(view).style.animationName).toBe("");
  });

  it("lets the deprecated flag decide only while motion is unsupplied", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "legacyShimmer", "off");
    expect(facts(view).shimmer).toBe(false);
    await chooseTo(view, "legacyShimmer", "on");
    expect(facts(view).shimmer).toBe(true);
    // motion answers first from here on.
    await chooseTo(view, "motion", "none");
    expect(facts(view).shimmer).toBe(false);
    expect(metricBarPropsOf({ motion: "none", legacyShimmer: "on" } as PlaygroundState))
      .toMatchObject({ motion: "none", showShimmer: true });
  });
});

/* ------------------------------------------------------------- class pass-through */

describe("the class hooks", { timeout: 30000 }, () => {
  it("reaches the fill, the caption and the reading", async () => {
    const view = open();
    await settle();
    await typeInto(view, "barClassName", "shadow-lg");
    expect(fillClass(view)).toContain("shadow-lg");
    await typeInto(view, "labelClassName", "text-white");
    expect(labelClass(view)).toContain("text-white");
    await typeInto(view, "wrapperClassName", "mx-auto");
    // With a caption there is a wrapper above the row, and it is the wrapper
    // that takes `className` — never the track.
    const wrapper = barWrap(view).firstElementChild;
    expect(wrapper?.className ?? "").toContain("mx-auto");
    expect(wrapper?.className ?? "").toContain("w-full");
    expect(facts(view).thickness).toBe("h-1.5");
  });

  it("leaves the props out of the element when the boxes are empty", async () => {
    const view = open();
    await settle();
    const wrapper = barWrap(view).firstElementChild;
    // Nothing of ours went in: the wrapper carries the width the wrapper
    // component applies for you and no class of the reader's.
    expect(wrapper?.className).toContain("w-full");
    expect(wrapper?.className ?? "").not.toMatch(/mx-auto|text-white|shadow-lg/);
    const props = metricBarPropsOf({} as PlaygroundState);
    expect(props.barClassName).toBeUndefined();
    expect(props.labelClassName).toBeUndefined();
    expect(props.className).toBeUndefined();
    expect(props.size).toBe("sm");
    expect(props.corner).toBe("full");
    expect(props.tone).toBe("blue");
  });
});

/* -------------------------------------------------------------------- honesty */

describe("what the control column is allowed to say", { timeout: 30000 }, () => {
  it("keeps every source citation out of the reader's labels", () => {
    const readerFacing: string[] = [];
    for (const group of GROUPS) readerFacing.push(group.title);
    for (const each of METRIC_BAR_CONFIG.fields) {
      readerFacing.push(each.label);
      readerFacing.push(...optionsOf(each).map((option) => option.label));
      const placeholder = (each as { placeholder?: string }).placeholder;
      if (placeholder) readerFacing.push(placeholder);
    }
    for (const label of Object.values(FACT_LABELS)) readerFacing.push(label);
    for (const row of factRowsOf(EMPTY_FACTS, "blue")) readerFacing.push(row.label, row.read);
    for (const text of readerFacing) {
      expect(hasCitation(text), text).toBe(false);
    }
  });

  it("promises no key the component never compares", () => {
    const keys = [
      ...BAR_KEYS.flatMap((binding) => binding.keys),
      ...BAR_KEYLESS.flatMap((binding) => binding.keys),
    ];
    expect(keys).toContain("Tab");
    expect(keys).not.toContain("ArrowRight");
    expect(BAR_KEYS).toHaveLength(1);
  });
});

/* --------------------------------------------------------------- the page */

describe("the page the stage sits in", { timeout: 30000 }, () => {
  it("opens with the header, the stage and the examples", async () => {
    const view = render(<MetricBarPage />);
    await settle();
    expect(view.container.querySelector("h1")?.textContent).toContain("Metric Bar");
    expect(view.container.querySelector(`[${ROOT_ATTR}]`)).not.toBeNull();
    const titles = Array.from(view.container.querySelectorAll("h3")).map(
      (node) => node.textContent ?? "",
    );
    for (const title of [
      "Sizes",
      "Tones",
      "The reading is display text",
      "Colour, and which prop gets there first",
      "Motion",
      "Work with no end in sight",
      "Straight through to Progress",
      "No caption at all",
    ]) {
      expect(titles).toContain(title);
    }
  });

  it("carries the API tables, the keyboard tables and the dictionary claim", async () => {
    const view = render(<MetricBarPage />);
    await settle();
    const headings = Array.from(view.container.querySelectorAll("h2")).map(
      (node) => node.textContent ?? "",
    );
    for (const title of BAR_TABLE_TITLES) {
      expect(headings).toContain(`API — ${title}`);
    }
    expect(headings.some((text) => text.includes("Accessibility"))).toBe(true);
    const text = view.container.textContent ?? "";
    expect(text).toContain(BAR_COPY.indeterminate);
    expect(text).toContain("Tab");
    expect(text).toContain("kit.metricBar");
    expect(text).toContain("animate-pulse");
  });
});
