import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { TabsPlayground } from "./TabsPlayground";
import { TabsPage } from "./TabsPage";
import { KEYBOARD, TABS_PROPS } from "./TabsPage";
import Keyboard from "./examples/Keyboard";
import { STAGE_CLASS } from "./tabsStage";

/**
 * The preview is this page’s claim: a real `role="tablist"` of tabs that rove,
 * select on the arrows, wire their panels by id and hand their actions to the
 * selected tab only. So these tests read the DOM the component produced — its
 * `role`s, `aria-*`s, ids and class hooks — rather than trusting the caption.
 *
 * What the browser owns and jsdom cannot show (focus-visible rings, real
 * scrolling) is not asserted; what the source writes into the markup is.
 */

afterEach(cleanup);

const open = (): ReturnType<typeof render> => {
  const view = render(<TabsPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `.${STAGE_CLASS.split(" ").join(".")}`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const tablist = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>('[role="tablist"]');
  if (!node) throw new Error("no tablist on the stage");
  return node;
};

const tabs = (view: ReturnType<typeof render>): HTMLButtonElement[] =>
  Array.from(tablist(view).querySelectorAll<HTMLButtonElement>('[role="tab"]'));

const tabById = (view: ReturnType<typeof render>, id: string): HTMLButtonElement => {
  const node = tabs(view).find((button) => button.id === `tab-${id}`);
  if (!node) throw new Error(`no tab with id tab-${id}`);
  return node;
};

const selectedId = (view: ReturnType<typeof render>): string => {
  const node = tabs(view).find((button) => button.getAttribute("aria-selected") === "true");
  return node?.id.replace(/^tab-/, "") ?? "";
};

const panels = (view: ReturnType<typeof render>): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>('[role="tabpanel"]'));

const readout = (view: ReturnType<typeof render>, which: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${which}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

/** The hairline spans a tablist draws between its tabs (:663-673). */
const dividers = (view: ReturnType<typeof render>): NodeListOf<HTMLElement> =>
  tablist(view).querySelectorAll<HTMLElement>(
    'span[aria-hidden="true"][class*="w-[2px]"], span[aria-hidden="true"][class*="h-[2px]"]',
  );

/**
 * The element `baseList` styles (:529-541, applied at :681): the wrapper around
 * the tab lane, which is where `justify` and `listClassName` actually land. A
 * vertical bar builds its column without it (:768-779), which is why
 * `listClassName` is horizontal-only.
 */
const barWrap = (view: ReturnType<typeof render>): HTMLElement | null =>
  Array.from(stage(view).querySelectorAll("div")).find(
    (node) =>
      node.contains(tablist(view)) &&
      node.className.includes("z-10") &&
      node.className.includes("flex-shrink-0"),
  ) ?? null;

const actionButtons = (view: ReturnType<typeof render>): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>('[id="tab-item-actions-end"] button'));

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] => {
  // `Control` renders one leaf <span> per label above one control (:282-284), so
  // the label is matched on a childless node — a group container whose whole text
  // happens to equal a lone field’s label would otherwise answer for it and hand
  // the click to some other control in the group.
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

const controlBox = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((box) => box.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const box = controlBox(view, label);
  if (!box) throw new Error(`no control labelled "${label}" in the controls`);
  return box;
};

const hasField = (view: ReturnType<typeof render>, label: string): boolean =>
  controlBox(view, label) !== undefined;

/** A choice, however the chrome chose to render it: a `MultiToggle` or a `Select`. */
const choose = (view: ReturnType<typeof render>, label: string, value: string): void => {
  const box = fieldBox(view, label);
  const select = box.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (node) =>
        node.textContent?.trim() === value || node.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? value },
    });
    return;
  }
  const button = Array.from(box.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: ReturnType<typeof render>, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
): void => {
  const box = fieldBox(view, label);
  const field = box.querySelector("input, textarea");
  if (!field) throw new Error(`no text box for "${label}"`);
  fireEvent.change(field, { target: { value } });
};

