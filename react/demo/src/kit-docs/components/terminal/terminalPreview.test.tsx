import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { Mock } from "vitest";
import { TerminalPlayground } from "./TerminalPlayground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import type { PlaygroundField } from "../../shared/playground";
import { terminalConfig } from "./terminalPlayground";
import {
  CAPTION_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  SURFACE_REPORT,
  TABS_REPORT,
  TERMINAL_PROPS,
  TRANSCRIPTS,
  VIEWPORT_REPORT,
  addButtonIn,
  closeButtonsIn,
  closeLabelsIn,
  emptyOf,
  metadataOf,
  panelClass,
  panelOf,
  panelStyle,
  schemeOf,
  selectedLabel,
  sessionsOf,
  transcriptOf,
  viewportsIn,
  viewportLabelsIn,
} from "./terminalFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: a knob is moved, a switch is flipped,
 * a tab is focused and its arrows pressed — and the three hidden spans beside the card
 * are read back, together with what the fake engine was handed.
 *
 * The engine is mocked at the kit's own seam (`components/Terminal/engine`), which is
 * also the honest way to test this component: everything asserted here is what the kit
 * itself does — mounting, sizing, wiring callbacks, disposing — and none of it is
 * xterm's rendering, which jsdom cannot do and this page does not claim.
 * ------------------------------------------------------------------------- */

interface FakeAddon {
  fit: Mock;
}

interface FakeTerminal {
  options: Record<string, unknown>;
  ctor: Record<string, unknown> | undefined;
  addons: FakeAddon[];
  write: Mock;
  writeln: Mock;
  clear: Mock;
  reset: Mock;
  focus: Mock;
  dispose: Mock;
  open: Mock;
  onInput?: (data: string) => void;
  resizeCb?: (size: { cols: number; rows: number }) => void;
}

const mock = vi.hoisted(() => ({
  instances: [] as unknown[],
  fail: false,
}));

vi.mock("../../../../../src/components/Terminal/engine", () => ({
  loadTerminalEngine: async () => {
    if (mock.fail) throw new Error("the CDN refused");
    return {
      Terminal: class {
        options: Record<string, unknown> = {};
        ctor: Record<string, unknown> | undefined;
        rows = 24;
        cols = 80;
        buffer = { active: { baseY: 0, viewportY: 0 } };
        addons: FakeAddon[] = [];
        write = vi.fn();
        writeln = vi.fn();
        clear = vi.fn();
        reset = vi.fn();
        focus = vi.fn();
        dispose = vi.fn();
        open = vi.fn();
        loadAddon = vi.fn((addon: FakeAddon) => {
          this.addons.push(addon);
        });
        scrollToLine = vi.fn();
        onInput?: (data: string) => void;
        resizeCb?: (size: { cols: number; rows: number }) => void;
        constructor(init?: Record<string, unknown>) {
          this.ctor = init;
          mock.instances.push(this);
        }
        onData(callback: (data: string) => void) {
          this.onInput = callback;
          return { dispose: vi.fn() };
        }
        onScroll() {
          return { dispose: vi.fn() };
        }
        onWriteParsed() {
          return { dispose: vi.fn() };
        }
        onResize(callback: (size: { cols: number; rows: number }) => void) {
          this.resizeCb = callback;
          return { dispose: vi.fn() };
        }
      },
      FitAddon: class {
        fit = vi.fn();
      },
    };
  },
}));

afterEach(() => {
  cleanup();
  // Both leaks are test bugs, not component behaviour: an engine created by the test
  // before this one, and a CDN that was told to refuse and never told to start again.
  mock.instances.length = 0;
  mock.fail = false;
});

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<TerminalPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage");
  return node;
};

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const surfaceSaid = (view: View): string => report(view, SURFACE_REPORT);
const tabsSaid = (view: View): string => report(view, TABS_REPORT);
const viewportSaid = (view: View): string => report(view, VIEWPORT_REPORT);

