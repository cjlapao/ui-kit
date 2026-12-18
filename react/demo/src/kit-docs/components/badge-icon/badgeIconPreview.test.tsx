/**
 * Guards for the Badge Icon stage.
 *
 * `BadgeIcon` is a button wearing a badge, and the three claims that matter most
 * are invisible in a screenshot: whether the control is still focusable, what it is
 * named, and whether the badge that looks like it is reporting the count is actually
 * mounted. So the assertions read the attributes the kit wrote, the class tokens it
 * resolved, and — where a claim is about an absence — the two source files, which is
 * the only way to know the keyboard table is not inventing keys.
 *
 * Several its render `BadgeIcon` directly rather than through the stage, because the
 * claim they guard is one the playground cannot make: a string count, an `aria-label`
 * passed as a bare attribute, and the native `disabled` attribute the panel never
 * sets.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { BadgeIcon } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { BadgeIconPlayground } from "./BadgeIconPlayground";
import {
  BADGE_ICON_CONFIG,
  BADGE_ICON_EMITTED_IDS,
  BADGE_ICON_FIELDS,
  BADGE_ICON_FIELD_IDS,
  BADGE_ICON_GROUPS,
  BADGE_ICON_LEVER_IDS,
} from "./badgeIconPlayground";
import {
  DECORATIVE_AUTO,
  DECORATIVE_OFF,
  DECORATIVE_ON,
  HINT_NOTHING_TO_SHOW,
  STAGE_CAPTION,
  badgePropsEntriesOf,
  captionOf,
} from "./badgeIconFixture";
import { KEYBOARD_BINDINGS } from "./BadgeIconPage";
import { BadgeIconPage } from "./BadgeIconPage";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const WRAPPER_SOURCE = kitSource("../../../../../src/components/BadgeIcon.tsx");
const BUTTON_SOURCE = kitSource("../../../../../src/components/IconButton.tsx");
const TOOLTIP_SOURCE = kitSource("../../../../../src/components/TooltipWrapper.tsx");
const PAGE_SOURCE = kitSource("./BadgeIconPage.tsx");
const STAGE_SOURCE = kitSource("./BadgeIconPlayground.tsx");
const CONFIG_SOURCE = kitSource("./badgeIconPlayground.ts");
const FIXTURE_SOURCE = kitSource("./badgeIconFixture.tsx");

const FALLBACK_NAME = "Icon button";

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

/** The accordion starts collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<BadgeIconPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "withCustom")) break;
  }
  return view;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = BADGE_ICON_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return [...seen];
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input:not([type]), input[type='text'], textarea",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const setCount = async (view: View, value: number): Promise<void> => {
  const input = fieldBox(view, "badgeCount").querySelector<HTMLInputElement>(
    "input[type='number'], input",
  );
  if (!input) throw new Error("badgeCount has no number box");
  fireEvent.change(input, { target: { value: String(value) } });
  await settle(2);
};

// ── Reading the mounted control ──────────────────────────────────────────────

const stageOf = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    '[data-badgeicon-stage="true"]',
  );
  if (!node) throw new Error("the stage lost its preview handle");
  return node;
};

const wrapper = (view: View): HTMLElement | null =>
  (stageOf(view).firstElementChild ?? null) as HTMLElement | null;

const control = (view: View): HTMLButtonElement => {
  const node = wrapper(view)?.querySelector("button");
  if (!node) throw new Error("the control is not on the page");
  return node as unknown as HTMLButtonElement;
};

/** The overlay span the wrapper adds, or null when nothing was pinned. */
const overlay = (view: View): HTMLElement | null => {
  const host = wrapper(view);
  if (!host) return null;
  const children = Array.from(host.children);
  const last = children.length > 1 ? children[children.length - 1] : null;
  return last && last.tagName === "SPAN" ? (last as HTMLElement) : null;
};

const badge = (view: View): HTMLElement | null =>
  (overlay(view)?.firstElementChild ?? null) as HTMLElement | null;

const report = (view: View, name: string): string | null =>
  view.container.querySelector<HTMLElement>(`[data-badgeicon-${name}-report]`)
    ?.textContent ?? null;