const showCode = (view: ReturnType<typeof render>): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const VARIANT = "Variant";
const ORIENTATION = "Orientation";
const JUSTIFY = "Justify — how a horizontal bar distributes its tabs";
const FULL_WIDTH = "Full width — every tab takes an equal share";
const DIVIDERS = "Dividers — a hairline between the tabs";
const BASELINE = "Hide the underline’s baseline";
const OWNER = "Who owns the selected tab";
const VALUE = "Selected tab — the id passed back as value";
const START_ON = "Start on — where the uncontrolled bar opens";
const REPORT = "Report the selection — the snippet wires onChange to that state";
const RESELECT = "allowReselect — re-clicking the selected tab reports again";
const PANELS = "Panels — content below the bar";
const TRAILING = "Trailing chip on Analytics — rendered outside the tab button";
const DISABLED = "Disabled tab";
const ACTIONS = "Actions on the selected tab";
const PRESSED = "Press one action — it reports aria-pressed";
const VIBRANCY = "Vibrancy — how much the backdrop is blurred";
const SPECULAR = "Specular — the highlight painted over the fill";
const CORNER = "Corner — the glass pills only";
const PREFIX = "panelIdPrefix — the prefix on every panel id";
const CLASS_NAME = "className — added to the root";
const LIST_CLASS = "listClassName — added to the horizontal tablist";
const PANEL_CLASS = "panelClassName — added to the visible panel";

describe("Tabs preview — the bar is a tablist", () => {
  it("mounts four tabs the fixture declares, and says so in the code", () => {
    const view = open();
    expect(tabs(view)).toHaveLength(4);
    expect(tablist(view).getAttribute("role")).toBe("tablist");
    // `aria-orientation` is emitted always, not only when vertical (:698).
    expect(tablist(view).getAttribute("aria-orientation")).toBe("horizontal");
    expect(tabs(view).map((node) => node.id)).toEqual([
      "tab-deployments",
      "tab-analytics",
      "tab-alerts",
      "tab-activity",
    ]);
    expect(showCode(view)).toContain('id: "activity"');
  });

  it("runs a roving tabindex, so the selection is one tab stop", () => {
    const view = open();
    expect(selectedId(view)).toBe("deployments");
    expect(tabById(view, "deployments").tabIndex).toBe(0);
    expect(tabById(view, "analytics").tabIndex).toBe(-1);
    expect(tabs(view).filter((node) => node.tabIndex === 0)).toHaveLength(1);
    // The honest wrinkle the page names: the container is focusable too (:697).
    expect(tablist(view).getAttribute("tabIndex")).toBe("0");
  });

  it("follows the click, the readout and the code all at once", () => {
    const view = open();
    fireEvent.click(tabById(view, "alerts"));
    expect(selectedId(view)).toBe("alerts");
    expect(tabById(view, "alerts").tabIndex).toBe(0);
    expect(readout(view, "selected")).toContain("Alerts");
    expect(readout(view, "event")).toContain("Alerts");
  });

  it("re-selecting the selected tab reports nothing until allowReselect is on", () => {
    const view = open();
    fireEvent.click(tabById(view, "analytics"));
    const seen = readout(view, "event");
    fireEvent.click(tabById(view, "analytics"));
    expect(readout(view, "event")).toBe(seen);
    flip(view, RESELECT);
    fireEvent.click(tabById(view, "analytics"));
    expect(readout(view, "event")).toContain("Analytics");
  });

  it("keeps the caption free of source line numbers", () => {
    const view = open();
    choose(view, VARIANT, "Glass");
    expect(caption(view)).toContain("glass variant");
    expect(caption(view)).not.toContain("(:");
  });
});