const caption = (view: View): string =>
  root(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: View): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const field = (id: string): PlaygroundField => {
  const found = terminalConfig.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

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

const onStage = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const choose = (view: View, id: string, wanted: string): void => {
  const picked = field(id);
  const options = picked.kind === "choice" ? picked.options : [];
  if (options.length === 0) throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (view: View, id: string, wanted: string): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const type = (view: View, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a box`);
  fireEvent.change(node, { target: { value } });
};

const numberTo = (view: View, id: string, value: number): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!node) throw new Error(`${id} is not a number box`);
  fireEvent.change(node, { target: { value: String(value) } });
};

/** The engines created since `mark`, which is how a test talks about this render only. */
const created = (mark: number): FakeTerminal[] =>
  mock.instances.slice(mark) as unknown as FakeTerminal[];
const mark = (): number => mock.instances.length;
const last = (count: number): FakeTerminal[] =>
  mock.instances.slice(-count) as unknown as FakeTerminal[];

/* --------------------------------------------------------- the standalone card */

describe("the standalone card", () => {
  it("renders the card and its viewport out of the kit alone", async () => {
    const view = open();
    await settle();
    expect(panelOf(root(view))?.tagName).toBe("SECTION");
    expect(root(view).querySelector('[data-slot="scrollarea"]') === null).toBe(false);
    const [grid] = viewportsIn(root(view));
    expect(grid.getAttribute("role")).toBe("group");
    expect(grid.getAttribute("aria-label")).toBe("Terminal");
  });

  it("mounts one engine on demand and opens it into the viewport it rendered", async () => {
    const view = open();
    await settle();
    const [terminal] = last(1);
    expect(mock.instances.length).toBe(1);
    expect(terminal.open.mock.calls[0]?.[0]).toBe(viewportsIn(root(view))[0]);
    expect(terminal.ctor).toEqual({ allowTransparency: true });
  });

  it("writes the transcript once, and does not write it again when a knob moves", async () => {
    const view = open();
    await settle();
    const [terminal] = last(1);
    expect(terminal.write).toHaveBeenCalledTimes(1);
    expect(terminal.write.mock.calls[0]?.[0]).toBe(transcriptOf("build").text);
    flip(view, "readOnly");
    await settle();
    expect(terminal.write).toHaveBeenCalledTimes(1);
  });

  it("writes nothing at all when the card was handed nothing", async () => {
    const view = open();
    await settle();
    const before = mark();
    await chooseTo(view, "transcript", "none");
    const [terminal] = created(before);
    expect(terminal.write.mock.calls.length).toBe(0);
  });

  it("gives the engine the kit's own settings before anything else", async () => {
    open();
    await settle();
    const [terminal] = last(1);
    expect(terminal.options.screenReaderMode).toBe(true);
    expect(terminal.options.fontSize).toBe(14);
    expect(terminal.options.scrollback).toBe(5000);
    expect(terminal.options.cursorBlink).toBe(true);
    expect(terminal.options.disableStdin).toBe(false);
    expect(String(terminal.options.fontFamily)).toContain("monospace");
  });

  it("puts the caller's settings on top of them and leaves the rest alone", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "optionsPreset", "large");
    // A preset is not a remount: the same engine is handed new options, which is how a
    // running session changes its font without losing its scrollback.
    const [terminal] = last(1);
    expect(terminal.options.fontSize).toBe(18);
    expect(terminal.options.screenReaderMode).toBe(true);
    expect(terminal.options.scrollback).toBe(5000);
    expect(terminal.options.cursorBlink).toBe(true);
  });

  it("keeps readOnly out of the caller's reach, even from options", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "optionsPreset", "compact");
    flip(view, "readOnly");
    await settle();
    const [terminal] = last(1);
    expect(terminal.options.fontSize).toBe(12);
    expect(terminal.options.disableStdin).toBe(true);
  });

  it("routes typed bytes to the page and adds no echo of its own", async () => {
    const view = open();
    await settle();
    const [terminal] = last(1);
    act(() => {
      terminal.onInput?.("ls -l\r");
    });
    await settle();
    expect(viewportSaid(view)).toContain("last bytes ls -l\\r from the card");
    expect(viewportsIn(root(view))[0].textContent ?? "").toBe("");
  });

  it("says what the grid settled at once xterm reports a size", async () => {
    const view = open();
    await settle();
    const [terminal] = last(1);
    act(() => {
      terminal.resizeCb?.({ cols: 100, rows: 30 });
    });
    await settle();
    expect(viewportSaid(view)).toContain("100 columns by 30 rows in the card");
  });

  it("names the failure when the engine never arrives, and still renders the card", async () => {
    mock.fail = true;
    const view = open();
    await settle();
    expect(panelOf(root(view))?.tagName).toBe("SECTION");
    expect(viewportsIn(root(view)).length).toBe(1);
    expect(viewportSaid(view)).toContain("the engine failed");
    expect(viewportSaid(view)).toContain("the card: the CDN refused");
    expect(viewportSaid(view)).toContain("0 sessions reported ready");
  });

  it("reports the session ready exactly once", async () => {
    const view = open();
    await settle();
    expect(viewportSaid(view)).toContain("1 session reported ready");
    numberTo(view, "height", 240);
    await settle();
    expect(viewportSaid(view)).toContain("1 session reported ready");
  });

  it("sets the height on the card, not on the grid", async () => {
    const view = open();
    await settle();
    expect(panelStyle(root(view))).toContain("height: 320px");
    numberTo(view, "height", 200);
    await settle();
    expect(panelStyle(root(view))).toContain("height: 200px");
    expect(viewportsIn(root(view))[0].getAttribute("style") ?? "").not.toContain("height");
  });

  it("names the viewport what the page named it", async () => {
    const view = open();
    await settle();
    type(view, "ariaLabel", "Build output");
    await settle();
    expect(viewportLabelsIn(root(view))).toEqual(["Build output"]);
  });
});

/* ------------------------------------------------------------------ the palette */

describe("the palette", () => {
  it("follows the page by default and sets nothing but the attribute", async () => {
    const view = open();
    await settle();
    expect(schemeOf(root(view))).toBe("auto");
    expect(surfaceSaid(view)).toContain("scheme auto");
    expect(surfaceSaid(view)).toContain("color-scheme unset");
    expect(surfaceSaid(view)).toContain("dark absent");
    const [terminal] = last(1);
    expect((terminal.options.theme as Record<string, unknown>).foreground).toBe("#1e293b");
  });

  it("pins dark alone, and brings the dark class with it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "scheme", "dark");
    expect(schemeOf(root(view))).toBe("dark");
    expect(panelClass(root(view)).split(/\s+/)).toContain("dark");
    expect(surfaceSaid(view)).toContain("dark on the card");
    expect(panelStyle(root(view))).toContain("color-scheme: dark");
    const [terminal] = last(1);
    expect((terminal.options.theme as Record<string, unknown>).foreground).toBe("#e2e8f0");
  });

  it("pins light without darkening anything", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "scheme", "light");
    expect(schemeOf(root(view))).toBe("light");
    expect(panelClass(root(view)).split(/\s+/)).not.toContain("dark");
    expect(panelStyle(root(view))).toContain("color-scheme: light");
  });

  it("merges a caller's palette over the scheme's own instead of replacing it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "themePreset", "night");
    const [terminal] = last(1);
    const theme = terminal.options.theme as Record<string, unknown>;
    expect(theme.green).toBe("#00ff9c");
    expect(theme.background).toBe("#0a0f14");
    expect(theme.foreground).toBe("#1e293b");
    // The palette's own background, as the browser really spells it.
    expect(viewportsIn(root(view))[0].getAttribute("style") ?? "").toContain(
      "background-color: rgb(10, 15, 20)",
    );
  });

  it("lets a palette carry the fill the card itself stays transparent about", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "themePreset", "paper");
    const [terminal] = last(1);
    const theme = terminal.options.theme as Record<string, unknown>;
    expect(theme.background).toBe("#fdf6e3");
    expect(theme.cursor).toBe("#b45309");
    expect(viewportsIn(root(view))[0].getAttribute("style") ?? "").toContain(
      "background-color: rgb(253, 246, 227)",
    );
  });

  it("puts the glass knobs to work only on a surface you can see through", async () => {
    const view = open();
    await settle();
    expect(panelClass(root(view))).not.toContain("backdrop-blur");
    await chooseTo(view, "variant", "glass");
    expect(panelClass(root(view))).toContain("backdrop-blur");
    expect(surfaceSaid(view)).toContain("wearing backdrop-blur");
    await chooseTo(view, "specularMode", "halo");
    expect(panelClass(root(view))).toContain("backdrop-blur");
  });

  it("replaces the hairline the tone drew with the hue it was given", async () => {
    const view = open();
    await settle();
    expect(surfaceSaid(view)).toContain("edge border-neutral-200");
    await chooseTo(view, "borderColor", "slate");
    expect(surfaceSaid(view)).toContain("edge border-slate-300");
    expect(panelClass(root(view))).not.toContain("border-neutral-200");
  });

  it("only asks for a fill hue of a variant that paints one", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "backgroundColor")).toBe(false);
    expect(surfaceSaid(view)).toContain("fill [--ui-surface-color:var(--color-white)]");
    await chooseTo(view, "variant", "tonal");
    expect(onStage(view, "backgroundColor")).toBe(true);
    await chooseTo(view, "backgroundColor", "amber");
    expect(surfaceSaid(view)).toContain("--color-amber-200");
  });

  it("caps the width and adds the classes the page hands over", async () => {
    const view = open();
    await settle();
    type(view, "maxWidth", "42rem");
    type(view, "className", "shadow-2xl");
    await settle();
    expect(panelStyle(root(view))).toContain("max-width: 42rem");
    expect(panelClass(root(view))).toContain("shadow-2xl");
  });
});

/* ---------------------------------------------------------------------- the deck */

describe("the deck of sessions", () => {
  const toDeck = async (): Promise<View> => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "deck");
    return view;
  };

  it("draws a tab per session and selects the first of the list", async () => {
    const view = await toDeck();
    const tabs = root(view).querySelectorAll('button[role="tab"]');
    expect(tabs.length).toBe(2);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[0].getAttribute("tabindex")).toBe("0");
    expect(tabs[1].getAttribute("tabindex")).toBe("-1");
    expect(tabsSaid(view)).toContain("2 tabs");
    expect(tabsSaid(view)).toContain("1 of 2 panels hidden");
  });

  it("keeps every session mounted, hidden rather than unmounted", async () => {
    const view = await toDeck();
    expect(root(view).querySelectorAll('div[role="tabpanel"]').length).toBe(2);
    expect(root(view).querySelectorAll('div[role="tabpanel"][hidden]').length).toBe(1);
    expect(viewportLabelsIn(root(view))).toEqual(sessionsOf("two").map((s) => s.label));
  });

  it("gives both engines to the page, and hides one from the reader only", async () => {
    const view = await toDeck();
    expect(last(2).length).toBe(2);
    const before = last(2).map((terminal) => terminal.dispose.mock.calls.length);
    fireEvent.click(root(view).querySelectorAll('button[role="tab"]')[1]);
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[1].label);
    expect(last(2).map((terminal) => terminal.dispose.mock.calls.length)).toEqual(before);
  });

  it("names the strip for a screen reader, and the viewports for their own sessions", async () => {
    const view = await toDeck();
    const group = Array.from(root(view).querySelectorAll('div[role="group"]')).find((node) =>
      node.querySelector(".kit-terminal-tabs"),
    );
    expect(group?.getAttribute("aria-label")).toBe("Terminal sessions");
    type(view, "sessionsLabel", "Panes on this machine");
    await settle();
    expect(
      Array.from(root(view).querySelectorAll('div[role="group"]'))
        .find((node) => node.querySelector(".kit-terminal-tabs"))
        ?.getAttribute("aria-label"),
    ).toBe("Panes on this machine");
  });

  it("moves the selection with the arrows the tab list really answers", async () => {
    const view = await toDeck();
    const list = root(view).querySelector('[role="tablist"]');
    fireEvent.keyDown(list as Element, { key: "ArrowRight" });
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[1].label);
    fireEvent.keyDown(list as Element, { key: "ArrowLeft" });
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[0].label);
    fireEvent.keyDown(list as Element, { key: "End" });
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[1].label);
    fireEvent.keyDown(list as Element, { key: "Home" });
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[0].label);
  });

  it("wraps at both ends of a strip of two", async () => {
    const view = await toDeck();
    const list = root(view).querySelector('[role="tablist"]');
    fireEvent.keyDown(list as Element, { key: "ArrowLeft" });
    await settle();
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[1].label);
  });

  it("leaves a strip of one where it is, because there is nowhere to go", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "single");
    const list = root(view).querySelector('[role="tablist"]');
    fireEvent.keyDown(list as Element, { key: "ArrowRight" });
    await settle();
    expect(root(view).querySelectorAll('button[role="tab"]').length).toBe(1);
    expect(selectedLabel(root(view))).toBe(sessionsOf("single")[0].label);
  });

  it("shows the add button only when there is something to do with it", async () => {
    const view = await toDeck();
    expect(addButtonIn(root(view), "New terminal") === null).toBe(false);
    flip(view, "addButton");
    await settle();
    expect(addButtonIn(root(view), "New terminal") === null).toBe(true);
    expect(tabsSaid(view)).toContain("no add button");
    flip(view, "addButton");
    await settle();
    expect(addButtonIn(root(view), "New terminal") === null).toBe(false);
  });

  it("names the add button whatever the page called it", async () => {
    const view = await toDeck();
    type(view, "addLabel", "Attach a shell");
    await settle();
    expect(addButtonIn(root(view), "Attach a shell") === null).toBe(false);
  });

  it("names each close button after the session it would close", async () => {
    const view = await toDeck();
    expect(closeLabelsIn(root(view))).toEqual([
      `Close terminal: ${sessionsOf("two")[0].label}`,
      `Close terminal: ${sessionsOf("two")[1].label}`,
    ]);
  });

  it("leaves no close button on a session that says it cannot be closed", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "locked");
    expect(closeButtonsIn(root(view)).length).toBe(1);
    expect(closeLabelsIn(root(view))[0]).toBe(`Close terminal: ${sessionsOf("locked")[1].label}`);
  });

  it("takes every close button away when the page will not close anything", async () => {
    const view = await toDeck();
    flip(view, "closeButton");
    await settle();
    expect(closeButtonsIn(root(view)).length).toBe(0);
    expect(tabsSaid(view)).toContain("no close button anywhere");
  });

  it("prints the active session's metadata beside the tabs", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "three");
    expect(metadataOf(root(view))?.textContent).toBe("zsh");
    fireEvent.click(root(view).querySelectorAll('button[role="tab"]')[2]);
    await settle();
    expect(metadataOf(root(view))?.textContent).toBe("read-only");
  });

  it("refuses keystrokes deck-wide when the deck says so", async () => {
    const view = await toDeck();
    flip(view, "readOnly");
    await settle();
    for (const terminal of last(2)) {
      expect(terminal.options.disableStdin).toBe(true);
    }
    expect(caption(view)).toContain("disableStdin");
  });

  it("lets one session be read-only while its neighbours take typing", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "three");
    const [first, , third] = last(3);
    expect(third.options.disableStdin).toBe(true);
    expect(first.options.disableStdin).toBe(false);
  });

  it("opens the session the page asked for, not always the first", async () => {
    const view = await toDeck();
    await chooseTo(view, "startAt", "last");
    expect(selectedLabel(root(view))).toBe(sessionsOf("two")[1].label);
  });

  it("says its own sentence when it was handed no sessions", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "none");
    expect(emptyOf(root(view))?.textContent).toBe("No terminal sessions");
    expect(tabsSaid(view)).toContain("0 tabs");
    expect(caption(view)).toContain("No terminal sessions");
    expect(caption(view)).toContain("dead end");
  });

  it("says the page's sentence instead, when it was given one", async () => {
    const view = await toDeck();
    await chooseTo(view, "sessions", "none");
    type(view, "emptyWords", "Attach a transport");
    await settle();
    expect(emptyOf(root(view))?.textContent).toBe("Attach a transport");
    expect(caption(view)).toContain("Attach a transport");
    expect(addButtonIn(root(view), "New terminal") === null).toBe(false);
  });

  it("sizes the whole deck, strip included", async () => {
    const view = await toDeck();
    expect(panelStyle(root(view))).toContain("height: 360px");
    numberTo(view, "deckHeight", 500);
    await settle();
    expect(panelStyle(root(view))).toContain("height: 500px");
  });

  it("carries the tone in three custom properties so the tabs match the card", async () => {
    const view = await toDeck();
    expect(panelStyle(root(view))).toContain("--terminal-tab-color");
    expect(surfaceSaid(view)).toContain("tab colour");
    await chooseTo(view, "tone", "blue");
    expect(panelOf(root(view))?.getAttribute("data-tone")).toBe("blue");
    expect(panelStyle(root(view))).toContain("--terminal-tab-color: var(--color-blue-600)");
  });

  it("loads the fit addon on every session, the visible one and the hidden one", async () => {
    const view = await toDeck();
    const [shown, hidden] = last(2);
    expect(shown.addons.length).toBe(1);
    expect(hidden.addons.length).toBe(1);
    // The hidden session is mounted, not rendered: its panel is in the tree and marked.
    expect(root(view).querySelectorAll('div[role="tabpanel"][hidden]').length).toBe(1);
  });

  it("keeps a hidden session's engine alive, and still reporting its own grid", async () => {
    const view = await toDeck();
    const [, hidden] = last(2);
    act(() => {
      hidden.resizeCb?.({ cols: 42, rows: 9 });
    });
    await settle();
    expect(viewportSaid(view)).toContain("42 columns by 9 rows in logs");
    expect(hidden.dispose.mock.calls.length).toBe(0);
  });
});

/* ------------------------------------------------- what the controls let you do */

describe("what the controls let you do", () => {
  it("offers the card its own knobs and not the deck's", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "transcript")).toBe(true);
    expect(onStage(view, "height")).toBe(true);
    expect(onStage(view, "ariaLabel")).toBe(true);
    for (const id of ["sessions", "startAt", "addButton", "emptyWords", "deckHeight", "sessionsLabel"]) {
      expect(onStage(view, id), id).toBe(false);
    }
  });

  it("offers the deck its own knobs and not the card's", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "deck");
    expect(onStage(view, "sessions")).toBe(true);
    expect(onStage(view, "addButton")).toBe(true);
    expect(onStage(view, "deckHeight")).toBe(true);
    expect(onStage(view, "sessionsLabel")).toBe(true);
    for (const id of ["transcript", "height", "ariaLabel"]) {
      expect(onStage(view, id), id).toBe(false);
    }
  });

  it("asks for the glass words only about glass", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "glassOpacity")).toBe(false);
    await chooseTo(view, "variant", "liquid-glass");
    expect(onStage(view, "glassOpacity")).toBe(true);
    expect(onStage(view, "vibrancy")).toBe(true);
    expect(onStage(view, "specularMode")).toBe(true);
  });

  it("asks how the buttons are named only while it is drawing them", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "deck");
    expect(onStage(view, "addLabel")).toBe(true);
    expect(onStage(view, "closeLabel")).toBe(true);
    flip(view, "addButton");
    flip(view, "closeButton");
    await settle();
    expect(onStage(view, "addLabel")).toBe(false);
    expect(onStage(view, "closeLabel")).toBe(false);
  });

  it("asks for empty words only of a deck with nothing in it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "deck");
    expect(onStage(view, "emptyWords")).toBe(false);
    await chooseTo(view, "sessions", "none");
    expect(onStage(view, "emptyWords")).toBe(true);
  });

  it("asks which session opens only when there is more than one", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "deck");
    expect(onStage(view, "startAt")).toBe(true);
    await chooseTo(view, "sessions", "single");
    expect(onStage(view, "startAt")).toBe(false);
    await chooseTo(view, "sessions", "none");
    expect(onStage(view, "startAt")).toBe(false);
  });

  it("tells the reader what the deck is doing while it does it", async () => {
    const view = open();
    await settle();
    expect(hint(view)).toContain("Scheme is the only knob");
    await chooseTo(view, "deck", "deck");
    expect(hint(view)).toContain("Every session stays mounted");
    expect(caption(view)).toContain("sessions are mounted");
  });

  it("says out loud what the last knob changed", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "optionsPreset", "wide");
    expect(caption(view)).toContain("spread order");
    flip(view, "readOnly");
    await settle();
    expect(caption(view)).toContain("never answers");
  });

  it("keeps source citations out of everything the reader reads", async () => {
    const view = open();
    await settle();
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(hint(view))).toBe(false);
    await chooseTo(view, "deck", "deck");
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(tabsSaid(view))).toBe(false);
    expect(hasCitation(viewportSaid(view))).toBe(false);
  });

  it("reports the card the Code view promises, down to the attribute list", async () => {
    const view = open();
    await settle();
    const documented = TERMINAL_PROPS.map((row) => row.name.replace(/\(.*$/, ""));
    for (const name of ["initialData", "readOnly", "scheme", "height", "ariaLabel"]) {
      expect(documented, name).toContain(name);
    }
    expect(surfaceSaid(view)).toContain("variant outlined");
    expect(surfaceSaid(view)).toContain("tone none");
    expect(surfaceSaid(view)).toContain("height 320px");
  });

  it("hands the transcript to the grid in one write, exactly as the fixture wrote it", async () => {
    const view = open();
    await settle();
    const before = mark();
    await chooseTo(view, "transcript", "deploy");
    const [terminal] = created(before);
    expect(terminal.write.mock.calls[0]?.[0]).toBe(TRANSCRIPTS.deploy.text);
    expect(String(terminal.write.mock.calls[0]?.[0])).toContain("[31m");
  });
});