const classes = (node: Element): string[] =>
  (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

// ── The schema ───────────────────────────────────────────────────────────────

describe("the field list is the component's own", () => {
  it("dumps ids, levers and emissions from the list rather than by hand", () => {
    expect(BADGE_ICON_FIELD_IDS).toEqual(BADGE_ICON_FIELDS.map((field) => field.id));
    expect(BADGE_ICON_LEVER_IDS).toEqual(
      BADGE_ICON_FIELDS.filter((field) => field.prop === null).map((f) => f.id),
    );
    expect(BADGE_ICON_EMITTED_IDS).toEqual(
      BADGE_ICON_FIELDS.filter((field) => field.emit !== undefined).map((f) => f.id),
    );
    expect(BADGE_ICON_LEVER_IDS).toContain("badgeTone");
    expect(BADGE_ICON_LEVER_IDS).toContain("withCustom");
  });

  it("has one entry per id and every field sits in a declared group", () => {
    expect(new Set(BADGE_ICON_FIELD_IDS).size).toBe(BADGE_ICON_FIELD_IDS.length);
    const groups = BADGE_ICON_GROUPS.map((group) => group.id);
    for (const field of BADGE_ICON_FIELDS) {
      expect(groups).toContain(field.group);
    }
  });

  it("gives every choice at least two options and every number a range", () => {
    for (const field of BADGE_ICON_FIELDS) {
      if (field.kind === "choice") {
        expect(field.options.length).toBeGreaterThan(1);
        for (const option of field.options) {
          expect(option.value).not.toBe("");
        }
      }
      if (field.kind === "number") {
        expect(field.min).toBeTypeOf("number");
        expect(field.max).toBeTypeOf("number");
      }
    }
  });

  it("keeps placeholders on text fields only, and never types a number choice", () => {
    for (const field of BADGE_ICON_FIELDS) {
      if ("placeholder" in field && field.placeholder !== undefined) {
        expect(field.kind).toBe("text");
      }
      if (field.kind === "number") {
        expect((field as { valueType?: string }).valueType).toBeUndefined();
      }
    }
  });

  it("documents the component's defaults, not the panel's preferences", () => {
    const defaults = Object.fromEntries(
      BADGE_ICON_FIELDS.map((field) => [field.id, field.default]),
    );
    // The wrapper's own destructured defaults.
    expect(defaults.badgeDot).toBe(false);
    expect(defaults.badgePosition).toBe("top-end");
    expect(defaults.fullWidth).toBe(false);
    // `accent={true}` is written ahead of the spread, so it is on here.
    expect(defaults.accent).toBe(true);
    expect(WRAPPER_SOURCE).toContain("accent={true}");
    expect(BUTTON_SOURCE).toContain("accent = false");
    // The button's own defaults.
    expect(defaults.variant).toBe("icon");
    expect(defaults.color).toBe("blue");
    expect(defaults.size).toBe("md");
    expect(defaults.rounded).toBe("full");
    expect(defaults.loading).toBe(false);
    expect(defaults.active).toBe(false);
    // The badge's defaults, held by the composed object instead of a prop.
    expect(defaults.badgeTone).toBe("neutral");
    expect(defaults.badgeVariant).toBe("solid");
    expect(defaults.badgeMaxCount).toBe(99);
  });

  it("opens with no badge, because zero is not a badge to the component", () => {
    const count = BADGE_ICON_FIELDS.find((field) => field.id === "badgeCount");
    expect(count?.default).toBe(0);
    expect(WRAPPER_SOURCE).toContain('typeof badgeCount === "number" && badgeCount !== 0');
  });
});

// ── The plate ────────────────────────────────────────────────────────────────

describe("the plate", () => {
  it("keeps the frame the page has always had", async () => {
    const view = await open();
    expect(stageOf(view)).not.toBeNull();
    const frame = stageOf(view).parentElement;
    expect(classes(frame ?? document.createElement("span"))).toEqual(
      expect.arrayContaining(["flex", "h-40", "w-40", "items-center", "justify-center"]),
    );
    expect(view.container.textContent).toContain(STAGE_CAPTION);
  });

  it("mounts a real button and nothing pinned to it", async () => {
    const view = await open();
    expect(control(view).tagName).toBe("BUTTON");
    expect(control(view).getAttribute("type")).toBe("button");
    expect(overlay(view)).toBeNull();
    expect(report(view, "overlay")).toBe("absent");
    expect(report(view, "control")).toBe('button · type=button');
  });

  it("says there is nothing to show while the count sits at zero", async () => {
    const view = await open();
    expect(view.container.textContent).toContain(HINT_NOTHING_TO_SHOW);
    const opening: Record<string, string | number | boolean> = {};
    for (const field of BADGE_ICON_FIELDS) {
      if (field.default !== undefined) opening[field.id] = field.default;
    }
    expect(captionOf(opening as never)).toBe(HINT_NOTHING_TO_SHOW);
  });

  it("pins a badge the moment the count is a number other than zero", async () => {
    const view = await open();
    await setCount(view, 5);
    expect(overlay(view)).not.toBeNull();
    expect(badge(view)?.textContent).toContain("5");
    expect(report(view, "badgetext")).toBe("5");
    expect(view.container.textContent).toContain("count 5 in the corner");
  });

  it("collapses a count above the cap to the cap plus the sign", async () => {
    const view = await open();
    const cap = fieldBox(view, "badgeMaxCount").querySelector<HTMLInputElement>(
      "input[type='number'], input",
    );
    if (!cap) throw new Error("badgeMaxCount has no number box");
    fireEvent.change(cap, { target: { value: "20" } });
    await settle(2);
    await setCount(view, 140);
    expect(badge(view)?.textContent).toContain("20+");
    expect(report(view, "badgetext")).toBe("20+");
  });

  it("leaves the button alone when the count is typed as text", () => {
    const view = render(<BadgeIcon icon="Notification" badgeCount={"5" as unknown as number} />);
    const host = view.container.firstElementChild as HTMLElement;
    expect(host.querySelector("span.absolute")).toBeNull();
    expect(host.querySelectorAll("button")).toHaveLength(1);
  });

  it("leaves the button alone for a numeric zero as well", () => {
    const view = render(<BadgeIcon icon="Notification" badgeCount={0} />);
    expect((view.container.firstElementChild as HTMLElement).querySelector(".badge-count, span.absolute")).toBeNull();
  });
});

// ── Naming ───────────────────────────────────────────────────────────────────

describe("what names the control", () => {
  it("falls back to an English literal when no name is passed", async () => {
    const view = await open();
    expect(control(view).hasAttribute("aria-label")).toBe(false);
    expect(report(view, "named")).toBe("no aria-label");
    expect(report(view, "spoken")).toBe(`sr-only "${FALLBACK_NAME}"`);
    expect(control(view).querySelector(".sr-only")?.textContent).toBe(FALLBACK_NAME);
  });

  it("writes the authored fallback into the button, not into a catalogue", () => {
    expect(BUTTON_SOURCE).toContain(`"${FALLBACK_NAME}"`);
    expect(JSON.stringify(EN_KIT_CATALOG)).not.toContain(FALLBACK_NAME);
  });

  it("writes the supplied name twice and lets the attribute win", async () => {
    const view = await open();
    typeInto(view, "srLabel", "Refresh inbox");
    await settle(2);
    expect(control(view).getAttribute("aria-label")).toBe("Refresh inbox");
    expect(control(view).querySelector(".sr-only")?.textContent).toBe("Refresh inbox");
    expect(report(view, "named")).toBe('aria-label Refresh inbox');
  });

  it("keeps an explicit aria-label as the name", () => {
    const view = render(<BadgeIcon icon="Chat" aria-label="Open chats" />);
    const button = view.container.querySelector("button");
    expect(button?.getAttribute("aria-label")).toBe("Open chats");
    expect(button?.querySelector(".sr-only")?.textContent).toBe("Open chats");
  });

  it("treats an empty aria-label as a name that was supplied", () => {
    const view = render(<BadgeIcon icon="Chat" aria-label="" />);
    const button = view.container.querySelector("button");
    // The attribute takes the empty string — `ariaLabel ?? srLabel` keeps it —
    // while the span behind it still falls back, because `a || b` is not `??`.
    expect(button?.getAttribute("aria-label")).toBe("");
    expect(button?.querySelector(".sr-only")?.textContent).toBe(FALLBACK_NAME);
  });

  it("falls back to the native title chain when a tip is not set", () => {
    const view = render(<BadgeIcon icon="Chat" srLabel="Chats" />);
    expect(view.container.querySelector("button")?.getAttribute("title")).toBe("Chats");
  });

  it("drops the native title once a styled tip is set", () => {
    const view = render(<BadgeIcon icon="Chat" srLabel="Chats" tooltip="Open chats" />);
    const button = view.container.querySelector("button");
    expect(button?.hasAttribute("title")).toBe(false);
  });
});

// ── Focus and keys ───────────────────────────────────────────────────────────

describe("focus", () => {
  it("keeps the button in the tab order while it is enabled", async () => {
    const view = await open();
    expect(control(view).disabled).toBe(false);
    expect(report(view, "focus")).toBe("tabbable");
  });

  it("takes the button out of the tab order while it loads", async () => {
    const view = await open();
    flip(view, "loading");
    await settle(2);
    expect(control(view).disabled).toBe(true);
    expect(report(view, "disabled")).toBe("disabled");
    expect(report(view, "focus")).toBe("out of the tab order");
  });

  it("does not dim a loading control, because the spinner would fade with it", async () => {
    const view = await open();
    flip(view, "loading");
    await settle(2);
    expect(classes(control(view))).not.toContain("disabled:opacity-50");
    expect(BUTTON_SOURCE).toContain('!loading && "disabled:opacity-50"');
  });

  it("lists exactly the keys a native button answers", () => {
    expect(KEYBOARD_BINDINGS.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    expect(PAGE_SOURCE.match(/<KeyboardSupportTable/g) ?? []).toHaveLength(1);
    for (const binding of KEYBOARD_BINDINGS) {
      expect(String(binding.action).length).toBeGreaterThan(20);
    }
  });

  it("invents no handler: neither file reads a key or moves focus", () => {
    for (const source of [WRAPPER_SOURCE, BUTTON_SOURCE]) {
      expect(source).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
      expect(source).not.toMatch(/\.focus\(/);
      expect(source).not.toMatch(/addEventListener/);
    }
    expect(WRAPPER_SOURCE).not.toMatch(/tabIndex/);
  });

  it("does have a focus path for the tooltip, in the wrapper that wires it", () => {
    expect(TOOLTIP_SOURCE).toMatch(/onFocus:\s*handleFocus/);
    expect(TOOLTIP_SOURCE).not.toMatch(/onKeyDown/);
  });
});

// ── The badge's own announcement ─────────────────────────────────────────────

describe("what the badge announces", () => {
  it("hides a dot, because the component decides decoration before labels", async () => {
    const view = await open();
    flip(view, "badgeDot");
    await settle(2);
    expect(badge(view)).not.toBeNull();
    expect(badge(view)?.getAttribute("aria-hidden")).toBe("true");
    expect(report(view, "badgehidden")).toBe("true");
  });

  it("still hides a dot that has been given a label", async () => {
    const view = await open();
    flip(view, "badgeDot");
    await settle(1);
    typeInto(view, "badgeLabel", "Unread messages");
    await settle(2);
    expect(badge(view)?.getAttribute("aria-hidden")).toBe("true");
  });

  it("announces a dot only when told it is not decoration", async () => {
    const view = await open();
    flip(view, "badgeDot");
    await settle(1);
    typeInto(view, "badgeLabel", "Unread messages");
    choose(view, "badgeDecorative", DECORATIVE_OFF);
    await settle(2);
    expect(badge(view)?.getAttribute("aria-hidden")).toBeNull();
    expect(badge(view)?.getAttribute("role")).toBe("img");
    expect(badge(view)?.getAttribute("aria-label")).toBe("Unread messages");
  });

  it("never writes aria-hidden false", async () => {
    const view = await open();
    await setCount(view, 3);
    expect(badge(view)?.getAttribute("aria-hidden")).toBeNull();
    expect(report(view, "badgehidden")).toBe("absent");
  });

  it("hides the digits once the badge is given a name of its own", async () => {
    const view = await open();
    await setCount(view, 3);
    typeInto(view, "badgeLabel", "Three notifications");
    await settle(2);
    const node = badge(view);
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.getAttribute("aria-label")).toBe("Three notifications");
  });

  it("renders custom markup verbatim and ignores the count beside it", async () => {
    const view = await open();
    await setCount(view, 7);
    flip(view, "withCustom");
    await settle(2);
    expect(badge(view)?.textContent).toBe("New");
    expect(badge(view)?.textContent).not.toContain("7");
    expect(report(view, "badgetext")).toBe("New");
  });
});

// ── The corner ───────────────────────────────────────────────────────────────

describe("the corner", () => {
  it("pins at the top end by default", async () => {
    const view = await open();
    await setCount(view, 4);
    expect(classes(overlay(view) ?? document.createElement("span"))).toEqual(
      expect.arrayContaining(["absolute", "pointer-events-none", "top-0", "right-0"]),
    );
    expect(report(view, "corner")).toContain("top-0");
  });

  it("moves to the opposite bottom corner on request", async () => {
    const view = await open();
    await setCount(view, 4);
    choose(view, "badgePosition", "bottom-start");
    await settle(2);
    expect(classes(overlay(view) ?? document.createElement("span"))).toEqual(
      expect.arrayContaining(["bottom-0", "left-0", "-translate-x-1/2", "translate-y-1/4"]),
    );
  });

  it("never lets the badge steal a click", async () => {
    const view = await open();
    await setCount(view, 4);
    expect(classes(overlay(view) ?? document.createElement("span"))).toContain("pointer-events-none");
  });

  it("has no fallback in the position map, which is why the four are typed", () => {
    expect(WRAPPER_SOURCE).toMatch(/POSITION_CLASSES\[badgePosition\]/);
    expect(WRAPPER_SOURCE).not.toMatch(/POSITION_CLASSES\[badgePosition\]\s*\?\?/);
  });
});

// ── The button surface ───────────────────────────────────────────────────────

describe("the button surface", () => {
  it("reports the variant, colour and size the kit stamped on the element", async () => {
    const view = await open();
    expect(control(view).getAttribute("data-variant")).toBe("icon");
    expect(control(view).getAttribute("data-color")).toBe("blue");
    expect(control(view).getAttribute("data-size")).toBe("md");
    choose(view, "size", "lg");
    await settle(2);
    expect(control(view).getAttribute("data-size")).toBe("lg");
  });

  it("rounds the control with the shape the name promises", async () => {
    const view = await open();
    expect(classes(control(view))).toContain("rounded-full");
    choose(view, "rounded", "md");
    await settle(2);
    expect(classes(control(view))).toContain("rounded-md");
  });

  it("turns the accent ring off when the caller says so", async () => {
    const view = await open();
    expect(classes(control(view))).toEqual(
      expect.arrayContaining(["text-inherit", "hover:bg-transparent"]),
    );
    flip(view, "accent");
    await settle(2);
    expect(classes(control(view))).not.toContain("text-inherit");
    expect(classes(control(view))).not.toContain("hover:bg-transparent");
  });

  it("stretches wrapper and button together on full width", async () => {
    const view = await open();
    expect(report(view, "width")).toBe("shrunk to content");
    flip(view, "fullWidth");
    await settle(2);
    expect(classes(wrapper(view) ?? document.createElement("span"))).toContain("w-full");
    expect(classes(control(view))).toContain("w-full");
    expect(report(view, "width")).toBe("full width");
  });

  it("tints only the glyph when a colour is typed in", async () => {
    const view = await open();
    typeInto(view, "iconColor", "rgb(220, 38, 38)");
    await settle(2);
    const tint = control(view).querySelector<HTMLElement>("[style]");
    expect(tint?.getAttribute("style") ?? "").toContain("rgb(220, 38, 38)");
  });

  it("renders no glyph at all for an empty icon, same box and all", () => {
    const view = render(<BadgeIcon icon={"" as never} srLabel="Nameless" />);
    const button = view.container.querySelector("button");
    expect(button?.querySelector("svg")).toBeNull();
    expect(button?.getAttribute("class") ?? "").toContain("h-");
  });

  it("keeps the caller's ref on the button rather than the wrapper", () => {
    let seen: HTMLElement | null = null;
    const ref = { current: null } as React.RefObject<HTMLButtonElement | null>;
    const view = render(<BadgeIcon icon="Chat" ref={ref} />);
    seen = ref.current;
    expect(seen).toBe(view.container.querySelector("button"));
  });
});

// ── The readout cannot drift ─────────────────────────────────────────────────

describe("the readout reports the node, not the state", () => {
  const states: { label: string; prepare: (view: View) => void }[] = [
    { label: "untouched", prepare: () => undefined },
    { label: "loading", prepare: (view) => flip(view, "loading") },
    { label: "dot", prepare: (view) => flip(view, "badgeDot") },
    { label: "full width", prepare: (view) => flip(view, "fullWidth") },
    {
      label: "named",
      prepare: (view) => typeInto(view, "srLabel", "Inbox"),
    },
  ];

  for (const scenario of states) {
    it(`agrees with the DOM when ${scenario.label}`, async () => {
      const view = await open();
      scenario.prepare(view);
      await settle(3);
      const button = control(view);
      const pinned = overlay(view);
      expect(report(view, "control")).toBe(
        `button · type=${button.getAttribute("type") ?? "absent"}`,
      );
      expect(report(view, "disabled")).toBe(button.disabled ? "disabled" : "enabled");
      expect(report(view, "focus")).toBe(
        button.disabled ? "out of the tab order" : "tabbable",
      );
      expect(report(view, "overlay")).toBe(pinned ? "pinned" : "absent");
      const spoken = button.querySelector(".sr-only")?.textContent ?? "";
      expect(report(view, "spoken")).toBe(
        spoken.trim() === "" ? "nothing spoken" : `sr-only "${spoken.trim()}"`,
      );
      const label = button.getAttribute("aria-label");
      expect(report(view, "named")).toBe(
        label === null ? "no aria-label" : `aria-label ${label}`,
      );
    });
  }
});

describe("the page around the playground", () => {
  it("renders the cards, the engine and the tables together", async () => {
    const view = render(<BadgeIconPage />);
    await settle(2);
    const text = view.container.textContent ?? "";
    // The five shipped examples, each with the source its `?raw` import feeds it.
    for (const title of [
      "Notifications",
      "Positions",
      "Dot, zero and overflow",
      "Custom badge",
      "Tones",
    ]) {
      expect(text).toContain(title);
    }
    // The raw source reached the card rather than arriving as `undefined`.
    expect(text).toContain("badgeContent=");
    // Rows that exist only because the interfaces have those members.
    expect(text).toContain("wrapperClassName");
    expect(text).toContain("specularMode");
    // The engine's own control, and the plate it drives.
    expect(text).toContain("Badge corner");
    expect(text).toContain(STAGE_CAPTION);
  });
});

// ── No citations in reader-facing text ───────────────────────────────────────

describe("reader-facing text carries no source citation", () => {
  const strings: string[] = [];
  for (const group of BADGE_ICON_GROUPS) strings.push(group.title);
  for (const field of BADGE_ICON_FIELDS) {
    strings.push(field.label);
    if ("placeholder" in field && field.placeholder) strings.push(field.placeholder);
    if (field.kind === "choice") {
      for (const option of field.options) strings.push(option.label);
    }
  }
  for (const source of BADGE_ICON_CONFIG.data ?? []) {
    strings.push(source.label, source.note ?? "");
  }
  strings.push(STAGE_CAPTION, HINT_NOTHING_TO_SHOW);

  it(`sweeps ${strings.length} strings from the schema, stage and fixture`, () => {
    expect(strings.length).toBeGreaterThan(25);
    for (const text of strings) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("keeps citations out of the stage, the hint and the printer's comments", () => {
    for (const source of [STAGE_SOURCE, CONFIG_SOURCE, FIXTURE_SOURCE, PAGE_SOURCE]) {
      for (const comment of source.match(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g) ?? []) {
        if (!/[A-Za-z]{3}/.test(comment)) continue;
        expect(hasCitation(comment)).toBe(false);
      }
    }
  });

  it("describes the badge object with the words the reader needs, not line numbers", () => {
    const composed = badgePropsEntriesOf({
      badgeTone: "rose",
      badgeVariant: "solid",
      badgeMaxCount: 99,
      badgeLabel: "",
      badgeDecorative: DECORATIVE_AUTO,
      withCustom: false,
    } as never);
    expect(composed).toEqual(['tone: "rose"']);
    expect(badgePropsEntriesOf({} as never)).toEqual([]);
    expect(DECORATIVE_ON).toBe("hidden");
  });
});