describe("Tabs preview — the keyboard the page promises", () => {
  const press = (view: ReturnType<typeof render>, key: string) =>
    fireEvent.keyDown(tablist(view), { key });

  it("selects with the arrows — automatic activation, not focus movement", () => {
    const view = open();
    press(view, "ArrowRight");
    expect(selectedId(view)).toBe("analytics");
    expect(readout(view, "event")).toContain("Analytics");
    press(view, "ArrowLeft");
    expect(selectedId(view)).toBe("deployments");
  });

  it("counts the vertical arrows as the forward keys in a vertical bar", () => {
    const view = open();
    choose(view, ORIENTATION, "Vertical");
    expect(tablist(view).getAttribute("aria-orientation")).toBe("vertical");
    press(view, "ArrowDown");
    expect(selectedId(view)).toBe("analytics");
    // And the horizontal pair still works there — both axes are bound (:435-440).
    press(view, "ArrowRight");
    expect(selectedId(view)).toBe("alerts");
  });

  it("jumps with Home and End and wraps at the ends", () => {
    const view = open();
    press(view, "End");
    expect(selectedId(view)).toBe("activity");
    // The end wraps, it does not stop.
    press(view, "ArrowRight");
    expect(selectedId(view)).toBe("deployments");
    fireEvent.click(tabById(view, "analytics"));
    press(view, "Home");
    expect(selectedId(view)).toBe("deployments");
    expect(tabById(view, "deployments").tabIndex).toBe(0);
  });

  it("steps over the disabled tab in both directions", () => {
    const view = open();
    choose(view, DISABLED, "Analytics");
    const disabled = tabById(view, "analytics");
    expect(disabled.disabled).toBe(true);
    expect(disabled.tabIndex).toBe(-1);
    press(view, "ArrowRight");
    expect(selectedId(view)).toBe("alerts");
    press(view, "ArrowLeft");
    expect(selectedId(view)).toBe("deployments");
  });

  it("leaves a click on the disabled tab inert", () => {
    const view = open();
    choose(view, DISABLED, "Alerts");
    const before = readout(view, "event");
    fireEvent.click(tabById(view, "alerts"));
    expect(selectedId(view)).toBe("deployments");
    expect(readout(view, "event")).toBe(before);
  });

  it("activates a tab with the keys a button already answers to", () => {
    const view = open();
    // Tabs installs no handler for these (:617 is a click); the browser converts
    // Enter/Space on a <button> into that click, which jsdom does not — so what
    // is checkable here is that the tab is such a button at all.
    const node = tabById(view, "analytics");
    expect(node.tagName).toBe("BUTTON");
    expect(node.getAttribute("type")).toBe("button");
    fireEvent.click(node);
    expect(selectedId(view)).toBe("analytics");
  });
});

describe("Tabs preview — panels are wired by id", () => {
  it("links tab to panel and panel back to tab", () => {
    const view = open();
    const tab = tabById(view, "deployments");
    expect(tab.getAttribute("aria-controls")).toBe("tab-panel-deployments");
    const panel = panels(view).find((node) => node.id === "tab-panel-deployments");
    expect(panel).toBeDefined();
    expect(panel?.getAttribute("role")).toBe("tabpanel");
    expect(panel?.getAttribute("aria-labelledby")).toBe("tab-deployments");
  });

  it("keeps inactive panels mounted but out of the tree", () => {
    const view = open();
    const hidden = panels(view).find((node) => node.id === "tab-panel-analytics");
    expect(hidden).toBeDefined();
    expect(hidden?.hasAttribute("hidden")).toBe(true);
    expect(hidden?.getAttribute("aria-hidden")).toBe("true");
    expect(hidden?.className).toContain("hidden");
    expect(
      panels(view).filter((node) => node.getAttribute("aria-hidden") === "false"),
    ).toHaveLength(1);
  });

  it("drops aria-controls entirely when a tab has no panel", () => {
    const view = open();
    flip(view, PANELS);
    expect(panels(view)).toHaveLength(0);
    for (const node of tabs(view)) {
      expect(node.hasAttribute("aria-controls")).toBe(false);
    }
    expect(showCode(view)).not.toContain("panel:");
  });

  it("follows panelIdPrefix into both halves of the link", () => {
    const view = open();
    typeInto(view, PREFIX, "sheet");
    expect(tabById(view, "alerts").getAttribute("aria-controls")).toBe("sheet-alerts");
    expect(panels(view).some((node) => node.id === "sheet-alerts")).toBe(true);
  });
});

describe("Tabs preview — the selected tab’s actions", () => {
  it("puts the actions beside the selected tab, each named by its label", () => {
    const view = open();
    const buttons = actionButtons(view);
    expect(buttons.map((node) => node.getAttribute("aria-label"))).toEqual([
      "Create release",
      "Sync status",
    ]);
    expect(buttons[1].hasAttribute("aria-pressed")).toBe(false);
  });

  it("marks a pressed action, and unmarks it", () => {
    const view = open();
    flip(view, PRESSED);
    const pressed = actionButtons(view).filter(
      (node) => node.getAttribute("aria-pressed") === "true",
    );
    expect(pressed).toHaveLength(1);
    flip(view, PRESSED);
    expect(
      actionButtons(view).filter((node) => node.hasAttribute("aria-pressed")),
    ).toHaveLength(0);
  });

  it("renders a custom node verbatim, with no button and no name invented", () => {
    const view = open();
    choose(view, ACTIONS, "Custom node");
    expect(actionButtons(view)).toHaveLength(0);
    const lane = stage(view).querySelector('[id="tab-item-actions-end"]');
    expect(lane?.textContent).toContain("Failing only");
    expect(showCode(view)).toContain("node: <span");
  });

  it("hides the lane when the selected tab has no actions", () => {
    const view = open();
    expect(actionButtons(view)).toHaveLength(2);
    fireEvent.click(tabById(view, "alerts"));
    // The lane belongs to the selected tab; a tab with no actions prints no lane.
    expect(stage(view).querySelector('[id="tab-item-actions-end"]')).toBeNull();
    expect(tabById(view, "alerts").querySelector("button")).toBeNull();
  });

  it("names the actions’ own tone and its no-op cap, honestly", () => {
    const view = open();
    const lane = stage(view).querySelector<HTMLElement>('[id="tab-item-actions-end"]');
    expect(lane?.className).toContain("text-blue-600");
    // The lane’s ScrollArea asks for a 20% cap with a class the kit’s stylesheet
    // never defines (:713, against styles.css:1073-1078) — so the class is on the
    // DOM and does nothing, which is exactly what the page says.
    expect(
      stage(view).querySelector('[class*="max-w-tab-actions"]'),
    ).not.toBeNull();
  });
});

describe("Tabs preview — what the knobs write into the markup", () => {
  it("paints dividers only where the component paints them", () => {
    const view = open();
    flip(view, DIVIDERS);
    // The dividers are the hairline spans between tabs (:663-673); an icon and a
    // badge are aria-hidden too, so the count is of the spans, not of everything
    // the bar hides from a screen reader.
    expect(dividers(view)).toHaveLength(3);
    choose(view, VARIANT, "Soft");
    expect(hasField(view, DIVIDERS)).toBe(false);
    expect(dividers(view)).toHaveLength(0);
  });

  it("layers the glass blur, the ring and the specular only on the glass pair", () => {
    const view = open();
    choose(view, VARIANT, "Liquid glass");
    expect(hasField(view, VIBRANCY)).toBe(true);
    expect(tabById(view, "deployments").className).toContain("backdrop-blur-2xl");
    expect(tabById(view, "deployments").className).toContain("ring-blue-400/60");
    expect(hasField(view, CORNER)).toBe(true);
    choose(view, VARIANT, "Glass");
    expect(tabById(view, "deployments").className).toContain("backdrop-blur-sm");
    choose(view, VARIANT, "Soft");
    expect(tabById(view, "deployments").className).not.toContain("backdrop-blur");
    expect(hasField(view, VIBRANCY)).toBe(false);
    expect(hasField(view, CORNER)).toBe(false);
  });

  it("adds the specular as a decorative layer, not a reader’s element", () => {
    const view = open();
    choose(view, VARIANT, "Glass");
    expect(hasField(view, SPECULAR)).toBe(true);
    choose(view, SPECULAR, "Classic");
    const layers = tabById(view, "deployments").querySelectorAll(
      '[aria-hidden="true"]',
    );
    expect(layers.length).toBeGreaterThan(0);
    expect(tabById(view, "deployments").querySelector(".pointer-events-none")).not.toBeNull();
  });

  it("stretches the tabs across the bar on full width", () => {
    const view = open();
    expect(tabById(view, "analytics").className).not.toContain("flex-1");
    flip(view, FULL_WIDTH);
    expect(tabById(view, "analytics").className).toContain("flex-1");
  });

  it("sends justify to the horizontal list only", () => {
    const view = open();
    choose(view, JUSTIFY, "Between");
    expect(barWrap(view)?.className).toContain("justify-between");
    choose(view, ORIENTATION, "Vertical");
    expect(hasField(view, JUSTIFY)).toBe(false);
  });

  it("gives the trailing chip room without putting it inside the button", () => {
    const view = open();
    flip(view, TRAILING);
    const button = tabById(view, "analytics");
    expect(button.className).toContain("pr-10");
    expect(button.textContent).not.toContain("Draft");
    const wrapper = button.parentElement;
    expect(wrapper?.textContent).toContain("Draft");
  });

  it("carries the class hooks to the layers they belong to", () => {
    const view = open();
    typeInto(view, CLASS_NAME, "shadow-test");
    expect(stage(view).querySelector(".shadow-test")).not.toBeNull();
    typeInto(view, LIST_CLASS, "list-test");
    expect(barWrap(view)?.className).toContain("list-test");
    typeInto(view, PANEL_CLASS, "panel-test");
    expect(
      panels(view).some((node) => node.className.includes("panel-test")),
    ).toBe(true);
  });

  it("leaves listClassName unread in a vertical bar, as the page says", () => {
    const view = open();
    typeInto(view, LIST_CLASS, "list-test");
    expect(barWrap(view)?.className).toContain("list-test");
    choose(view, ORIENTATION, "Vertical");
    // The vertical column builds its own classes (:768-779) and never reads the
    // prop, so the hook the reader typed is simply nowhere in the bar.
    expect(barWrap(view)).toBeNull();
    expect(stage(view).querySelector('[class*="list-test"]')).toBeNull();
  });

  it("withdraws the underline’s container, and the switch once a container is supplied", () => {
    const view = open();
    expect(hasField(view, BASELINE)).toBe(true);
    choose(view, VARIANT, "Soft");
    expect(hasField(view, BASELINE)).toBe(false);
  });
});

describe("Tabs preview — who owns the selection", () => {
  it("opens controlled on the tab the picker names and keeps moving", () => {
    const view = open();
    choose(view, OWNER, "Controlled");
    choose(view, VALUE, "Alerts");
    expect(selectedId(view)).toBe("alerts");
    fireEvent.click(tabById(view, "activity"));
    expect(selectedId(view)).toBe("activity");
    expect(selectedId(view)).toBe("activity");
    // Code last: switching the view unmounts the stage.
    expect(showCode(view)).toContain('const [active, setActive] = useState("alerts");');
  });

  it("stops reporting when the reader takes the handler away", () => {
    const view = open();
    choose(view, OWNER, "Controlled");
    choose(view, VALUE, "Analytics");
    flip(view, REPORT);
    // The bar still moves: the stage keeps its own listener so the reader can
    // see a controlled bar respond at all.
    fireEvent.click(tabById(view, "alerts"));
    expect(selectedId(view)).toBe("alerts");
    expect(showCode(view)).not.toContain("onChange");
  });

  it("seeds an uncontrolled bar with defaultValue", () => {
    const view = open();
    choose(view, START_ON, "Activity");
    expect(selectedId(view)).toBe("activity");
    expect(caption(view)).toContain("Uncontrolled");
    expect(caption(view)).toContain("Activity");
  });

  it("shows the ownership note the config promised", () => {
    const view = open();
    expect(caption(view)).toContain("Uncontrolled");
    choose(view, OWNER, "Controlled");
    expect(caption(view)).toContain("Controlled");
  });
});

describe("Tabs preview — the API table and the keyboard table", () => {
  it("documents every prop the tag can print", () => {
    const view = render(<TabsPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    choose(view, VARIANT, "Glass");
    choose(view, OWNER, "Controlled");
    const code = showCode(view);
    const printed = Array.from(code.matchAll(/<Tabs\b([\s\S]*?)\/>/g))[0]?.[1] ?? "";
    const names = Array.from(printed.matchAll(/(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)=/g)).map(
      (match) => match[1],
    );
    const documented = new Set(TABS_PROPS.map((prop) => prop.name));
    for (const name of names) {
      expect(documented.has(name), `${name} printed but undocumented`).toBe(true);
    }
    expect(names).toContain("items");
  });

  it("renders one keyboard row per binding the source has", () => {
    // The tables are page furniture, so the page is what is rendered here.
    const view = render(<TabsPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    const rows = Array.from(view.container.querySelectorAll("tbody tr"));
    const keyboardRows = rows.filter((row) => row.querySelector("kbd"));
    expect(keyboardRows.length).toBeGreaterThanOrEqual(KEYBOARD.length);
    // The Key cell, not the whole row: the Function cell quotes keys in prose,
    // and those <kbd>s are commentary, not the binding.
    const keys = keyboardRows.map(
      (row) => row.querySelector("td")?.textContent?.trim() ?? "",
    );
    for (const binding of KEYBOARD) {
      expect(keys).toContain(binding.keys.join("+"));
    }
  });
});

describe("Tabs example — Keyboard", () => {
  it("counts the reports an arrow brings", () => {
    const view = render(<Keyboard />);
    const list = view.container.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) throw new Error("the example rendered no tablist");
    const live = () =>
      Array.from(view.container.querySelectorAll("p"))
        .find((node) => node.getAttribute("aria-live") === "polite")
        ?.textContent?.trim() ?? "";
    expect(live()).toContain("0 reports");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    // `Network` is disabled, so the next tab is Storage — and it reported.
    expect(live()).toContain("1 report — “storage”");
    fireEvent.keyDown(list, { key: "End" });
    expect(live()).toContain("2 reports — “logs”");
    // allowReselect is on, so wrapping onto the tab in hand still reports.
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(live()).toContain("3 reports — “overview”");
  });
});
